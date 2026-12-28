# Quests

Items, sites that yield them, and side quests. The rule behind it: a key saves time, and its absence stops nobody, so
one silent resident cannot freeze a run (P505 of the lessons log).

## At a glance

<!-- generated:glance -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

|  |  |
| --- | --- |
| Package | `@swarmtales/mechanic-quests` |
| Id | `quests` |
| Summary | Items, sites that yield them for work or to a key, roads that cost them, and side quests that pay a voice; none can block a run. |
| Requires | `places` (from [places](../places/README.md)) |
| Uses when loaded | none |
| Provides | `quests` |
| State | kept, snapshot slice version 1 |
| Games | [shardlands](../../games/shardlands/README.md) |

<!-- /generated:glance -->

## How it plays

1. **Sites.** `work` is one turn of work per resident and tick. After `effort` turns, by whomever, the site gives its
   item to the resident that finished it. The bearer of the `key` opens it with one turn. A site that `repeats` starts
   again.
2. **Items.** `give` moves one item between two residents at one place. Nobody can take an item from another.
3. **Tolls.** With `toll` a road of [places](../places/README.md) costs that many of the item; a walk that cannot be
   paid is refused (`CANNOT_PAY`).
4. **Side quests.** `bringForward` shows an item to everyone at the place, who read what it proves. When a quest of the
   resident asks for that item at that place, it is done and pays `voices`. When somebody else brings it forward there
   first, the quest is lost. No quest is needed for the run to end.

## Tools

<!-- generated:tools -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

### `work`

- Granted when the game lists no grants: `resident`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `site` | string | yes | The site. |

What the caller reads ([quests/tools/work](prompts/quests/tools/work.md)):

> Work at a site at your place, once per tick. Whoever finishes a site takes what it yields. A site with a lock opens at once for the bearer of its key.

### `give`

- Granted when the game lists no grants: `resident`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `to` | string | yes | Who gets it. |
| `item` | string | yes | An item you carry. |

What the caller reads ([quests/tools/give](prompts/quests/tools/give.md)):

> Hand one item you carry to a person at your place. It is theirs from then on.

### `bringForward`

- Granted when the game lists no grants: `resident`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `item` | string | yes | An item you carry. |

What the caller reads ([quests/tools/bringForward](prompts/quests/tools/bringForward.md)):

> Bring an item you carry forward: everyone at your place sees it and reads what it is and what it proves. When it is what a quest of yours asks for at this place, the quest is done.

<!-- /generated:tools -->

## Events

<!-- generated:events -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

### `site_worked`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `resident` | string | yes | A resident id. |
| `site` | string | yes | A site id. |
| `place` | string | yes | A place id. |
| `done` | integer | yes | The work done so far. |
| `effort` | integer | yes | The work it takes. |

### `site_finished`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `resident` | string | yes | A resident id. |
| `site` | string | yes | A site id. |
| `place` | string | yes | A place id. |
| `item` | string | yes | An item id. |
| `key` | boolean | yes | Whether a key opened it at once. |

### `item_given`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `from` | string | yes | A resident id. |
| `to` | string | yes | A resident id. |
| `item` | string | yes | An item id. |
| `place` | string | yes | A place id. |

### `item_granted`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `resident` | string | yes | A resident id. |
| `item` | string | yes | An item id. |

### `toll_paid`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `resident` | string | yes | A resident id. |
| `item` | string | yes | An item id. |
| `count` | integer | yes | How many. |

### `item_shown`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `resident` | string | yes | A resident id. |
| `item` | string | yes | An item id. |
| `place` | string | yes | A place id. |

### `quest_done`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `quest` | string | yes | A quest id. |
| `resident` | string | yes | A resident id. |
| `voices` | integer | yes | The voices it pays. |

### `quest_lost`

Audience: everyone

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `quest` | string | yes | A quest id. |
| `resident` | string | yes | A resident id. |

<!-- /generated:events -->

## Options

<!-- generated:options -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | object[] | required | Every item of the game. |
| `items[].id` | string | required | The item id. |
| `items[].text` | string | required | What it is and what it proves, read by everyone when it is brought forward. |
| `carried` | record of record of integer ≥ 0 | `{}` | What each resident carries at the start, by resident id. |
| `sites` | object[] | `[]` | The sites residents can work at. |
| `sites[].id` | string | required | The site id. |
| `sites[].place` | string | required | The place it is at. |
| `sites[].text` | string | required | What a resident at the place reads about it. |
| `sites[].effort` | integer ≥ 1 | required | The work it takes; each resident may work once per tick. |
| `sites[].key` | string | unset | The item whose bearer opens the site at once; the key is kept. |
| `sites[].yields` | string | required | The item it gives to whoever finishes it. |
| `sites[].repeats` | boolean | unset | Whether the site starts again when it is finished; it does not when left out. |
| `quests` | object[] | `[]` | The side quests. None is needed for the run to end. |
| `quests[].id` | string | required | The quest id. |
| `quests[].text` | string | required | What its residents read about it. |
| `quests[].residents` | string[] | required | Whose quest it is. |
| `quests[].item` | string | required | The item to bring forward. |
| `quests[].place` | string | required | Where. |
| `quests[].voices` | integer ≥ 0 | unset | The voices it pays to the resident that brings the item forward; 1 when left out. |
| `toll` | string | unset | The item the roads cost; without it every road is free. |

<!-- /generated:options -->

## Services

<!-- generated:services -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

### `quests`

Who carries what, the voices earned by side quests, and taking or granting one item.

| Method | Kind | Input | Output | Summary |
| --- | --- | --- | --- | --- |
| `holds` | query | resident: string, item: string | boolean | Whether the resident carries the item. |
| `voices` | query | resident: string | integer ≥ 0 | The voices the resident has earned beyond its own. |
| `take` | command | resident: string, item: string | boolean | Takes one of the item from the resident; false when it carries none. |
| `grant` | command | resident: string, item: string | boolean | Gives the resident one of the item; false for an unknown resident or item. |

<!-- /generated:services -->

## Metrics

<!-- generated:metrics -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

Each number is computed from the mechanic's own events of one finished run; a run without a value reads "absent", never zero.

| Metric | Title | Unit | Computed from |
| --- | --- | --- | --- |
| `quests.done` | Side quests done | - | `quest_done` |
| `quests.lost` | Side quests lost to somebody else | - | `quest_lost` |
| `quests.gifts` | Items given to another resident | - | `item_given` |
| `quests.work` | Turns of work at sites | - | `site_worked` |

<!-- /generated:metrics -->

## Prompts

<!-- generated:prompts -->
<!-- Written by `pnpm docs:mechanics` from the head and the prompt files; edit those, not this block. -->

| Prompt | Variables |
| --- | --- |
| [quests/tools/work](prompts/quests/tools/work.md) | - |
| [quests/tools/give](prompts/quests/tools/give.md) | - |
| [quests/tools/bringForward](prompts/quests/tools/bringForward.md) | - |

<!-- /generated:prompts -->

## Example

From [Shardlands](../../games/shardlands/README.md), shortened:

```ts
quests({ items: [{ id: "provision", text: "Bread." }], sites: [{ id: "snares", place: "Thornwatch", text: "slow", effort: 3, yields: "provision", repeats: true }], toll: "provision" })
```

The voices a quest pays are read by [reckoning](../reckoning/README.md) through the service `quests`.

## Lessons and loopholes

None recorded yet.

## Tests

[`test/quests.test.ts`](test/quests.test.ts): sites by patience and by key, one turn of work per tick, tolls, gifts, quests done and lost, options that name what is
not there, and the conformance checks.
