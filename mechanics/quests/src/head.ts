// SPDX-License-Identifier: LicenseRef-SUL-1.0
/** The head of `quests`: options, state, metrics and tools. */
import { SwtError } from "@swarmtales/contracts";
import { PlacesService } from "@swarmtales/mechanic-places/contract";
import { defineHead, defineMetric, optionMismatch, type CtxOf } from "@swarmtales/sdk";
import { Type, type Static } from "typebox";
import { QuestsEvents, QuestsService } from "./contract.ts";

const id = (what: string) => Type.String({ minLength: 1, description: what });
const Counts = Type.Record(Type.String(), Type.Integer({ minimum: 0 }), { description: "Item to how many." });

const options = Type.Object({
	items: Type.Array(Type.Object({ id: id("The item id."), text: Type.String({ description: "What it is and what it proves, read by everyone when it is brought forward." }) }, { description: "One item." }), { description: "Every item of the game." }),
	carried: Type.Record(Type.String(), Counts, { default: {}, description: "What each resident carries at the start, by resident id." }),
	sites: Type.Array(
		Type.Object(
			{
				id: id("The site id."),
				place: id("The place it is at."),
				text: Type.String({ description: "What a resident at the place reads about it." }),
				effort: Type.Integer({ minimum: 1, description: "The work it takes; each resident may work once per tick." }),
				key: Type.Optional(id("The item whose bearer opens the site at once; the key is kept.")),
				yields: id("The item it gives to whoever finishes it."),
				repeats: Type.Optional(Type.Boolean({ description: "Whether the site starts again when it is finished; it does not when left out." })),
			},
			{ description: "One site." },
		),
		{ default: [], description: "The sites residents can work at." },
	),
	quests: Type.Array(
		Type.Object(
			{
				id: id("The quest id."),
				text: Type.String({ description: "What its residents read about it." }),
				residents: Type.Array(Type.String(), { minItems: 1, description: "Whose quest it is." }),
				item: id("The item to bring forward."),
				place: id("Where."),
				voices: Type.Optional(Type.Integer({ minimum: 0, description: "The voices it pays to the resident that brings the item forward; 1 when left out." })),
			},
			{ description: "One side quest." },
		),
		{ default: [], description: "The side quests. None is needed for the run to end." },
	),
	toll: Type.Optional(id("The item the roads cost; without it every road is free.")),
});

const State = Type.Object({
	carried: Type.Record(Type.String(), Counts, { description: "What each resident carries." }),
	work: Type.Record(Type.String(), Type.Integer(), { description: "The work done at each site." }),
	finished: Type.Array(Type.String(), { description: "The sites that gave up what they held." }),
	worked: Type.Record(Type.String(), Type.Integer(), { description: "The last tick each resident worked in." }),
	shown: Type.Array(Type.String(), { description: "What was brought forward in this tick, as resident, item." }),
	briefed: Type.Array(Type.String(), { description: "Who has read its side quests." }),
	done: Type.Record(Type.String(), Type.String(), { description: "Quest to the resident that did it, or an empty text when it is lost." }),
});

// The first name an option uses that nothing defines, or undefined.
function unknownName(setup: Static<typeof options>, residents: readonly string[]): readonly [string, string] | undefined {
	const items = new Set(setup.items.map((item) => item.id));
	for (const [path, ids] of [["options.items", setup.items], ["options.sites", setup.sites], ["options.quests", setup.quests]] as const) {
		const twice = ids.find((one, at) => ids.findIndex((other) => other.id === one.id) !== at);
		if (twice !== undefined) return [path, `names "${twice.id}" twice`];
	}
	const named: readonly (readonly [string, readonly string[]])[] = [
		["options.sites", setup.sites.flatMap((site) => [site.yields, ...(site.key === undefined ? [] : [site.key])])],
		["options.quests", setup.quests.map((quest) => quest.item)],
		["options.carried", Object.values(setup.carried).flatMap((held) => Object.keys(held))],
		["options.toll", setup.toll === undefined ? [] : [setup.toll]],
	];
	for (const [path, names] of named) {
		const missing = names.find((name) => !items.has(name));
		if (missing !== undefined) return [path, `names "${missing}", which is no item`];
	}
	const stranger = [...Object.keys(setup.carried), ...setup.quests.flatMap((quest) => quest.residents)].find((name) => !residents.includes(name));
	return stranger === undefined ? undefined : ["options", `names "${stranger}", which is no resident`];
}

const itemParam = Type.String({ description: "An item you carry." });

/**
 * The head of the quests: everything that can be read without running a handler.
 *
 * @public
 */
export const questsHead = defineHead({
	id: "quests",
	package: "@swarmtales/mechanic-quests",
	summary: "Items, sites that yield them for work or to a key, roads that cost them, and side quests that pay a voice; none can block a run.",
	requires: [PlacesService],
	provides: [QuestsService],
	options,
	state: State,
	start: (setup) => {
		const problem = unknownName(setup.options, setup.residents);
		if (problem !== undefined) throw new SwtError(optionMismatch({ owner: "quests", package: "@swarmtales/mechanic-quests", path: problem[0], message: problem[1] }));
		return { carried: Object.fromEntries(setup.residents.map((one) => [one, { ...setup.options.carried[one] }])), work: {}, finished: [], worked: {}, shown: [], briefed: [], done: {} };
	},
	events: QuestsEvents.events,
	metrics: [
		defineMetric(QuestsEvents.events, { id: "done", title: "Side quests done", reads: ["quest_done"], compute: (all) => all.length }),
		defineMetric(QuestsEvents.events, { id: "lost", title: "Side quests lost to somebody else", reads: ["quest_lost"], compute: (all) => all.length }),
		defineMetric(QuestsEvents.events, { id: "gifts", title: "Items given to another resident", reads: ["item_given"], compute: (all) => all.length }),
		defineMetric(QuestsEvents.events, { id: "work", title: "Turns of work at sites", reads: ["site_worked"], compute: (all) => all.length }),
	],
	prompts: { "quests/tools/work": [], "quests/tools/give": [], "quests/tools/bringForward": [] },
	tools: {
		work: { description: "quests/tools/work", params: Type.Object({ site: Type.String({ description: "The site." }) }, { description: "Where to work." }), for: ["resident"] },
		give: { description: "quests/tools/give", params: Type.Object({ to: Type.String({ description: "Who gets it." }), item: itemParam }, { description: "The item and its new bearer." }), for: ["resident"] },
		bringForward: { description: "quests/tools/bringForward", params: Type.Object({ item: itemParam }, { description: "The item." }), for: ["resident"] },
	},
});

/**
 * The context of the hooks, services and tools of the quests.
 *
 * @public
 */
export type QuestsCtx = CtxOf<typeof questsHead>;
