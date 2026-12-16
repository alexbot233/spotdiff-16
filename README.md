# Curiosity Shop — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/alexbot233/spotdiff-16/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/alexbot233/spotdiff-16/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A cozy, hand-illustrated **spot the difference** browser game built for the [make.fun](https://make.fun) bounty. Compare two nearly-identical panels of a night-time curiosity/observatory shop and mark every difference you can find.

## How to play

- **Goal:** Find all the differences between the left (original) and right (changed) panel.
- **Mouse:** Click on a difference on either panel.
- **Keyboard:** Use Arrow keys or WASD to move the cursor between panels, then press **Space/Enter** to mark.
- **Hints:** Press **H** (or click the Hint button) to reveal a hint (limited per round).
- **Rounds:** Press **N** for a new round. Press **R** to restart.
- A wrong click adds a small time penalty. Found differences are ringed on both panels.

The game has 3 rounds that get progressively harder (6–8 differences), with a timer, score, and a win summary.

## Tech

- Plain static files under `game/` (no build step, no external libraries, no network requests).
- Procedurally drawn canvas art (deterministic per seed) — every round is generated from a seed.
- ES modules, keyboard + mouse playable, works offline in any modern desktop browser.

## Run locally

```sh
node serve.ts --port 8099
# then open http://localhost:8099
```

## Deterministic screenshot mode

Append `?shot=start|play|found|end&seed=1` to the URL to render a fixed scene. The page sets `window.__shotReady` and resolves `window.__shotDone(flag)` after the first paint.

## Build the dossier

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/game/, out/screenshots/, out/dossier.json
```

## Project layout

- `game/` — the playable static game (`index.html` + `src/*.js`)
- `screenshots/` — 4 JPEG screenshots for the bounty dossier
- `main.ts` — copies the entry to the output dir and builds `dossier.json`
- `serve.ts` — tiny local static server for development
- `vendor/makefun-game.ts` — vendored make.fun dossier builder (unchanged)
- `shots.json` — screenshot scene definitions

---

<sub>Entered on [make.fun](https://make.fun/?ref=d5a50dzy&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
