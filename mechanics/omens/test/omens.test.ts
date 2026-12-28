// SPDX-License-Identifier: LicenseRef-SUL-1.0
/** The omens: every act costs power, residents see effects and no author, and the council stays hidden (offline). */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { places } from "@swarmtales/mechanic-places";
import { quests } from "@swarmtales/mechanic-quests";
import { defineDirector, defineGame, type Game } from "@swarmtales/sdk";
import { checkDeterminism, checkOptionsDocumented, checkPackage, checkSnapshotRoundTrip, idleDriver, play, scriptedDriver, testKernel } from "@swarmtales/testkit";
import { Type } from "typebox";
import { describe, expect, it } from "vitest";
import { omens } from "../src/index.ts";

const watcher = defineDirector({ id: "watcher", summary: "Stands in for a god.", on: [{ every: 1 }], output: Type.Object({}, { description: "Nothing." }) }, { system: () => "", input: () => "", act: () => Promise.resolve() });
const ACTS = ["sendSign", "closeRoad", "grantGift", "speakInCouncil"] as const;

function omenGame(options: Partial<Parameters<typeof omens>[0]> = {}): Game {
	return defineGame({
		id: "omens-test",
		seed: 5,
		residents: ["A01", "A02"],
		mechanics: [
			places({ places: [{ id: "Inn", text: "Smoke." }, { id: "Ford", text: "Water." }], roads: [{ from: "Inn", to: "Ford", ticks: 1, toll: 0 }], start: { A01: "Inn", A02: "Inn" } }),
			quests({ items: [{ id: "bread", text: "Bread." }] }),
			omens({ gods: ["sun", "moon"], power: 5, gift: "bread", ...options }),
		],
		directors: [{ use: watcher, as: "sun" }, { use: watcher, as: "moon" }],
		grants: { resident: ["say", "travel", "pray"], sun: ACTS, moon: ACTS },
		scheduler: { id: "turns", options: { order: "roster", afterBlocks: ["director"] } },
		end: { ticks: 4 },
	});
}

const ROAD = { from: "Inn", to: "Ford" };
type Acts = Readonly<Record<string, readonly (readonly [string, unknown])[]>>;

/** Plays the acts of each god in its first look of a tick, and gives the refusal codes in order. */
async function acts(plan: Acts, game = omenGame(), tick = 0) {
	const codes: Record<string, string[]> = {};
	const run = await play(game, {
		drivers: {
			resident: idleDriver,
			director: async (turn) => {
				const god = turn.actor.replace("director:", "");
				if (turn.tick !== tick || codes[god] !== undefined) return;
				const mine: string[] = [];
				codes[god] = mine;
				for (const [tool, params] of plan[god] ?? []) {
					const outcome = await turn.call(tool, params);
					mine.push(outcome.ok ? "ok" : outcome.code);
				}
			},
		},
	});
	return { codes, run };
}

describe("omens", () => {
	it("charges each act, and refuses one the power does not reach", async () => {
		const { codes, run } = await acts({ sun: [["closeRoad", ROAD], ["closeRoad", { from: "Inn", to: "Peak" }], ["grantGift", { resident: "A09" }], ["grantGift", { resident: "A01" }], ["sendSign", { resident: "A01", text: "Ash." }]], moon: [["closeRoad", ROAD]] });
		expect(codes.sun).toEqual(["ok", "NO_ROAD", "NOBODY", "ok", "NO_POWER"]);
		expect(codes.moon).toEqual(["CLOSED_ALREADY"]);
		expect(run.kernel.fact("omens.power")).toEqual({ sun: 0, moon: 5 });
		expect(run.kernel.fact("quests.carried")).toEqual({ A01: { bread: 1 }, A02: {} });
	});

	it("closes no road once the finale is near", async () => {
		const { codes } = await acts({ sun: [["closeRoad", ROAD]] }, omenGame({ stormsUntil: 2 }), 1);
		expect(codes.sun).toEqual(["TOO_LATE"]);
	});

	it("shows a resident the sign and the storm, never a god's name or the council, and hands on its prayer", async () => {
		const seen: string[] = [];
		const run = await play(omenGame(), {
			drivers: {
				resident: async (turn) => {
					seen.push(turn.inputs.map((note) => note.text).join("\n"));
					if (turn.tick === 0) await turn.call("pray", { god: "moon", text: "Speak." });
				},
				director: async (turn) => {
					if (turn.tick !== 0 || turn.actor !== "director:moon") return;
					await turn.call("speakInCouncil", { text: "Leave them to me." });
					await turn.call("sendSign", { resident: "A02", text: "A white bird." });
					await turn.call("closeRoad", { from: "Inn", to: "Ford" });
				},
			},
		});
		const all = seen.join("\n");
		expect(all).toContain("A sign: A white bird.");
		expect(all).toContain("A storm breaks over the road between Inn and Ford.");
		expect(all).not.toMatch(/moon|Leave them/);
		expect(run.kernel.fact("omens.prayers")).toEqual(["tick 0, A01 to moon: Speak.", "tick 0, A02 to moon: Speak."]);
		expect(run.events.filter((event) => ["sign_sent", "council_spoken", "storm_sent"].includes(event.type)).every((event) => JSON.stringify(event.audience) === '["human"]')).toBe(true);
	});

	it("hears a resident's prayers only so often, and only to a god there is", async () => {
		const test = testKernel(omenGame({ prayers: 1 }));
		expect(await test.call("A01", "pray", { god: "rain", text: "x" })).toMatchObject({ ok: false, code: "NO_GOD" });
		expect(await test.call("A01", "pray", { god: "sun", text: "x" })).toMatchObject({ ok: true });
		expect(await test.call("A01", "pray", { god: "sun", text: "x" })).toMatchObject({ ok: false, code: "PRAYED_ENOUGH" });
	});

	it("passes the conformance checks", async () => {
		const manifest: unknown = JSON.parse(readFileSync(join(import.meta.dirname, "..", "package.json"), "utf8"));
		expect(checkPackage(omens, manifest)).toEqual([]);
		expect(checkOptionsDocumented(omens)).toEqual([]);
		const driver = () => scriptedDriver((turn) => (turn.actor === "resident:A01" ? [{ tool: "pray", params: { god: "sun", text: "x" } }] : []));
		const alone: Game = { ...omenGame(), directors: [], grants: { resident: ["say", "travel", "pray"] } };
		expect(await checkDeterminism(alone, driver, { seed: 5 })).toEqual([]);
		expect(await checkSnapshotRoundTrip(alone, driver, 1, { seed: 5 })).toEqual([]);
	});
});
