// SPDX-License-Identifier: LicenseRef-SUL-1.0
/**
 * The `quests` mechanic: items, the sites that yield them, and side quests. A site takes work, one turn per resident
 * and tick, or opens at once for the bearer of its key; so a key saves time and its absence stops nobody. Items
 * change hands only between two residents at one place. With `toll` a road of `places` costs items. A side quest asks
 * for one item at one place and pays a voice to its resident that brings it forward; when somebody else does so
 * first, the quest is lost, and the run goes on.
 *
 * @packageDocumentation
 */
import { Type } from "typebox";
import { Check } from "typebox/value";
import { SwtError } from "@swarmtales/contracts";
import { PlacesEvents, PlacesService } from "@swarmtales/mechanic-places/contract";
import { defineMechanic, optionMismatch, refuse, reply } from "@swarmtales/sdk";
import { QuestsEvents, QuestsService } from "./contract.ts";
import { bringForward, canPay, count, heldBy, inputLines, move, openSites, placeOf, textOf, work, workProblem } from "./flow.ts";
import { questsHead } from "./head.ts";

export { QuestsEvents, QuestsService };
export { questsHead, type QuestsCtx } from "./head.ts";

/** The share of the times the fake driver (`--fake`) is asked in which it works; it gives and shows less often. */
const FAKE_RATE = 0.5;
const Travel = Type.Object({ to: Type.String() });

/**
 * The quests: items, sites, tolls and side quests on a map of `places`.
 *
 * @example
 * ```ts
 * quests({ items: [{ id: "bread", text: "Hard bread." }], sites: [{ id: "oven", place: "Inn", text: "A cold oven.", effort: 3, yields: "bread", repeats: true }], toll: "bread" })
 * ```
 *
 * @public
 */
export const quests = defineMechanic(questsHead, {
	tools: {
		work: {
			check: ({ site }, ctx) => workProblem(ctx, ctx.resident ?? "", site),
			sample: (ctx, random) => {
				const resident = ctx.resident ?? "";
				const sites = openSites(ctx, placeOf(ctx, resident)).map((site) => site.id);
				return sites.length === 0 || ctx.state.worked[resident] === ctx.tick || random.next() >= FAKE_RATE ? undefined : { site: random.pick(sites) };
			},
			run: ({ site }, ctx) => reply(work(ctx, ctx.resident ?? "", site)),
		},
		give: {
			check: ({ to, item }, ctx) => {
				const from = ctx.resident ?? "";
				if (count(ctx.state, from, item) < 1) return refuse("NOT_CARRIED", `You do not carry ${item}.`);
				return to === from || !ctx.residents.has(to) || placeOf(ctx, to) !== placeOf(ctx, from) ? refuse("NOT_HERE", `${to} does not stand here with you.`) : undefined;
			},
			sample: (ctx, random) => {
				const from = ctx.resident ?? "";
				const held = heldBy(ctx, from);
				const others = ctx.call(PlacesService, "present", { place: placeOf(ctx, from) }).filter((id) => id !== from);
				return held.length === 0 || others.length === 0 || random.next() >= FAKE_RATE / 4 ? undefined : { to: random.pick(others), item: random.pick(held) };
			},
			run: ({ to, item }, ctx) => {
				const from = ctx.resident ?? "";
				move(ctx, from, item, -1);
				move(ctx, to, item, 1);
				ctx.emit("item_given", { from, to, item, place: placeOf(ctx, from) });
				ctx.call(PlacesService, "tell", { resident: to, text: `${from} hands you ${item}: ${textOf(ctx, item)}` });
				return reply(`${to} now carries your ${item}.`);
			},
		},
		bringForward: {
			check: ({ item }, ctx) => {
				const resident = ctx.resident ?? "";
				if (count(ctx.state, resident, item) < 1) return refuse("NOT_CARRIED", `You do not carry ${item}.`);
				return ctx.state.shown.includes(`${resident}, ${item}`) ? refuse("SHOWN_ALREADY", "Everyone here has just seen it.") : undefined;
			},
			sample: (ctx, random) => {
				const held = heldBy(ctx, ctx.resident ?? "").filter((item) => !ctx.state.shown.includes(`${ctx.resident ?? ""}, ${item}`));
				return held.length === 0 || random.next() >= FAKE_RATE / 4 ? undefined : { item: random.pick(held) };
			},
			run: ({ item }, ctx) => reply(bringForward(ctx, ctx.resident ?? "", item)),
		},
	},
	services: {
		quests: {
			holds: ({ resident, item }, ctx) => count(ctx.state, resident, item) > 0,
			voices: ({ resident }, ctx) => ctx.options.quests.filter((quest) => ctx.state.done[quest.id] === resident).reduce((sum, quest) => sum + (quest.voices ?? 1), 0),
			take: ({ resident, item }, ctx) => {
				if (count(ctx.state, resident, item) < 1) return false;
				move(ctx, resident, item, -1);
				return true;
			},
			grant: ({ resident, item }, ctx) => {
				if (!ctx.residents.has(resident) || !ctx.options.items.some((one) => one.id === item)) return false;
				move(ctx, resident, item, 1);
				ctx.emit("item_granted", { resident, item });
				return true;
			},
		},
	},
	pipeline: {
		rule: (call, ctx) => (call.owner === "places" && call.tool === "travel" && call.resident !== undefined && Check(Travel, call.params) ? canPay(ctx, call.resident, call.params.to) : undefined),
	},
	listeners: (kit) => [
		kit.listen(PlacesEvents, "departed", ({ resident, toll }, ctx) => {
			if (ctx.options.toll === undefined || toll === 0) return;
			move(ctx, resident, ctx.options.toll, -toll);
			ctx.emit("toll_paid", { resident, item: ctx.options.toll, count: toll });
		}),
	],
	hooks: {
		runStarted: (ctx) => {
			const known = ctx.call(PlacesService, "places", {});
			const lost = [...ctx.options.sites, ...ctx.options.quests].find((one) => !known.includes(one.place));
			if (lost !== undefined) throw new SwtError(optionMismatch({ owner: "quests", package: "@swarmtales/mechanic-quests", path: "options", message: `puts "${lost.id}" at "${lost.place}", which is no place of the map` }));
		},
		tickStarted: (ctx) => {
			ctx.state.shown = [];
		},
		turnInputs: (resident, ctx) => inputLines(ctx, resident),
	},
	facts: {
		carried: { output: Type.Record(Type.String(), Type.Record(Type.String(), Type.Integer()), { description: "What each resident carries." }), compute: (view) => Object.fromEntries(Object.entries(view.state.carried).map(([id, held]) => [id, Object.fromEntries(Object.entries(held).filter(([, n]) => n > 0))])) },
		done: { output: Type.Record(Type.String(), Type.String(), { description: "Quest to who did it; empty when lost." }), compute: (view) => ({ ...view.state.done }) },
	},
});
