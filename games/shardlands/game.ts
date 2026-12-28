// SPDX-License-Identifier: LicenseRef-SUL-1.0
/**
 * Shardlands, stage 1: the Wardens of Thornwatch and the Exiles of the Ember Quarry each hold what the other lacks,
 * and a broken lodestone must be set whole at the Mirror Gate. Two gods with opposed hidden aims meddle. The rules
 * are the mechanics `places`, `quests`, `reckoning` and `omens`; the world and its people are data in `src/`. The
 * decisions behind the design are in the README of this folder.
 */
import { omens } from "@swarmtales/mechanic-omens";
import { places } from "@swarmtales/mechanic-places";
import { quests } from "@swarmtales/mechanic-quests";
import { reckoning } from "@swarmtales/mechanic-reckoning";
import { defineGame, defineGameFamily } from "@swarmtales/sdk";
import { Type, type Static } from "typebox";
import { god, GODS } from "./src/gods.ts";
import { briefings } from "./src/people.ts";
import { CARRIED, COMPANIES, ENDINGS, FATES, ITEMS, PIECES, PLACES, QUESTS, ROADS, SITES, START } from "./src/world.ts";

/** The ticks between the opening of the finale and its last tick. */
const FINALE = 6;
/** The ticks before the opening at which everyone is called: enough to walk to the Gate from anywhere, by way of the other home. */
const CALLS = [6, 3] as const;

/**
 * The params of the family.
 *
 * @public
 */
export const ShardlandsParams = Type.Object(
	{
		opens: Type.Integer({ minimum: 8, maximum: 40, default: 16, description: "The tick the finale opens in; it is over six ticks later." }),
		gods: Type.Boolean({ default: true, description: "Whether the gods act; false is the control run." }),
		godDirection: Type.Integer({ minimum: 0, maximum: 10, default: 5, description: "The dial of both gods: 0 only watches, 10 spends everything on its aim." }),
	},
	{ description: "The variants of the Shardlands." },
);

const GOD_TOOLS = ["sendSign", "closeRoad", "grantGift", "speakInCouncil"] as const;
const GOD_NAMES = ["oran", "ves"] as const;

const mechanicsOf = (opens: number) =>
	[
		places({ places: [...PLACES], roads: [...ROADS], start: START }),
		quests({ items: [...ITEMS], carried: CARRIED, sites: [...SITES], quests: QUESTS.map((quest) => ({ ...quest, residents: [...quest.residents] })), toll: "provision" }),
		reckoning({ place: "MirrorGate", opens, closes: opens + FINALE, calls: CALLS.map((before) => opens - before), ...PIECES, pieces: [...PIECES.pieces], fates: [...FATES], endings: ENDINGS }),
		omens({ gods: [...GOD_NAMES], gift: "provision", stormsUntil: opens - CALLS[0] }),
	] as const;

/**
 * The game of one run.
 *
 * @param params - The variant.
 * @returns The game in its builder form.
 *
 * @public
 */
export function shardlandsGame({ opens, gods, godDirection }: Static<typeof ShardlandsParams>) {
	const closes = opens + FINALE;
	return defineGame({
		id: "shardlands",
		title: "Shardlands",
		seed: 7,
		residents: [...COMPANIES.wardens, ...COMPANIES.exiles],
		teams: { wardens: [...COMPANIES.wardens], exiles: [...COMPANIES.exiles] },
		mechanics: mechanicsOf(opens),
		directors: gods ? GOD_NAMES.map((name) => ({ use: god, as: name, options: { ...GODS[name], direction: godDirection }, model: { id: "anthropic/claude-haiku-5-5", thinking: "low" } as const })) : [],
		grants: {
			resident: ["travel", "say", "whisper", "leaveMark", "sendLetter", "work", "give", "bringForward", "layPiece", "makeOffer", "pledge", "bindSelf", ...(gods ? (["pray"] as const) : [])],
			...(gods ? { oran: GOD_TOOLS, ves: GOD_TOOLS } : {}),
		},
		scheduler: { id: "turns", options: { passes: 2, activation: "always", afterBlocks: ["director"], inputs: [{ source: "places" }, { source: "quests" }, { kind: "status", join: "\n" }] } },
		limits: { maxCallsPerTick: 10 },
		end: { ticks: closes + 1 },
		win: { fact: "reckoning.result" },
		briefing: briefings(opens, closes, gods),
		model: { id: "anthropic/claude-haiku-5-5", thinking: "low" },
	});
}

/**
 * The Shardlands as a game family; the defaults give stage 1 with both gods.
 *
 * @example
 * ```ts
 * const resolved = resolveGame({ game: shardlandsFamily, params: { gods: false }, schedulers: { turns }, prompts });
 * ```
 *
 * @public
 */
export const shardlandsFamily = defineGameFamily(ShardlandsParams, shardlandsGame);

export default shardlandsFamily;
