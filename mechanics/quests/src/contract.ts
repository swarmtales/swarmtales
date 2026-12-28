// SPDX-License-Identifier: LicenseRef-SUL-1.0
/**
 * The contract of `quests`: its events and its service, the only file another mechanic imports.
 *
 * @packageDocumentation
 */
import { defineEvents, defineService } from "@swarmtales/sdk";
import { Type } from "typebox";

const resident = Type.String({ description: "A resident id." });
const place = Type.String({ description: "A place id." });
const item = Type.String({ description: "An item id." });
const site = Type.String({ description: "A site id." });
const quest = Type.String({ description: "A quest id." });
const closed = (description: string) => ({ additionalProperties: false, description }) as const;
const Held = Type.Object({ resident, item }, closed("A resident and an item."));

/**
 * What happens to sites, items and quests.
 *
 * @public
 */
export const QuestsEvents = defineEvents("quests", {
	site_worked: Type.Object({ resident, site, place, done: Type.Integer({ description: "The work done so far." }), effort: Type.Integer({ description: "The work it takes." }) }, closed("A resident worked at a site.")),
	site_finished: Type.Object({ resident, site, place, item, key: Type.Boolean({ description: "Whether a key opened it at once." }) }, closed("A site gave up what it held.")),
	item_given: Type.Object({ from: resident, to: resident, item, place }, closed("An item changed hands.")),
	item_granted: Type.Object({ resident, item }, closed("A resident got an item from no other resident.")),
	toll_paid: Type.Object({ resident, item, count: Type.Integer({ description: "How many." }) }, closed("A road took its cost.")),
	item_shown: Type.Object({ resident, item, place }, closed("A resident brought an item forward.")),
	quest_done: Type.Object({ quest, resident, voices: Type.Integer({ description: "The voices it pays." }) }, closed("A quest is done.")),
	quest_lost: Type.Object({ quest, resident }, closed("Somebody else brought forward what a quest asked for.")),
});

/**
 * What another mechanic asks about items and voices, and how it takes or gives an item.
 *
 * @public
 */
export const QuestsService = defineService({
	name: "quests",
	summary: "Who carries what, the voices earned by side quests, and taking or granting one item.",
	methods: {
		holds: { kind: "query", summary: "Whether the resident carries the item.", input: Held, output: Type.Boolean({ description: "True when it carries at least one." }) },
		voices: { kind: "query", summary: "The voices the resident has earned beyond its own.", input: Type.Object({ resident }, closed("The resident.")), output: Type.Integer({ minimum: 0, description: "The voices." }) },
		take: { kind: "command", summary: "Takes one of the item from the resident; false when it carries none.", input: Held, output: Type.Boolean({ description: "Whether it was taken." }) },
		grant: { kind: "command", summary: "Gives the resident one of the item; false for an unknown resident or item.", input: Held, output: Type.Boolean({ description: "Whether it was given." }) },
	},
});
