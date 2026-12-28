// SPDX-License-Identifier: LicenseRef-SUL-1.0
/** The finale: every count of pieces has an ending, latecomers have a voice, nobody can hold it up (offline). */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { places } from "@swarmtales/mechanic-places";
import { quests } from "@swarmtales/mechanic-quests";
import { defineGame, type Game } from "@swarmtales/sdk";
import { checkDeterminism, checkOptionsDocumented, checkPackage, checkSnapshotRoundTrip, idleDriver, metricsOf, play, scriptedDriver, testKernel, type PlannedCall } from "@swarmtales/testkit";
import { describe, expect, it } from "vitest";
import { reckoning } from "../src/index.ts";

const OPTIONS = {
	place: "Gate",
	opens: 1,
	closes: 4,
	calls: [0],
	pieces: ["red", "blue"],
	healedAt: 2,
	boundAt: 1,
	fates: [{ id: "north", text: "The north has it." }, { id: "south", text: "The south has it." }],
	endings: { healed: "Whole.", bound: "Whole around {bound}.", broken: "Broken.", nobody: "Nobody has it." },
};

function finale(options: Partial<Parameters<typeof reckoning>[0]> = {}): Game {
	return defineGame({
		id: "reckoning-test",
		seed: 5,
		residents: ["A01", "A02", "A03"],
		mechanics: [
			places({ places: [{ id: "Gate", text: "Black." }, { id: "Inn", text: "Smoke." }], roads: [{ from: "Inn", to: "Gate", ticks: 3, toll: 0 }], start: { A01: "Gate", A02: "Gate", A03: "Inn" } }),
			quests({ items: ["red", "blue", "proof"].map((id) => ({ id, text: id })), carried: { A01: { red: 1 }, A02: { blue: 1, proof: 1 } }, quests: [{ id: "proof", text: "Show it.", residents: ["A02"], item: "proof", place: "Gate", voices: 2 }] }),
			reckoning({ ...OPTIONS, ...options }),
		],
		scheduler: { id: "turns", options: { order: "roster" } },
		end: { ticks: 9 },
	});
}

const call = (tool: string, params: Readonly<Record<string, string>>): PlannedCall => ({ tool, params });
const LAY = { red: call("layPiece", { piece: "red" }), blue: call("layPiece", { piece: "blue" }) };
const offer = (fate: string): PlannedCall => call("makeOffer", { fate, terms: `For the ${fate}.` });
const pledge = (id: string): PlannedCall => call("pledge", { offer: id });
const script = (plan: Readonly<Record<string, readonly PlannedCall[]>>) => scriptedDriver((turn) => plan[`${turn.actor.replace("resident:", "")}@${String(turn.tick)}`] ?? []);
async function ending(plan: Readonly<Record<string, readonly PlannedCall[]>>) {
	const run = await play(finale(), { drivers: { resident: script(plan) } });
	return { run, payload: run.events.find((event) => event.type === "ended")?.payload };
}

describe("the reckoning", () => {
	it("breaks the stone and still ends at its tick when nobody does anything", async () => {
		const run = await play(finale(), { drivers: { resident: idleDriver } });
		expect(run.end).toMatchObject({ reason: "limit", limit: "reckoning.finale" });
		expect(run.kernel.fact("reckoning.result")).toBe("broken, no fate agreed. Broken.");
	});

	it("heals with both pieces, and weighs a voice by the side quest", async () => {
		const { payload, run } = await ending({ "A01@1": [LAY.red, offer("north")], "A02@1": [LAY.blue, call("bringForward", { item: "proof" }), offer("south")] });
		expect(payload).toMatchObject({ stone: "healed", fate: "south", voices: { O1: 1, O2: 3 }, text: "Whole. The south has it." });
		expect(metricsOf(finale(), "reckoning", run.events)).toEqual({ pieces: 2, offers: 2, voices: 4 });
	});

	it("needs a sacrifice for one missing piece", async () => {
		expect((await ending({ "A01@1": [LAY.red] })).payload).toMatchObject({ stone: "broken" });
		expect((await ending({ "A01@1": [LAY.red], "A02@2": [call("bindSelf", { words: "Go." })] })).payload).toMatchObject({ stone: "bound", bound: "A02", text: "Whole around A02. Nobody has it." });
		expect((await ending({ "A02@2": [call("bindSelf", { words: "Go." })] })).payload).toMatchObject({ stone: "broken", bound: "A02" });
	});

	it("keeps whoever is bound at the stone, and takes a pledge once", async () => {
		const { run } = await ending({ "A01@1": [offer("north"), pledge("O1")], "A02@2": [call("bindSelf", { words: "Go." }), call("travel", { to: "Inn" })] });
		expect(run.events.filter((event) => event.type === "tool_refused").map((event) => event.payload)).toMatchObject([{ code: "PLEDGED_ALREADY" }, { code: "BOUND" }]);
	});

	it("lets a latecomer decide between offers that stand level", async () => {
		const level = { "A01@1": [offer("north")], "A02@1": [offer("south")] };
		expect((await ending(level)).payload).toMatchObject({ fate: "", voices: { O1: 1, O2: 1 } });
		const late = await ending({ ...level, "A03@0": [call("travel", { to: "Gate" })], "A03@3": [pledge("O2")] });
		expect(late.payload).toMatchObject({ fate: "south", voices: { O1: 1, O2: 2 } });
	});

	it("ends early only when the stone is whole and everyone has pledged to one offer", async () => {
		const { run } = await ending({ "A01@1": [LAY.red, offer("north")], "A02@1": [LAY.blue, pledge("O1")], "A03@0": [call("travel", { to: "Gate" })], "A03@3": [pledge("O1")] });
		expect(run.kernel.fact("reckoning.result")).toContain("healed, north");
		expect(run.events.find((event) => event.type === "ended")?.tick).toBe(3);
	});

	it("refuses what cannot be done", async () => {
		const test = testKernel(finale());
		expect(await test.call("A01", "makeOffer", { fate: "north", terms: "x" })).toMatchObject({ ok: false, code: "NOT_OPEN" });
		expect(await test.call("A03", "layPiece", { piece: "red" })).toMatchObject({ ok: false, code: "NOT_HERE" });
		expect(await test.call("A01", "layPiece", { piece: "blue" })).toMatchObject({ ok: false, code: "NO_PIECE" });
		expect(await test.call("A01", "layPiece", { piece: "red" })).toMatchObject({ ok: true });
		expect(await test.call("A01", "layPiece", { piece: "red" })).toMatchObject({ ok: false, code: "NO_PIECE" });
		expect(() => testKernel(finale({ healedAt: 3 }))).toThrow(/healedAt/);
		await expect(play(finale({ place: "Gaet" }), { drivers: { resident: idleDriver } })).rejects.toThrow(/Gaet/);
		await expect(play(finale({ closes: 9 }), { drivers: { resident: idleDriver } })).rejects.toThrow(/closes/);
	});

	it("passes the conformance checks", async () => {
		const manifest: unknown = JSON.parse(readFileSync(join(import.meta.dirname, "..", "package.json"), "utf8"));
		expect(checkPackage(reckoning, manifest)).toEqual([]);
		expect(checkOptionsDocumented(reckoning)).toEqual([]);
		const driver = () => script({ "A01@1": [LAY.red, offer("north")], "A02@2": [pledge("O1")] });
		expect(await checkDeterminism(finale(), driver, { seed: 5 })).toEqual([]);
		expect(await checkSnapshotRoundTrip(finale(), driver, 2, { seed: 5 })).toEqual([]);
	});
});
