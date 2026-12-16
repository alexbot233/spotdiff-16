import { createRandom, pick, shuffle, range } from './random.js';
import { SCENE_W, SCENE_H, ROUNDS_TOTAL, BASE_DIFFERENCES, HINTS_PER_ROUND, HIT_RADIUS } from './config.js';
import { makePalette, buildSceneObjects } from './scene.js';

// A difference describes what changed on the RIGHT panel relative to the LEFT.
export function createGame(seed) {
  const rand = createRandom(seed);
  return {
    seed,
    round: 0, // 0-based
    totalRounds: ROUNDS_TOTAL,
    roundData: null,
    found: new Set(),
    foundOrder: [],
    score: 0,
    hintsLeft: HINTS_PER_ROUND,
    wrongMarks: [], // {x,y,side,t}
    timeElapsed: 0,
    finished: false,
    title: true,
    // for cursor/keyboard
    cursor: { x: SCENE_W / 2, y: SCENE_H / 2, panel: 'left' },
    // internal rng for particles/idle
    rand,
  };
}

export function roundDifferences(roundIndex) {
  return Math.min(BASE_DIFFERENCES + roundIndex, 8);
}

export function startNewRound(game, roundIndex) {
  game.round = roundIndex;
  game.found = new Set();
  game.foundOrder = [];
  game.hintsLeft = HINTS_PER_ROUND;
  game.wrongMarks = [];
  game.timeElapsed = 0;
  game.finished = false;
  game.title = false;
  // Derive a per-round seed so rounds differ but are deterministic.
  const roundSeed = (game.seed ^ ((roundIndex + 1) * 0x9e3779b1)) >>> 0;
  game.roundData = buildRound(roundSeed, roundDifferences(roundIndex), roundIndex);
  // place cursor near center
  game.cursor.x = game.roundData.differences[0]?.cx ?? SCENE_W / 2;
  game.cursor.y = game.roundData.differences[0]?.cy ?? SCENE_H / 2;
  game.cursor.panel = 'left';
}

export function startGame(game) {
  game.score = 0;
  startNewRound(game, 0);
}

export function nextRound(game) {
  const next = game.round + 1;
  if (next >= game.totalRounds) {
    // loop back with a fresh derived seed for replayability
    game.seed = (game.seed + 101) >>> 0;
    startNewRound(game, 0);
  } else {
    startNewRound(game, next);
  }
}

export function allFound(game) {
  return game.roundData && game.found.size >= game.roundData.differences.length;
}

export function markClick(game, panel, x, y) {
  // x,y in scene coords
  if (game.title || game.finished) return { kind: 'none' };
  const diffs = game.roundData.differences;
  for (let i = 0; i < diffs.length; i++) {
    if (game.found.has(i)) continue;
    const d = diffs[i];
    const dx = x - d.cx;
    const dy = y - d.cy;
    const r = d.r || HIT_RADIUS;
    if (dx * dx + dy * dy <= r * r) {
      game.found.add(i);
      game.foundOrder.push(i);
      // score: base + speed bonus handled by caller using time
      const base = 100;
      game.score += base;
      if (allFound(game)) {
        game.finished = true;
        // time bonus
        const bonus = Math.max(0, Math.floor(500 - game.timeElapsed * 5));
        const hintBonus = game.hintsLeft * 50;
        game.score += bonus + hintBonus;
      }
      return { kind: 'hit', index: i };
    }
  }
  // miss
  game.wrongMarks.push({ x, y, panel, t: game.timeElapsed });
  game.timeElapsed += WRONG_PENALTY_SECONDS;
  game.score = Math.max(0, game.score - 15);
  return { kind: 'miss' };
}

export function useHint(game) {
  if (game.title || game.finished) return null;
  if (game.hintsLeft <= 0) return null;
  const diffs = game.roundData.differences;
  const remaining = [];
  for (let i = 0; i < diffs.length; i++) if (!game.found.has(i)) remaining.push(i);
  if (remaining.length === 0) return null;
  // pick the one closest to cursor for a helpful feel
  let best = remaining[0];
  let bestDist = Infinity;
  for (const i of remaining) {
    const d = diffs[i];
    const dx = d.cx - game.cursor.x;
    const dy = d.cy - game.cursor.y;
    const dist = dx * dx + dy * dy;
    if (dist < bestDist) { bestDist = dist; best = i; }
  }
  game.hintsLeft--;
  game.score = Math.max(0, game.score - 25);
  return diffs[best];
}

// ---------- Scene / round building ----------

function buildRound(seed, diffCount, roundIndex) {
  const rand = createRandom(seed);
  // Pick a palette mood based on seed/round
  const moods = ['nightShop', 'observatory', 'trainCabin'];
  const mood = moods[(seed + roundIndex) % moods.length];
  const palette = makePalette(mood, rand);

  // Build a base list of scene objects (drawn in order)
  const objects = buildSceneObjects(rand, palette, mood);

  // Choose which objects to mutate as differences.
  // We only pick objects that are marked mutable and have a center.
  const mutable = objects.map((o, i) => ({ o, i })).filter(({ o }) => o.mutable);
  const shuffled = shuffle(rand, mutable.map(m => m.i));
  const chosen = shuffled.slice(0, Math.min(diffCount, shuffled.length));

  // Apply mutations to produce right-panel overrides.
  // Each difference is {index, kind, override, cx, cy, r}
  const differences = [];
  const rightOverrides = new Map(); // index -> modified object
  const removed = new Set();
  const additions = []; // extra objects drawn only on right

  for (let n = 0; n < chosen.length; n++) {
    const idx = chosen[n];
    const obj = objects[idx];
    const kind = pick(rand, ['recolor', 'moved', 'missing', 'resized', 'addedDetail']);
    const diff = applyMutation(rand, obj, kind, n, palette);
    if (diff.type === 'override') {
      rightOverrides.set(idx, diff.rightObj);
      differences.push({ index: idx, kind: diff.kind, cx: diff.cx, cy: diff.cy, r: diff.r });
    } else if (diff.type === 'missing') {
      removed.add(idx);
      differences.push({ index: idx, kind: 'missing', cx: diff.cx, cy: diff.cy, r: diff.r });
    } else if (diff.type === 'added') {
      additions.push(diff.rightObj);
      differences.push({ index: -1, kind: 'added', cx: diff.cx, cy: diff.cy, r: diff.r, addedObj: diff.rightObj });
    }
  }

  // If we somehow got too few (small scene), pad with color-swaps on any object
  let guard = 0;
  while (differences.length < diffCount && guard < 50) {
    guard++;
    const idx = Math.floor(rand() * objects.length);
    if (removed.has(idx) || rightOverrides.has(idx)) continue;
    const obj = objects[idx];
    if (!obj.mutable) continue;
    const diff = applyMutation(rand, obj, 'recolor', guard + 100, palette);
    if (diff.type === 'override') {
      rightOverrides.set(idx, diff.rightObj);
      differences.push({ index: idx, kind: diff.kind, cx: diff.cx, cy: diff.cy, r: diff.r });
    }
  }

  return {
    seed,
    mood,
    palette,
    objects,
    rightOverrides,
    removed,
    additions,
    differences,
    width: SCENE_W,
    height: SCENE_H,
  };
}

function applyMutation(rand, obj, kind, n, palette) {
  const cx = obj.cx ?? (obj.x ?? 0) + (obj.w ?? 40) / 2;
  const cy = obj.cy ?? (obj.y ?? 0) + (obj.h ?? 40) / 2;
  const r = obj.r ?? Math.max(28, Math.min(60, Math.max(obj.w ?? 40, obj.h ?? 40) * 0.45));

  if (kind === 'missing') {
    return { type: 'missing', kind: 'missing', cx, cy, r };
  }

  if (kind === 'moved') {
    const dx = (rand() < 0.5 ? -1 : 1) * (18 + rand() * 28);
    const dy = (rand() < 0.5 ? -1 : 1) * (10 + rand() * 20);
    const rightObj = cloneObj(obj);
    shiftObj(rightObj, dx, dy);
    return { type: 'override', kind: 'moved', rightObj, cx: cx + dx, cy: cy + dy, r };
  }

  if (kind === 'resized') {
    const scale = rand() < 0.5 ? 0.65 : 1.45;
    const rightObj = cloneObj(obj);
    scaleObj(rightObj, scale, cx, cy);
    return { type: 'override', kind: 'resized', rightObj, cx, cy, r: Math.max(24, r * scale) };
  }

  if (kind === 'addedDetail') {
    // add a small extra object near this one on the right only
    const ax = cx + (rand() - 0.5) * 60;
    const ay = cy + (rand() - 0.5) * 40;
    const colors = [palette.accent, palette.accent2, palette.warm, palette.cool, '#f7a1c4', '#ffd166'];
    const col = pick(rand, colors);
    const kind2 = pick(rand, ['star', 'bow', 'dot', 'diamond']);
    const rightObj = { type: 'sticker', kind: kind2, x: ax, y: ay, size: 10 + rand() * 8, color: col, mutable: false, cx: ax, cy: ay, r: 22 };
    return { type: 'added', kind: 'added', rightObj, cx: ax, cy: ay, r: 22 };
  }

  // recolor (default)
  const rightObj = cloneObj(obj);
  const newColor = pick(rand, [palette.accent, palette.accent2, palette.warm, palette.cool, '#f28b82', '#81c995', '#fdd663', '#aecbfa', '#d7aefb']);
  recolorObj(rightObj, newColor);
  return { type: 'override', kind: 'recolor', rightObj, cx, cy, r };
}

function cloneObj(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function shiftObj(obj, dx, dy) {
  if (typeof obj.x === 'number') obj.x += dx;
  if (typeof obj.y === 'number') obj.y += dy;
  if (typeof obj.cx === 'number') obj.cx += dx;
  if (typeof obj.cy === 'number') obj.cy += dy;
  if (obj.points) {
    obj.points = obj.points.map(p => ({ x: p.x + dx, y: p.y + dy }));
  }
  if (obj.x1 !== undefined) { obj.x1 += dx; obj.x2 += dx; obj.y1 += dy; obj.y2 += dy; }
}

function scaleObj(obj, s, cx, cy) {
  const scalePt = (x, y) => ({ x: cx + (x - cx) * s, y: cy + (y - cy) * s });
  if (typeof obj.x === 'number' && typeof obj.w === 'number') {
    const p = scalePt(obj.x, obj.y);
    obj.x = p.x; obj.y = p.y; obj.w *= s; obj.h *= s;
  }
  if (typeof obj.r === 'number' && obj.type === 'planet') { obj.r *= s; }
  if (typeof obj.size === 'number') obj.size *= s;
  if (typeof obj.radius === 'number') obj.radius *= s;
  if (obj.points) obj.points = obj.points.map(p => scalePt(p.x, p.y));
  if (obj.x1 !== undefined) {
    const p1 = scalePt(obj.x1, obj.y1); const p2 = scalePt(obj.x2, obj.y2);
    obj.x1 = p1.x; obj.y1 = p1.y; obj.x2 = p2.x; obj.y2 = p2.y;
  }
}

function recolorObj(obj, color) {
  // replace the most "prominent" color field
  if (obj.color) obj.color = color;
  else if (obj.fill) obj.fill = color;
  else if (obj.shade) obj.shade = color;
  else obj.color = color;
}
