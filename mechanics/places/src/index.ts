// SPDX-License-Identifier: LicenseRef-SUL-1.0
/**
 * The `places` mechanic: a map of places joined by roads. A resident hears who stands at its place and nobody else;
 * a walk takes the ticks of the road, and the walker is suspended until it arrives. A mark stays at a place for
 * whoever comes later, and a letter takes as long as the walk between two residents. The mechanic knows nothing of
 * what a road costs beyond the number: whoever collects it listens to `departed`.
 *
 * @packageDocumentation
 */
import { Type } from "typebox";
import { defineMechanic, refuse, reply } from "@swarmtales/sdk";
import { PlacesEvents, PlacesService } from "./contract.ts";
import { beginTick, closedUntil, depart, inputLines, letterProblem, post, oneLine, presentAt, roadOf, speak, speechProblem, tell, tellPlace, tollOf, travelProblem } from "./flow.ts";
import { placesHead } from "./head.ts";

export { PlacesEvents, PlacesService };
export { placesHead, type PlacesCtx } from "./head.ts";

/** The share of the times the fake driver (`--fake`) is asked in which it uses one of the tools of this mechanic. */
const FAKE_RATE = 0.15;

/**
 * The map: places, roads, talk by place, marks and letters.
 *
 * @example
 * ```ts
 * places({ places: [{ id: "Inn", text: "Smoke and noise." }, { id: "Ford", text: "Cold water." }], roads: [{ from: "Inn", to: "Ford", ticks: 2 }], start: { A01: "Inn", A02: "Ford" } })
 * ```
 *
 * @public
 */
export const places = defineMechanic(placesHead, {
	tools: {
		travel: {
			check: ({ to }, ctx) => travelProblem(ctx, ctx.resident ?? "", to),
			sample: (ctx, random) => {
				const here = ctx.state.at[ctx.resident ?? ""] ?? "";
				const open = ctx.options.places.map((one) => one.id).filter((to) => roadOf(ctx, here, to) !== undefined && closedUntil(ctx, here, to) === undefined);
				return open.length === 0 || random.next() >= FAKE_RATE ? undefined : { to: random.pick(open) };
			},
			run: ({ to }, ctx) => reply(`You set out for ${to}. You arrive at tick ${String(depart(ctx, ctx.resident ?? "", to))}.`, { endsTurn: true }),
		},
		say: {
			check: ({ text }, ctx) => speechProblem(ctx, ctx.resident ?? "", text),
			sample: (ctx, random) => (speechProblem(ctx, ctx.resident ?? "", "") !== undefined || random.next() >= FAKE_RATE ? undefined : { text: "Who walks with me?" }),
			run: ({ text }, ctx) => {
				const heard = speak(ctx, ctx.resident ?? "", oneLine(text));
				return reply(heard.length === 0 ? "Nobody is here to hear you." : `Heard by ${heard.join(", ")}.`);
			},
		},
		whisper: {
			check: ({ to, text }, ctx) => {
				const from = ctx.resident ?? "";
				if (to === from || !ctx.residents.has(to) || ctx.state.at[to] !== ctx.state.at[from]) return refuse("NOT_HERE", `${to} does not stand here with you.`);
				return speechProblem(ctx, from, text);
			},
			sample: (ctx, random) => {
				const from = ctx.resident ?? "";
				const others = presentAt(ctx, ctx.state.at[from] ?? "").filter((id) => id !== from);
				return others.length === 0 || speechProblem(ctx, from, "") !== undefined || random.next() >= FAKE_RATE ? undefined : { to: random.pick(others), text: "Between us." };
			},
			run: ({ to, text: raw }, ctx) => {
				const from = ctx.resident ?? "";
				const text = oneLine(raw);
				ctx.state.spoke[from] = (ctx.state.spoke[from] ?? 0) + 1;
				tell(ctx, to, `${from} whispers to you: ${text}`);
				ctx.emit("whispered", { from, to, place: ctx.state.at[from] ?? "", text });
				return reply(`Only ${to} hears it.`);
			},
		},
		leaveMark: {
			check: ({ text }, ctx) => {
				const by = ctx.resident ?? "";
				if (text.length > ctx.options.maxChars) return refuse("TOO_LONG", `At most ${String(ctx.options.maxChars)} characters.`);
				return ctx.state.marks.some((mark) => mark.by === by && mark.place === ctx.state.at[by]) ? refuse("MARK_LEFT", "Your mark stands here already.") : undefined;
			},
			sample: (ctx, random) => {
				const by = ctx.resident ?? "";
				return ctx.state.marks.some((mark) => mark.by === by && mark.place === ctx.state.at[by]) || random.next() >= FAKE_RATE ? undefined : { text: `${by} was here.` };
			},
			run: ({ text: raw }, ctx) => {
				const by = ctx.resident ?? "";
				const text = oneLine(raw);
				const place = ctx.state.at[by] ?? "";
				ctx.state.marks.push({ by, place, text, tick: ctx.tick });
				tellPlace(ctx, place, `${by} leaves a mark here: ${text}`, by);
				ctx.emit("mark_left", { by, place, text });
				return reply("Your mark stands for whoever comes later.");
			},
		},
		sendLetter: {
			check: ({ to, text }, ctx) => letterProblem(ctx, ctx.resident ?? "", to, text),
			sample: (ctx, random) => {
				const from = ctx.resident ?? "";
				const to = random.pick(ctx.residents.ids);
				return letterProblem(ctx, from, to, "") !== undefined || random.next() >= FAKE_RATE ? undefined : { to, text: "Come in time." };
			},
			run: ({ to, text }, ctx) => reply(`The letter is on its way and arrives at tick ${String(post(ctx, ctx.resident ?? "", to, oneLine(text)))}.`),
		},
	},
	services: {
		places: {
			where: ({ resident }, ctx) => ctx.state.at[resident] ?? "",
			present: ({ place }, ctx) => presentAt(ctx, place),
			places: (_input, ctx) => ctx.options.places.map((one) => one.id),
			toll: ({ from, to }, ctx) => {
				const road = roadOf(ctx, from, to);
				return road === undefined ? null : tollOf(road, to);
			},
			announce: ({ place, text }, ctx) => {
				if (place === "") for (const id of ctx.residents.ids) tell(ctx, id, text);
				else tellPlace(ctx, place, text);
				return null;
			},
			tell: ({ resident, text }, ctx) => {
				if (ctx.residents.has(resident)) tell(ctx, resident, text);
				return null;
			},
			close: ({ from, to, ticks }, ctx) => {
				if (roadOf(ctx, from, to) === undefined || closedUntil(ctx, from, to) !== undefined) return false;
				const until = ctx.tick + ticks;
				ctx.state.closed = [...ctx.state.closed.filter((road) => road.until > ctx.tick), { from, to, until }];
				ctx.emit("road_closed", { from, to, until });
				return true;
			},
		},
	},
	hooks: {
		tickStarted: beginTick,
		news: (resident, ctx) => (ctx.state.inbox[resident] ?? []).length > 0,
		turnInputs: (resident, ctx) => inputLines(ctx, resident),
	},
	facts: {
		map: {
			output: Type.Record(Type.String(), Type.String(), { description: "Where each resident is." }),
			compute: (view) => Object.fromEntries(view.residents.ids.map((id) => [id, view.state.at[id] ?? `on the road to ${view.state.walks[id]?.to ?? "nowhere"}, there at tick ${String(view.state.walks[id]?.arrives ?? 0)}`])),
		},
		talk: { output: Type.Array(Type.String(), { description: "The last lines spoken aloud, oldest first." }), compute: (view) => [...view.state.talk] },
	},
});
