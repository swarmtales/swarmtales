// SPDX-License-Identifier: LicenseRef-SUL-1.0
/**
 * The contract of `places`: its events and its service, the only file another mechanic imports.
 *
 * @packageDocumentation
 */
import { defineEvents, defineService } from "@swarmtales/sdk";
import { Type } from "typebox";

const resident = Type.String({ description: "A resident id." });
const place = Type.String({ description: "A place id." });
const text = Type.String({ description: "The text." });
const closed = (description: string) => ({ additionalProperties: false, description }) as const;

/**
 * What happens on the map.
 *
 * @public
 */
export const PlacesEvents = defineEvents("places", {
	departed: Type.Object({ resident, from: place, to: place, arrives: Type.Integer({ description: "The tick of the arrival." }), toll: Type.Integer({ description: "What the road costs." }) }, closed("A resident set out on a road.")),
	arrived: Type.Object({ resident, place }, closed("A resident arrived at a place.")),
	said: Type.Object({ from: resident, place, text, heard: Type.Array(resident, { description: "Who stood there." }) }, closed("A resident spoke aloud at a place.")),
	whispered: Type.Object({ from: resident, to: resident, place, text }, closed("A resident spoke to one other resident at a place.")),
	mark_left: Type.Object({ by: resident, place, text }, closed("A resident left a lasting mark at a place.")),
	letter_sent: Type.Object({ from: resident, to: resident, text, due: Type.Integer({ description: "The tick it arrives in." }) }, closed("A resident sent a letter.")),
	letter_arrived: Type.Object({ from: resident, to: resident, text }, closed("A letter arrived.")),
	road_closed: Type.Object({ from: place, to: place, until: Type.Integer({ description: "The first tick the road is open again." }) }, closed("A road is closed for a while.")),
});

/**
 * What another mechanic asks and does on the map.
 *
 * @public
 */
export const PlacesService = defineService({
	name: "places",
	summary: "Where the residents stand, the roads between the places, and a voice at a place or to one resident.",
	methods: {
		where: { kind: "query", summary: "The place the resident stands at; empty while it is on a road or when the id is unknown.", input: Type.Object({ resident }, closed("The resident.")), output: Type.String({ description: "The place id, or empty." }) },
		present: { kind: "query", summary: "The residents that stand at the place, in the game's order.", input: Type.Object({ place }, closed("The place.")), output: Type.Array(resident, { description: "The residents." }) },
		places: { kind: "query", summary: "The ids of all places.", input: Type.Object({}, closed("Nothing.")), output: Type.Array(place, { description: "The place ids." }) },
		toll: { kind: "query", summary: "What the road between two places costs; null when no road joins them.", input: Type.Object({ from: place, to: place }, closed("The two ends.")), output: Type.Union([Type.Integer({ description: "The cost." }), Type.Null({ description: "No road." })], { description: "The cost, or null." }) },
		announce: { kind: "command", summary: "Tells everyone who stands at the place, or everyone on the map when `place` is empty.", input: Type.Object({ place, text }, closed("Where and what.")), output: Type.Null({ description: "Nothing." }) },
		tell: { kind: "command", summary: "Tells one resident, wherever it is; it reads the line at its next activation.", input: Type.Object({ resident, text }, closed("Whom and what.")), output: Type.Null({ description: "Nothing." }) },
		close: { kind: "command", summary: "Closes a road for some ticks; false when no road joins the places or the road is closed already.", input: Type.Object({ from: place, to: place, ticks: Type.Integer({ minimum: 1, description: "How long." }) }, closed("The road.")), output: Type.Boolean({ description: "Whether the road is closed now by this call." }) },
	},
});
