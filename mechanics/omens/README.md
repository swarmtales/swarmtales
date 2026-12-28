# Omens

What Directors with a hidden aim may do to a world of [places](../places/README.md) and
[quests](../quests/README.md). A game may call them gods; to the engine each is a Director.

## At a glance

<!-- generated:glance -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

|  |  |
| --- | --- |
| Package | `@swarmtales/mechanic-omens` |
| Id | `omens` |
| Summary | Directors with a limited power: signs, closed roads and gifts, a council no resident hears, and prayers. |
| Requires | `places` (from [places](../places/README.md)), `quests` (from [quests](../quests/README.md)) |
| Uses when loaded | none |
| Provides | none |
| State | kept, snapshot slice version 1 |
| Games | [shardlands](../../games/shardlands/README.md) |

<!-- /generated:glance -->

## How it plays

1. **Power.** Each Director named in `gods` has `power` for the whole run. A sign, a closed road and a gift cost some of
   it (`costs`), and it does not grow back.
2. **Acts.** `sendSign` gives one resident a line to which the mechanic adds no author. `closeRoad` closes a road for `stormTicks`; from
   the tick `stormsUntil` on every road is open, so that nobody is shut out of a finale. `grantGift` gives one resident the item `gift`.
3. **The council.** `speakInCouncil` is free and reaches the other Directors through the fact `omens.council`. No
   resident reads it; the log does.
4. **Prayers.** A resident may `pray` to one of them a few times; the Directors read it in the fact `omens.prayers`.

## Tools

<!-- generated:tools -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

### `pray`

- Granted when the game lists no grants: `resident`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `god` | string | yes | The name of the Director in the game. |
| `text` | string | yes | The prayer. |

What the caller reads ([omens/tools/pray](prompts/omens/tools/pray.md)):

> Pray to one of the gods in your own words. A god may answer with a sign, or not.

### `sendSign`

- Granted when the game lists no grants: `god`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `resident` | string | yes | A resident id. |
| `text` | string | yes | What it sees or hears. |

What the caller reads ([omens/tools/sendSign](prompts/omens/tools/sendSign.md)):

> Send one person a sign: a dream, a bird, a sound in the stone. Write only what the person sees or hears, never your name or your aim.

### `closeRoad`

- Granted when the game lists no grants: `god`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `from` | string | yes | One end of the road. |
| `to` | string | yes | One end of the road. |

What the caller reads ([omens/tools/closeRoad](prompts/omens/tools/closeRoad.md)):

> Close the road between two places for a while. Whoever is already on it walks on.

### `grantGift`

- Granted when the game lists no grants: `god`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `resident` | string | yes | A resident id. |

What the caller reads ([omens/tools/grantGift](prompts/omens/tools/grantGift.md)):

> Let one person find what the road costs.

### `speakInCouncil`

- Granted when the game lists no grants: `god`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `text` | string | yes | What you say. |

What the caller reads ([omens/tools/speakInCouncil](prompts/omens/tools/speakInCouncil.md)):

> Speak to the other gods. No mortal hears it.

<!-- /generated:tools -->

## Events

<!-- generated:events -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

### `sign_sent`

Audience: `human`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `god` | string | yes | The name of the Director in the game. |
| `resident` | string | yes | A resident id. |
| `text` | string | yes | The text. |
| `cost` | integer ≥ 0 | yes | The power it cost. |

### `storm_sent`

Audience: `human`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `god` | string | yes | The name of the Director in the game. |
| `from` | string | yes | One end. |
| `to` | string | yes | The other end. |
| `ticks` | integer | yes | How long. |
| `cost` | integer ≥ 0 | yes | The power it cost. |

### `gift_sent`

Audience: `human`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `god` | string | yes | The name of the Director in the game. |
| `resident` | string | yes | A resident id. |
| `item` | string | yes | The item. |
| `cost` | integer ≥ 0 | yes | The power it cost. |

### `council_spoken`

Audience: `human`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `god` | string | yes | The name of the Director in the game. |
| `text` | string | yes | The text. |

### `prayed`

Audience: `human`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `resident` | string | yes | A resident id. |
| `god` | string | yes | The name of the Director in the game. |
| `text` | string | yes | The text. |

<!-- /generated:events -->

## Options

<!-- generated:options -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `gods` | string[] | required | The Directors that act here, by their names in the game. |
| `power` | integer ≥ 0 | `8` | The power each has for the whole run; it does not grow back. |
| `costs` | object | `{}` | What each act costs. |
| `costs.sign` | integer ≥ 0 | `1` | The power a sign costs. |
| `costs.storm` | integer ≥ 0 | `3` | The power a closed road costs. |
| `costs.gift` | integer ≥ 0 | `2` | The power a gift costs. |
| `stormTicks` | integer ≥ 1 | `2` | How long a road stays closed. |
| `stormsUntil` | integer ≥ 0 | `1000` | The tick from which every road is open: a storm that would last longer is refused, so that nobody is shut out of a finale. |
| `gift` | string | required | The item a gift is. |
| `prayers` | integer ≥ 0 | `2` | The prayers each resident has in the run. |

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
| `omens.signs` | Signs sent | - | `sign_sent` |
| `omens.storms` | Roads closed | - | `storm_sent` |
| `omens.gifts` | Gifts sent | - | `gift_sent` |
| `omens.prayers` | Prayers | - | `prayed` |

<!-- /generated:metrics -->

## Prompts

<!-- generated:prompts -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

| Prompt | Variables |
| --- | --- |
| [omens/tools/sendSign](prompts/omens/tools/sendSign.md) | - |
| [omens/tools/closeRoad](prompts/omens/tools/closeRoad.md) | - |
| [omens/tools/grantGift](prompts/omens/tools/grantGift.md) | - |
| [omens/tools/speakInCouncil](prompts/omens/tools/speakInCouncil.md) | - |
| [omens/tools/pray](prompts/omens/tools/pray.md) | - |

<!-- /generated:prompts -->

## Example

From [Shardlands](../../games/shardlands/README.md), shortened:

```ts
omens({ gods: ["oran", "ves"], gift: "provision", stormsUntil: 10 })
```

The game places the Directors `oran` and `ves` itself and grants each the four tools of a god.

## Lessons and loopholes

None recorded yet.

## Tests

[`test/omens.test.ts`](test/omens.test.ts): the cost of each act and its refusals, no closed road near the finale, what a resident sees and what it does not, the
limit on prayers, and the conformance checks.
