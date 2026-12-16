import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createGame, startGame, startNewRound, markClick, useHint, allFound, nextRound } from './world.js';
import { stageShot } from './shots.js';
import {
  W, H, PANEL_Y, PANEL_W, PANEL_H, LEFT_X, RIGHT_X, SCENE_MARGIN, SCENE_W, SCENE_H, BUTTONS
} from './config.js';

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const input = createInput(canvas, renderer.view);
input.setLayout({ LEFT_X, RIGHT_X, PANEL_Y, PANEL_W, PANEL_H, SCENE_MARGIN, SCENE_W, SCENE_H });

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = parseInt(params.get('seed') || '1', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 1;

let game = null;
let shotMode = false;
let lastTime = 0;
let accumulator = 0;
let running = false;

// ---- shot mode support ----
function setupShotMode() {
  shotMode = true;
  const staged = stageShot(shotName, seed);
  game = staged.game;
  // expose deterministic hook for screenshot tooling
  let resolveShot;
  const donePromise = new Promise((resolve) => { resolveShot = resolve; });
  // Callable form: window.__shotDone(flag) returns a promise that resolves after first paint.
  const shotDone = (flag) => donePromise.then(() => flag ?? true);
  // Also make it awaitable directly (some harnesses await window.__shotDone).
  shotDone.then = donePromise.then.bind(donePromise);
  shotDone.catch = donePromise.catch.bind(donePromise);
  shotDone.finally = donePromise.finally ? donePromise.finally.bind(donePromise) : undefined;
  shotDone.promise = donePromise;
  window.__shotDone = shotDone;
  window.__shotReady = false;
  // Render twice to ensure fonts/layout settle, then resolve.
  requestAnimationFrame(() => {
    renderer.draw(game);
    requestAnimationFrame(() => {
      renderer.draw(game);
      window.__shotReady = true;
      resolveShot({ shot: shotName, seed, screen: staged.screen });
    });
  });
}

function setupNormalMode() {
  shotMode = false;
  game = createGame(seed);
  // Start at title screen; prepare first round data so preview logic is safe if needed
  startNewRound(game, 0);
  game.title = true;
  game.timeElapsed = 0;
  game.score = 0;
  game.found = new Set();
  game.foundOrder = [];
  wireInput();
  running = true;
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function hitButton(lx, ly) {
  for (const [name, b] of Object.entries(BUTTONS)) {
    if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) return name;
  }
  return null;
}

function wireInput() {
  input.on('clickScene', (panel, x, y, logical) => {
    if (!game) return;

    // Button clicks (using logical coords passed through)
    if (logical) {
      const btn = hitButton(logical.x, logical.y);
      if (btn === 'hint') { handleAction('hint'); return; }
      if (btn === 'restart') { handleAction('restart'); return; }
      if (btn === 'newRound') { handleAction('next'); return; }
    }

    if (game.title) {
      // start game on any click
      beginPlay();
      return;
    }
    if (game.finished) {
      // allow clicking empty area to do nothing; buttons handled above
      return;
    }
    if (panel === 'left' || panel === 'right') {
      // move cursor to click location too
      game.cursor.x = x;
      game.cursor.y = y;
      game.cursor.panel = panel;
      markClick(game, panel, x, y);
    }
  });

  input.on('action', (name) => {
    handleAction(name);
  });

  input.attach();
}

function handleAction(name) {
  if (!game) return;
  if (name === 'confirm') {
    if (game.title) { beginPlay(); return; }
    if (game.finished) { /* no-op, N advances */ return; }
    markClick(game, game.cursor.panel, game.cursor.x, game.cursor.y);
    return;
  }
  if (name === 'hint') {
    if (game.title) return;
    const d = useHint(game);
    if (d) {
      // move cursor to hinted difference as feedback
      game.cursor.x = d.cx;
      game.cursor.y = d.cy;
    }
    return;
  }
  if (name === 'next') {
    if (game.title) { beginPlay(); return; }
    nextRound(game);
    return;
  }
  if (name === 'restart') {
    game = createGame((seed + Math.floor(Math.random() * 1000)) >>> 0);
    beginPlay();
    return;
  }
}

function beginPlay() {
  startGame(game);
}

function loop(now) {
  if (!running) return;
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  renderer.draw(game);
  requestAnimationFrame(loop);
}

function update(dt) {
  if (!game || game.title || game.finished) {
    // still allow cursor movement on title? not necessary
    return;
  }
  // timer
  game.timeElapsed += dt;

  // cursor movement
  const mv = input.movement();
  const speed = 260; // pixels per second
  if (mv.dx !== 0 || mv.dy !== 0) {
    // normalize diagonal
    let ddx = mv.dx;
    let ddy = mv.dy;
    if (ddx !== 0 && ddy !== 0) {
      const inv = 1 / Math.sqrt(2);
      ddx *= inv; ddy *= inv;
    }
    game.cursor.x += ddx * speed * dt;
    game.cursor.y += ddy * speed * dt;
    clampCursor();
  }

  // panel switching via Q/E or Tab? not required; but allow left/right edge to switch panels
  // Also allow Tab key handling through keydown? We'll handle with raw key state.
  // Quick panel toggle when pressing Tab is handled as keydown in input; but easier here via keys
}

function clampCursor() {
  if (game.cursor.x < 0) {
    // move to other panel if coming from right
    if (game.cursor.panel === 'right') {
      game.cursor.panel = 'left';
      game.cursor.x = SCENE_W - 2;
    } else {
      game.cursor.x = 0;
    }
  }
  if (game.cursor.x > SCENE_W) {
    if (game.cursor.panel === 'left') {
      game.cursor.panel = 'right';
      game.cursor.x = 2;
    } else {
      game.cursor.x = SCENE_W;
    }
  }
  if (game.cursor.y < 0) game.cursor.y = 0;
  if (game.cursor.y > SCENE_H) game.cursor.y = SCENE_H;
}

// Handle tab to switch panels (added as a small global listener so we don't complicate input module)
window.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    if (!game || game.title) return;
    game.cursor.panel = game.cursor.panel === 'left' ? 'right' : 'left';
  }
});

// Resize on orientation change
window.addEventListener('resize', () => {
  if (game) renderer.draw(game);
});

// Boot
if (shotName) {
  setupShotMode();
} else {
  setupNormalMode();
}
