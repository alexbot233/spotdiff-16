// All tuning numbers and layout constants in one place.
// Logical canvas size is fixed; the renderer scales it to fit the window.
export const W = 1280;
export const H = 800;

export const HEADER_H = 100;
export const FOOTER_H = 38;
export const GAP = 14;
export const PANEL_PAD = 10;

// Two panels sit side by side below the header.
export const PANEL_W = Math.floor((W - GAP - PANEL_PAD * 2) / 2); // 628
export const PANEL_H = H - HEADER_H - FOOTER_H - PANEL_PAD; // 652
export const PANEL_Y = HEADER_H;
export const LEFT_X = PANEL_PAD;
export const RIGHT_X = PANEL_PAD + PANEL_W + GAP;

// Scene coordinate space (inside a panel, with a small inner margin)
export const SCENE_MARGIN = 10;
export const SCENE_W = PANEL_W - SCENE_MARGIN * 2;
export const SCENE_H = PANEL_H - SCENE_MARGIN * 2;

export const ROUNDS_TOTAL = 3;
export const BASE_DIFFERENCES = 6; // round 1
export const HINTS_PER_ROUND = 3;
export const WRONG_PENALTY_SECONDS = 5;
export const HIT_RADIUS = 34; // generous click radius in scene coords

// UI buttons (logical coords) - placed on their own row to avoid overlap with subtitle/stats.
export const BUTTONS = {
  hint:    { x: 24,  y: 70, w: 90,  h: 24, label: 'Hint (H)' },
  restart: { x: 124, y: 70, w: 110, h: 24, label: 'Restart (R)' },
  newRound:{ x: 244, y: 70, w: 130, h: 24, label: 'New Round (N)' },
};

export const COLORS = {
  bg: '#1a1f2b',
  header: '#141821',
  footer: '#141821',
  panelFrame: '#2e3647',
  panelInner: '#0f1320',
  text: '#f3f0e8',
  muted: '#a8b0c2',
  accent: '#f2c14e',
  accent2: '#7ed4a6',
  danger: '#e86a5a',
  marker: '#5be37a',
  markerStroke: '#1b7a3a',
  hint: '#ffd166',
  cursor: '#7dd3fc',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
