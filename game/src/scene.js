// Builds and draws a cozy "Curiosity Observatory Shop" scene procedurally.
// The scene is a list of drawable objects. Each object has a type and properties.
// The right panel is drawn with overrides/removals/additions applied.

import { pick, shuffle } from './random.js';
import { SCENE_W, SCENE_H } from './config.js';

export function makePalette(mood, rand) {
  // Base palettes; small random nudges give variety per round.
  const bases = {
    nightShop: {
      wall: '#2b2f3f',
      wall2: '#343a52',
      floor: '#5a4638',
      floor2: '#6b5646',
      trim: '#8a6a4f',
      shelf: '#7a5a42',
      shelfDark: '#5a3f2f',
      accent: '#f2c14e',
      accent2: '#7ed4a6',
      warm: '#f4a261',
      cool: '#7db7e8',
      windowSky: '#0f1b33',
      windowSky2: '#1a2f55',
      moon: '#f6f1d5',
      star: '#fff6b8',
      cloth: '#8e6aa8',
      plant: '#5fa46a',
      plant2: '#3f7f55',
      bookA: '#c45d5d',
      bookB: '#5b8fc9',
      bookC: '#6ab07a',
      bookD: '#d4a34a',
      metal: '#b8c2cc',
      glass: '#9fd3e8',
      lamp: '#ffd27a',
      cat: '#2f2f35',
      wood: '#9a6f4f',
      woodDark: '#6e4b35',
      paper: '#f2ead8',
      rug: '#7a4a5a',
      rug2: '#a06a7a',
    },
    observatory: {
      wall: '#232a3a',
      wall2: '#2e3a55',
      floor: '#4a4a52',
      floor2: '#5a5a64',
      trim: '#7a7f8f',
      shelf: '#6a5a4a',
      shelfDark: '#4e4035',
      accent: '#ffd166',
      accent2: '#8bd3dd',
      warm: '#f4a261',
      cool: '#7db7e8',
      windowSky: '#081226',
      windowSky2: '#14264a',
      moon: '#f6f1d5',
      star: '#fff6b8',
      cloth: '#5f7ea8',
      plant: '#6aa86f',
      plant2: '#3f7f55',
      bookA: '#c86b6b',
      bookB: '#6a9ad4',
      bookC: '#6ab07a',
      bookD: '#d4a34a',
      metal: '#c8d2dc',
      glass: '#a8d8ea',
      lamp: '#ffe08a',
      cat: '#4a3f3a',
      wood: '#8a6a52',
      woodDark: '#5e4638',
      paper: '#efe6d2',
      rug: '#4f5f7a',
      rug2: '#7a8fb0',
    },
    trainCabin: {
      wall: '#3a2f2a',
      wall2: '#4a3a32',
      floor: '#6a5544',
      floor2: '#7a6554',
      trim: '#b08a5a',
      shelf: '#8a6446',
      shelfDark: '#5f4330',
      accent: '#f2c14e',
      accent2: '#9ad1a3',
      warm: '#f4a261',
      cool: '#9cc7e8',
      windowSky: '#142033',
      windowSky2: '#243a5a',
      moon: '#f6f1d5',
      star: '#fff6b8',
      cloth: '#7a5a6a',
      plant: '#6aa86f',
      plant2: '#3f7f55',
      bookA: '#c45d5d',
      bookB: '#5b8fc9',
      bookC: '#6ab07a',
      bookD: '#d4a34a',
      metal: '#c0b8a8',
      glass: '#a8d8ea',
      lamp: '#ffd27a',
      cat: '#3a2f2f',
      wood: '#a0704e',
      woodDark: '#6e4b35',
      paper: '#f2ead8',
      rug: '#6a4a3a',
      rug2: '#9a6a55',
    },
  };
  const b = bases[mood] || bases.nightShop;
  // tiny nudge helper
  const nudge = (hex, amt) => tweak(hex, (rand() - 0.5) * amt);
  const p = {};
  for (const k of Object.keys(b)) p[k] = nudge(b[k], 18);
  // keep some anchors stable-ish
  p.moon = '#f6f1d5';
  p.star = '#fff6b8';
  p.lamp = '#ffd27a';
  return p;
}

function tweak(hex, amt) {
  const c = hexToRgb(hex);
  const r = clamp(Math.round(c.r + amt), 0, 255);
  const g = clamp(Math.round(c.g + amt), 0, 255);
  const b = clamp(Math.round(c.b + amt), 0, 255);
  return rgbToHex(r, g, b);
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map(x => x + x).join('') : h;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

export function buildSceneObjects(rand, p, mood) {
  const W = SCENE_W;
  const H = SCENE_H;
  const objs = [];

  const add = (o) => { objs.push(o); return o; };

  // Wall
  add({ type: 'rect', x: 0, y: 0, w: W, h: H, color: p.wall, mutable: false });
  // wall subtle panels
  for (let i = 0; i < 4; i++) {
    add({ type: 'rect', x: 10 + i * 150, y: 20, w: 130, h: 180, color: p.wall2, mutable: false, alpha: 0.35 });
  }
  // floor
  add({ type: 'rect', x: 0, y: H - 170, w: W, h: 170, color: p.floor, mutable: false });
  // floor planks
  for (let i = 0; i < 8; i++) {
    add({ type: 'line', x1: 0, y1: H - 170 + i * 24, x2: W, y2: H - 170 + i * 24, color: p.floor2, w: 2, mutable: false, alpha: 0.5 });
  }
  // baseboard
  add({ type: 'rect', x: 0, y: H - 178, w: W, h: 10, color: p.trim, mutable: false });

  // Window (big, shows night sky)
  const win = { x: 330, y: 60, w: 240, h: 220 };
  add({ type: 'rect', x: win.x - 8, y: win.y - 8, w: win.w + 16, h: win.h + 16, color: p.woodDark, mutable: false });
  add({ type: 'rect', x: win.x, y: win.y, w: win.w, h: win.h, color: p.windowSky, mutable: false });
  add({ type: 'rect', x: win.x, y: win.y + win.h * 0.55, w: win.w, h: win.h * 0.45, color: p.windowSky2, mutable: false, alpha: 0.8 });
  // stars
  const starCount = 18 + Math.floor(rand() * 10);
  for (let i = 0; i < starCount; i++) {
    const sx = win.x + 10 + rand() * (win.w - 20);
    const sy = win.y + 10 + rand() * (win.h - 50);
    const sr = 1.5 + rand() * 2.5;
    add({ type: 'star', x: sx, y: sy, r: sr, color: p.star, mutable: (i % 4 === 0), cx: sx, cy: sy, rHit: 18 });
  }
  // moon
  const moonX = win.x + 55 + rand() * 60;
  const moonY = win.y + 45 + rand() * 25;
  add({ type: 'moon', x: moonX, y: moonY, r: 22, color: p.moon, mutable: true, cx: moonX, cy: moonY, rHit: 30 });
  // a planet
  const planetX = win.x + 160 + rand() * 40;
  const planetY = win.y + 70 + rand() * 40;
  add({ type: 'planet', x: planetX, y: planetY, r: 12 + rand() * 6, color: p.accent2, ring: p.accent, mutable: true, cx: planetX, cy: planetY, rHit: 26 });
  // window crossbars
  add({ type: 'rect', x: win.x + win.w / 2 - 4, y: win.y, w: 8, h: win.h, color: p.wood, mutable: false });
  add({ type: 'rect', x: win.x, y: win.y + win.h / 2 - 4, w: win.w, h: 8, color: p.wood, mutable: false });
  // curtains
  add({ type: 'curtain', x: win.x - 20, y: win.y - 10, w: 38, h: win.h + 50, color: p.cloth, side: 'left', mutable: true, cx: win.x - 2, cy: win.y + 100, rHit: 34 });
  add({ type: 'curtain', x: win.x + win.w - 18, y: win.y - 10, w: 38, h: win.h + 50, color: p.cloth, side: 'right', mutable: true, cx: win.x + win.w + 2, cy: win.y + 100, rHit: 34 });

  // Wall frame left
  add({ type: 'frame', x: 60, y: 70, w: 90, h: 110, color: p.wood, inner: p.paper, mutable: true, cx: 105, cy: 125, rHit: 45 });
  add({ type: 'framePic', x: 70, y: 82, w: 70, h: 86, color: p.cool, mutable: true, cx: 105, cy: 125, rHit: 36 });
  // small frame
  add({ type: 'frame', x: 180, y: 95, w: 70, h: 70, color: p.woodDark, inner: p.paper, mutable: true, cx: 215, cy: 130, rHit: 34 });
  add({ type: 'framePic', x: 188, y: 103, w: 54, h: 54, color: p.warm, mutable: true, cx: 215, cy: 130, rHit: 28 });

  // Hanging lamp
  add({ type: 'lamp', x: 270, y: 0, w: 60, h: 120, color: p.lamp, metal: p.metal, mutable: true, cx: 300, cy: 110, rHit: 40 });

  // Shelf on left wall
  const shelfY = 320;
  add({ type: 'rect', x: 30, y: shelfY, w: 250, h: 16, color: p.shelf, mutable: false });
  add({ type: 'rect', x: 30, y: shelfY + 16, w: 250, h: 6, color: p.shelfDark, mutable: false });
  // books on shelf
  const bookColors = [p.bookA, p.bookB, p.bookC, p.bookD, p.accent, p.cool];
  let bx = 45;
  for (let i = 0; i < 7; i++) {
    const bw = 18 + rand() * 10;
    const bh = 50 + rand() * 30;
    const col = bookColors[i % bookColors.length];
    add({ type: 'book', x: bx, y: shelfY - bh, w: bw, h: bh, color: col, mutable: true, cx: bx + bw / 2, cy: shelfY - bh / 2, rHit: 28 });
    bx += bw + 4;
  }
  // globe on shelf
  add({ type: 'globe', x: 230, y: shelfY - 58, r: 26, color: p.cool, base: p.woodDark, mutable: true, cx: 230, cy: shelfY - 58, rHit: 34 });

  // Lower shelf/table surface
  const tableY = 470;
  add({ type: 'rect', x: 20, y: tableY, w: 320, h: 18, color: p.shelf, mutable: false });
  add({ type: 'rect', x: 35, y: tableY + 18, w: 18, h: 120, color: p.shelfDark, mutable: false });
  add({ type: 'rect', x: 305, y: tableY + 18, w: 18, h: 120, color: p.shelfDark, mutable: false });

  // Telescope on table
  add({ type: 'telescope', x: 70, y: tableY - 10, color: p.metal, accent: p.accent, mutable: true, cx: 110, cy: tableY - 60, rHit: 50 });

  // Bottle on table
  add({ type: 'bottle', x: 200, y: tableY - 70, w: 28, h: 70, color: p.glass, liquid: p.accent2, mutable: true, cx: 214, cy: tableY - 35, rHit: 30 });
  // Small jar
  add({ type: 'jar', x: 250, y: tableY - 45, w: 34, h: 45, color: p.glass, lid: p.woodDark, mutable: true, cx: 267, cy: tableY - 22, rHit: 28 });

  // Plant on right side floor/table
  add({ type: 'plant', x: 500, y: 430, pot: p.warm, leaf: p.plant, leaf2: p.plant2, mutable: true, cx: 500, cy: 390, rHit: 45 });

  // Rug
  add({ type: 'rug', x: 300, y: H - 110, w: 260, h: 80, color: p.rug, border: p.rug2, mutable: true, cx: 430, cy: H - 70, rHit: 55 });

  // Cat on rug
  add({ type: 'cat', x: 410, y: H - 120, color: p.cat, collar: p.accent, mutable: true, cx: 430, cy: H - 140, rHit: 45 });

  // Clock on wall
  add({ type: 'clock', x: 520, y: 320, r: 34, color: p.paper, rim: p.wood, mutable: true, cx: 520, cy: 320, rHit: 38 });

  // Hanging stars (decor)
  add({ type: 'hangingStar', x: 120, y: 200, size: 16, color: p.accent, mutable: true, cx: 120, cy: 210, rHit: 24 });
  add({ type: 'hangingStar', x: 280, y: 170, size: 12, color: p.accent2, mutable: true, cx: 280, cy: 178, rHit: 22 });

  // Mug on table
  add({ type: 'mug', x: 150, y: tableY - 34, color: p.cool, mutable: true, cx: 160, cy: tableY - 18, rHit: 26 });

  // Stack of papers
  add({ type: 'papers', x: 40, y: tableY - 18, w: 50, h: 10, color: p.paper, mutable: true, cx: 65, cy: tableY - 10, rHit: 26 });

  // Small wall shelf right
  add({ type: 'rect', x: 430, y: 260, w: 140, h: 12, color: p.shelf, mutable: false });
  add({ type: 'potion', x: 450, y: 210, color: p.warm, mutable: true, cx: 460, cy: 235, rHit: 24 });
  add({ type: 'potion', x: 500, y: 205, color: p.cool, mutable: true, cx: 510, cy: 232, rHit: 24 });
  add({ type: 'candle', x: 545, y: 210, color: p.paper, flame: p.lamp, mutable: true, cx: 552, cy: 225, rHit: 24 });

  // Window sill items
  add({ type: 'bookStack', x: win.x + 20, y: win.y + win.h - 28, color1: p.bookA, color2: p.bookB, mutable: true, cx: win.x + 50, cy: win.y + win.h - 18, rHit: 28 });
  add({ type: 'crystal', x: win.x + 170, y: win.y + win.h - 40, color: p.accent2, mutable: true, cx: win.x + 182, cy: win.y + win.h - 22, rHit: 24 });

  // Floor detail: slippers
  add({ type: 'slippers', x: 120, y: H - 40, color: p.cloth, mutable: true, cx: 145, cy: H - 30, rHit: 30 });

  // Normalize hit radii/cx/cy from object fields
  for (const o of objs) {
    if (o.cx === undefined) {
      if (o.x !== undefined && o.w !== undefined) o.cx = o.x + o.w / 2;
      else if (o.x !== undefined) o.cx = o.x;
    }
    if (o.cy === undefined) {
      if (o.y !== undefined && o.h !== undefined) o.cy = o.y + o.h / 2;
      else if (o.y !== undefined) o.cy = o.y;
    }
    if (o.rHit !== undefined) o.r = o.rHit;
    if (o.r === undefined) {
      const base = Math.max(o.w ?? 30, o.h ?? 30);
      o.r = Math.max(22, Math.min(55, base * 0.45));
    }
  }

  return objs;
}
