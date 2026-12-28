// SPDX-License-Identifier: LicenseRef-SUL-1.0
/** The flow of `quests`: working at a site, moving items, bringing one forward, and what a resident reads. */
import type { InputLine, Refusal } from "@swarmtales/contracts";
import { PlacesService } from "@swarmtales/mechanic-places/contract";
import { refuse } from "@swarmtales/sdk";
import type { QuestsCtx } from "./head.ts";

type Site = QuestsCtx["options"]["sites"][number];

/**
 * The place a resident stands at; empty on a road.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @returns The place a resident stands at; empty on a road.
 */
export const placeOf = (ctx: QuestsCtx, resident: string): string => ctx.call(PlacesService, "where", { resident });

/**
 * How many of an item a resident carries.
 *
 * @param state - The state of the mechanic.
 * @param resident - The resident id.
 * @param item - The item id.
 * @returns How many of an item a resident carries.
 */
export const count = (state: Readonly<QuestsCtx["state"]>, resident: string, item: string): number => {
	const held = state.carried[resident] ?? {};
	return Object.hasOwn(held, item) ? (held[item] ?? 0) : 0;
};

/**
 * The items a resident carries.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @returns The items a resident carries.
 */
export const heldBy = (ctx: QuestsCtx, resident: string): readonly string[] => ctx.options.items.map((item) => item.id).filter((item) => count(ctx.state, resident, item) > 0);

/**
 * Changes how many of an item a resident carries; the caller has checked that it carries enough.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @param item - The item id.
 * @param by - How many; negative takes them away.
 */
export function move(ctx: QuestsCtx, resident: string, item: string, by: number): void {
	ctx.state.carried[resident] = { ...ctx.state.carried[resident], [item]: count(ctx.state, resident, item) + by };
}

/**
 * The sites at a place that still hold something.
 *
 * @param ctx - The context of the mechanic.
 * @param place - The place id.
 * @returns The sites at a place that still hold something.
 */
export const openSites = (ctx: QuestsCtx, place: string): readonly Site[] => ctx.options.sites.filter((site) => site.place === place && !ctx.state.finished.includes(site.id));

/**
 * Why a resident cannot work at a site now, or undefined.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @param id - The site id.
 * @returns The refusal, or undefined when nothing stands against it.
 */
export function workProblem(ctx: QuestsCtx, resident: string, id: string): Refusal | undefined {
	const here = openSites(ctx, placeOf(ctx, resident));
	if (!here.some((site) => site.id === id)) return refuse("NO_SITE", `There is no such work here. Here you can work at: ${here.map((site) => site.id).join(", ") || "nothing"}.`);
	return ctx.state.worked[resident] === ctx.tick ? refuse("WORKED_ALREADY", "You have worked in this tick already.") : undefined;
}

/**
 * One turn of work: the site moves on, or gives up what it holds.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @param id - The site id.
 * @returns What the resident reads.
 */
export function work(ctx: QuestsCtx, resident: string, id: string): string {
	const site = ctx.options.sites.find((one) => one.id === id);
	if (site === undefined) return "Nothing happens.";
	const key = site.key !== undefined && count(ctx.state, resident, site.key) > 0;
	const done = key ? site.effort : Math.min(site.effort, (ctx.state.work[id] ?? 0) + 1);
	ctx.state.worked[resident] = ctx.tick;
	ctx.state.work[id] = done;
	ctx.emit("site_worked", { resident, site: id, place: site.place, done, effort: site.effort });
	if (done < site.effort) return `The work at ${id} moves on: ${String(done)} of ${String(site.effort)}.`;
	if (site.repeats === true) ctx.state.work[id] = 0;
	else ctx.state.finished.push(id);
	move(ctx, resident, site.yields, 1);
	ctx.emit("site_finished", { resident, site: id, place: site.place, item: site.yields, key });
	ctx.call(PlacesService, "announce", { place: site.place, text: `${resident} ${key ? "opens" : "finishes the work at"} ${id} and takes: ${site.yields}.` });
	return `${key ? "Your key opens it. " : ""}You now carry ${site.yields}: ${textOf(ctx, site.yields)}`;
}

/**
 * What an item is and what it proves.
 *
 * @param ctx - The context of the mechanic.
 * @param id - The item id.
 * @returns The text of the item.
 */
export const textOf = (ctx: QuestsCtx, id: string): string => ctx.options.items.find((item) => item.id === id)?.text ?? "";

/**
 * Brings an item forward: everyone at the place reads it, and the quests that ask for it here are done or lost.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @param item - The item id.
 * @returns What the resident reads.
 */
export function bringForward(ctx: QuestsCtx, resident: string, item: string): string {
	const place = placeOf(ctx, resident);
	ctx.call(PlacesService, "announce", { place, text: `${resident} brings forward ${item}: ${textOf(ctx, item)}` });
	ctx.state.shown.push(`${resident}, ${item}`);
	ctx.emit("item_shown", { resident, item, place });
	const lines = ["Everyone here has seen it."];
	for (const quest of ctx.options.quests.filter((one) => one.item === item && one.place === place && ctx.state.done[one.id] === undefined)) {
		if (quest.residents.includes(resident)) {
			const voices = quest.voices ?? 1;
			ctx.state.done[quest.id] = resident;
			ctx.emit("quest_done", { quest: quest.id, resident, voices });
			lines.push(`The quest "${quest.id}" is done. You have ${String(voices)} more voice in the finale.`);
		} else {
			ctx.state.done[quest.id] = "";
			ctx.emit("quest_lost", { quest: quest.id, resident });
			for (const owner of quest.residents) ctx.call(PlacesService, "tell", { resident: owner, text: `Your quest "${quest.id}" is lost: ${resident} brought ${item} forward before any of you did.` });
		}
	}
	return lines.join(" ");
}

/**
 * Whether a resident can pay for the road to a place; a road that does not exist is the map's to refuse.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @param to - Where to, or to whom.
 * @returns True when it is so.
 */
export function canPay(ctx: QuestsCtx, resident: string, to: string): Refusal | undefined {
	const { toll } = ctx.options;
	const cost = ctx.call(PlacesService, "toll", { from: placeOf(ctx, resident), to });
	if (toll === undefined || cost === null || count(ctx.state, resident, toll) >= cost) return undefined;
	return refuse("CANNOT_PAY", `The road to ${to} costs ${String(cost)} ${toll} and you carry ${String(count(ctx.state, resident, toll))}. Ask somebody for it, or work for it.`);
}

// The quests a resident has open.
const questLines = (ctx: QuestsCtx, resident: string): readonly string[] => ctx.options.quests.filter((quest) => quest.residents.includes(resident) && ctx.state.done[quest.id] === undefined).map((quest) => `${quest.id} (bring forward ${quest.item} at ${quest.place})`);

/**
 * What a resident reads at the start of its activation: its quests once, then what it carries and what it can work at.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @returns The lines.
 */
export function inputLines(ctx: QuestsCtx, resident: string): readonly InputLine[] {
	const place = placeOf(ctx, resident);
	const carried = heldBy(ctx, resident).map((item) => `${String(count(ctx.state, resident, item))} ${item}`);
	const sites = openSites(ctx, place).map((site) => `${site.id} (${String(ctx.state.work[site.id] ?? 0)} of ${String(site.effort)}${site.key === undefined ? "" : `, or at once with ${site.key}`}): ${site.text}`);
	const quests = questLines(ctx, resident);
	const told = !ctx.state.briefed.includes(resident) ? ctx.options.quests.filter((quest) => quest.residents.includes(resident)).map((quest) => `Side quest "${quest.id}": ${quest.text}`) : [];
	if (told.length > 0) ctx.state.briefed.push(resident);
	const paid = ctx.options.toll === undefined ? [] : [`Roads are paid in ${ctx.options.toll}.`];
	return [...told, { kind: "status", order: 1, text: [`You carry: ${carried.join(", ") || "nothing"}.`, ...paid, sites.length === 0 ? "Nothing to work at here." : `Work here: ${sites.join(" | ")}.`, ...(quests.length === 0 ? [] : [`Open side quests: ${quests.join("; ")}.`])].join(" ") }];
}
