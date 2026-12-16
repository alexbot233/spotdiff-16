import { createGame, startGame, startNewRound, markClick, allFound } from './world.js';
import { SCENE_W, SCENE_H } from './config.js';

// Stage a deterministic scene for screenshots.
// name: 'start' | 'play' | 'found' | 'end'
export function stageShot(name, seed) {
  const game = createGame(seed);

  if (name === 'start' || !name) {
    // title screen
    game.title = true;
    game.round = 0;
    game.score = 0;
    // prepare a round behind so layout is stable (not shown on title, but harmless)
    startNewRound(game, 0);
    game.title = true; // keep title true
    game.timeElapsed = 0;
    return { game, screen: 'title' };
  }

  // For all gameplay shots, start round 1
  startGame(game);
  // Place cursor somewhere pleasant
  game.cursor.x = SCENE_W * 0.45;
  game.cursor.y = SCENE_H * 0.45;
  game.cursor.panel = 'left';

  if (name === 'play') {
    // A fresh round, nothing found, a small elapsed time
    game.timeElapsed = 37;
    game.score = 0;
    // nudge cursor to first difference area for nice composition
    const d0 = game.roundData.differences[0];
    if (d0) { game.cursor.x = d0.cx; game.cursor.y = d0.cy; game.cursor.panel = 'right'; }
    return { game, screen: 'play' };
  }

  if (name === 'found') {
    // Mark first 3 differences as found (or half)
    const diffs = game.roundData.differences;
    const toFind = Math.min(3, Math.max(2, Math.floor(diffs.length / 2)));
    for (let i = 0; i < toFind; i++) {
      const d = diffs[i];
      // simulate a correct click
      markClick(game, 'left', d.cx, d.cy);
    }
    // reset penalty/time effects from markClick so shot is stable/pretty
    game.timeElapsed = 84;
    // keep score as-is from founds (deterministic)
    // place cursor on next unfound
    const next = diffs.find((_, i) => !game.found.has(i));
    if (next) { game.cursor.x = next.cx; game.cursor.y = next.cy; game.cursor.panel = 'left'; }
    game.finished = false;
    return { game, screen: 'play' };
  }

  if (name === 'end') {
    // Find all differences
    const diffs = game.roundData.differences;
    for (let i = 0; i < diffs.length; i++) {
      const d = diffs[i];
      if (!game.found.has(i)) {
        markClick(game, 'right', d.cx, d.cy);
      }
    }
    // Make deterministic end state
    game.timeElapsed = 126;
    game.finished = true;
    // recompute score deterministically: base per found + bonus based on fixed time
    const base = diffs.length * 100;
    const bonus = Math.max(0, Math.floor(500 - game.timeElapsed * 5));
    const hintBonus = game.hintsLeft * 50;
    game.score = base + bonus + hintBonus;
    return { game, screen: 'end' };
  }

  // fallback
  game.timeElapsed = 10;
  return { game, screen: 'play' };
}
