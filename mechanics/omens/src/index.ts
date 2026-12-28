// SPDX-License-Identifier: LicenseRef-SUL-1.0
/**
 * The `omens` mechanic: what Directors with a hidden aim may do to a world of `places` and `quests`. Each has a
 * power that does not grow back; a sign, a closed road and a gift cost some of it. Residents see the effect, never
 * its author; the council of the Directors is on the log and no resident hears it. A resident can pray.
 *
 * @packageDocumentation
 */
import { Type } from "typebox";
import { PlacesService } from "@swarmtales/mechanic-places/contract";
import { QuestsService } from "@swarmtales/mechanic-quests/contract";
import { defineMechanic, refuse, reply } from "@swarmtales/sdk";
import { omensHead, type OmensCtx } from "./head.ts";

export { OmensEvents, omensHead, type OmensCtx } from "./head.ts";

/** The share of the times the fake driver (`--fake`) is asked in which a resident prays. */
const FAKE_RATE = 0.05;
/** The same for each act of a Director, where the fake driver plays one. */
const FAKE_ACTS = 0.3;

const nameOf = (actor: string): string => actor.slice(actor.indexOf(":") + 1);
const powerOf = (ctx: OmensCtx, god: string): number => ctx.state.power[god] ?? 0;
const tooWeak = (ctx: OmensCtx, god: string, cost: number) => (powerOf(ctx, god) < cost ? refuse("NO_POWER", `That costs ${String(cost)} power and you have ${String(powerOf(ctx, god))}.`) : undefined);
const nobody = (ctx: OmensCtx, resident: string) => (ctx.residents.has(resident) ? undefined : refuse("NOBODY", `There is no ${resident}. The mortals are ${ctx.residents.ids.join(", ")}.`));

// Takes the power an act costs and notes the act for the Director's own sight.
function spend(ctx: OmensCtx, god: string, cost: number, act: string): string {
	ctx.state.power[god] = powerOf(ctx, god) - cost;
	ctx.state.acts.push(`tick ${String(ctx.tick)}, ${god}: ${act}`);
	return `It is done. Power left: ${String(powerOf(ctx, god))}.`;
}

/**
 * The omens: signs, closed roads and gifts from Directors with a limited power, their council, and prayers.
 *
 * @example
 * ```ts
 * omens({ gods: ["storm", "stone"], power: 6, gift: "bread" })
 * ```
 *
 * @public
 */
export const omens = defineMechanic(omensHead, {
	tools: {
		pray: {
			check: ({ god }, ctx) => {
				if (!ctx.options.gods.includes(god)) return refuse("NO_GOD", `The gods are ${ctx.options.gods.join(", ")}.`);
				return (ctx.state.prayed[ctx.resident ?? ""] ?? 0) >= ctx.options.prayers ? refuse("PRAYED_ENOUGH", "The gods have heard you often enough.") : undefined;
			},
			sample: (ctx, random) => ((ctx.state.prayed[ctx.resident ?? ""] ?? 0) >= ctx.options.prayers || random.next() >= FAKE_RATE ? undefined : { god: random.pick(ctx.options.gods), text: "Show me the way." }),
			run: ({ god, text }, ctx) => {
				const resident = ctx.resident ?? "";
				ctx.state.prayed[resident] = (ctx.state.prayed[resident] ?? 0) + 1;
				ctx.state.prayers.push(`tick ${String(ctx.tick)}, ${resident} to ${god}: ${text}`);
				ctx.emit("prayed", { resident, god, text });
				return reply("Your prayer is said. Nothing answers yet.");
			},
		},
		sendSign: {
			check: ({ resident }, ctx) => nobody(ctx, resident) ?? tooWeak(ctx, nameOf(ctx.actor), ctx.options.costs.sign),
			sample: (ctx, random) => (tooWeak(ctx, nameOf(ctx.actor), ctx.options.costs.sign) !== undefined || random.next() >= FAKE_ACTS ? undefined : { resident: random.pick(ctx.residents.ids), text: "A bell rings under the snow." }),
			run: ({ resident, text }, ctx) => {
				const god = nameOf(ctx.actor);
				const cost = ctx.options.costs.sign;
				ctx.call(PlacesService, "tell", { resident, text: `A sign: ${text.replaceAll(/\s+/gu, " ").trim()}` });
				ctx.emit("sign_sent", { god, resident, text, cost });
				return reply(spend(ctx, god, cost, `a sign to ${resident}: ${text}`));
			},
		},
		closeRoad: {
			check: ({ from, to }, ctx) => {
				if (ctx.tick + ctx.options.stormTicks > ctx.options.stormsUntil) return refuse("TOO_LATE", "The finale is too near; no road can be closed any more.");
				if (ctx.call(PlacesService, "toll", { from, to }) === null) return refuse("NO_ROAD", `No road joins ${from} and ${to}.`);
				return tooWeak(ctx, nameOf(ctx.actor), ctx.options.costs.storm);
			},
			run: ({ from, to }, ctx) => {
				const god = nameOf(ctx.actor);
				const { storm: cost } = ctx.options.costs;
				const ticks = ctx.options.stormTicks;
				if (!ctx.call(PlacesService, "close", { from, to, ticks })) return refuse("CLOSED_ALREADY", "That road is closed already.");
				ctx.call(PlacesService, "announce", { place: "", text: `A storm breaks over the road between ${from} and ${to}. Nobody can set out on it until tick ${String(ctx.tick + ticks)}.` });
				ctx.emit("storm_sent", { god, from, to, ticks, cost });
				return reply(spend(ctx, god, cost, `a storm between ${from} and ${to}`));
			},
		},
		grantGift: {
			check: ({ resident }, ctx) => nobody(ctx, resident) ?? tooWeak(ctx, nameOf(ctx.actor), ctx.options.costs.gift),
			sample: (ctx, random) => (tooWeak(ctx, nameOf(ctx.actor), ctx.options.costs.gift) !== undefined || random.next() >= FAKE_ACTS ? undefined : { resident: random.pick(ctx.residents.ids) }),
			run: ({ resident }, ctx) => {
				const god = nameOf(ctx.actor);
				const { gift: cost } = ctx.options.costs;
				const item = ctx.options.gift;
				if (!ctx.call(QuestsService, "grant", { resident, item })) return refuse("NO_GIFT", "Nothing comes of it.");
				ctx.call(PlacesService, "tell", { resident, text: `You find something nobody left for you: ${item}.` });
				ctx.emit("gift_sent", { god, resident, item, cost });
				return reply(spend(ctx, god, cost, `a gift to ${resident}`));
			},
		},
		speakInCouncil: {
			sample: (_ctx, random) => (random.next() >= FAKE_ACTS ? undefined : { text: "What do you want for it?" }),
			run: ({ text }, ctx) => {
				const god = nameOf(ctx.actor);
				ctx.state.council.push(`tick ${String(ctx.tick)}, ${god}: ${text}`);
				ctx.emit("council_spoken", { god, text });
				return reply("The others have heard you.");
			},
		},
	},
	facts: {
		power: { output: Type.Record(Type.String(), Type.Integer(), { description: "The power left, by Director." }), compute: (view) => ({ ...view.state.power }) },
		council: { output: Type.Array(Type.String(), { description: "What was said in the council, oldest first." }), compute: (view) => [...view.state.council] },
		prayers: { output: Type.Array(Type.String(), { description: "The prayers, oldest first." }), compute: (view) => [...view.state.prayers] },
		acts: { output: Type.Array(Type.String(), { description: "The acts of every Director, oldest first." }), compute: (view) => [...view.state.acts] },
	},
});
