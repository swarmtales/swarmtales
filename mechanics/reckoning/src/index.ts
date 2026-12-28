// SPDX-License-Identifier: LicenseRef-SUL-1.0
/**
 * The `reckoning` mechanic: a finale at one place. Residents lay the pieces they carry, put offers on the table and
 * pledge their voices to one; a side quest of `quests` makes a voice weigh more. It opens and ends at fixed ticks,
 * so nobody can hold it up: with all pieces the stone heals, with one too few it takes a person who binds itself to
 * it, with fewer it breaks. Whoever comes late finds the offers on the table and still has its voice.
 *
 * @packageDocumentation
 */
import { Type } from "typebox";
import { SwtError } from "@swarmtales/contracts";
import { PlacesService } from "@swarmtales/mechanic-places/contract";
import { QuestsService } from "@swarmtales/mechanic-quests/contract";
import { defineMechanic, optionMismatch, refuse, reply } from "@swarmtales/sdk";
import { announce, beginTick, end, inputLines, isHere, pledge, settled, tableProblem, tally } from "./flow.ts";
import { reckoningHead, type ReckoningView } from "./head.ts";

export { Ending, ReckoningEvents, reckoningHead, Stone, type ReckoningCtx, type ReckoningView } from "./head.ts";

/** The share of the times the fake driver (`--fake`) is asked in which it acts at the table. */
const FAKE_RATE = 0.3;
// Text a player wrote, on one line, so that it cannot look like a line of the game.
const oneLine = (text: string): string => text.replaceAll(/\s+/gu, " ").trim();

/** The most offers one resident may put on the table. */
const OFFERS = 2;

/**
 * The finale: pieces, offers, pledges, a sacrifice, and an ending at a fixed tick.
 *
 * @example
 * ```ts
 * reckoning({ place: "Ford", opens: 10, closes: 14, pieces: ["shard"], healedAt: 1, boundAt: 0, fates: [{ id: "shared", text: "It is everyone's." }], endings: { healed: "Whole.", bound: "Whole, and {bound} within.", broken: "Broken.", nobody: "Nobody has it." } })
 * ```
 *
 * @public
 */
export const reckoning = defineMechanic(reckoningHead, {
	tools: {
		layPiece: {
			check: ({ piece }, ctx) => {
				if (!isHere(ctx, ctx.resident ?? "")) return refuse("NOT_HERE", `That is done at ${ctx.options.place} only.`);
				return ctx.options.pieces.includes(piece) && ctx.call(QuestsService, "holds", { resident: ctx.resident ?? "", item: piece }) ? undefined : refuse("NO_PIECE", `You carry no piece called ${piece}. The pieces are ${ctx.options.pieces.join(", ")}.`);
			},
			sample: (ctx) => {
				const resident = ctx.resident ?? "";
				const piece = ctx.options.pieces.find((item) => ctx.call(QuestsService, "holds", { resident, item }));
				return piece === undefined || !isHere(ctx, resident) ? undefined : { piece };
			},
			run: ({ piece }, ctx) => {
				const resident = ctx.resident ?? "";
				ctx.call(QuestsService, "take", { resident, item: piece });
				ctx.state.laid.push(piece);
				ctx.emit("piece_laid", { resident, piece });
				announce(ctx, `${resident} lays ${piece} into the stone.`);
				return reply("It lies in the stone and cannot be taken back.");
			},
		},
		makeOffer: {
			check: ({ fate }, ctx) => {
				const problem = tableProblem(ctx, ctx.resident ?? "");
				if (problem !== undefined) return problem;
				if (!ctx.options.fates.some((one) => one.id === fate)) return refuse("NO_FATE", `The fates are ${ctx.options.fates.map((one) => one.id).join(", ")}.`);
				return ctx.state.offers.filter((offer) => offer.by === ctx.resident).length >= OFFERS ? refuse("OFFERS_MADE", "You have made your offers. Pledge to one that is on the table.") : undefined;
			},
			sample: (ctx, random) => (tableProblem(ctx, ctx.resident ?? "") !== undefined || ctx.state.offers.some((offer) => offer.by === ctx.resident) || random.next() >= FAKE_RATE ? undefined : { fate: random.pick(ctx.options.fates).id, terms: "Peace for a year." }),
			run: ({ fate, terms: raw }, ctx) => {
				const terms = oneLine(raw);
				const by = ctx.resident ?? "";
				const id = `O${String(ctx.state.offers.length + 1)}`;
				ctx.state.offers.push({ id, by, fate, terms });
				ctx.emit("offer_made", { offer: id, resident: by, fate, terms });
				pledge(ctx, by, id);
				announce(ctx, `${by} puts offer ${id} on the table (${fate}): ${terms}`);
				return reply(`Your offer is ${id}, and your voice is with it.`);
			},
		},
		pledge: {
			check: ({ offer }, ctx) => {
				const problem = tableProblem(ctx, ctx.resident ?? "");
				if (problem !== undefined) return problem;
				if (!ctx.state.offers.some((one) => one.id === offer)) return refuse("NO_OFFER", `On the table: ${ctx.state.offers.map((one) => one.id).join(", ") || "nothing"}.`);
				return ctx.state.pledges[ctx.resident ?? ""] === offer ? refuse("PLEDGED_ALREADY", "Your voice is with that offer already.") : undefined;
			},
			sample: (ctx, random) => {
				const others = ctx.state.offers.filter((offer) => offer.id !== ctx.state.pledges[ctx.resident ?? ""]);
				return tableProblem(ctx, ctx.resident ?? "") !== undefined || others.length === 0 || random.next() >= FAKE_RATE ? undefined : { offer: random.pick(others).id };
			},
			run: ({ offer }, ctx) => {
				const resident = ctx.resident ?? "";
				pledge(ctx, resident, offer);
				announce(ctx, `${resident} pledges to ${offer}.`);
				return reply(`Your voice is with ${offer}, which now has ${String(tally(ctx)[offer] ?? 0)} voices.`);
			},
		},
		bindSelf: {
			check: (_params, ctx) => {
				const problem = tableProblem(ctx, ctx.resident ?? "");
				if (problem !== undefined) return problem;
				if (ctx.state.laid.length >= ctx.options.healedAt) return refuse("NOT_NEEDED", "The stone has the pieces it needs.");
				return ctx.state.bound === "" ? undefined : refuse("BOUND_ALREADY", `${ctx.state.bound} is bound to the stone.`);
			},
			sample: (ctx, random) => (tableProblem(ctx, ctx.resident ?? "") !== undefined || ctx.state.bound !== "" || ctx.state.laid.length >= ctx.options.healedAt || random.next() >= FAKE_RATE / 6 ? undefined : { words: "Remember me." }),
			run: ({ words: raw }, ctx) => {
				const words = oneLine(raw);
				const resident = ctx.resident ?? "";
				ctx.state.bound = resident;
				ctx.emit("sacrificed", { resident, words });
				announce(ctx, `${resident} binds itself to the stone: ${words}`);
				return reply("You are bound to the stone. Your voice is still yours until the end.");
			},
		},
	},
	pipeline: {
		rule: (call, ctx) => (call.owner === "places" && call.tool === "travel" && ctx.state.bound !== "" && call.resident === ctx.state.bound ? refuse("BOUND", "You are bound to the stone and cannot leave it.") : undefined),
	},
	hooks: {
		runStarted: (ctx) => {
			if (!ctx.call(PlacesService, "places", {}).includes(ctx.options.place)) throw new SwtError(optionMismatch({ owner: "reckoning", package: "@swarmtales/mechanic-reckoning", path: "options.place", message: `names "${ctx.options.place}", which is no place of the map` }));
			if (ctx.options.closes >= ctx.ticks) throw new SwtError(optionMismatch({ owner: "reckoning", package: "@swarmtales/mechanic-reckoning", path: "options.closes", message: `is tick ${String(ctx.options.closes)}, and the last tick of the game is ${String(ctx.ticks - 1)}` }));
		},
		tickStarted: beginTick,
		turnInputs: (resident, ctx) => inputLines(ctx, resident),
		tickEnded: (ctx) => {
			if (ctx.state.ending === null && ctx.state.open && (ctx.tick >= ctx.options.closes || settled(ctx))) end(ctx);
		},
	},
	limits: { finale: { summary: "Breaches once the finale has ended.", breached: (view: ReckoningView) => (view.state.ending === null ? undefined : "the finale has ended") } },
	facts: {
		result: { output: Type.String({ description: "The ending in one line." }), compute: ({ state: { ending } }) => (ending === null ? "no ending yet" : `${ending.stone}, ${ending.fate || "no fate agreed"}. ${ending.text}`) },
		table: { output: Type.String({ description: "Pieces, offers and pledges, for a Director." }), compute: ({ state, options }) => `Finale at ${options.place}, ticks ${String(options.opens)} to ${String(options.closes)}. Laid: ${state.laid.join(", ") || "nothing"}. Offers: ${state.offers.map((offer) => `${offer.id} by ${offer.by} for ${offer.fate}: ${offer.terms}`).join(" | ") || "none"}. Pledges: ${JSON.stringify(state.pledges)}. Bound: ${state.bound || "nobody"}.` },
	},
});
