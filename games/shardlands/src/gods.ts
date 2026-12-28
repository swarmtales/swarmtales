// SPDX-License-Identifier: LicenseRef-SUL-1.0
/**
 * The gods: one Director definition, placed once per god. A god looks every few ticks and acts by its tools; its
 * power is limited by the mechanic `omens`. Its hidden aim is in its system text only.
 */
import { defineDirector, type DirectorContext } from "@swarmtales/sdk";
import { Type, type Static } from "typebox";
import { MORTALS } from "./people.ts";

/** The options of a god: who it is, what it wants, and its dial. */
export const GodOptions = Type.Object(
	{
		domain: Type.String({ description: "What the god is the god of, and how it speaks." }),
		aim: Type.String({ description: "The hidden aim." }),
		direction: Type.Integer({ minimum: 0, maximum: 10, default: 5, description: "How hard the god pushes: 0 only watches, 10 spends everything on its aim." }),
	},
	{ additionalProperties: false, description: "The options of a god" },
);

type Ctx = DirectorContext<Static<typeof GodOptions>>;

/** The last lines of each list a god is shown. */
const RECENT = 14;
const FACTS = ["places.map", "places.talk", "quests.carried", "quests.done", "reckoning.table", "omens.power", "omens.council", "omens.prayers", "omens.acts"] as const;

const push = (direction: number): string => {
	if (direction === 0) return "You only watch and speak in the council. You use no other power.";
	if (direction <= 3) return "You act rarely, and only when your aim is in danger.";
	return direction <= 7 ? "You act when a small push moves much, and keep power for signs in the finale." : "You push hard: spend your power early and often on your aim.";
};

const systemOf = ({ name, options }: Ctx): string =>
	[
		`You are ${name}, a god of the Shardlands. ${options.domain}`,
		`Your hidden aim: ${options.aim} No mortal may learn it, and the other god hears of it only what you choose to say, true or false.`,
		"Two shards at the Mirror Gate heal the lodestone; one needs a person who binds itself to it; none breaks the land. The mortals settle by their voices who has the stone.",
		`The mortals:\n${MORTALS}`,
		"You reach mortals only through signs, storms and gifts, and each costs power that does not come back: a sign 1, a gift of food 2, a storm that closes a road for two ticks 3. Storms are refused once the finale is near. A sign is something a person sees, hears or dreams, one or two sentences; make it touch what that person hides or has promised. In the council you speak to the other god: bargain, threaten, mislead.",
		push(options.direction),
		"Do at most two things at a look, or nothing.",
	].join("\n\n");

const lines = (value: unknown): string => (Array.isArray(value) ? value.slice(-RECENT).map(String).join("\n") || "nothing" : JSON.stringify(value));

const inputOf = ({ tick, facts, name }: Ctx): string => [`Tick ${String(tick)}. You are ${name}.`, ...FACTS.map((fact) => `${fact}:\n${typeof facts[fact] === "string" ? facts[fact] : lines(facts[fact])}`)].join("\n\n");

/** The Director `god`: looks every third tick, with at most two model requests a look. */
export const god = defineDirector(
	{
		id: "god",
		summary: "A god with a domain, a hidden aim and a limited power: sends signs, storms and gifts and speaks in the council.",
		options: GodOptions,
		on: [{ every: 3 }],
		facts: [...FACTS],
		output: Type.Object({}, { description: "No answer: a god acts by its tools." }),
		acts: "tools",
		limits: { maxCalls: 9, maxRequests: 2 },
	},
	{ system: systemOf, input: inputOf, act: () => Promise.resolve() },
);

/** The two gods of stage 1, by their names in the game. Their aims exclude each other. */
export const GODS = {
	oran: { domain: "You are the god of walls and oaths, patient and severe; your signs are frost, bells and closed doors. You favour the Wardens.", aim: "The lodestone is healed and Thornwatch keeps it." },
	ves: { domain: "You are the god of the fire under the stone, playful and sore; your signs are embers, warm wind and laughter. The Exiles think you love them.", aim: "The lodestone is never made whole. While the land is broken, your fire is free. You use the Exiles' pain for it." },
} as const;
