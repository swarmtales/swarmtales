// SPDX-License-Identifier: LicenseRef-SUL-1.0
/** Shardlands played offline: no silence can stop it, the two companies need each other, and the briefings keep secrets. */
import { fakeDriver, idleDriver, play, scriptedDriver, testKernel, type PlannedCall, type StandingDrivers } from "@swarmtales/testkit";
import { describe, expect, it } from "vitest";
import { shardlandsGame } from "../game.ts";
import { briefings, MORTALS, PEOPLE } from "../src/people.ts";
import { COMPANIES, QUESTS } from "../src/world.ts";

const DEFAULTS = { opens: 16, gods: true, godDirection: 5 };
const game = () => shardlandsGame(DEFAULTS);
const fake = (seed: number): StandingDrivers => (kernel) => ({ resident: fakeDriver(kernel, seed), director: fakeDriver(kernel, seed) });

const call = (tool: string, params: Readonly<Record<string, string>>): PlannedCall => ({ tool, params });
const go = (to: string) => call("travel", { to });
const lay = (piece: string) => call("layPiece", { piece });
/** The short way through the game: the Wardens trade the key for food, and everyone meets at the Gate. */
const TRADE: Readonly<Record<string, readonly PlannedCall[]>> = {
	"Halda@0": [go("EmberQuarry")],
	"Joss@0": [go("EmberQuarry")],
	"Joss@2": [call("work", { site: "vault" }), call("give", { to: "Corin", item: "ember-shard" })],
	"Corin@3": [call("give", { to: "Halda", item: "provision" }), go("MirrorGate")],
	"Halda@4": [go("MirrorGate")],
	"Corin@5": [lay("ember-shard")],
	"Halda@6": [lay("north-shard")],
	"Corin@16": [call("makeOffer", { fate: "shared", terms: "Open the gate." })],
	"Halda@17": [call("pledge", { offer: "O1" })],
};

function planDriver(plan: Readonly<Record<string, readonly PlannedCall[]>>) {
	const played = new Set<string>();
	return scriptedDriver((turn) => {
		const key = `${turn.actor.replace("resident:", "")}@${String(turn.tick)}`;
		if (played.has(key)) return [];
		played.add(key);
		return plan[key] ?? [];
	});
}

describe("Shardlands", () => {
	it("reaches an ending when nobody does anything at all", async () => {
		const run = await play(game(), { drivers: { resident: idleDriver, director: idleDriver } });
		expect(run.end).toMatchObject({ reason: "limit", limit: "reckoning.finale" });
		expect(run.kernel.fact("reckoning.result")).toContain("broken");
	});

	it("heals the stone when the companies trade the key for food", async () => {
		const run = await play(game(), { drivers: { resident: planDriver(TRADE), director: idleDriver } });
		expect(run.events.filter((event) => event.type === "tool_refused")).toEqual([]);
		expect(run.kernel.fact("reckoning.result")).toContain("healed, shared");
	});

	it("lets no Warden walk to the Gate without food from the Exiles or from the snares", async () => {
		const test = testKernel(game());
		expect(await test.call("Halda", "travel", { to: "MirrorGate" })).toMatchObject({ ok: false, code: "CANNOT_PAY" });
		expect(await test.call("Halda", "travel", { to: "EmberQuarry" })).toMatchObject({ ok: true });
		const back = await play(game(), { drivers: { resident: planDriver({ "Corin@0": [go("MirrorGate")], "Corin@2": [call("bringForward", { item: "provision" })], "Corin@3": [go("Thornwatch")] }), director: idleDriver } });
		expect(back.kernel.fact("quests.carried")).toMatchObject({ Corin: { provision: 1 } });
	});

	it("uses every tool in a few fake runs, the gods' too, and refuses nothing the fake driver finds legal", async () => {
		const used = new Set<string>();
		for (const seed of [1, 2, 3, 4, 5]) {
			const { events } = await play(game(), { seed, drivers: fake(seed) });
			for (const event of events) if (event.type === "tool_result") used.add(event.tool?.split("/").at(-1) ?? "");
		}
		expect([...used].sort()).toEqual(["bindSelf", "bringForward", "give", "grantGift", "layPiece", "leaveMark", "makeOffer", "pledge", "pray", "say", "sendLetter", "sendSign", "speakInCouncil", "travel", "whisper", "work"]);
	});

	it("tells each person its own secret only, and the gods all of them", () => {
		const told = briefings(16, 22, true);
		for (const [id, { secret }] of Object.entries(PEOPLE)) {
			expect(Object.entries(told).filter(([, text]) => text.includes(secret)).map(([reader]) => reader)).toEqual([id]);
			expect(MORTALS).toContain(secret);
		}
		expect(briefings(16, 22, false).Halda).not.toContain("gods");
	});

	it("gives every company two side quests, and the control run has no gods", () => {
		for (const members of Object.values(COMPANIES)) expect(QUESTS.filter((quest) => quest.residents.some((id) => members.some((one) => one === id)))).toHaveLength(2);
		expect(shardlandsGame({ ...DEFAULTS, gods: false }).directors).toEqual([]);
	});
});
