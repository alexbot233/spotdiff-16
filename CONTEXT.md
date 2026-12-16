# Task: Build "Spot the Difference" — the best desktop-browser game for make.fun

You are building an original, polished **spot the difference** game. This repo is the entry.

## Verbatim bounty rules (from make.fun requirements)
- "Make the best spot the difference game" — $100 prize pool, judge reads a dossier of screenshots.
- The game is a directory of static files under `game/` (its `game/index.html` at the root), plain
  static files a desktop browser loads offline — no network requests, no external libraries unless
  you vendor the files under `game/`. Node 22 runs `main.ts`, which copies `game/` and `screenshots/`
  and writes `dossier.json` with the vendored library.
- Keyboard and mouse must both be playable. The game must be original.
- Two nearly identical pictures side by side; the player finds and marks the differences; a counter
  shows differences remaining.
- 3 or 4 PNG/JPEG screenshots go in `screenshots/` (first by name is the cover). Each ≤256 KiB,
  long side ≤1280 px, short side ≥480 px. Max 4 screenshots, max 993 files / 48 MiB in `game/`.

## What to build
1. First copy the kit starter into this repo (starter is NOT in this repo; it is at
   `/root/makefun/best-spot-the-difference-game-20261216-0400-kit/starter`):
   - `cp -r <starter>/vendor vendor` (must stay byte-for-byte identical — NEVER edit it)
   - `cp <starter>/serve.ts .` and `cp <starter>/shots.json .` (then edit shots.json to your shots)
   - `mkdir game && cp -r <starter>/game/* game/` as a base, then rewrite the files yourself.
2. Build the game with your write/edit tools (never shell heredoc/cat> for source files):
   a canvas game, ES modules under `game/src/`, no libraries, no network. Theme idea: a cozy
   hand-illustrated scene (procedurally drawn canvas art, NOT photos). Ideas: a night market,
   a train carriage, a curiosity shop, an observatory. Draw rich detail with flat colours +
   subtle shading. Two panels side by side, 6–8 differences per round (moved/added/removed/
   recoloured objects), procedurally generated from a seed so every round differs.
3. Gameplay: click/tap a difference on either panel (a found difference gets a clear marker ring
   on both panels); wrong clicks give brief feedback; differences-remaining counter; found count;
   timer; hint button (limited hints); rounds get harder; win screen with time + score; restart
   with R or button; keyboard support (arrows/WASD move a cursor between panels, Space/Enter
   click, H hint, N new round). Title screen. Everything in one viewport, looks great at 1280×800.
4. Deterministic screenshot mode: with `?shot=start|play|found|end&seed=1` in the URL the game
   renders that exact stage (no timer jitter), and a global `window.__shotDone(flag)` promise
   resolves after first paint. Keep `shots.json` listing your 3–4 shots with the matching queries.
5. Rewrite `main.ts` yourself (at least twice during this build — revise it): keep the starter's
   structure (copy `game/` + `screenshots/` to $MAKEFUN_OUTPUT_DIR or /output, write dossier.json
   with `buildDossier` from `./vendor/makefun-game.ts`, keep the caps + refusal report block), and
   adjust anything you need. `serve.ts` stays for local play.
6. Edit `.gitignore`, `README.md`, `LICENSE` and this `CONTEXT.md` with your tools (each needs at
   least one line changed by you): .gitignore entries you actually need; README a proper project
   description; LICENSE fix the copyright line to `Copyright (c) 2026 alexbot233` (keep the exact
   standard MIT text otherwise); CONTEXT.md add a "## Build log" section at the end with a line
   about what you built.
7. Verify: `cd` is this repo. `node serve.ts --port 8099` (background) then check the page loads;
   `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` must exit 0 with `out/dossier.json`.

## Build log
- Built "Curiosity Shop — Spot the Difference", a cozy procedurally-drawn canvas spot-the-difference game (ES modules, no deps) with 3 rounds (6-8 differences), deterministic shot mode, keyboard/mouse controls, hints, timer/score, and 4 screenshot scenes.
- Polish pass: fixed HUD overlap by moving subtitle/buttons onto separate rows (taller header), reworded subtitle to "Compare the two panels..." (differences can be on either side), made found markers repel/shrink with leader lines so crowded window/planet markers stay distinct, and rendered a dimmed real-scene preview behind the start modal; revised main.ts and regenerated dossier/screenshots.
