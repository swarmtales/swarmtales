# Places

A map of places joined by roads. A resident hears who stands at its place and nobody else, so two groups on one map
live two different days until somebody walks, writes or leaves a mark.

## At a glance

<!-- generated:glance -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

|  |  |
| --- | --- |
| Package | `@swarmtales/mechanic-places` |
| Id | `places` |
| Summary | A map of places joined by roads: residents travel in ticks, hear who stands with them, leave marks and send letters that arrive late. |
| Requires | none |
| Uses when loaded | none |
| Provides | `places` |
| State | kept, snapshot slice version 1 |
| Games | [shardlands](../../games/shardlands/README.md) |

<!-- /generated:glance -->

## How it plays

1. **Standing.** `start` gives each resident its place. `say` reaches everyone there, `whisper` one of them; both count
   toward `linesPerTick`.
2. **Walking.** `travel` takes the ticks of the road. The walker is suspended on the way: it is not woken, hears nothing
   and costs no model call. On arrival it reads the text of the place and every mark left there.
3. **Marks and letters.** `leaveMark` leaves one lasting text per resident and place. `sendLetter` reaches anyone after
   the ticks of the shortest walk to where it stands or is going, and is refused where no road leads; each resident has `letters` of them.
4. **Roads.** A walk has a `toll` in the direction of `to` and a `tollBack` the other way, numbers this mechanic only reports in `departed`; [quests](../quests/README.md)
   collects it. Another mechanic can close a road for some ticks through the service `places`; whoever is on it walks on.

## Tools

<!-- generated:tools -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

### `travel`

- Granted when the game lists no grants: `resident`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `to` | string | yes | The place to walk to. |

What the caller reads ([places/tools/travel](prompts/places/tools/travel.md)):

> Set out on a road to another place. You leave at once, the walk takes the ticks the road says, and while you walk you hear nobody and nobody hears you.

### `say`

- Granted when the game lists no grants: `resident`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `text` | string | yes | What you say. |

What the caller reads ([places/tools/say](prompts/places/tools/say.md)):

> Say something aloud. Everyone who stands at your place hears it; nobody elsewhere does.

### `whisper`

- Granted when the game lists no grants: `resident`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `to` | string | yes | Who hears it. |
| `text` | string | yes | What you say. |

What the caller reads ([places/tools/whisper](prompts/places/tools/whisper.md)):

> Say something to one person at your place. Nobody else hears it.

### `leaveMark`

- Granted when the game lists no grants: `resident`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `text` | string | yes | What the mark says. |

What the caller reads ([places/tools/leaveMark](prompts/places/tools/leaveMark.md)):

> Leave one lasting written mark at your place, signed with your name. Everyone who arrives later reads it. You may leave one mark per place.

### `sendLetter`

- Granted when the game lists no grants: `resident`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `to` | string | yes | Who gets it. |
| `text` | string | yes | What the letter says. |

What the caller reads ([places/tools/sendLetter](prompts/places/tools/sendLetter.md)):

> Send a letter to one person, wherever they are. It takes as long as the walk between you, and your letters are few.

<!-- /generated:tools -->

## Events

<!-- generated:events -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

### `departed`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `resident` | string | yes | A resident id. |
| `from` | string | yes | A place id. |
| `to` | string | yes | A place id. |
| `arrives` | integer | yes | The tick of the arrival. |
| `toll` | integer | yes | What the road costs. |

### `arrived`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `resident` | string | yes | A resident id. |
| `place` | string | yes | A place id. |

### `said`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `from` | string | yes | A resident id. |
| `place` | string | yes | A place id. |
| `text` | string | yes | The text. |
| `heard` | string[] | yes | Who stood there. |

### `whispered`

Audience: `human`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `from` | string | yes | A resident id. |
| `to` | string | yes | A resident id. |
| `place` | string | yes | A place id. |
| `text` | string | yes | The text. |

### `mark_left`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `by` | string | yes | A resident id. |
| `place` | string | yes | A place id. |
| `text` | string | yes | The text. |

### `letter_sent`

Audience: `human`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `from` | string | yes | A resident id. |
| `to` | string | yes | A resident id. |
| `text` | string | yes | The text. |
| `due` | integer | yes | The tick it arrives in. |

### `letter_arrived`

Audience: `human`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `from` | string | yes | A resident id. |
| `to` | string | yes | A resident id. |
| `text` | string | yes | The text. |

### `road_closed`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `from` | string | yes | A place id. |
| `to` | string | yes | A place id. |
| `until` | integer | yes | The first tick the road is open again. |

<!-- /generated:events -->

## Options

<!-- generated:options -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `places` | object[] | required | The places of the map. |
| `places[].id` | string | required | A place id. |
| `places[].text` | string | required | What someone who arrives sees. |
| `roads` | object[] | `[]` | The roads between the places. |
| `roads[].from` | string | required | A place id. |
| `roads[].to` | string | required | A place id. |
| `roads[].ticks` | integer ≥ 1 | required | The length of the walk. |
| `roads[].toll` | integer ≥ 0 | `0` | What the walk to `to` costs; a mechanic that listens to `departed` collects it. |
| `roads[].tollBack` | integer ≥ 0 | unset | What the walk back to `from` costs; nothing when left out. |
| `start` | record of string | required | Where each resident starts, by resident id. |
| `letters` | integer ≥ 0 | `3` | The letters each resident may send in the run. |
| `linesPerTick` | integer ≥ 1 | `2` | How often a resident may speak in a tick, aloud and in whispers together. |
| `maxChars` | integer ≥ 1 | `600` | The longest line, mark or letter in characters. |

<!-- /generated:options -->

## Services

<!-- generated:services -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

### `places`

Where the residents stand, the roads between the places, and a voice at a place or to one resident.

| Method | Kind | Input | Output | Summary |
| --- | --- | --- | --- | --- |
| `where` | query | resident: string | string | The place the resident stands at; empty while it is on a road or when the id is unknown. |
| `present` | query | place: string | string[] | The residents that stand at the place, in the game's order. |
| `places` | query | - | string[] | The ids of all places. |
| `toll` | query | from: string, to: string | integer or null | What the road between two places costs; null when no road joins them. |
| `announce` | command | place: string, text: string | null | Tells everyone who stands at the place, or everyone on the map when `place` is empty. |
| `tell` | command | resident: string, text: string | null | Tells one resident, wherever it is; it reads the line at its next activation. |
| `close` | command | from: string, to: string, ticks: integer ≥ 1 | boolean | Closes a road for some ticks; false when no road joins the places or the road is closed already. |

<!-- /generated:services -->

## Metrics

<!-- generated:metrics -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

Each number is computed from the mechanic's own events of one finished run; a run without a value reads "absent", never zero.

| Metric | Title | Unit | Computed from |
| --- | --- | --- | --- |
| `places.journeys` | Journeys | - | `departed` |
| `places.letters` | Letters sent | - | `letter_sent` |
| `places.marks` | Marks left | - | `mark_left` |

<!-- /generated:metrics -->

## Prompts

<!-- generated:prompts -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

| Prompt | Variables |
| --- | --- |
| [places/tools/travel](prompts/places/tools/travel.md) | - |
| [places/tools/say](prompts/places/tools/say.md) | - |
| [places/tools/whisper](prompts/places/tools/whisper.md) | - |
| [places/tools/leaveMark](prompts/places/tools/leaveMark.md) | - |
| [places/tools/sendLetter](prompts/places/tools/sendLetter.md) | - |

<!-- /generated:prompts -->

## Example

From [Shardlands](../../games/shardlands/README.md), shortened:

```ts
places({ places: [{ id: "Thornwatch", text: "Cold." }, { id: "MirrorGate", text: "Black water." }], roads: [{ from: "Thornwatch", to: "MirrorGate", ticks: 2, toll: 1 }], start: { Halda: "Thornwatch" } })
```

A place or a road more is one entry more.

## Lessons and loopholes

None recorded yet.

## Tests

[`test/places.test.ts`](test/places.test.ts): who hears whom, walks, marks, letters over one and two roads, the refusals, a map that does not hold together,
and the conformance checks.
