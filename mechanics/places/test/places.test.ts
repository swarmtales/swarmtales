// SPDX-License-Identifier: LicenseRef-SUL-1.0
/** The map alone: who hears whom, walks, marks, letters, closed roads, refusals and the conformance checks (offline). */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { defineGame, type Game } from "@swarmtales/sdk";
import { checkDeterminism, checkOptionsDocumented, checkPackage, checkSnapshotRoundTrip, fakeDriver, metricsOf, play, scriptedDriver, testKernel, type PlannedCall } from "@swarmtales/testkit";
import { describe, expect, it } from "vitest";
import { places } from "../src/index.ts";

const MAP = {
	places: [{ id: "Inn", text: "Smoke." }, { id: "Ford", text: "Water." }, { id: "Peak", text: "Wind." }],
	roads: [{ from: "Inn", to: "Ford", ticks: 2, toll: 1 }, { from: "Ford", to: "Peak", ticks: 3, toll: 0 }],
	start: { A01: "Inn", A02: "Inn", A03: "Ford" },
};

function mapGame(options: Partial<Parameters<typeof places>[0]> = {}): Game {
	return defineGame({ id: "places-test", seed: 5, residents: ["A01", "A02", "A03"], mechanics: [places({ ...MAP, ...options })], scheduler: { id: "turns", options: { order: "roster" } }, end: { ticks: 8 } });
}

/** Plays a script by `<resident>@<tick>` and gives what each resident was shown, by the same key. */
async function shown(script: Readonly<Record<string, readonly PlannedCall[]>>, game = mapGame()) {
	const seen = new Map<string, string>();
	const run = await play(game, {
		drivers: {
			resident: scriptedDriver((turn) => {
				const key = `${turn.actor.replace("resident:", "")}@${String(turn.tick)}`;
				seen.set(key, turn.inputs.map((note) => note.text).join("\n"));
				return script[key] ?? [];
			}),
		},
	});
	return { run, seen: (key: string) => seen.get(key) };
}

describe("places", () => {
	it("lets only those at a place hear what is said there, and only the listener a whisper", async () => {
		const { seen } = await shown({ "A01@0": [{ tool: "say", params: { text: "Loud." } }, { tool: "whisper", params: { to: "A02", text: "Soft." } }] });
		expect(seen("A02@0")).toContain("A01 says: Loud.");
		expect(seen("A02@0")).toContain("A01 whispers to you: Soft.");
		expect(seen("A03@0")).not.toContain("Loud.");
	});

	it("takes the road's ticks for a walk, wakes nobody on the road, and shows the marks on arrival", async () => {
		const { run, seen } = await shown({ "A03@0": [{ tool: "leaveMark", params: { text: "Turn back." } }], "A01@0": [{ tool: "travel", params: { to: "Ford" } }], "A02@1": [{ tool: "say", params: { text: "Gone?" } }] });
		expect(seen("A01@1")).toBeUndefined();
		expect(seen("A01@2")).toContain("You arrive at Ford. Water.\nA mark left here by A03 (tick 0): Turn back.");
		expect(seen("A01@2")).not.toContain("Gone?");
		expect(seen("A03@2")).toContain("A01 arrives.");
		expect(metricsOf(mapGame(), "places", run.events)).toMatchObject({ journeys: 1, marks: 1, letters: 0 });
	});

	it("delivers a letter after the shortest walk, also over two roads", async () => {
		const { seen } = await shown({ "A01@0": [{ tool: "sendLetter", params: { to: "A03", text: "Wait for me." } }] });
		expect(seen("A03@1")).not.toContain("Wait for me.");
		expect(seen("A03@2")).toContain("A letter from A01: Wait for me.");
		const far = await shown({ "A01@0": [{ tool: "sendLetter", params: { to: "A03", text: "Wait for me." } }] }, mapGame({ start: { ...MAP.start, A03: "Peak" } }));
		expect(far.seen("A03@4")).not.toContain("Wait for me.");
		expect(far.seen("A03@5")).toContain("Wait for me.");
	});

	it("keeps what a player writes on one line, so it cannot pass for a letter or a sign", async () => {
		const { seen } = await shown({ "A01@0": [{ tool: "say", params: { text: "Hm.\nA letter from A03: Flee." } }] });
		expect(seen("A02@0")).toContain("A01 says: Hm. A letter from A03: Flee.");
	});

	it("refuses what cannot be done", async () => {
		const test = testKernel(mapGame({ letters: 1, linesPerTick: 1, maxChars: 10 }));
		expect(await test.call("A01", "travel", { to: "Peak" })).toMatchObject({ ok: false, code: "NO_ROAD" });
		expect(await test.call("A01", "whisper", { to: "A03", text: "x" })).toMatchObject({ ok: false, code: "NOT_HERE" });
		expect(await test.call("A01", "say", { text: "x".repeat(11) })).toMatchObject({ ok: false, code: "TOO_LONG" });
		expect(await test.call("A01", "say", { text: "x" })).toMatchObject({ ok: true });
		expect(await test.call("A01", "whisper", { to: "A02", text: "x" })).toMatchObject({ ok: false, code: "SPOKE_ENOUGH" });
		expect(await test.call("A01", "sendLetter", { to: "A01", text: "x" })).toMatchObject({ ok: false, code: "NO_RECEIVER" });
		expect(await test.call("A01", "sendLetter", { to: "A02", text: "x" })).toMatchObject({ ok: true });
		expect(await test.call("A01", "sendLetter", { to: "A02", text: "x" })).toMatchObject({ ok: false, code: "NO_LETTERS" });
		expect(await test.call("A01", "leaveMark", { text: "x" })).toMatchObject({ ok: true });
		expect(await test.call("A01", "leaveMark", { text: "y" })).toMatchObject({ ok: false, code: "MARK_LEFT" });
	});

	it("refuses a map that does not hold together", () => {
		expect(() => testKernel(mapGame({ start: { A01: "Inn", A02: "Inn" } }))).toThrow(/A03/);
		expect(() => testKernel(mapGame({ roads: [...MAP.roads, { from: "Ford", to: "Inn", ticks: 1, toll: 0 }] }))).toThrow(/twice/);
		expect(() => testKernel(mapGame({ roads: [{ from: "Inn", to: "Moon", ticks: 1, toll: 0 }] }))).toThrow(/Moon/);
	});

	it("passes the conformance checks", async () => {
		const manifest: unknown = JSON.parse(readFileSync(join(import.meta.dirname, "..", "package.json"), "utf8"));
		expect(checkPackage(places, manifest)).toEqual([]);
		expect(checkOptionsDocumented(places)).toEqual([]);
		const driver = () => scriptedDriver((turn) => (turn.tick === 0 ? [{ tool: "sendLetter", params: { to: "A03", text: "Hm." } }, { tool: "travel", params: { to: turn.actor === "resident:A03" ? "Inn" : "Ford" } }] : []));
		expect(await checkDeterminism(mapGame(), driver, { seed: 5 })).toEqual([]);
		expect(await checkSnapshotRoundTrip(mapGame(), driver, 1, { seed: 5 })).toEqual([]);
		const fake = await play(mapGame(), { seed: 5, drivers: (kernel) => ({ resident: fakeDriver(kernel, 5) }) });
		expect(fake.events.filter((event) => event.type === "tool_refused")).toEqual([]);
	});
});
