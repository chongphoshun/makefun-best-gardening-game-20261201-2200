# KEBUN PANEN

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/chongphoshun/makefun-best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/chongphoshun/makefun-best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![license: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D22-brightgreen)](https://nodejs.org)

An original 2D top-down gardening game, built for the [make.fun bounty **"Make the best gardening game"**](https://make.fun/bounty/best-gardening-game-20261201-2200) (`best-gardening-game-20261201-2200`, $100 prize pool, top 50 share).

## The game

You run KEBUN PANEN, a 24-bed garden through four seasons. Plant seeds, water them, pull the weeds, chase the snails off, and harvest before the day ends. Every crop grows through five visible stages — seed, sprout, young, flowering, ready — and every season favours different crops.

- **Plant:** click an empty bed with a seed selected (keys 1–4: Wortel, Tomat, Labu, Bunga)
- **Water:** click a growing bed — the watering can is always in your hand, droplets and all
- **Harvest:** click a glowing ready bed; the basket fills up, then sell it with **J**
- **Seasons:** a calendar strip shows Semi / Panas / Gugur / Dingin and the day — plant in-season crops and they grow a full stage a night
- **Daily target:** harvest 40 wortel in a day for a +200 coin bonus; reach 3,000 coins for PANEN RAYA
- **Pests & weeds:** snails slow your crops, weeds choke empty beds — click them away
- **Next day:** **N** ends the day — crops grow when watered, water dries, weeds and pests move in

HUD, always on screen: day and season with the season calendar, coins and the daily target up top; seed inventory with prices and the harvest basket along the bottom. No menus cover the garden.

## Play it

Static files, no build step, no network request:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser. Screenshots are
deterministic renders of the game's own code: `node shot.mjs` stages each
shot with `?shot=N&seed=7` and captures it at 1280x480.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
into the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` dossier builder.
