# Run plan: the first live run of Shardlands

One live run of stage 1 (issue [#27](https://github.com/swarmtales/swarmtales/issues/27)), committed before the run. The
owner gave the go for the game and a test on Haiku on 2026-12-28. It is a single run with purpose `exploratory`: it
tests no effect and is no series. A change of this plan after the run starts is a deviation: it is written into the
run's README and never moves the cap.

The run plays from a clean clone. `$RUNS` is a folder outside the work tree, laid out as the data branch. The ledger is
`games/shardlands-ledger.jsonl` (cap line `{"capUsd":1.5}`).

| # | Run | Command | Cap | Expected |
|---|---|---|---:|---:|
| 1 | Stage 1, both gods at their default, seed 7 | `swt run games/shardlands/game.ts --seed 7 --provider anthropic --model claude-haiku-5-5 --thinking low --budget 1.50 --ledger games/shardlands-ledger.jsonl --purpose exploratory --out $RUNS/shardlands/first` | 1.50 | 0.40 to 0.90 |

What the run is read for: do the companies trade early, is any side quest played, do the gods meddle and against each
other, does anybody keep or break a promise, and does the finale hold a bargain.

After the run: `swt log verify`, `swt scan` and `swt report --game` of the folder, a `README.md` with digest
highlights, loopholes, problems and solutions, a row in `games/shardlands/RUNS.md`, the folder pushed to `data/runs`,
and new problems and loopholes in `docs/LESSONS-LEARNED.md`. Stage 2 starts only after the owner has read the report.

**Deviation, 2026-12-28.** Row 1 was started from a cloud session, and every request was refused with a 403: the key
belongs to another organization than the session. Nothing was spent and no model played (P509). Row 1 stays as it is
and is played outside a cloud session.
