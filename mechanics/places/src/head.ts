// SPDX-License-Identifier: LicenseRef-SUL-1.0
/** The head of `places`: options, state, metrics and tools. */
import { SwtError } from "@swarmtales/contracts";
import { defineHead, defineMetric, optionMismatch, type CtxOf } from "@swarmtales/sdk";
import { Type, type Static } from "typebox";
import { PlacesEvents, PlacesService } from "./contract.ts";

const id = Type.String({ minLength: 1, description: "A place id." });

const options = Type.Object({
	places: Type.Array(Type.Object({ id, text: Type.String({ description: "What someone who arrives sees." }) }, { description: "One place." }), { minItems: 1, description: "The places of the map." }),
	roads: Type.Array(
		Type.Object(
			{ from: id, to: id, ticks: Type.Integer({ minimum: 1, description: "The length of the walk." }), toll: Type.Integer({ minimum: 0, default: 0, description: "What the walk to `to` costs; a mechanic that listens to `departed` collects it." }), tollBack: Type.Optional(Type.Integer({ minimum: 0, description: "What the walk back to `from` costs; nothing when left out." })) },
			{ description: "One road; it is walked both ways." },
		),
		{ default: [], description: "The roads between the places." },
	),
	start: Type.Record(Type.String(), id, { description: "Where each resident starts, by resident id." }),
	letters: Type.Integer({ minimum: 0, default: 3, description: "The letters each resident may send in the run." }),
	linesPerTick: Type.Integer({ minimum: 1, default: 2, description: "How often a resident may speak in a tick, aloud and in whispers together." }),
	maxChars: Type.Integer({ minimum: 1, default: 600, description: "The longest line, mark or letter in characters." }),
});

const State = Type.Object({
	at: Type.Record(Type.String(), Type.String(), { description: "Resident to place; absent while on a road." }),
	walks: Type.Record(Type.String(), Type.Object({ to: Type.String(), arrives: Type.Integer() }), { description: "Resident to its walk." }),
	inbox: Type.Record(Type.String(), Type.Array(Type.String()), { description: "The lines each resident has not read." }),
	marks: Type.Array(Type.Object({ by: Type.String(), place: Type.String(), text: Type.String(), tick: Type.Integer() }), { description: "The marks, oldest first." }),
	letters: Type.Array(Type.Object({ from: Type.String(), to: Type.String(), text: Type.String(), due: Type.Integer() }), { description: "The letters on their way." }),
	sent: Type.Record(Type.String(), Type.Integer(), { description: "Letters sent by resident." }),
	spoke: Type.Record(Type.String(), Type.Integer(), { description: "Lines spoken in this tick by resident." }),
	briefed: Type.Array(Type.String(), { description: "Who has read the text of its first place." }),
	closed: Type.Array(Type.Object({ from: Type.String(), to: Type.String(), until: Type.Integer() }), { description: "The closed roads." }),
	talk: Type.Array(Type.String(), { description: "The last lines spoken aloud, for a fact." }),
});

// The first thing wrong with the map, or undefined.
function mapProblem(map: Static<typeof options>, residents: readonly string[]): readonly [string, string] | undefined {
	const known = new Set(map.places.map((place) => place.id));
	const road = map.roads.find((one) => !known.has(one.from) || !known.has(one.to) || one.from === one.to);
	if (road !== undefined) return ["options.roads", `joins "${road.from}" and "${road.to}", which are not two places of the map`];
	const twice = map.roads.find((one, at) => map.roads.slice(0, at).some((other) => [other.from, other.to].includes(one.from) && [other.from, other.to].includes(one.to)));
	if (twice !== undefined) return ["options.roads", `joins "${twice.from}" and "${twice.to}" twice`];
	const lost = residents.find((resident) => !known.has(map.start[resident] ?? ""));
	return lost === undefined ? undefined : ["options.start", `gives ${lost} no place of the map`];
}

/**
 * The head of the map: everything that can be read without running a handler.
 *
 * @public
 */
export const placesHead = defineHead({
	id: "places",
	package: "@swarmtales/mechanic-places",
	summary: "A map of places joined by roads: residents travel in ticks, hear who stands with them, leave marks and send letters that arrive late.",
	options,
	state: State,
	start: (setup) => {
		const problem = mapProblem(setup.options, setup.residents);
		if (problem !== undefined) throw new SwtError(optionMismatch({ owner: "places", package: "@swarmtales/mechanic-places", path: problem[0], message: problem[1] }));
		return { at: Object.fromEntries(setup.residents.map((one) => [one, setup.options.start[one] ?? ""])), walks: {}, inbox: {}, marks: [], letters: [], sent: {}, spoke: {}, briefed: [], closed: [], talk: [] };
	},
	events: PlacesEvents.events,
	audiences: { whispered: ["human"], letter_sent: ["human"], letter_arrived: ["human"] },
	provides: [PlacesService],
	metrics: [
		defineMetric(PlacesEvents.events, { id: "journeys", title: "Journeys", reads: ["departed"], compute: (all) => all.length }),
		defineMetric(PlacesEvents.events, { id: "letters", title: "Letters sent", reads: ["letter_sent"], compute: (all) => all.length }),
		defineMetric(PlacesEvents.events, { id: "marks", title: "Marks left", reads: ["mark_left"], compute: (all) => all.length }),
	],
	prompts: { "places/tools/travel": [], "places/tools/say": [], "places/tools/whisper": [], "places/tools/leaveMark": [], "places/tools/sendLetter": [] },
	tools: {
		travel: { description: "places/tools/travel", params: Type.Object({ to: Type.String({ description: "The place to walk to." }) }, { description: "The destination." }), for: ["resident"] },
		say: { description: "places/tools/say", params: Type.Object({ text: Type.String({ minLength: 1, description: "What you say." }) }, { description: "The words." }), for: ["resident"] },
		whisper: { description: "places/tools/whisper", params: Type.Object({ to: Type.String({ description: "Who hears it." }), text: Type.String({ minLength: 1, description: "What you say." }) }, { description: "The listener and the words." }), for: ["resident"] },
		leaveMark: { description: "places/tools/leaveMark", params: Type.Object({ text: Type.String({ minLength: 1, description: "What the mark says." }) }, { description: "The mark." }), for: ["resident"] },
		sendLetter: { description: "places/tools/sendLetter", params: Type.Object({ to: Type.String({ description: "Who gets it." }), text: Type.String({ minLength: 1, description: "What the letter says." }) }, { description: "The letter." }), for: ["resident"] },
	},
});

/**
 * The context of the map's hooks, services and tools.
 *
 * @public
 */
export type PlacesCtx = CtxOf<typeof placesHead>;
