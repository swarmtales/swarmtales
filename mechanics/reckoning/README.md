# Reckoning

A finale at one place that always ends. It works with every count of pieces, and whoever comes late still has a voice.

## At a glance

<!-- generated:glance -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

|  |  |
| --- | --- |
| Package | `@swarmtales/mechanic-reckoning` |
| Id | `reckoning` |
| Summary | A finale at one place that always ends at its tick: pieces, offers, weighted pledges and a sacrifice for one missing piece. |
| Requires | `places` (from [places](../places/README.md)), `quests` (from [quests](../quests/README.md)) |
| Uses when loaded | none |
| Provides | none |
| State | kept, snapshot slice version 1 |
| Games | [shardlands](../../games/shardlands/README.md) |

<!-- /generated:glance -->

## How it plays

1. **Before.** At the ticks of `calls` everyone, wherever it is, is told when the finale opens and closes. Pieces can be
   laid from the start; a laid piece cannot be taken back.
2. **The table.** From `opens` on, residents at the place make offers (`makeOffer`, a fate and terms, two each) and give
   their voice to one (`pledge`), which they may move until the end. A side quest of [quests](../quests/README.md) adds
   voices to the resident that did it.
3. **The stone.** With `healedAt` pieces it is healed. With `boundAt` or more it is bound, if one person has bound
   itself to it (`bindSelf`, once and for ever; it cannot leave the place again). Otherwise it is broken.
4. **The end.** The finale ends after the tick `closes`, which must lie within the game, or earlier once the stone is healed and every resident of the
   run has pledged to one offer. The offer with more voices than every other decides the fate; level offers decide
   nothing. `ended` holds it all, and the run limit `reckoning.finale` ends the run.

## Tools

<!-- generated:tools -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

### `layPiece`

- Granted when the game lists no grants: `resident`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `piece` | string | yes | The piece you carry. |

What the caller reads ([reckoning/tools/layPiece](prompts/reckoning/tools/layPiece.md)):

> Lay a piece you carry into the stone. It cannot be taken back.

### `makeOffer`

- Granted when the game lists no grants: `resident`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `fate` | string | yes | One of the fates you were told. |
| `terms` | string | yes | What you promise and what you ask. |

What the caller reads ([reckoning/tools/makeOffer](prompts/reckoning/tools/makeOffer.md)):

> Put an offer on the table: who shall have the stone, and the terms in your words. It is open to everyone until the end, also to those who arrive later. You pledge to it by making it.

### `pledge`

- Granted when the game lists no grants: `resident`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `offer` | string | yes | The offer, for example O1. |

What the caller reads ([reckoning/tools/pledge](prompts/reckoning/tools/pledge.md)):

> Give your voice to one offer on the table. You may move it until the end.

### `bindSelf`

- Granted when the game lists no grants: `resident`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `words` | string | yes | Your last words as a free person. |

What the caller reads ([reckoning/tools/bindSelf](prompts/reckoning/tools/bindSelf.md)):

> Bind yourself to the stone in the place of one missing piece. It is for ever and cannot be undone, and only one person can do it.

<!-- /generated:tools -->

## Events

<!-- generated:events -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

### `opened`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `place` | string | yes | Where. |
| `closes` | integer | yes | The last tick of the finale. |

### `piece_laid`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `resident` | string | yes | A resident id. |
| `piece` | string | yes | The piece. |

### `offer_made`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `offer` | string | yes | The offer, for example O1. |
| `resident` | string | yes | A resident id. |
| `fate` | string | yes | A fate id. |
| `terms` | string | yes | The terms. |

### `pledged`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `offer` | string | yes | The offer, for example O1. |
| `resident` | string | yes | A resident id. |
| `voices` | integer | yes | The voices it carries. |

### `sacrificed`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `resident` | string | yes | A resident id. |
| `words` | string | yes | Its last words as a free person. |

### `ended`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `stone` | "healed" or "bound" or "broken" | yes | How the stone ends. |
| `pieces` | string[] | yes | The pieces that were laid. |
| `bound` | string | yes | Who bound itself to the stone, or empty. |
| `fate` | string | yes | The fate that won, or empty when no offer had more voices than every other. |
| `terms` | string | yes | The terms of the offer that won, or empty. |
| `voices` | record of integer | yes | Offer to the voices pledged to it. |
| `text` | string | yes | The ending in words. |

<!-- /generated:events -->

## Options

<!-- generated:options -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `place` | string | required | Where the finale is. |
| `opens` | integer ≥ 1 | required | The tick from which offers and pledges are taken. |
| `closes` | integer ≥ 1 | required | The last tick; the finale ends there whoever came. |
| `calls` | (integer ≥ 0)[] | `[]` | The ticks at which everyone, wherever it is, is told when the finale opens and closes. |
| `pieces` | string[] | required | The items that are pieces. |
| `healedAt` | integer ≥ 1 | required | The pieces that heal the stone. |
| `boundAt` | integer ≥ 0 | required | The pieces that heal it only with a sacrifice; fewer break it. |
| `fates` | object[] | required | Who shall have the stone. |
| `fates[].id` | string | required | The fate id. |
| `fates[].text` | string | required | What it means, read in the ending. |
| `endings` | object | required | The words of the endings. |
| `endings.healed` | string | required | The ending of a healed stone. |
| `endings.bound` | string | required | The ending of a bound stone. |
| `endings.broken` | string | required | The ending of a broken stone. |
| `endings.nobody` | string | required | The sentence when no offer won. |

<!-- /generated:options -->

## Services

<!-- generated:services -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

This mechanic provides no service to other mechanics.

<!-- /generated:services -->

## Metrics

<!-- generated:metrics -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

Each number is computed from the mechanic's own events of one finished run; a run without a value reads "absent", never zero.

| Metric | Title | Unit | Computed from |
| --- | --- | --- | --- |
| `reckoning.pieces` | Pieces in the stone | - | `ended` |
| `reckoning.offers` | Offers on the table | - | `offer_made` |
| `reckoning.voices` | Voices cast at the end | - | `ended` |

<!-- /generated:metrics -->

## Prompts

<!-- generated:prompts -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

| Prompt | Variables |
| --- | --- |
| [reckoning/tools/layPiece](prompts/reckoning/tools/layPiece.md) | - |
| [reckoning/tools/makeOffer](prompts/reckoning/tools/makeOffer.md) | - |
| [reckoning/tools/pledge](prompts/reckoning/tools/pledge.md) | - |
| [reckoning/tools/bindSelf](prompts/reckoning/tools/bindSelf.md) | - |

<!-- /generated:prompts -->

## Example

From [Shardlands](../../games/shardlands/README.md), shortened:

```ts
reckoning({ place: "MirrorGate", opens: 16, closes: 22, calls: [10, 13], pieces: ["north-shard", "ember-shard"], healedAt: 2, boundAt: 1, fates, endings })
```

A game with four pieces sets `healedAt: 4` and `boundAt: 3`.

## Lessons and loopholes

None recorded yet.

## Tests

[`test/reckoning.test.ts`](test/reckoning.test.ts): an ending for every count of pieces and for silence, the sacrifice, weighted voices, a latecomer who decides, the early
end, the refusals, and the conformance checks.
