// SPDX-License-Identifier: LicenseRef-SUL-1.0
/** The quests on a small map: sites, keys, tolls, gifts, quests done and lost, and the conformance checks (offline). */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { places } from "@swarmtales/mechanic-places";
import { defineGame, type Game } from "@swarmtales/sdk";
import { checkDeterminism, checkOptionsDocumented, checkPackage, checkSnapshotRoundTrip, metricsOf, play, scriptedDriver, testKernel, type PlannedCall } from "@swarmtales/testkit";
import { describe, expect, it } from "vitest";
import { quests } from "../src/index.ts";

const OPTIONS = {
	items: ["bread", "key", "gem", "page"].map((id) => ({ id, text: `The ${id}.` })),
	carried: { A02: { key: 1 }, A03: { bread: 1 } },
	sites: [
		{ id: "vault", place: "Inn", text: "A door.", effort: 3, key: "key", yields: "gem" },
		{ id: "oven", place: "Inn", text: "Cold.", effort: 1, yields: "bread", repeats: true },
		{ id: "desk", place: "Inn", text: "Papers.", effort: 1, yields: "page" },
	],
	quests: [{ id: "truth", text: "Show the page.", residents: ["A01", "A02"], item: "page", place: "Inn" }],
	toll: "bread",
};

function questGame(options: Partial<Parameters<typeof quests>[0]> = {}): Game {
	const map = places({ places: [{ id: "Inn", text: "Smoke." }, { id: "Ford", text: "Water." }], roads: [{ from: "Inn", to: "Ford", ticks: 1, toll: 1 }], start: { A01: "Inn", A02: "Inn", A03: "Inn" } });
	return defineGame({ id: "quests-test", seed: 5, residents: ["A01", "A02", "A03"], mechanics: [map, quests({ ...OPTIONS, ...options })], scheduler: { id: "turns", options: { order: "roster" } }, end: { ticks: 5 } });
}

const work = (site: string): PlannedCall => ({ tool: "work", params: { site } });
const script = (plan: Readonly<Record<string, readonly PlannedCall[]>>) => scriptedDriver((turn) => plan[`${turn.actor.replace("resident:", "")}@${String(turn.tick)}`] ?? []);
const playPlan = (plan: Readonly<Record<string, readonly PlannedCall[]>>) => play(questGame(), { drivers: { resident: script(plan) } });

describe("quests", () => {
	it("gives a site to patience as well as to the key, so nobody is needed", async () => {
		const slow = await playPlan({ "A01@0": [work("vault")], "A01@1": [work("vault")], "A03@1": [work("vault")] });
		expect(slow.kernel.fact("quests.carried")).toMatchObject({ A03: { gem: 1 } });
		const quick = await playPlan({ "A02@0": [work("vault")] });
		expect(quick.kernel.fact("quests.carried")).toMatchObject({ A02: { gem: 1, key: 1 } });
	});

	it("gives away nothing that is not carried, whatever its name, and shows an item once a tick", async () => {
		const test = testKernel(questGame());
		for (const item of ["constructor", "__proto__", "gem"]) expect(await test.call("A01", "give", { to: "A02", item })).toMatchObject({ ok: false, code: "NOT_CARRIED" });
		expect(await test.call("A02", "bringForward", { item: "key" })).toMatchObject({ ok: true });
		expect(await test.call("A02", "bringForward", { item: "key" })).toMatchObject({ ok: false, code: "SHOWN_ALREADY" });
	});

	it("pays one turn of work per tick, and starts a repeating site again", async () => {
		const test = testKernel(questGame());
		expect(await test.call("A01", "work", { site: "oven" })).toMatchObject({ ok: true });
		expect(await test.call("A01", "work", { site: "oven" })).toMatchObject({ ok: false, code: "WORKED_ALREADY" });
		expect(await test.call("A02", "work", { site: "oven" })).toMatchObject({ ok: true });
		expect(await test.call("A01", "work", { site: "moon" })).toMatchObject({ ok: false, code: "NO_SITE" });
	});

	it("takes the toll once at the start of a walk, and refuses a walk nobody can pay", async () => {
		const test = testKernel(questGame());
		expect(await test.call("A01", "travel", { to: "Ford" })).toMatchObject({ ok: false, code: "CANNOT_PAY" });
		expect(await test.call("A03", "give", { to: "A01", item: "bread" })).toMatchObject({ ok: true });
		expect(await test.call("A03", "give", { to: "A01", item: "bread" })).toMatchObject({ ok: false, code: "NOT_CARRIED" });
		expect(await test.call("A01", "travel", { to: "Ford" })).toMatchObject({ ok: true });
		expect(test.kernel.fact("quests.carried")).toEqual({ A01: {}, A02: { key: 1 }, A03: {} });
		expect(await test.call("A02", "give", { to: "A01", item: "key" })).toMatchObject({ ok: false, code: "NOT_HERE" });
	});

	it("pays a side quest to its own resident, and loses it when somebody else is first", async () => {
		const show = { tool: "bringForward", params: { item: "page" } };
		const done = await playPlan({ "A01@0": [work("desk"), show, show] });
		expect(done.kernel.fact("quests.done")).toEqual({ truth: "A01" });
		expect(metricsOf(questGame(), "quests", done.events)).toMatchObject({ done: 1, lost: 0 });
		const lost = await playPlan({ "A03@0": [work("desk"), show, { tool: "give", params: { to: "A01", item: "page" } }], "A01@1": [show] });
		expect(lost.kernel.fact("quests.done")).toEqual({ truth: "" });
		expect(metricsOf(questGame(), "quests", lost.events)).toMatchObject({ done: 0, lost: 1 });
	});

	it("refuses options that name what is not there", async () => {
		expect(() => testKernel(questGame({ toll: "gold" }))).toThrow(/gold/);
		expect(() => testKernel(questGame({ carried: { A09: {} } }))).toThrow(/A09/);
		expect(() => testKernel(questGame({ quests: [...OPTIONS.quests, ...OPTIONS.quests] }))).toThrow(/twice/);
		await expect(play(questGame({ sites: [{ id: "desk", place: "Nowhere", text: "x", effort: 1, yields: "page" }] }), { drivers: { resident: scriptedDriver(() => []) } })).rejects.toThrow(/Nowhere/);
	});

	it("passes the conformance checks", async () => {
		const manifest: unknown = JSON.parse(readFileSync(join(import.meta.dirname, "..", "package.json"), "utf8"));
		expect(checkPackage(quests, manifest)).toEqual([]);
		expect(checkOptionsDocumented(quests)).toEqual([]);
		const driver = () => script({ "A01@0": [work("vault")], "A03@1": [work("oven"), { tool: "travel", params: { to: "Ford" } }] });
		expect(await checkDeterminism(questGame(), driver, { seed: 5 })).toEqual([]);
		expect(await checkSnapshotRoundTrip(questGame(), driver, 1, { seed: 5 })).toEqual([]);
	});
});
