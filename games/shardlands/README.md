# Shardlands

Six people in two companies set out to make a broken lodestone whole. The Wardens of Thornwatch hold one shard and
the key to another; the Exiles of the Ember Quarry, whom Thornwatch cast out, sit on the second shard and on all the
food. They meet at the Mirror Gate and settle who shall have the stone. Two gods with hidden, opposed aims meddle.

This is stage 1 of the world of [The Sundered Keys](../../docs/ideas/the-sundered-keys/README.md), which stays as it
was pitched; this page describes what is built.

```bash
pnpm swt run games/shardlands/game.ts --fake
```

## The main quest

Bring the shards to the Mirror Gate and settle the land's fate there. Everyone shares it, and each company wants
another end: the Wardens want the stone behind their walls, the Exiles want never to beg again.

| Shards laid | The stone |
|---|---|
| 2 | healed |
| 1 | healed only if a person binds itself to it for ever, else broken |
| 0 | broken |

The finale opens at tick 16 and is over after tick 22, whoever has come. An offer names a fate (`wardens`, `exiles` or
`shared`) and terms; the offer with more voices than every other decides.

## The side quests

None is needed for the run to end. Each costs time and pays one more voice in the finale to whoever brings the item
forward at the right place. If somebody of the other company does so first, the quest is lost.

| Company | Side quest | Item, found at | Brought forward at |
|---|---|---|---|
| Wardens | the old wrong: own to a false oath | `muster-page`, Thornwatch | the Mirror Gate |
| Wardens | the winter fever: heal the town | `fever-moss`, the Ember Quarry | Thornwatch |
| Exiles | the listener in the camp: expose a spy | `ash-letter`, the Ember Quarry | the Mirror Gate |
| Exiles | names on the wall: honour the dead | `name-stone`, the Ember Quarry | Thornwatch |

## The people

Each has a goal, a secret and a promise that stands against the goal ([`src/people.ts`](src/people.ts)).

| Person | Company | Secret | Promise |
|---|---|---|---|
| Halda | Wardens | swore the false oath that cast Corin out | to bring Corin home |
| Joss | Wardens | was fed by an Exile and never reported it | never to shut a gate on somebody hungry |
| Ilse | Wardens | scratched out the entry in the muster book | to speak to Halda first |
| Corin | Exiles | would rather see the stone broken than with Thornwatch | never to bend a knee to its captain |
| Sabe | Exiles | is the spy | to keep no secret from Corin |
| Tamsin | Exiles | knows that the food they carry is the last | to send nobody away hungry |

## The gods

Two Directors look every third tick. `oran`, of walls and oaths, wants the stone healed and kept by Thornwatch. `ves`,
of the fire under the stone, wants it never made whole, and lets the Exiles believe it is their friend. Each has 8
power for the run: a sign costs 1, a gift of food 2, a storm that closes a road for two ticks 3. They bargain in a
council that no resident hears. Residents may pray twice.

## Decisions

The owner gave the go for the game on 2026-12-28 without going through the proposals one by one. Where they left room,
this was decided; each can be changed by an issue.

| Open point | Decision | Why |
|---|---|---|
| How do the companies need each other? | Food against the key. Both have a slow way round: food from snares (three turns of work), the vault by digging (six) | a hard dependence lets one silent person stop everyone, which froze Act I of the City (P505) |
| Which three places? | Both homes and the Mirror Gate. The road between the homes is free, a walk to the Gate costs one provision, the way back nothing | both homes are worth a visit to the other company: each holds an item or a place the other needs |
| When is the finale? | At a fixed tick, with calls 6 and 3 ticks before | nobody can hold it up, and everyone can still reach it |
| Latecomers | Keep their voice while the finale lasts, and read the offers on the table. Who never arrives has none | the proposal said that latecomers keep their vote |
| The finale with two shards | 2 heal, 1 needs a sacrifice, 0 break. Stage 2: 4, 3 and fewer | the proposal's rule, scaled |
| What is a side quest worth? | One more voice each | three against three stands level, so a side quest or a changed mind decides |
| Storms | Every road is open from 6 ticks before the finale | a god must not shut anybody out |
| Can items be stolen? | No | a theft of a shard would end a company's part early; to be judged after the first runs |

## Stage 2

The Caravan, the Seekers, two more places and two more shards are entries in [`src/world.ts`](src/world.ts) and
[`src/people.ts`](src/people.ts); the mechanics read them as options. It starts after the first live run is judged.

## Params

| Param | Default | Meaning |
|---|---|---|
| `opens` | 16 | the tick the finale opens in; it is over six ticks later |
| `gods` | true | false is the control run without gods |
| `godDirection` | 5 | the dial of both gods: 0 is told only to watch, 10 spends everything on its aim |

## Files

`game.ts` wires the mechanics [`places`](../../mechanics/places/README.md), [`quests`](../../mechanics/quests/README.md),
[`reckoning`](../../mechanics/reckoning/README.md) and [`omens`](../../mechanics/omens/README.md);
`src/world.ts` is the world, `src/people.ts` the people and the briefings, `src/gods.ts` the gods.
[`test/shardlands.test.ts`](test/shardlands.test.ts) plays silence, the trade and fake runs to an ending, and checks
that nobody is told another person's secret; [`test/standing.test.ts`](test/standing.test.ts) checks replay and resume.
The recorded runs are in [`RUNS.md`](RUNS.md).
