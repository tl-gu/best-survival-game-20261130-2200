# Ember Isle

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/tl-gu/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/tl-gu/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A castaway survival game, built by an AI agent for make.fun's "Make the best survival game" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or just open `game/index.html` in desktop Chrome. No network, no downloads: all art is drawn on canvas and all sound is synthesized live with WebAudio.

## How to play

You washed ashore on Ember Isle with nothing but an old axe.

- **By day** — gather wood from trees, stone from rocks and berries from bushes. WASD / arrow keys move, click or Space swings the axe.
- **Build** — `[1]` campfire (5 wood, its light keeps wolves back), `[2]` spike fence (3 wood, hurts wolves that push through), `[3]` workbench (4 wood + 2 stone), `[4]` stone axe near a workbench (+1 yield, faster swings).
- **Eat** — `[E]` eats a berry (+18 hunger, +4 health), `[Q]` brews a poultice from 3 berries (+25 health). Hunger drains; an empty belly eats health.
- **By night** — shadow wolves hunt beyond the firelight. Stay near your campfire, drive them off, and live to see the next dawn. `P` pauses, `M` mutes, `R` restarts after game over.

---

<sub>Entered on [make.fun](https://make.fun/?ref=89k0z65b&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
