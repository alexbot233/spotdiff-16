import { SCENE_W, SCENE_H } from './config.js';

export function createInput(canvas, viewState) {
  // viewState is renderer.view so we can map pointer to logical coords
  const keys = new Set();
  const listeners = {
    clickScene: null, // (panel, x, y) => void
    action: null, // (actionName) => void
  };

  function onKeyDown(e) {
    const k = e.key.toLowerCase();
    keys.add(k);
    // prevent page scrolling for game keys
    if (['arrowup','arrowdown','arrowleft','arrowright',' ','h','n','r','enter','w','a','s','d'].includes(k)) {
      e.preventDefault();
    }

    if (e.repeat) return;
    if (k === 'h') emitAction('hint');
    else if (k === 'n') emitAction('next');
    else if (k === 'r') emitAction('restart');
    else if (k === ' ' || k === 'enter') emitAction('confirm');
  }

  function onKeyUp(e) {
    keys.delete(e.key.toLowerCase());
  }

  function emitAction(name) {
    if (listeners.action) listeners.action(name);
  }

  function onPointerDown(e) {
    // Only primary button
    if (e.button !== 0) return;
    const pos = toLogical(e);
    const hit = hitTestPanel(pos.x, pos.y);
    if (listeners.clickScene) {
      if (hit) {
        listeners.clickScene(hit.panel, hit.x, hit.y, pos);
      } else {
        // Click outside panels still can be used to start from title (signal with null panel)
        listeners.clickScene(null, pos.x, pos.y, pos);
      }
    }
  }

  function toLogical(clientXOrEvent, clientY) {
    let clientX, cy;
    if (typeof clientXOrEvent === 'object') {
      clientX = clientXOrEvent.clientX;
      cy = clientXOrEvent.clientY;
    } else {
      clientX = clientXOrEvent;
      cy = clientY;
    }
    const rect = canvas.getBoundingClientRect();
    // canvas is styled to window size; map using renderer view (logical coords)
    // renderer.view: scale, ox, oy in CSS pixels
    const vx = (clientX - rect.left - viewState.ox) / viewState.scale;
    const vy = (cy - rect.top - viewState.oy) / viewState.scale;
    return { x: vx, y: vy };
  }

  function hitTestPanel(lx, ly) {
    // Import constants lazily via globals set on module? Easier to inline logic.
    // Panels: left at LEFT_X, right at RIGHT_X, both at PANEL_Y with size PANEL_W x PANEL_H
    // Scene margin inside.
    const layout = getLayout();
    for (const side of ['left', 'right']) {
      const px = side === 'left' ? layout.LEFT_X : layout.RIGHT_X;
      const py = layout.PANEL_Y;
      if (lx >= px && lx <= px + layout.PANEL_W && ly >= py && ly <= py + layout.PANEL_H) {
        const sx = lx - px - layout.SCENE_MARGIN;
        const sy = ly - py - layout.SCENE_MARGIN;
        if (sx >= 0 && sx <= layout.SCENE_W && sy >= 0 && sy <= layout.SCENE_H) {
          return { panel: side, x: sx, y: sy };
        }
        // inside panel frame but outside scene margin: clamp
        return { panel: side, x: clamp(sx, 0, layout.SCENE_W), y: clamp(sy, 0, layout.SCENE_H) };
      }
    }
    return null;
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // Layout values are injected after import to avoid circular issues.
  let layoutCache = null;
  function getLayout() { return layoutCache; }
  function setLayout(l) { layoutCache = l; }

  function attach() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onPointerDown);
  }

  function detach() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('pointerdown', onPointerDown);
  }

  function isDown(key) { return keys.has(key); }

  // Movement from held keys (for cursor)
  function movement() {
    let dx = 0, dy = 0;
    if (isDown('arrowleft') || isDown('a')) dx -= 1;
    if (isDown('arrowright') || isDown('d')) dx += 1;
    if (isDown('arrowup') || isDown('w')) dy -= 1;
    if (isDown('arrowdown') || isDown('s')) dy += 1;
    return { dx, dy };
  }

  return { attach, detach, on: (name, fn) => { listeners[name] = fn; }, isDown, movement, setLayout };
}
