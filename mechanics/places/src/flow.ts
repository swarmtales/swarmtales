// SPDX-License-Identifier: LicenseRef-SUL-1.0
/** The flow of `places`: the roads, the walks, who hears what, and the lines a resident reads. */
import type { InputLine, Refusal } from "@swarmtales/contracts";
import { refuse } from "@swarmtales/sdk";
import type { PlacesCtx } from "./head.ts";

/** The lines spoken aloud that the fact `places.talk` keeps. */
const TALK = 16;

type Sight = Pick<PlacesCtx, "options" | "tick"> & { readonly state: Readonly<PlacesCtx["state"]>; readonly residents: { readonly ids: readonly string[] } };

const joins = (road: { readonly from: string; readonly to: string }, a: string, b: string): boolean => (road.from === a && road.to === b) || (road.from === b && road.to === a);

/**
 * The road between two places, if there is one.
 *
 * @param ctx - The context of the mechanic.
 * @param a - One end.
 * @param b - The other end.
 * @returns The road between two places, if there is one.
 */
export const roadOf = (ctx: Sight, a: string, b: string): PlacesCtx["options"]["roads"][number] | undefined => ctx.options.roads.find((road) => joins(road, a, b));

/**
 * What a road costs in one direction.
 *
 * @param road - The road.
 * @param to - The place it is walked to.
 * @returns The cost.
 */
export const tollOf = (road: PlacesCtx["options"]["roads"][number], to: string): number => (road.to === to ? road.toll : (road.tollBack ?? 0));

/**
 * Text a player wrote, on one line, so that it cannot look like a line of the game.
 *
 * @param text - The text.
 * @returns The text without line breaks.
 */
export const oneLine = (text: string): string => text.replaceAll(/\s+/gu, " ").trim();

/**
 * The first tick a closed road is open again; undefined when it is open.
 *
 * @param ctx - The context of the mechanic.
 * @param a - One end.
 * @param b - The other end.
 * @returns The first tick a closed road is open again; undefined when it is open.
 */
export const closedUntil = (ctx: Sight, a: string, b: string): number | undefined => ctx.state.closed.find((road) => joins(road, a, b) && road.until > ctx.tick)?.until;

/**
 * The residents that stand at a place.
 *
 * @param ctx - The context of the mechanic.
 * @param place - The place id.
 * @returns The residents that stand at a place.
 */
export const presentAt = (ctx: Sight, place: string): string[] => ctx.residents.ids.filter((id) => ctx.state.at[id] === place);

/**
 * Leaves a line for one resident.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @param text - The text.
 */
export function tell(ctx: PlacesCtx, resident: string, text: string): void {
	ctx.state.inbox[resident] = [...(ctx.state.inbox[resident] ?? []), text];
}

/**
 * Leaves a line for everyone at a place but one.
 *
 * @param ctx - The context of the mechanic.
 * @param place - The place id.
 * @param text - The text.
 * @param but - Who does not read it.
 */
export function tellPlace(ctx: PlacesCtx, place: string, text: string, but = ""): void {
	for (const id of presentAt(ctx, place)) if (id !== but) tell(ctx, id, text);
}

// The ticks of the shortest walk between two places, over any number of roads; 1 within a place, undefined without a way.
function distance(ctx: Sight, from: string, to: string): number | undefined {
	const reached = new Map([[from, 0]]);
	let shorter = true;
	while (shorter) {
		shorter = false;
		for (const { from: a, to: b, ticks } of ctx.options.roads) {
			for (const [near, far] of [[a, b], [b, a]] as const) {
				const way = (reached.get(near) ?? Number.POSITIVE_INFINITY) + ticks;
				if (way >= (reached.get(far) ?? Number.POSITIVE_INFINITY)) continue;
				reached.set(far, way);
				shorter = true;
			}
		}
	}
	const way = reached.get(to);
	return way === undefined ? undefined : Math.max(1, way);
}

// The ticks a letter takes: the walk to where the receiver stands or is going.
const letterTicks = (ctx: Sight, from: string, to: string): number | undefined => distance(ctx, ctx.state.at[from] ?? "", ctx.state.at[to] ?? ctx.state.walks[to]?.to ?? "");

/**
 * Why a resident may not walk to a place now, or undefined.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @param to - Where to, or to whom.
 * @returns The refusal, or undefined when nothing stands against it.
 */
export function travelProblem(ctx: PlacesCtx, resident: string, to: string): Refusal | undefined {
	const from = ctx.state.at[resident] ?? "";
	if (roadOf(ctx, from, to) === undefined) return refuse("NO_ROAD", `No road leads from ${from} to ${to}. ${roadsLine(ctx, from)}`);
	const until = closedUntil(ctx, from, to);
	return until === undefined ? undefined : refuse("ROAD_CLOSED", `The road to ${to} is closed until tick ${String(until)}.`);
}

/**
 * Why a resident may not speak now, or undefined.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @param text - The text.
 * @returns The refusal, or undefined when nothing stands against it.
 */
export function speechProblem(ctx: PlacesCtx, resident: string, text: string): Refusal | undefined {
	if (text.length > ctx.options.maxChars) return refuse("TOO_LONG", `At most ${String(ctx.options.maxChars)} characters.`);
	return (ctx.state.spoke[resident] ?? 0) >= ctx.options.linesPerTick ? refuse("SPOKE_ENOUGH", "You have said enough for now; the others must have time to answer.") : undefined;
}

/**
 * Why a letter cannot be sent, or undefined.
 *
 * @param ctx - The context of the mechanic.
 * @param from - Who does it.
 * @param to - Where to, or to whom.
 * @param text - The text.
 * @returns The refusal, or undefined when nothing stands against it.
 */
export function letterProblem(ctx: PlacesCtx, from: string, to: string, text: string): Refusal | undefined {
	if (!ctx.residents.has(to) || to === from) return refuse("NO_RECEIVER", `${to} is nobody else here. The others are ${ctx.residents.ids.filter((id) => id !== from).join(", ")}.`);
	if (text.length > ctx.options.maxChars) return refuse("TOO_LONG", `At most ${String(ctx.options.maxChars)} characters.`);
	if (letterTicks(ctx, from, to) === undefined) return refuse("NO_WAY", `No road leads to where ${to} is.`);
	return (ctx.state.sent[from] ?? 0) >= ctx.options.letters ? refuse("NO_LETTERS", "You have no letter left.") : undefined;
}

/**
 * Starts a walk: the resident leaves its place and is not woken until it arrives.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @param to - Where to, or to whom.
 * @returns The tick of the arrival.
 */
export function depart(ctx: PlacesCtx, resident: string, to: string): number {
	const from = ctx.state.at[resident] ?? "";
	const road = roadOf(ctx, from, to);
	const arrives = ctx.tick + (road?.ticks ?? 1);
	ctx.state.at = Object.fromEntries(Object.entries(ctx.state.at).filter(([id]) => id !== resident));
	ctx.state.walks[resident] = { to, arrives };
	tellPlace(ctx, from, `${resident} leaves on the road to ${to}.`);
	ctx.emit("departed", { resident, from, to, arrives, toll: road === undefined ? 0 : tollOf(road, to) });
	ctx.residents.suspend(resident, `on the road to ${to}`);
	return arrives;
}

/**
 * Sends a letter; it takes as long as the walk between the two, or to where the receiver is walking.
 *
 * @param ctx - The context of the mechanic.
 * @param from - Who does it.
 * @param to - Where to, or to whom.
 * @param text - The text.
 * @returns The tick it arrives in.
 */
export function post(ctx: PlacesCtx, from: string, to: string, text: string): number {
	const due = ctx.tick + (letterTicks(ctx, from, to) ?? 1);
	ctx.state.sent[from] = (ctx.state.sent[from] ?? 0) + 1;
	ctx.state.letters.push({ from, to, text, due });
	ctx.emit("letter_sent", { from, to, text, due });
	return due;
}

/**
 * Keeps a line spoken aloud and gives it to everyone who stands there.
 *
 * @param ctx - The context of the mechanic.
 * @param from - Who does it.
 * @param text - The text.
 * @returns Who heard it.
 */
export function speak(ctx: PlacesCtx, from: string, text: string): readonly string[] {
	const place = ctx.state.at[from] ?? "";
	const heard = presentAt(ctx, place).filter((id) => id !== from);
	tellPlace(ctx, place, `${from} says: ${text}`, from);
	ctx.state.spoke[from] = (ctx.state.spoke[from] ?? 0) + 1;
	ctx.state.talk = [...ctx.state.talk, `tick ${String(ctx.tick)}, ${place}, ${from}: ${text}`].slice(-TALK);
	ctx.emit("said", { from, place, text, heard });
	return heard;
}

function arrive(ctx: PlacesCtx, resident: string, place: string): void {
	ctx.state.walks = Object.fromEntries(Object.entries(ctx.state.walks).filter(([id]) => id !== resident));
	tellPlace(ctx, place, `${resident} arrives.`);
	ctx.state.at[resident] = place;
	ctx.residents.resume(resident);
	tell(ctx, resident, [`You arrive at ${place}. ${sightOf(ctx, place)}`, ...marksAt(ctx, place)].join("\n"));
	ctx.emit("arrived", { resident, place });
}

/**
 * The start of a tick: walks and letters end, and everyone may speak again.
 *
 * @param ctx - The context of the mechanic.
 */
export function beginTick(ctx: PlacesCtx): void {
	ctx.state.spoke = {};
	for (const id of ctx.residents.ids) {
		const walk = ctx.state.walks[id];
		if (walk !== undefined && walk.arrives <= ctx.tick) arrive(ctx, id, walk.to);
	}
	const due = ctx.state.letters.filter((letter) => letter.due <= ctx.tick);
	ctx.state.letters = ctx.state.letters.filter((letter) => letter.due > ctx.tick);
	for (const { from, to, text } of due) {
		tell(ctx, to, `A letter from ${from}: ${text}`);
		ctx.emit("letter_arrived", { from, to, text });
	}
}

const sightOf = (ctx: Sight, place: string): string => ctx.options.places.find((one) => one.id === place)?.text ?? "";

const marksAt = (ctx: Sight, place: string): readonly string[] => ctx.state.marks.filter((mark) => mark.place === place).map((mark) => `A mark left here by ${mark.by} (tick ${String(mark.tick)}): ${mark.text}`);

function roadsLine(ctx: Sight, place: string): string {
	const roads = ctx.options.roads.filter((road) => road.from === place || road.to === place).map((road) => {
		const to = road.from === place ? road.to : road.from;
		const until = closedUntil(ctx, place, to);
		const toll = tollOf(road, to);
		return `${to} (${String(road.ticks)} ticks${toll > 0 ? `, costs ${String(toll)}` : ""}${until === undefined ? "" : `, closed until tick ${String(until)}`})`;
	});
	return `Roads from here: ${roads.length === 0 ? "none" : roads.join(", ")}.`;
}

/**
 * What a resident reads at the start of its activation: the lines it has not read, then where it stands.
 *
 * @param ctx - The context of the mechanic.
 * @param resident - The resident id.
 * @returns The lines.
 */
export function inputLines(ctx: PlacesCtx, resident: string): readonly InputLine[] {
	const place = ctx.state.at[resident];
	const unread = ctx.state.inbox[resident] ?? [];
	ctx.state.inbox[resident] = [];
	if (place === undefined) return unread;
	const others = presentAt(ctx, place).filter((id) => id !== resident);
	const letters = ctx.options.letters - (ctx.state.sent[resident] ?? 0);
	const status = `Tick ${String(ctx.tick)} of ${String(ctx.ticks)}. You stand at ${place} with ${others.length === 0 ? "nobody" : others.join(", ")}. ${roadsLine(ctx, place)} Letters left: ${String(letters)}.`;
	const first = !ctx.state.briefed.includes(resident);
	if (first) ctx.state.briefed.push(resident);
	return [...(first ? [sightOf(ctx, place)] : []), ...unread, { kind: "status", text: status }];
}
