# the-clockwork-conservatory

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/kuxinCN/the-clockwork-conservatory/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/kuxinCN/the-clockwork-conservatory/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**The Clockwork Conservatory** — a complete point & click adventure in a single dawn.

Pim, a little robot gardener with a sprout in his glass head, wakes an hour before sunrise. If the Heart Bloom has not drunk and basked by the time the sun arrives, the conservatory sleeps forever. Explore three hand-painted scenes (the Greenhouse, the pitch-dark Potting Shed, the Canopy above the glass), talk to Moss the tortoise — sixty-one dawns old and full of hints — and solve a chain of four puzzles:

1. **A jar of light** — catch fireflies in an empty jar to light the dark shed.
2. **The songless pump** — find the missing crank and fit it, then fill the watering can.
3. **Sweet for shiny** — trade honeycomb to the bees guarding a brass key.
4. **Water and sunlight** — water the Bloom and unlock the dome winch so it can bask.

Everything is drawn in code on a canvas — scenes, characters, item icons — with generated sound effects, a walk-to-point character, a full dialogue system, an inventory with item combinations, and a proper ending. No assets, no network, no libraries: just `game/index.html` and two JavaScript modules.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Or hand the entry to the grader the way make.fun runs it:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/game, out/screenshots, out/dossier.json
```

The game also carries its own playthrough test: open `game/index.html?test=1` in a browser and it plays the whole solution by itself, ending with `TEST PASS` in the title.

---

<sub>Entered on [make.fun](https://make.fun/?ref=q1d9mkrx&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
