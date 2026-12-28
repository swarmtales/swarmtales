// SPDX-License-Identifier: LicenseRef-SUL-1.0
/** The standing checks of Shardlands, in process: fake runs with acting gods replay equal and resume from their boundaries. */
import { checkReplay, checkResumeEveryBoundary, fakeDriver, type StandingDrivers } from "@swarmtales/testkit";
import { describe, expect, it } from "vitest";
import { shardlandsGame } from "../game.ts";

const game = shardlandsGame({ opens: 16, gods: true, godDirection: 5 });
const fake = (seed: number): StandingDrivers => (kernel) => ({ resident: fakeDriver(kernel, seed), director: fakeDriver(kernel, seed) });

describe("Shardlands: the standing checks", () => {
	it.each([7, 11])("fake, seed %i: the log replays equal", async (seed) => {
		expect(await checkReplay(game, fake(seed), { seed })).toEqual([]);
	});

	it.each([7, 11])("fake, seed %i: resumed from its boundaries, the log is the straight log", async (seed) => {
		expect(await checkResumeEveryBoundary(game, fake(seed), { seed })).toEqual([]);
	});
});
