# ember-tide-duel

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/thunderawk/ember-tide-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/thunderawk/ember-tide-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember & Tide** — a two-player fighting game on a dojo rooftop at dusk. Kira the Ember Fist (a bulky brawler with a rising-flame uppercut) faces Raka the Tide Blade (a tall swordsman whose blade out-ranges her fists but recovers slower). Three moves each with distinct reach and recovery, blocking with chip damage, a meter that charges specials, hit-stop, hit sparks, screen shake, and a best-of-3 match with a 60-second round timer. Two players on one keyboard, or one player against a CPU sparring partner.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no network — every file the game loads sits under `game/`.

## Controls

- **P1 — Kira:** A/D move · W jump · S block · F jab · G heavy · H special (Rising Flame)
- **P2 — Raka:** ←/→ move · ↑ jump · ↓ block · J jab · K heavy · L special (Whirlpool Spin)
- **Title screen:** 1 — two players · 2 — versus CPU
- **Match end:** R — rematch · T — title screen

Hold away from your opponent (or down) to block. Specials need half a meter; meter builds as you deal and take damage.

## How it is built

Plain static files under `game/` — no build step, no network, no libraries. The fight runs on a fixed 60 Hz tick (`game/src/combat.js`: movement, attacks, blocking, hit-stop, knockback, meter), two original fighters with per-fighter reach tables (`game/src/fighters.js`), a CPU opponent that approaches, blocks and jumps in (`game/src/ai.js`), canvas art drawn from shapes in a dusk palette — torii gate, lanterns, drifting embers (`game/src/stage.js`, `game/src/render.js`), particles and screen shake (`game/src/particles.js`), and synthesized WebAudio sounds (`game/src/audio.js`). `main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library. Screenshots are real frames of the game, taken with `?shot=cover|clash|ko|winner`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
