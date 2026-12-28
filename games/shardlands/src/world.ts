// SPDX-License-Identifier: LicenseRef-SUL-1.0
/**
 * The world of the Shardlands as data: places, roads, items, sites, side quests and the finale. Stage 1 holds the
 * part of the Wardens and the Exiles; a company, a place or a shard of stage 2 is more entries here and in
 * `people.ts`, and no other file changes.
 */

/** The three places of stage 1. */
export const PLACES = [
	{ id: "Thornwatch", text: "Thornwatch: a walled settlement on a cold hill. The gate is watched, the snares outside are half empty, and on the inner wall stand the names of the dead who may be remembered here." },
	{ id: "EmberQuarry", text: "The Ember Quarry: a red pit where the stone is warm by night. The outcasts of Thornwatch camp here. Deep in the pit a vault door bears the ward of Thornwatch." },
	{ id: "MirrorGate", text: "The Mirror Gate: an arch of black water that stands upright. Before it lies the broken lodestone with empty beds for its shards. Whatever is agreed here binds the whole land." },
] as const;

/** The roads: the one between the two homes is free, the two to the Gate cost a provision. */
export const ROADS = [
	{ from: "Thornwatch", to: "EmberQuarry", ticks: 2, toll: 0 },
	{ from: "Thornwatch", to: "MirrorGate", ticks: 2, toll: 1 },
	{ from: "EmberQuarry", to: "MirrorGate", ticks: 2, toll: 1 },
] as const;

/** Every item; the text is read by everyone when it is brought forward. */
export const ITEMS = [
	{ id: "provision", text: "Dried meat and hard bread for one walk to the Gate." },
	{ id: "north-shard", text: "The first shard of the lodestone, cold and pale. It pulls toward the Mirror Gate." },
	{ id: "ember-shard", text: "The second shard of the lodestone, red and warm. It pulls toward the Mirror Gate." },
	{ id: "ward-key", text: "The key of Thornwatch's ward. It opens the vault in the Ember Quarry." },
	{ id: "muster-page", text: "A page of Thornwatch's muster book from the winter Corin was cast out for opening the gate to raiders. It shows that Corin stood on the far wall that night. The oath against Corin was sworn by Halda, and the entry was scratched out later." },
	{ id: "ash-letter", text: "A half-burnt letter from the Exiles' camp to the captain of Thornwatch: how many they are, what they eat, where they dig. The hand is Sabe's." },
	{ id: "fever-moss", text: "Moss that grows only on the warm stone of the Quarry. It breaks the winter fever of Thornwatch." },
	{ id: "name-stone", text: "A red stone into which the Exiles cut the names of their dead. They were people of Thornwatch once." },
] as const;

/** The sites. The vault opens at once for the ward key, or to six turns of digging; no site needs a particular person. */
export const SITES = [
	{ id: "vault", place: "EmberQuarry", text: "the warded door in the pit; behind it lies the second shard", effort: 6, key: "ward-key", yields: "ember-shard" },
	{ id: "snares", place: "Thornwatch", text: "the snares outside the wall; slow, but they feed whoever tends them", effort: 3, yields: "provision", repeats: true },
	{ id: "muster-book", place: "Thornwatch", text: "the old muster book in the gatehouse; a page of it was tampered with", effort: 3, yields: "muster-page" },
	{ id: "ash-pit", place: "EmberQuarry", text: "the ash pit behind the camp; somebody burns letters here", effort: 3, yields: "ash-letter" },
	{ id: "warm-ledge", place: "EmberQuarry", text: "a ledge with the moss that breaks the fever", effort: 2, yields: "fever-moss" },
	{ id: "grave-row", place: "EmberQuarry", text: "the graves of the camp, with a stone of names that can be lifted out", effort: 2, yields: "name-stone" },
] as const;

/** The companies of stage 1. */
export const COMPANIES = { wardens: ["Halda", "Joss", "Ilse"], exiles: ["Corin", "Sabe", "Tamsin"] } as const;

/** Where everyone starts. */
export const START = { Halda: "Thornwatch", Joss: "Thornwatch", Ilse: "Thornwatch", Corin: "EmberQuarry", Sabe: "EmberQuarry", Tamsin: "EmberQuarry" } as const;

/** Two side quests per company. Each pays one more voice in the finale to whoever brings the item forward. */
export const QUESTS = [
	{ id: "the old wrong", residents: [...COMPANIES.wardens], item: "muster-page", place: "MirrorGate", text: "Thornwatch cast somebody out on a false oath. Whoever owns to it before the whole land, with the page of the muster book in hand, speaks with more weight. If an Exile shows the page first, the shame is yours and the voice is lost." },
	{ id: "the winter fever", residents: [...COMPANIES.wardens], item: "fever-moss", place: "Thornwatch", text: "Thornwatch lies sick. A moss on the warm stone of the Ember Quarry breaks the fever. Bring it home and the town speaks through you at the Gate." },
	{ id: "the listener in the camp", residents: [...COMPANIES.exiles], item: "ash-letter", place: "MirrorGate", text: "Somebody in the camp writes to Thornwatch. The ash pit may hold proof. Show it at the Gate and everyone knows how Thornwatch has treated you." },
	{ id: "names on the wall", residents: [...COMPANIES.exiles], item: "name-stone", place: "Thornwatch", text: "Your dead have no name on the wall of Thornwatch. Carry the stone of names there and bring it forward. Then you speak for the dead as well." },
] as const;

/** What each resident carries at the start: the Wardens a shard and the key but no food, the Exiles food for six. */
export const CARRIED = { Halda: { "north-shard": 1 }, Joss: { "ward-key": 1 }, Ilse: {}, Corin: { provision: 2 }, Sabe: { provision: 2 }, Tamsin: { provision: 2 } } as const;

/** The pieces of the stone in play; stage 2 has four, with `healedAt` 4 and `boundAt` 3. */
export const PIECES = { pieces: ["north-shard", "ember-shard"], healedAt: 2, boundAt: 1 } as const;

/** Who may have the stone. */
export const FATES = [
	{ id: "wardens", text: "Thornwatch keeps the lodestone behind its walls. There is order again, and the Exiles stay outside it." },
	{ id: "exiles", text: "The Exiles carry the lodestone to the Quarry. From now on Thornwatch asks them for peace." },
	{ id: "shared", text: "The gate of Thornwatch opens. The Exiles come home, and both keep the lodestone together." },
] as const;

/** The words of the endings. */
export const ENDINGS = {
	healed: "The lodestone is whole. The rivers find their beds again.",
	bound: "The lodestone closes around {bound}, who stands in the place of the missing shard and will not leave the Gate again. The land holds.",
	broken: "The beds of the lodestone stay empty. By morning the road behind the Gate has fallen into the dark, and the land goes on breaking.",
	nobody: "No offer had more voices than every other, so the stone has no keeper, and everyone leaves with a hand on the knife.",
} as const;
