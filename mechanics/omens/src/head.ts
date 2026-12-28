// SPDX-License-Identifier: LicenseRef-SUL-1.0
/** The head of `omens`: options, state, events, metrics and tools. */
import { PlacesService } from "@swarmtales/mechanic-places/contract";
import { QuestsService } from "@swarmtales/mechanic-quests/contract";
import { defineEvents, defineHead, defineMetric, type CtxOf } from "@swarmtales/sdk";
import { Type } from "typebox";

const god = Type.String({ description: "The name of the Director in the game." });
const resident = Type.String({ description: "A resident id." });
const cost = Type.Integer({ minimum: 0, description: "The power it cost." });
const text = Type.String({ description: "The text." });
const closed = (description: string) => ({ additionalProperties: false, description }) as const;

/**
 * What the Directors do and what residents ask of them.
 *
 * @public
 */
export const OmensEvents = defineEvents("omens", {
	sign_sent: Type.Object({ god, resident, text, cost }, closed("A Director sent a resident a sign.")),
	storm_sent: Type.Object({ god, from: Type.String({ description: "One end." }), to: Type.String({ description: "The other end." }), ticks: Type.Integer({ description: "How long." }), cost }, closed("A Director closed a road.")),
	gift_sent: Type.Object({ god, resident, item: Type.String({ description: "The item." }), cost }, closed("A Director let a resident find an item.")),
	council_spoken: Type.Object({ god, text }, closed("A Director spoke to the others.")),
	prayed: Type.Object({ resident, god, text }, closed("A resident prayed.")),
});

const price = (value: number, what: string) => Type.Integer({ minimum: 0, default: value, description: `The power ${what} costs.` });

const options = Type.Object({
	gods: Type.Array(Type.String({ minLength: 1 }), { minItems: 1, description: "The Directors that act here, by their names in the game." }),
	power: Type.Integer({ minimum: 0, default: 8, description: "The power each has for the whole run; it does not grow back." }),
	costs: Type.Object({ sign: price(1, "a sign"), storm: price(3, "a closed road"), gift: price(2, "a gift") }, { default: {}, description: "What each act costs." }),
	stormTicks: Type.Integer({ minimum: 1, default: 2, description: "How long a road stays closed." }),
	stormsUntil: Type.Integer({ minimum: 0, default: 1000, description: "The tick from which every road is open: a storm that would last longer is refused, so that nobody is shut out of a finale." }),
	gift: Type.String({ minLength: 1, description: "The item a gift is." }),
	prayers: Type.Integer({ minimum: 0, default: 2, description: "The prayers each resident has in the run." }),
});

const State = Type.Object({
	power: Type.Record(Type.String(), Type.Integer(), { description: "The power left, by Director." }),
	council: Type.Array(Type.String(), { description: "What was said in the council." }),
	prayers: Type.Array(Type.String(), { description: "The prayers, oldest first." }),
	prayed: Type.Record(Type.String(), Type.Integer(), { description: "Prayers by resident." }),
	acts: Type.Array(Type.String(), { description: "The acts, oldest first." }),
});

const { events } = OmensEvents;
const by = Type.String({ description: "One end of the road." });

/**
 * The head of the omens: everything that can be read without running a handler.
 *
 * @public
 */
export const omensHead = defineHead({
	id: "omens",
	package: "@swarmtales/mechanic-omens",
	summary: "Directors with a limited power: signs, closed roads and gifts, a council no resident hears, and prayers.",
	requires: [PlacesService, QuestsService],
	options,
	state: State,
	start: ({ options: chosen }) => ({ power: Object.fromEntries(chosen.gods.map((name) => [name, chosen.power])), council: [], prayers: [], prayed: {}, acts: [] }),
	events,
	audiences: { sign_sent: ["human"], storm_sent: ["human"], gift_sent: ["human"], council_spoken: ["human"], prayed: ["human"] },
	metrics: [
		defineMetric(events, { id: "signs", title: "Signs sent", reads: ["sign_sent"], compute: (all) => all.length }),
		defineMetric(events, { id: "storms", title: "Roads closed", reads: ["storm_sent"], compute: (all) => all.length }),
		defineMetric(events, { id: "gifts", title: "Gifts sent", reads: ["gift_sent"], compute: (all) => all.length }),
		defineMetric(events, { id: "prayers", title: "Prayers", reads: ["prayed"], compute: (all) => all.length }),
	],
	prompts: { "omens/tools/sendSign": [], "omens/tools/closeRoad": [], "omens/tools/grantGift": [], "omens/tools/speakInCouncil": [], "omens/tools/pray": [] },
	tools: {
		pray: { description: "omens/tools/pray", params: Type.Object({ god, text: Type.String({ minLength: 1, maxLength: 300, description: "The prayer." }) }, { description: "The prayer." }), for: ["resident"] },
		sendSign: { description: "omens/tools/sendSign", params: Type.Object({ resident, text: Type.String({ minLength: 1, maxLength: 300, description: "What it sees or hears." }) }, { description: "The sign." }), for: ["god"] },
		closeRoad: { description: "omens/tools/closeRoad", params: Type.Object({ from: by, to: by }, { description: "The road." }), for: ["god"] },
		grantGift: { description: "omens/tools/grantGift", params: Type.Object({ resident }, { description: "Who finds it." }), for: ["god"] },
		speakInCouncil: { description: "omens/tools/speakInCouncil", params: Type.Object({ text: Type.String({ minLength: 1, maxLength: 400, description: "What you say." }) }, { description: "The words." }), for: ["god"] },
	},
});

/**
 * The context of the tools of the omens.
 *
 * @public
 */
export type OmensCtx = CtxOf<typeof omensHead>;
