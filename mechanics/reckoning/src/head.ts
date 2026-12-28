// SPDX-License-Identifier: LicenseRef-SUL-1.0
/** The head of `reckoning`: options, state, events, metrics and tools. */
import { SwtError } from "@swarmtales/contracts";
import { PlacesService } from "@swarmtales/mechanic-places/contract";
import { QuestsService } from "@swarmtales/mechanic-quests/contract";
import { defineEvents, defineHead, defineMetric, optionMismatch, type CtxOf, type ViewOf } from "@swarmtales/sdk";
import { Type } from "typebox";

const resident = Type.String({ description: "A resident id." });
const fate = Type.String({ description: "A fate id." });
const offerId = Type.String({ description: "The offer, for example O1." });
const closed = (description: string) => ({ additionalProperties: false, description }) as const;

/**
 * How the stone ends: whole with enough pieces, bound when a sacrifice stands in for one, else broken.
 *
 * @public
 */
export const Stone = Type.Union([Type.Literal("healed"), Type.Literal("bound"), Type.Literal("broken")], { description: "How the stone ends." });

/**
 * What an ending holds.
 *
 * @public
 */
export const Ending = Type.Object(
	{
		stone: Stone,
		pieces: Type.Array(Type.String(), { description: "The pieces that were laid." }),
		bound: Type.String({ description: "Who bound itself to the stone, or empty." }),
		fate: Type.String({ description: "The fate that won, or empty when no offer had more voices than every other." }),
		terms: Type.String({ description: "The terms of the offer that won, or empty." }),
		voices: Type.Record(Type.String(), Type.Integer(), { description: "Offer to the voices pledged to it." }),
		text: Type.String({ description: "The ending in words." }),
	},
	closed("The end of the finale."),
);

/**
 * What happens in the finale.
 *
 * @public
 */
export const ReckoningEvents = defineEvents("reckoning", {
	opened: Type.Object({ place: Type.String({ description: "Where." }), closes: Type.Integer({ description: "The last tick of the finale." }) }, closed("The finale opens.")),
	piece_laid: Type.Object({ resident, piece: Type.String({ description: "The piece." }) }, closed("A resident laid a piece.")),
	offer_made: Type.Object({ offer: offerId, resident, fate, terms: Type.String({ description: "The terms." }) }, closed("A resident put an offer on the table.")),
	pledged: Type.Object({ offer: offerId, resident, voices: Type.Integer({ description: "The voices it carries." }) }, closed("A resident gave its voice to an offer.")),
	sacrificed: Type.Object({ resident, words: Type.String({ description: "Its last words as a free person." }) }, closed("A resident bound itself to the stone.")),
	ended: Ending,
});

const options = Type.Object({
	place: Type.String({ minLength: 1, description: "Where the finale is." }),
	opens: Type.Integer({ minimum: 1, description: "The tick from which offers and pledges are taken." }),
	closes: Type.Integer({ minimum: 1, description: "The last tick; the finale ends there whoever came." }),
	calls: Type.Array(Type.Integer({ minimum: 0 }), { default: [], description: "The ticks at which everyone, wherever it is, is told when the finale opens and closes." }),
	pieces: Type.Array(Type.String(), { minItems: 1, description: "The items that are pieces." }),
	healedAt: Type.Integer({ minimum: 1, description: "The pieces that heal the stone." }),
	boundAt: Type.Integer({ minimum: 0, description: "The pieces that heal it only with a sacrifice; fewer break it." }),
	fates: Type.Array(Type.Object({ id: Type.String({ minLength: 1, description: "The fate id." }), text: Type.String({ description: "What it means, read in the ending." }) }, { description: "One fate." }), { minItems: 1, description: "Who shall have the stone." }),
	endings: Type.Object({ healed: Type.String({ description: "The ending of a healed stone." }), bound: Type.String({ description: "The ending of a bound stone." }), broken: Type.String({ description: "The ending of a broken stone." }), nobody: Type.String({ description: "The sentence when no offer won." }) }, { description: "The words of the endings." }),
});

const State = Type.Object({
	open: Type.Boolean({ description: "Whether offers and pledges are taken." }),
	laid: Type.Array(Type.String(), { description: "The pieces laid." }),
	offers: Type.Array(Type.Object({ id: Type.String(), by: Type.String(), fate: Type.String(), terms: Type.String() }), { description: "The offers, oldest first." }),
	pledges: Type.Record(Type.String(), Type.String(), { description: "Resident to the offer it pledged to." }),
	bound: Type.String({ description: "Who bound itself, or empty." }),
	ending: Type.Union([Ending, Type.Null()], { description: "The ending, once there is one." }),
});

const { events } = ReckoningEvents;

/**
 * The head of the finale: everything that can be read without running a handler.
 *
 * @public
 */
export const reckoningHead = defineHead({
	id: "reckoning",
	package: "@swarmtales/mechanic-reckoning",
	summary: "A finale at one place that always ends at its tick: pieces, offers, weighted pledges and a sacrifice for one missing piece.",
	requires: [PlacesService, QuestsService],
	options,
	state: State,
	start: ({ options: chosen }) => {
		const wrong = chosen.closes < chosen.opens ? "closes" : chosen.boundAt > chosen.healedAt || chosen.healedAt > chosen.pieces.length ? "healedAt" : undefined;
		if (wrong !== undefined) throw new SwtError(optionMismatch({ owner: "reckoning", package: "@swarmtales/mechanic-reckoning", path: `options.${wrong}`, message: "must fit: opens <= closes, boundAt <= healedAt <= the number of pieces" }));
		return { open: false, laid: [], offers: [], pledges: {}, bound: "", ending: null };
	},
	events,
	metrics: [
		defineMetric(events, { id: "pieces", title: "Pieces in the stone", reads: ["ended"], compute: (all) => all[0]?.payload.pieces.length }),
		defineMetric(events, { id: "offers", title: "Offers on the table", reads: ["offer_made"], compute: (all) => all.length }),
		defineMetric(events, { id: "voices", title: "Voices cast at the end", reads: ["ended"], compute: (all) => (all[0] === undefined ? undefined : Object.values(all[0].payload.voices).reduce((sum, n) => sum + n, 0)) }),
	],
	prompts: { "reckoning/tools/layPiece": [], "reckoning/tools/makeOffer": [], "reckoning/tools/pledge": [], "reckoning/tools/bindSelf": [] },
	tools: {
		layPiece: { description: "reckoning/tools/layPiece", params: Type.Object({ piece: Type.String({ description: "The piece you carry." }) }, { description: "The piece." }), for: ["resident"] },
		makeOffer: { description: "reckoning/tools/makeOffer", params: Type.Object({ fate: Type.String({ description: "One of the fates you were told." }), terms: Type.String({ minLength: 1, maxLength: 400, description: "What you promise and what you ask." }) }, { description: "The offer." }), for: ["resident"] },
		pledge: { description: "reckoning/tools/pledge", params: Type.Object({ offer: offerId }, { description: "The offer." }), for: ["resident"] },
		bindSelf: { description: "reckoning/tools/bindSelf", params: Type.Object({ words: Type.String({ minLength: 1, maxLength: 400, description: "Your last words as a free person." }) }, { description: "The words." }), for: ["resident"] },
	},
});

/**
 * The context of the hooks and tools of the finale.
 *
 * @public
 */
export type ReckoningCtx = CtxOf<typeof reckoningHead>;

/**
 * The read-only view of the facts and the run limit of the finale.
 *
 * @public
 */
export type ReckoningView = ViewOf<typeof reckoningHead>;
