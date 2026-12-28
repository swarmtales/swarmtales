// SPDX-License-Identifier: LicenseRef-SUL-1.0
/** The flow of `reckoning`: who may act at the table, counting voices, the ending, and what a resident reads. */
import type { InputLine, Refusal } from "@swarmtales/contracts";
import { PlacesService } from "@swarmtales/mechanic-places/contract";
import { QuestsService } from "@swarmtales/mechanic-quests/contract";
import { refuse } from "@swarmtales/sdk";
import type { Static } from "typebox";
import type { Ending, ReckoningCtx, Stone } from "./head.ts";

/**
 * Whether a resident stands at the place of the finale.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @returns True when it is so.
 */
export const isHere = (ctx: ReckoningCtx, resident: string): boolean => ctx.call(PlacesService, "where", { resident }) === ctx.options.place;

/**
 * Why a resident cannot act at the table now, or undefined.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @returns The refusal, or undefined when nothing stands against it.
 */
export function tableProblem(ctx: ReckoningCtx, resident: string): Refusal | undefined {
	if (!isHere(ctx, resident)) return refuse("NOT_HERE", `That is done at ${ctx.options.place} only.`);
	return ctx.state.open ? undefined : refuse("NOT_OPEN", `Offers are taken from tick ${String(ctx.options.opens)}.`);
}

/**
 * The voices of a resident: its own and those its side quests earned.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @returns The voices of a resident: its own and those its side quests earned.
 */
export const voicesOf = (ctx: ReckoningCtx, resident: string): number => 1 + ctx.call(QuestsService, "voices", { resident });

/**
 * The voices pledged to each offer.
 *
 * @param ctx - The context of the mechanic.
 * @returns The voices pledged to each offer.
 */
export function tally(ctx: ReckoningCtx): Readonly<Record<string, number>> {
	const sums = Object.fromEntries(ctx.state.offers.map((offer) => [offer.id, 0]));
	for (const [resident, offer] of Object.entries(ctx.state.pledges)) sums[offer] = (sums[offer] ?? 0) + voicesOf(ctx, resident);
	return sums;
}

/**
 * Tells everyone at the table.
 *
 * @param ctx - The context of the mechanic.
 * @param text - The text.
 * @returns Nothing.
 */
export const announce = (ctx: ReckoningCtx, text: string): null => ctx.call(PlacesService, "announce", { place: ctx.options.place, text });

/**
 * Gives the voice of a resident to an offer.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @param offer - The offer id.
 */
export function pledge(ctx: ReckoningCtx, resident: string, offer: string): void {
	ctx.state.pledges[resident] = offer;
	ctx.emit("pledged", { offer, resident, voices: voicesOf(ctx, resident) });
}

function stoneOf(ctx: ReckoningCtx): Static<typeof Stone> {
	const { laid, bound } = ctx.state;
	if (laid.length >= ctx.options.healedAt) return "healed";
	return laid.length >= ctx.options.boundAt && bound !== "" ? "bound" : "broken";
}

/**
 * Ends the finale: the stone by its pieces, the fate by the offer with more voices than every other.
 *
 * @param ctx - The context of the mechanic.
 * @returns The ending.
 */
export function end(ctx: ReckoningCtx): Static<typeof Ending> {
	const voices = tally(ctx);
	const most = Math.max(0, ...Object.values(voices));
	const leaders = ctx.state.offers.filter((offer) => most > 0 && voices[offer.id] === most);
	const won = leaders.length === 1 ? leaders[0] : undefined;
	const stone = stoneOf(ctx);
	const fateText = won === undefined ? ctx.options.endings.nobody : (ctx.options.fates.find((fate) => fate.id === won.fate)?.text ?? "");
	const text = [ctx.options.endings[stone].replaceAll("{bound}", ctx.state.bound), ...(stone === "broken" ? [] : [fateText])].join(" ");
	const ending = { stone, pieces: [...ctx.state.laid], bound: ctx.state.bound, fate: won?.fate ?? "", terms: won?.terms ?? "", voices: { ...voices }, text };
	ctx.state.ending = ending;
	ctx.emit("ended", ending);
	return ending;
}

/**
 * Whether nothing is left to decide: the stone is healed, everyone is here, and all pledged to one offer.
 *
 * @param ctx - The context of the mechanic.
 * @returns True when it is so.
 */
export function settled(ctx: ReckoningCtx): boolean {
	const pledges = ctx.residents.ids.map((id) => ctx.state.pledges[id]);
	return ctx.state.laid.length >= ctx.options.healedAt && pledges[0] !== undefined && pledges.every((one) => one === pledges[0]);
}

const calling = (ctx: ReckoningCtx): string => `The finale is held at ${ctx.options.place}. It opens at tick ${String(ctx.options.opens)} and is over after tick ${String(ctx.options.closes)}, whoever has come. Whoever comes late may still pledge to an offer that is on the table.`;

/**
 * The start of a tick: the calls to the finale and its opening.
 *
 * @param ctx - The context of the mechanic.
 */
export function beginTick(ctx: ReckoningCtx): void {
	if (ctx.options.calls.includes(ctx.tick)) ctx.call(PlacesService, "announce", { place: "", text: calling(ctx) });
	if (ctx.state.open || ctx.tick < ctx.options.opens) return;
	ctx.state.open = true;
	ctx.emit("opened", { place: ctx.options.place, closes: ctx.options.closes });
	announce(ctx, `The finale is open. Offers and pledges are taken until the end of tick ${String(ctx.options.closes)}.`);
}

function need(ctx: ReckoningCtx): string {
	const { laid, bound } = ctx.state;
	if (laid.length >= ctx.options.healedAt) return "The stone has the pieces it needs.";
	if (laid.length < ctx.options.boundAt) return `With so few pieces the stone breaks: it needs ${String(ctx.options.healedAt)}, or ${String(ctx.options.boundAt)} and a person who binds itself to it.`;
	return bound === "" ? `It needs ${String(ctx.options.healedAt)} pieces, or one person who binds itself to it (bindSelf). Without either it breaks.` : `${bound} is bound to the stone in the place of the missing piece.`;
}

/**
 * What a resident at the place of the finale reads: the pieces, the offers with their voices, and its own pledge.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @returns The lines.
 */
export function inputLines(ctx: ReckoningCtx, resident: string): readonly InputLine[] {
	if (!isHere(ctx, resident)) return [];
	const voices = tally(ctx);
	const offers = ctx.state.offers.map((offer) => `${offer.id} by ${offer.by} (${offer.fate}, ${String(voices[offer.id] ?? 0)} voices): ${offer.terms}`);
	const table = ctx.state.open
		? `Offers: ${offers.join(" | ") || "none yet"}. Your pledge: ${ctx.state.pledges[resident] ?? "none"}, worth ${String(voicesOf(ctx, resident))}. The finale ends after tick ${String(ctx.options.closes)}.`
		: `Offers are taken from tick ${String(ctx.options.opens)}.`;
	return [{ kind: "status", order: 2, text: `Laid in the stone: ${ctx.state.laid.join(", ") || "nothing"}. ${need(ctx)} ${table}` }];
}
