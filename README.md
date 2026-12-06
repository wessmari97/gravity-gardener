[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/wessmari97/gravity-gardener/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/wessmari97/gravity-gardener/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Gravity Gardener

Terraform dead worlds by slingshotting comets and seeding life — an entry for
the make.fun **Best Space Exploration Game** bounty.

You are the gardener of a dying galaxy. Five dead worlds wait on the star
chart, each with a different problem: Frostmere is frozen solid, Cinder is
scorched near overheating, Dusthollow has no oceans at all, Vexmarsh chokes
on toxic skies, and Skerritt wobbles on a wild orbit. Drag from the skiff to
throw comets at them — and watch brown rock turn blue, green and lit.

## The game

- **Comet alchemy is the core mechanic.** Four comet types — Ice, Solar, Bio,
  Crystal — and two comets that touch mid-flight **fuse** into something new:
  Ice + Solar = Balanced Climate, Ice + Bio = Ocean Bloom, Solar + Crystal =
  Energy Crust, and three more. Fusions are the way to bloom a world.
- **Dramatic, visible transformation.** The planet itself changes — oceans
  form, clouds gather, vegetation spreads, lights come on. The draggable
  **Then / Now slider** splits any world dead beside living.
- **Risk and consequence.** Too much Solar overheats, too much Ice freezes,
  thin air unravels without Crystal, a missed comet is lost to the dark, and
  Bio seeds sown on dust just blow away.
- **Every world is a different problem** with its own starting dials and
  challenge, written on its card.
- **The log writes poetry.** The Gardener's Log records every real event as a
  haiku-like line — "First rain in 9,000 years — Frostmere drinks the sky."
- **Living Galaxy Gallery end screen.** Bloom 3 worlds and the gallery opens:
  every saved world with its colours, its haiku, and the fusions that grew it.
- **Upgrades and a mission, always on screen.** Buy Comet Bay, Seed Potency
  and Slingshot Power with ✦ life energy earned by blooming worlds; the
  mission line tracks Bloom 3 worlds with progress pips.

## How to play

Drag from the skiff to aim and release to throw a comet. `1–4` pick a comet
type (or click its card). `T` toggles the Then / Now slider, `M` returns to
the star map, `H` opens the how-to panel. Click a world on the star chart to
garden it. Bloom a world by raising Life to 65, Water to 45, keeping the
temperature mild (35–65°) and the air steady (≥ 40).

## Play it

Static files, no build step, fully offline in desktop Chrome:

```
node serve.ts
```

then open http://localhost:8080 — or serve `game/` with any static server.

Screenshots are staged by `game/src/shots.js` (`?shot=cover|starmap|then-now|end`),
each one playing the real rules forward from a fixed seed.
