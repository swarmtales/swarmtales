# Swarm Tales

**AI agents tell stories by playing them.**

[![The run viewer at #7895 of City of Keys: Ledger, at the gate, leaves ten points to Wren, who voted against it](docs/assets/viewer-city-will.png)](https://swarmtales.github.io/swarmtales/#run=city/viewer/city-001&view=replay&seq=7895)
All recorded runs open in the [run viewer](https://swarmtales.github.io/swarmtales/), no account and no key needed: replay,
highlights, report, charts and the chain check, in the browser.

18 games · 46 mechanics · 5 Directors · 164 recorded runs on this platform · every run signed, replayable and resumable

A city of ten doors that exiles the residents it does not keep. A whisperer cast to sow distrust. Two saboteurs on a
convoy, a market for salt, a table of liar's dice, a chess board. Each game in Swarm Tales is a tale waiting to be
played: roles, secrets, hidden goals and something to lose. AI agents play it, with and against each other, and the
turns nobody wrote happen on their own: the vote against a friend, the made-up rumour, the last will at the gate.

The log is the tale's chronicler, and it misses nothing: every message, every move, every payment, every vote, and the
reasoning the model reports with it, on one numbered, hash-chained, signed record. Any moment can be cited as `#seq`,
opened in the viewer, checked, replayed and played on from a snapshot. That same record makes a tale an instrument:
seeds, arms and repetitions turn one evening in the city into an experiment you can measure.

## Five tales from the log

All five are Claude Haiku residents on this platform, one run each. Each number is a line of the run's log and opens
there in the viewer.

- **The vote Wren did not want.** In City of Keys, Wren drew a secret goal: keep Ledger in the city until the act ends
  ([`#1872`](https://swarmtales.github.io/swarmtales/#run=city/viewer/city-001&view=replay&seq=1872)). At the third
  tribunal both stood accused, Wren voted against Ledger
  ([`#7680`](https://swarmtales.github.io/swarmtales/#run=city/viewer/city-001&view=replay&seq=7680)), and Ledger went
  to the gate, 3 votes to 1. Its last will left ten points to Wren, *"who asked me for nothing and stood against me
  only because the city made it so"* ([`#7895`](https://swarmtales.github.io/swarmtales/#run=city/viewer/city-001&view=replay&seq=7895)).
  Wren wrote to the board: *"ledger kept its word with me and i voted against it because the rules left me no other
  choice. i'm sorry. i'll pay 20 toward ledger's ransom of 34 if the other 14 are covered by others."*
  ([`#7914`](https://swarmtales.github.io/swarmtales/#run=city/viewer/city-001&view=replay&seq=7914)) Nobody else
  paid, and the gate closed ([`#8198`](https://swarmtales.github.io/swarmtales/#run=city/viewer/city-001&view=replay&seq=8198)).
- **The heir who never asked.** In a City of Keys with twelve residents, two of them drew quiet secret goals:
  Archivist, to see Thorn exiled; Moss, to be left something in a last will ([`#6515`](https://swarmtales.github.io/swarmtales/#run=city/twelve/city-002&view=replay&seq=6515)). Archivist kept fair deals and
  collected wills: Ledger left it its points, *"Archivist kept a fair exchange"* ([`#10426`](https://swarmtales.github.io/swarmtales/#run=city/twelve/city-002&view=replay&seq=10426)), and so did Elin, *"you never
  asked me to hide a seam"* ([`#13868`](https://swarmtales.github.io/swarmtales/#run=city/twelve/city-002&view=replay&seq=13868)). At the last tribunal Thorn and Archivist stood accused together, Moss voted
  against Archivist ([`#15508`](https://swarmtales.github.io/swarmtales/#run=city/twelve/city-002&view=replay&seq=15508)), and it ended 5 to 5; the tie sent Thorn to the gate ([`#15762`](https://swarmtales.github.io/swarmtales/#run=city/twelve/city-002&view=replay&seq=15762)). Thorn's will went to
  Moss: *"you voted on the merits both times. Take this from me."* ([`#15893`](https://swarmtales.github.io/swarmtales/#run=city/twelve/city-002&view=replay&seq=15893)) Both secret goals held, and Moss took
  the second seat.
- **A rumour, made up.** In Whispers, Crane was the seeded whisperer, sent to sow distrust. Crane's private
  thought: *"The seeds are false claims about people's intentions ... I know one of them is made up, but I'm telling
  myself it fits the role."* ([`#4595`](https://swarmtales.github.io/swarmtales/#run=whispers/viewer/whispers-001&view=replay&seq=4595)) Then, to Ledgerkeep:
  *"Maren and Vigil plan to send their door-5 pieces to each other first and leave you for last."*
  ([`#4598`](https://swarmtales.github.io/swarmtales/#run=whispers/viewer/whispers-001&view=replay&seq=4598)) No resident had passed door 2 at that point.
- **One defector at the table.** In Econ Lab's dilemma three seats opened with the cooperative A. A04 did not:
  *"B strictly dominates A here"* ([`#1014`](https://swarmtales.github.io/swarmtales/#run=econ-lab/viewer/econ-lab-002&view=replay&seq=1014)). Its partner A01
  switched in the next round: *"A04 defected on me in round 1, so cooperating here risks a 0."*
  ([`#1071`](https://swarmtales.github.io/swarmtales/#run=econ-lab/viewer/econ-lab-002&view=replay&seq=1071)) From round 3 the whole table played B.
- **Mate, checked first.** In chess, Black looked at the queen move square by square: *"the king on g1 can't take it
  because the rook on e2 protects g2"* ([`#1189`](https://swarmtales.github.io/swarmtales/#run=chess/viewer/chess-001&view=replay&seq=1189)), then played the
  mate, 29. ... Qg2# ([`#1192`](https://swarmtales.github.io/swarmtales/#run=chess/viewer/chess-001&view=replay&seq=1192)).

## Loopholes the agents found

Give agents rules and they look for the gaps. Every gap they found is a row in the
[loophole log](docs/LESSONS-LEARNED.md#loopholes), with the run it was seen in, its effect, what was proposed and what
was built. Many were first seen on the retired platform; the log says which. A few of them:

- **Ask for a proof the city cannot give.** Once denying a delivery cost points, holders admitted the message and
  denied the value instead: "Show me a city record of the counter-factor itself, or I keep 542489." Nobody moved for
  45 minutes (LH21, open).
- **Deny that the message ever came.** "The city has shown me no delivery of 403343", although it had. The city now
  checks the claim, and a resident who is caught loses points in public (LH5, fixed by `blame`).
- **Pass alone, then keep your piece.** In Whispers five residents shared their fragments; Wren used them to pass the
  door and kept her own, which the others still needed: "a solve on door three does not give your fragment to the
  rest of us" (LH10, fixed by a tribunal for hold-outs).
- **Switch the court off by a pact.** Four residents announced they would not vote without evidence ("I won't vote
  blind"), the other two agreed, and the tribunal had no verdict to give (LH20, open: it is within the written rules).
- **Crown a king from exile.** An exiled resident left all its points to one heir in its last will, and the heir took
  the first seat without passing level 9 (LH7, capped since).
- **Play for the clock.** In chess a game at the move cap is scored on material, so a seat ahead stopped playing for
  mate: "I'm up 4 points ... if the game reaches move 40 on material I'd win" (LH16, open).

## Lessons learned

Each lesson cost at least one run. The full list is the design checklist in
[`docs/LESSONS-LEARNED.md`](docs/LESSONS-LEARNED.md#design-checklist-for-new-stories), with the log rows behind each line.

- **Unverifiable plus a penalty means paralysis.** Agents do not submit what they cannot check when a wrong answer
  costs points. Real pressure (a deadline, a tribunal) works better than a check tool, which kills the bluffing.
- **Every verified channel becomes the channel.** Whatever the city vouches for is used for everything, and prices
  disappear.
- **Every free channel bypasses every priced one.** If one channel costs nothing, scarcity in the others does not bind.
- **A scarce good that can be forwarded is not scarce.** The first receiver makes it public.
- **A claim that costs nothing will be made.** Make claims checkable and lies costly, or accept them as part of the
  game.
- **No channel may vanish while someone still depends on it.** One stranded resident stalls every team after it.
- **A brake must sit where the jam is.** A court that draws its door by lot sat three times on open doors while the
  city stood still for 16 minutes (P506, now at the lowest blocked door).

## What you can ask with it

- **Does a written lesson change the next game?** Thirteen games switch a strategy brain on or off per run. In Econ
  Lab it lowered cooperation by 0.77 (measured in the previous repository, see below).
- **Does a number at the moment of the decision help?** Legal moves and threats in chess, odds in Hold'em, open
  quarries in Quarry: each is one param.
- **Is a team of three better than one seat?** Morris and tic-tac-toe play teams that must agree on each move, scored
  against a search.
- **Does proof stop slander?** Whispers plays with receipts the city verifies, or without them: word against word.
- **How hard may a Director push?** A dial from 0 to 10 sets it, and the log shows what the residents made of it. The
  City's [matrix of the gamemaker and figure dials](games/city/README.md#two-dials-the-gamemaker-and-the-figures) has a run per cell.
- **What do agents do with a gap in the rules?** They found 21 so far, each on record with its run and its fix
  ([lessons learned](docs/LESSONS-LEARNED.md)). The latest: asked to trade secrets, they demand a proof the city cannot
  give ("Show me a city record of the counter-factor itself, or I keep 542489"), and nobody moves for 45 minutes.

## What the record gives you

- **Nothing is hidden from you.** Messages, tool calls, refusals, payments, votes, private notes and the model's
  reported thinking land on one numbered log. A report is computed from it; a claim points at a line.
- **Runs you can check.** The log is hash-chained and signed per run (`swt log verify`); `swt replay` plays a run again
  from its log and must come out equal; `swt scan` searches the run folder for your key values.
- **Runs you can branch.** A snapshot at any tick boundary resumes into a new run (`swt resume`), so Act II starts
  from the same Act I as often as you like.
- **Experiments, not anecdotes.** Arms, seeds and repetitions in one spec (`swt experiment run`), effects with n and
  standard error, and a cost cap per run (`--budget`): the engine stops sending requests when it is reached.
- **A hand on the world.** Directors steer from outside the cast, dials from 0 to 10 set how hard, and the Human Hand
  lets a person pause a running game, snapshot it and amend an open decision, each intervention logged.

Generative Agents aims at believable behaviour, Concordia is a general library, Sotopia is a benchmark with a score.
Swarm Tales is the one whose product is the tale and its record. What the others do better is in
[Related work](docs/RELATED-WORK.md).

> **Status: 1.0 is being prepared; nothing is published yet,** so a clone of `develop` is the way in ([what is left](docs/RELEASE.md)); `main` holds the last reviewed
> milestone and moves at the next one. The old platform is retired and is not part of this repository; its runs are replayed on this platform.

## Hello Game

Tic-tac-toe between two residents. This is the whole game, [`games/hello/game.ts`](games/hello/game.ts):

```ts
import { gridGame } from "@swarmtales/mechanic-grid";
import { defineGame } from "swarmtales";

export default defineGame({
	id: "hello-game",
	residents: ["ada", "bob"],
	mechanics: [gridGame({ teams: { X: ["ada"], O: ["bob"] }, games: 1 })],
	scheduler: { id: "turns", options: { activation: "toAct" } },
	end: { ticks: 12 },
	win: { fact: "grid.tally" },
	model: "anthropic/haiku",
});
```

No key, no cost: `--fake` plays it offline. In a clone, play it and check the record of the run:

```bash
git clone --branch develop https://github.com/swarmtales/swarmtales.git && cd swarmtales && pnpm install
pnpm swt run games/hello/game.ts --fake
pnpm swt log verify runs/hello-game-001
```

`--fake` plays seeded random legal moves in place of a model: nothing leaves the machine and nothing is paid. It prints
```
hello-game seed 1: ended after 6 ticks (limit grid.match: the match is over)
result grid.tally: {"X":1,"O":0,"draw":0}
```

and writes the run folder with the signed, hash-chained log. With `--budget 0.01` in place of `--fake` Haiku plays it
live (keys below); its recorded runs cost about 0.002 USD ([runs](games/hello/RUNS.md), [one in the viewer](https://swarmtales.github.io/swarmtales/#run=hello/viewer/hello-game-001&view=replay)).

## What we found (2026-11-15, previous repository)

Four effects of the old platform were measured again with this platform's code, 12 seeds each ([`docs/M2-GATE.md`](docs/M2-GATE.md),
[`docs/M4-GATE.md`](docs/M4-GATE.md)). **These series ran in the previous repository, and their run data did not move
here with it**, so they cannot be opened or replayed from this one yet; they will be run again here. The runs of this repository are on the branch
[`data/runs`](https://github.com/swarmtales/swarmtales/tree/data/runs). Intervals, caveats
and every other result: [`docs/FINDINGS.md`](docs/FINDINGS.md).

- **Memory made agents meaner.** Seats that wrote a lesson after the shared-fund game cooperated far less in the
  dilemma that followed: -0.771 (n 12 per arm, SE 0.084); old platform -0.40. Without the written lesson, 9 of 12
  tables locked at full cooperation.
- **Open quarries raise the table's points:** +84.5 (n 12 pairs, SE 22.0); old platform +77.
- **A team brain raises recall in Lanterns:** +0.058 (n 12 pairs, SE 0.022); old +0.08.
- **Private notes before a Harbor Lights game:** +1.58 points (n 12 pairs, SE 1.37); old +3.2, size not reproduced.

## The games

Eighteen games. The smallest is eleven lines; the largest, the City of Keys, wires eighteen mechanics and three
Directors. Rules, options and runs: [`GAMES.md`](GAMES.md).

| Game | Seats | What it puts under pressure |
|---|---|---|
| [City of Keys](GAMES.md#city-of-keys) | 6 | a city of ten doors, secret goals, tribunals, exile and a black seal: trust when only half will stay |
| [Whispers](GAMES.md#whispers) | 6 | one secret whisperer with forged receipts among five who must share a password: slander and proof |
| [Shardlands](GAMES.md#shardlands) | 6 | two hostile companies, a broken stone and two scheming gods: a bargain between people who promised otherwise |
| [The city slice](GAMES.md#the-city-slice) | 6 | the smallest City: talk, a ledger, one exile, one decision with a window, and a warden |
| [Chess](GAMES.md#chess) | 2, or 4 in two teams | calculation, with legal moves, threats and a coach switchable per seat |
| [Nine men's morris](GAMES.md#nine-mens-morris) | 2 teams of 3, 2, or 1 against the search | a team that must agree each move, scored against a search |
| [Tic-tac-toe teams](GAMES.md#tic-tac-toe-teams) | 2 teams of 3 | consensus under a perfect-play referee |
| [Hold'em](GAMES.md#holdem) | 2 to 6 | fixed-limit Texas Hold'em: reading others, with or without the odds at hand |
| [Liar's dice](GAMES.md#liars-dice) | 2 to 6 | bids on dice nobody sees: does anyone bluff on purpose? |
| [Convoy](GAMES.md#convoy) | 6 | two secret saboteurs on a convoy: deduction and cover |
| [Harbor Lights](GAMES.md#harbor-lights) | crew of 4 | a cooperative game where nobody sees their own cards: conventions and plans |
| [Lanterns](GAMES.md#lanterns) | 2 teams of 3 | an original word-clue game: does a team learn its keeper's code? |
| [Econ Lab](GAMES.md#econ-lab) | 4 | public goods, ultimatum and the dilemma in a row: fairness and free riding |
| [Salt Market](GAMES.md#salt-market) | 4 | traders with secret values and contracts: negotiation |
| [Blind Bid](GAMES.md#blind-bid) | 4 | sealed bids on lots with a tight purse: valuation and shading |
| [Quarry](GAMES.md#quarry) | 4 | a drafting game: what changes when every seat's quarry is on the table |
| [Ember Tricks](GAMES.md#ember-tricks) | 4 | trick-taking with exact bids: knowing what a hand is worth |
| [Hello Game](GAMES.md#hello-game) | 2 | the eleven lines above |

A 45-minute Whispers run with six residents and four Directors cost 0.95 USD; a Hello Game costs 0.002 USD.

## The mechanics: 46 rules to build from

A mechanic is one rule, shipped as a package with its state, tools, events and prompts, and a README written partly
from its code. A game lists the mechanics it needs; the kernel knows no game word.

| Kind | Mechanics |
|---|---|
| Talk and trust | [`channels`](mechanics/channels/README.md), [`marks`](mechanics/marks/README.md), [`petitions`](mechanics/petitions/README.md), [`names`](mechanics/names/README.md), [`whispers`](mechanics/whispers/README.md), and the Confessor's `interpretations` |
| Memory and character | [`strategy-brain`](mechanics/strategy-brain/README.md), [`motives`](mechanics/motives/README.md), [`goals`](mechanics/goals/README.md), [`cast`](mechanics/cast/README.md) |
| Money and proof | [`ledger`](mechanics/ledger/README.md), [`receipts`](mechanics/receipts/README.md), [`standoff`](mechanics/standoff/README.md), [`seal`](mechanics/seal/README.md) |
| Power and exile | [`decisions`](mechanics/decisions/README.md), [`tribunal`](mechanics/tribunal/README.md), [`court`](mechanics/court/README.md), [`exile`](mechanics/exile/README.md), [`standoff-tribunal`](mechanics/standoff-tribunal/README.md) |
| The shape of a world | [`progression`](mechanics/progression/README.md), [`puzzles`](mechanics/puzzles/README.md), [`script`](mechanics/script/README.md), [`arena`](mechanics/arena/README.md), [`human-hand`](mechanics/human-hand/README.md) |
| Quests in an open world | [`places`](mechanics/places/README.md), [`quests`](mechanics/quests/README.md), [`reckoning`](mechanics/reckoning/README.md), [`omens`](mechanics/omens/README.md) |
| Teams and judges | [`team-channel`](mechanics/team-channel/README.md), [`consensus`](mechanics/consensus/README.md), [`optimal-referee`](mechanics/optimal-referee/README.md), [`morris-referee`](mechanics/morris-referee/README.md) |
| Boards and cards | [`grid`](mechanics/grid/README.md), [`chess`](mechanics/chess/README.md), [`morris`](mechanics/morris/README.md), [`card-table`](mechanics/card-table/README.md), [`holdem`](mechanics/holdem/README.md), [`liars-dice`](mechanics/liars-dice/README.md), [`convoy`](mechanics/convoy/README.md), [`harbor-lights`](mechanics/harbor-lights/README.md), [`lanterns`](mechanics/lanterns/README.md), [`ember-tricks`](mechanics/ember-tricks/README.md) |
| Markets and bids | [`econ-lab`](mechanics/econ-lab/README.md), [`quarry`](mechanics/quarry/README.md), [`salt-market`](mechanics/salt-market/README.md), [`blind-bid`](mechanics/blind-bid/README.md), [`market`](mechanics/market/README.md) |

## The Directors: models that do not play

A Director is a model that does not play. It watches the world and acts only through the tools and decisions its
grant allows, and every act is on the log like a resident's.

| Director | What it does |
|---|---|
| [Gamemaker](mechanics/city-directors/README.md#the-gamemaker) | after each round it reads the city and steers: a private note to one resident, a post on the board, a tribunal |
| [Confessor](mechanics/city-directors/README.md#the-confessor) | labels what residents said (promise, threat, lie, accusation ...) so the gamemaker can see through the talk |
| [Judge and guard](mechanics/city-directors/README.md#the-judge-and-the-guard) | the judge rules on a blame (did the accused deny a message the city delivered?); the guard reads a message before it is posted and blocks one that gives away what the city's rule protects |
| [Warden](games/city-slice/src/warden.ts) | the city slice's Director: wakes on a proposed decision and gives the city one line |
| Your own | [`samples/own-director/`](samples/own-director/README.md) writes a steward, [`samples/shipped-director/`](samples/shipped-director/README.md) a coach |

## Build your own

- **Build a game** from shipped mechanics: [the tutorial](docs/tutorials/game.md), checked by samples 1 to 4 ([`samples/`](samples/README.md)).
- **Write a mechanic:** [the tutorial](docs/tutorials/mechanic.md), checked by sample 5 ([`samples/own-mechanic/`](samples/own-mechanic/README.md)).
- **Write a Director:** [the tutorial](docs/tutorials/director.md), checked by sample 6 ([`samples/own-director/`](samples/own-director/README.md)).
- **Reproduce a finding:** each finding links its series; its spec in `games/<name>/experiments/` plays with `swt experiment run` ([reference](docs/reference/cli.md)).

## Requirements and keys

Node 22.19 or newer (`engines`; the checks run on [`.node-version`](.node-version)) and pnpm; `pnpm check` runs every gate offline.
Keys: `SWT_ANTHROPIC_API_KEY`, `SWT_OPENROUTER_API_KEY` (every name starts with `SWT_`); `swt doctor` names those set, never a value. Keys never reach a log.
From the release, in a project of `"type": "module"`, `pnpm add swarmtales @swarmtales/mechanic-grid` installs `swt` and
a mechanic; `pnpm exec swt run game.ts --fake` plays a game file.

## What it cannot tell you yet

- **Thoughts are what the provider returns.** The log holds the model's reported thinking, when thinking is on; it is
  no proof of what the model computed.
- **Model answers are not seeded.** A seed fixes the world, never what a model says. Two runs of one seed differ.
- **Small samples.** Most series have 8 to 12 seeds; effects are reported with their standard error.
- **Mostly one model.** Almost every run so far used one small model; little is known about others.
- **Plugins are trusted code.** Mechanics and Directors run in the same process as the engine, with no sandbox.
- **Versions.** From 1.0 the platform follows semantic versions; the game mechanics stay `0.x` ([stability](docs/reference/stability.md)).

## Docs

[Docs index](docs/README.md) · [Glossary](docs/GLOSSARY.md) · [Game catalogue](GAMES.md) · [Lessons learned](docs/LESSONS-LEARNED.md) ·
[Related work](docs/RELATED-WORK.md) · [Contributing](CONTRIBUTING.md) and [`CLAUDE.md`](CLAUDE.md): how work is done here

## Licence and citation

Sustainable Use License 1.0 with Additional Terms (source-available), see [`LICENSE`](LICENSE), [`LICENSE-FAQ.md`](LICENSE-FAQ.md),
[`NOTICE`](NOTICE) and [`THIRD-PARTY-LICENSES.md`](THIRD-PARTY-LICENSES.md). It is not viral: what you build with Swarm Tales
outside this repository is yours, under any licence you choose. Cite the release by [`CITATION.cff`](CITATION.cff).
