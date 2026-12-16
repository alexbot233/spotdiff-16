import {
  W, H, HEADER_H, FOOTER_H, GAP, PANEL_PAD, PANEL_W, PANEL_H, PANEL_Y,
  LEFT_X, RIGHT_X, SCENE_MARGIN, SCENE_W, SCENE_H, COLORS, FONT, BUTTONS
} from './config.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, ox: 0, oy: 0, dpr: 1 };

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    canvas.style.width = vw + 'px';
    canvas.style.height = vh + 'px';
    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(vh * dpr);
    const scale = Math.min(vw / W, vh / H);
    view.scale = scale;
    view.ox = (vw - W * scale) / 2;
    view.oy = (vh - H * scale) / 2;
    view.dpr = dpr;
  }

  function begin() {
    const dpr = view.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    // letterbox
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    // scale to logical space
    ctx.setTransform(dpr * view.scale, 0, 0, dpr * view.scale, dpr * view.ox, dpr * view.oy);
  }

  function draw(game) {
    resizeIfNeeded();
    begin();
    drawBackground();

    if (game.title) {
      drawTitleScreen(game);
      return;
    }

    drawHeader(game);
    drawPanels(game);
    drawFooter(game);

    if (game.finished) {
      drawWinOverlay(game);
    }
  }

  let lastW = 0, lastH = 0;
  function resizeIfNeeded() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (vw !== lastW || vh !== lastH) {
      lastW = vw; lastH = vh;
      resize();
    }
  }
  // initial
  resize();

  function drawBackground() {
    // main backdrop
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, W, H);
    // subtle vignette
    const g = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 700);
    g.addColorStop(0, 'rgba(255,255,255,0.03)');
    g.addColorStop(1, 'rgba(0,0,0,0.25)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawHeader(game) {
    // header bar
    ctx.fillStyle = COLORS.header;
    ctx.fillRect(0, 0, W, HEADER_H);
    ctx.fillStyle = '#232a3a';
    ctx.fillRect(0, HEADER_H - 2, W, 2);

    // Title
    ctx.fillStyle = COLORS.text;
    ctx.font = `700 28px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Curiosity Shop: Spot the Difference', 24, 28);

    ctx.fillStyle = COLORS.muted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText('Compare the two panels and click what changed. Use mouse or keyboard cursor.', 24, 52);

    // Buttons (own row, left side)
    drawButton(BUTTONS.hint, game.hintsLeft > 0);
    drawButton(BUTTONS.restart, true);
    drawButton(BUTTONS.newRound, true);

    // Stats on right (two rows, no overlap with buttons)
    const diffs = game.roundData ? game.roundData.differences.length : 0;
    const found = game.found ? game.found.size : 0;
    const remaining = Math.max(0, diffs - found);

    const rightX = W - 24;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.accent;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText(`Found ${found}/${diffs}`, rightX, 28);

    ctx.fillStyle = COLORS.muted;
    ctx.font = `15px ${FONT}`;
    ctx.fillText(`Remaining: ${remaining}`, rightX - 170, 28);

    // round & time
    ctx.fillStyle = COLORS.accent2;
    ctx.font = `700 16px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`Round ${game.round + 1}/${game.totalRounds}`, rightX, 54);

    ctx.fillStyle = COLORS.text;
    ctx.font = `16px ${FONT}`;
    ctx.textAlign = 'right';
    const t = formatTime(game.timeElapsed);
    ctx.fillText(`Time ${t}`, rightX - 140, 54);

    // hints & score on the button row right side
    ctx.fillStyle = COLORS.hint;
    ctx.font = `14px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`Hints: ${game.hintsLeft}`, rightX - 120, 82);

    ctx.fillStyle = '#d7dbe6';
    ctx.font = `14px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`Score ${game.score}`, rightX - 220, 82);
  }

  function drawButton(b, enabled) {
    ctx.save();
    ctx.fillStyle = enabled ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 6);
    ctx.fill();
    ctx.strokeStyle = enabled ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = enabled ? '#e6e9f2' : '#7e8697';
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.5);
    ctx.restore();
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function drawPanels(game) {
    // panel frames
    drawPanelFrame(LEFT_X, PANEL_Y, PANEL_W, PANEL_H, 'ORIGINAL');
    drawPanelFrame(RIGHT_X, PANEL_Y, PANEL_W, PANEL_H, 'SPOT THE CHANGES');

    // clip and draw scenes
    drawSceneInPanel(game, 'left', LEFT_X, PANEL_Y);
    drawSceneInPanel(game, 'right', RIGHT_X, PANEL_Y);

    // markers & feedback drawn on top of each panel
    drawMarkers(game, LEFT_X, PANEL_Y);
    drawMarkers(game, RIGHT_X, PANEL_Y);
    drawWrongMarks(game, LEFT_X, PANEL_Y, 'left');
    drawWrongMarks(game, RIGHT_X, PANEL_Y, 'right');

    // cursor
    drawCursor(game);
  }

  function drawPanelFrame(x, y, w, h, label) {
    // outer frame
    ctx.fillStyle = COLORS.panelFrame;
    roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 10);
    ctx.fill();
    // inner
    ctx.fillStyle = COLORS.panelInner;
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();

    // label tag
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    const labelW = ctx.measureText(label).width + 100; // rough
    roundRect(ctx, x + 12, y + 10, label.length * 8.5 + 20, 24, 12);
    ctx.fill();
    ctx.fillStyle = '#d6dbea';
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 22, y + 22);
  }

  function drawSceneInPanel(game, side, panelX, panelY) {
    ctx.save();
    roundRect(ctx, panelX, panelY, PANEL_W, PANEL_H, 8);
    ctx.clip();
    ctx.translate(panelX + SCENE_MARGIN, panelY + SCENE_MARGIN);

    // Scene background base
    ctx.fillStyle = '#1b2030';
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);

    const data = game.roundData;
    if (!data) { ctx.restore(); return; }

    // Draw objects
    for (let i = 0; i < data.objects.length; i++) {
      if (side === 'right' && data.removed.has(i)) continue;
      let obj = data.objects[i];
      if (side === 'right' && data.rightOverrides.has(i)) obj = data.rightOverrides.get(i);
      drawObject(ctx, obj);
    }
    // additions on right
    if (side === 'right') {
      for (const obj of data.additions) drawObject(ctx, obj);
    }

    // subtle panel-specific tint to make them feel like two prints (but not hiding differences)
    if (side === 'left') {
      ctx.fillStyle = 'rgba(255, 240, 220, 0.02)';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    } else {
      ctx.fillStyle = 'rgba(220, 235, 255, 0.02)';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    }

    ctx.restore();
  }

  function drawMarkers(game, panelX, panelY) {
    const data = game.roundData;
    if (!data) return;
    ctx.save();
    ctx.translate(panelX + SCENE_MARGIN, panelY + SCENE_MARGIN);

    // Compute display positions so nearby found markers don't stack on top of each other.
    const foundList = [];
    for (const idx of game.found) {
      const d = data.differences[idx];
      if (!d) continue;
      const baseR = Math.max(18, Math.min(34, (d.r || 30)));
      foundList.push({ idx, d, x: d.cx, y: d.cy, r: baseR });
    }
    // Simple repulsion pass for close markers (stable, deterministic).
    for (let iter = 0; iter < 8; iter++) {
      for (let i = 0; i < foundList.length; i++) {
        for (let j = i + 1; j < foundList.length; j++) {
          const a = foundList[i];
          const b = foundList[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 0.001;
          const minDist = (a.r + b.r) * 0.82; // keep distinct but not too far
          if (dist < minDist) {
            const push = (minDist - dist) / 2;
            dx /= dist; dy /= dist;
            a.x -= dx * push;
            a.y -= dy * push;
            b.x += dx * push;
            b.y += dy * push;
          }
        }
      }
    }
    // If markers were crowded, shrink them slightly to reduce clutter.
    for (let i = 0; i < foundList.length; i++) {
      for (let j = i + 1; j < foundList.length; j++) {
        const a = foundList[i], b = foundList[j];
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        if (dist < (a.r + b.r) * 1.05) {
          a.r = Math.max(16, a.r * 0.92);
          b.r = Math.max(16, b.r * 0.92);
        }
      }
    }
    // Keep markers within scene bounds.
    for (const m of foundList) {
      const pad = m.r + 2;
      m.x = Math.max(pad, Math.min(SCENE_W - pad, m.x));
      m.y = Math.max(pad, Math.min(SCENE_H - pad, m.y));
      drawMarker(m.x, m.y, m.r, m.d.cx, m.d.cy);
    }
    ctx.restore();
  }

  function drawMarker(cx, cy, r, anchorX = cx, anchorY = cy) {
    const radius = Math.max(18, Math.min(40, r));
    // outer glow
    ctx.save();
    // If offset from actual difference, draw a small leader line to the real spot.
    const dx = anchorX - cx;
    const dy = anchorY - cy;
    if (Math.sqrt(dx * dx + dy * dy) > 6) {
      ctx.strokeStyle = 'rgba(91, 227, 122, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + dx * 0.25, cy + dy * 0.25);
      ctx.lineTo(anchorX - dx * 0.15, anchorY - dy * 0.15);
      ctx.stroke();
      ctx.fillStyle = 'rgba(91, 227, 122, 0.8)';
      ctx.beginPath();
      ctx.arc(anchorX, anchorY, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = COLORS.marker;
    ctx.lineWidth = 4;
    ctx.shadowColor = 'rgba(90, 255, 140, 0.8)';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // inner ring
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 5, 0, Math.PI * 2);
    ctx.stroke();
    // check mark
    ctx.strokeStyle = COLORS.marker;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - radius * 0.35, cy);
    ctx.lineTo(cx - radius * 0.05, cy + radius * 0.32);
    ctx.lineTo(cx + radius * 0.4, cy - radius * 0.28);
    ctx.stroke();
    ctx.restore();
  }

  function drawWrongMarks(game, panelX, panelY, side) {
    ctx.save();
    ctx.translate(panelX + SCENE_MARGIN, panelY + SCENE_MARGIN);
    const now = game.timeElapsed;
    for (const m of game.wrongMarks) {
      if (m.panel !== side) continue;
      const age = now - m.t;
      // show for 0.8s worth of time progression; but time jumps on penalty, so also show recent ones by count
      if (age > 0.01 && age < 0.0001) continue; // shouldn't happen
      // We store t as time at moment of miss (after penalty added). Show last few.
      // Just render if it's among last 2 for this panel.
    }
    // simpler: render last 2 wrong marks globally on the panel they happened on (and faintly on other)
    const recent = game.wrongMarks.filter(m => m.panel === side).slice(-2);
    for (const m of recent) {
      const age = game.timeElapsed - (m.t - 5); // approximate age since penalty added 5
      const alpha = Math.max(0.2, 0.85 - age * 0.08);
      ctx.save();
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.strokeStyle = COLORS.danger;
      ctx.lineWidth = 3;
      const s = 14;
      ctx.beginPath();
      ctx.moveTo(m.x - s, m.y - s); ctx.lineTo(m.x + s, m.y + s);
      ctx.moveTo(m.x + s, m.y - s); ctx.lineTo(m.x - s, m.y + s);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawCursor(game) {
    const p = game.cursor;
    const panelX = p.panel === 'left' ? LEFT_X : RIGHT_X;
    const x = panelX + SCENE_MARGIN + p.x;
    const y = PANEL_Y + SCENE_MARGIN + p.y;
    ctx.save();
    ctx.strokeStyle = COLORS.cursor;
    ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(125,211,252,0.9)';
    ctx.shadowBlur = 10;
    // crosshair
    ctx.beginPath();
    ctx.moveTo(x - 18, y); ctx.lineTo(x - 6, y);
    ctx.moveTo(x + 6, y); ctx.lineTo(x + 18, y);
    ctx.moveTo(x, y - 18); ctx.lineTo(x, y - 6);
    ctx.moveTo(x, y + 6); ctx.lineTo(x, y + 18);
    ctx.stroke();
    // circle
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // panel highlight
    ctx.save();
    ctx.strokeStyle = 'rgba(125,211,252,0.6)';
    ctx.lineWidth = 2;
    roundRect(ctx, panelX + 2, PANEL_Y + 2, PANEL_W - 4, PANEL_H - 4, 7);
    ctx.stroke();
    ctx.restore();
  }

  function drawFooter(game) {
    ctx.fillStyle = COLORS.footer;
    ctx.fillRect(0, H - FOOTER_H, W, FOOTER_H);
    ctx.fillStyle = '#232a3a';
    ctx.fillRect(0, H - FOOTER_H, W, 2);
    ctx.fillStyle = COLORS.muted;
    ctx.font = `14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Mouse: click a difference  |  Arrows/WASD: move cursor  |  Space/Enter: mark  |  H: hint  |  N: new round  |  R: restart', W / 2, H - FOOTER_H / 2);
  }

  function drawTitleScreen(game) {
    // decorative panels behind with a dimmed preview of the actual scene
    ctx.save();
    ctx.globalAlpha = 1;
    drawPanelFrame(LEFT_X, PANEL_Y, PANEL_W, PANEL_H, 'ORIGINAL');
    drawPanelFrame(RIGHT_X, PANEL_Y, PANEL_W, PANEL_H, 'SPOT THE CHANGES');

    // Render the real scene as a dimmed preview behind the modal.
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawSceneInPanel(game, 'left', LEFT_X, PANEL_Y);
    drawSceneInPanel(game, 'right', RIGHT_X, PANEL_Y);
    ctx.restore();

    // Soft overlay to keep the modal readable while showing the scene.
    ctx.fillStyle = 'rgba(20, 24, 33, 0.45)';
    roundRect(ctx, LEFT_X, PANEL_Y, PANEL_W, PANEL_H, 8);
    ctx.fill();
    roundRect(ctx, RIGHT_X, PANEL_Y, PANEL_W, PANEL_H, 8);
    ctx.fill();
    ctx.restore();

    // Title card
    const cardW = 720;
    const cardH = 360;
    const cx = W / 2;
    const cy = H / 2 + 10;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 22, 0.82)';
    roundRect(ctx, cx - cardW / 2, cy - cardH / 2, cardW, cardH, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.6)';
    ctx.lineWidth = 2;
    roundRect(ctx, cx - cardW / 2, cy - cardH / 2, cardW, cardH, 18);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.accent;
    ctx.font = `700 52px ${FONT}`;
    ctx.fillText('Curiosity Shop', cx, cy - 110);
    ctx.fillStyle = COLORS.text;
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText('Spot the Difference', cx, cy - 62);

    ctx.fillStyle = COLORS.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('A cozy night-time observatory shop hides small changes.', cx, cy - 10);
    ctx.fillText('Compare the two panels and mark every difference you find.', cx, cy + 18);

    ctx.fillStyle = '#dfe6f5';
    ctx.font = `16px ${FONT}`;
    ctx.fillText('Mouse click or move cursor with arrows/WASD + Space/Enter', cx, cy + 62);
    ctx.fillText('H for hint  •  N new round  •  R restart', cx, cy + 88);

    // start prompt
    ctx.fillStyle = COLORS.accent2;
    ctx.font = `700 24px ${FONT}`;
    const pulse = 0.7 + 0.3 * Math.sin(performance.now() / 400);
    ctx.globalAlpha = pulse;
    ctx.fillText('Click or press Space to start', cx, cy + 140);
    ctx.globalAlpha = 1;
    ctx.restore();

    // top banner
    ctx.fillStyle = COLORS.header;
    ctx.fillRect(0, 0, W, HEADER_H);
    ctx.fillStyle = '#232a3a';
    ctx.fillRect(0, HEADER_H - 2, W, 2);
    ctx.fillStyle = COLORS.text;
    ctx.font = `700 28px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Curiosity Shop: Spot the Difference', 24, 30);
    ctx.fillStyle = COLORS.muted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText('Compare the two panels and click what changed. Use mouse or keyboard cursor.', 24, 56);

    drawFooter(game);
  }

  function drawWinOverlay(game) {
    const cx = W / 2;
    const cy = H / 2 + 10;
    const cardW = 560;
    const cardH = 280;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 22, 0.78)';
    roundRect(ctx, cx - cardW / 2, cy - cardH / 2, cardW, cardH, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(126, 212, 166, 0.8)';
    ctx.lineWidth = 2;
    roundRect(ctx, cx - cardW / 2, cy - cardH / 2, cardW, cardH, 18);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.accent2;
    ctx.font = `700 44px ${FONT}`;
    ctx.fillText('Round Clear!', cx, cy - 80);

    ctx.fillStyle = COLORS.text;
    ctx.font = `22px ${FONT}`;
    ctx.fillText(`Time: ${formatTime(game.timeElapsed)}`, cx, cy - 20);
    ctx.fillText(`Score: ${game.score}`, cx, cy + 16);

    const msg = game.round + 1 >= game.totalRounds
      ? 'All rounds complete! Press N for a fresh run.'
      : 'Press N for the next round.';
    ctx.fillStyle = COLORS.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText(msg, cx, cy + 62);

    ctx.fillStyle = COLORS.accent;
    ctx.font = `16px ${FONT}`;
    ctx.fillText('Press R to restart from round 1', cx, cy + 100);
    ctx.restore();
  }

  return { draw, resize, view };
}

// ---------- drawing primitives & object renderer ----------

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function withAlpha(ctx, alpha, fn) {
  if (alpha === undefined || alpha >= 1) { fn(); return; }
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * alpha;
  fn();
  ctx.globalAlpha = prev;
}

export function drawObject(ctx, obj) {
  const t = obj.type;
  withAlpha(ctx, obj.alpha, () => {
    switch (t) {
      case 'rect': drawRect(ctx, obj); break;
      case 'line': drawLine(ctx, obj); break;
      case 'star': drawStar(ctx, obj.x, obj.y, obj.r || 3, obj.color); break;
      case 'moon': drawMoon(ctx, obj); break;
      case 'planet': drawPlanet(ctx, obj); break;
      case 'curtain': drawCurtain(ctx, obj); break;
      case 'frame': drawFrame(ctx, obj); break;
      case 'framePic': drawFramePic(ctx, obj); break;
      case 'lamp': drawLamp(ctx, obj); break;
      case 'book': drawBook(ctx, obj); break;
      case 'globe': drawGlobe(ctx, obj); break;
      case 'telescope': drawTelescope(ctx, obj); break;
      case 'bottle': drawBottle(ctx, obj); break;
      case 'jar': drawJar(ctx, obj); break;
      case 'plant': drawPlant(ctx, obj); break;
      case 'rug': drawRug(ctx, obj); break;
      case 'cat': drawCat(ctx, obj); break;
      case 'clock': drawClock(ctx, obj); break;
      case 'hangingStar': drawHangingStar(ctx, obj); break;
      case 'mug': drawMug(ctx, obj); break;
      case 'papers': drawPapers(ctx, obj); break;
      case 'potion': drawPotion(ctx, obj); break;
      case 'candle': drawCandle(ctx, obj); break;
      case 'bookStack': drawBookStack(ctx, obj); break;
      case 'crystal': drawCrystal(ctx, obj); break;
      case 'slippers': drawSlippers(ctx, obj); break;
      case 'sticker': drawSticker(ctx, obj); break;
      default:
        // fallback
        if (obj.x !== undefined && obj.w !== undefined) drawRect(ctx, obj);
        break;
    }
  });
}

function drawRect(ctx, o) {
  ctx.fillStyle = o.color || o.fill || '#888';
  if (o.r) { roundRect(ctx, o.x, o.y, o.w, o.h, o.r); ctx.fill(); }
  else ctx.fillRect(o.x, o.y, o.w, o.h);
}
function drawLine(ctx, o) {
  ctx.strokeStyle = o.color || '#888';
  ctx.lineWidth = o.w || 1;
  ctx.beginPath();
  ctx.moveTo(o.x1, o.y1); ctx.lineTo(o.x2, o.y2);
  ctx.stroke();
}

function drawStar(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    const a2 = a + Math.PI / 5;
    const x1 = cx + Math.cos(a) * r;
    const y1 = cy + Math.sin(a) * r;
    const x2 = cx + Math.cos(a2) * r * 0.45;
    const y2 = cy + Math.sin(a2) * r * 0.45;
    if (i === 0) ctx.moveTo(x1, y1); else ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMoon(ctx, o) {
  ctx.save();
  ctx.fillStyle = o.color;
  ctx.beginPath();
  ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
  ctx.fill();
  // shadow bite
  ctx.fillStyle = 'rgba(15,27,51,0.85)';
  ctx.beginPath();
  ctx.arc(o.x + o.r * 0.45, o.y - o.r * 0.1, o.r * 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlanet(ctx, o) {
  ctx.save();
  // ring behind
  ctx.strokeStyle = o.ring || '#f2c14e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(o.x, o.y + 2, o.r * 1.8, o.r * 0.5, -0.2, 0, Math.PI * 2);
  ctx.stroke();
  // body
  ctx.fillStyle = o.color;
  ctx.beginPath();
  ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
  ctx.fill();
  // stripe
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(o.x, o.y + 2, o.r * 0.85, o.r * 0.25, 0, 0, Math.PI * 2);
  ctx.stroke();
  // ring front
  ctx.strokeStyle = o.ring || '#f2c14e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(o.x, o.y + 2, o.r * 1.8, o.r * 0.5, -0.2, -0.2, Math.PI + 0.2);
  ctx.stroke();
  ctx.restore();
}

function drawCurtain(ctx, o) {
  ctx.save();
  ctx.fillStyle = o.color;
  roundRect(ctx, o.x, o.y, o.w, o.h, 6);
  ctx.fill();
  // folds
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const xx = o.x + (o.w * i) / 4;
    ctx.beginPath(); ctx.moveTo(xx, o.y + 6); ctx.lineTo(xx, o.y + o.h - 6); ctx.stroke();
  }
  // bottom scallop
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(o.x, o.y + o.h - 12, o.w, 12);
  ctx.restore();
}

function drawFrame(ctx, o) {
  ctx.save();
  ctx.fillStyle = o.color;
  ctx.fillRect(o.x, o.y, o.w, o.h);
  ctx.fillStyle = o.inner || '#f2ead8';
  ctx.fillRect(o.x + 6, o.y + 6, o.w - 12, o.h - 12);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(o.x, o.y, o.w, o.h);
  ctx.restore();
}
function drawFramePic(ctx, o) {
  ctx.save();
  ctx.fillStyle = o.color;
  ctx.fillRect(o.x, o.y, o.w, o.h);
  // simple mountain/moon motif
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.moveTo(o.x + 4, o.y + o.h - 6);
  ctx.lineTo(o.x + o.w * 0.35, o.y + o.h * 0.4);
  ctx.lineTo(o.x + o.w * 0.65, o.y + o.h - 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(o.x + o.w * 0.72, o.y + o.h * 0.3, Math.min(o.w, o.h) * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLamp(ctx, o) {
  const cx = o.x + o.w / 2;
  ctx.save();
  // cord
  ctx.strokeStyle = o.metal || '#bbb';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx, o.y); ctx.lineTo(cx, o.y + 40); ctx.stroke();
  // shade
  ctx.fillStyle = o.color;
  ctx.beginPath();
  ctx.moveTo(cx - 28, o.y + 95);
  ctx.lineTo(cx - 16, o.y + 45);
  ctx.quadraticCurveTo(cx, o.y + 38, cx + 16, o.y + 45);
  ctx.lineTo(cx + 28, o.y + 95);
  ctx.closePath();
  ctx.fill();
  // glow
  const g = ctx.createRadialGradient(cx, o.y + 100, 5, cx, o.y + 120, 80);
  g.addColorStop(0, 'rgba(255, 230, 150, 0.45)');
  g.addColorStop(1, 'rgba(255, 230, 150, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - 90, o.y + 60, 180, 140);
  // bulb
  ctx.fillStyle = '#fff6c8';
  ctx.beginPath(); ctx.arc(cx, o.y + 92, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawBook(ctx, o) {
  ctx.save();
  ctx.fillStyle = o.color;
  roundRect(ctx, o.x, o.y, o.w, o.h, 2);
  ctx.fill();
  // spine highlight
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(o.x + 2, o.y + 3, o.w * 0.25, o.h - 6);
  // lines
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(o.x + 4, o.y + 10); ctx.lineTo(o.x + o.w - 4, o.y + 10);
  ctx.moveTo(o.x + 4, o.y + o.h - 10); ctx.lineTo(o.x + o.w - 4, o.y + o.h - 10);
  ctx.stroke();
  ctx.restore();
}

function drawGlobe(ctx, o) {
  ctx.save();
  // base
  ctx.fillStyle = o.base || '#6e4b35';
  ctx.fillRect(o.x - 14, o.y + o.r - 2, 28, 8);
  ctx.fillRect(o.x - 4, o.y + o.r - 16, 8, 16);
  // globe
  ctx.fillStyle = o.color;
  ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
  // meridians
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r * 0.45, o.r, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(o.x - o.r, o.y); ctx.lineTo(o.x + o.r, o.y); ctx.stroke();
  // stand arc
  ctx.strokeStyle = o.base || '#6e4b35';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(o.x, o.y, o.r + 3, -0.6, Math.PI + 0.6); ctx.stroke();
  ctx.restore();
}

function drawTelescope(ctx, o) {
  ctx.save();
  ctx.translate(o.x, o.y);
  // tripod
  ctx.strokeStyle = o.color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(40, 0); ctx.lineTo(10, 60);
  ctx.moveTo(40, 0); ctx.lineTo(40, 65);
  ctx.moveTo(40, 0); ctx.lineTo(75, 60);
  ctx.stroke();
  // tube
  ctx.save();
  ctx.translate(40, -5);
  ctx.rotate(-0.45);
  ctx.fillStyle = o.color;
  roundRect(ctx, -50, -10, 90, 20, 6);
  ctx.fill();
  ctx.fillStyle = o.accent || '#f2c14e';
  ctx.fillRect(28, -12, 14, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(-40, -6, 60, 4);
  ctx.restore();
  // joint
  ctx.fillStyle = o.accent || '#f2c14e';
  ctx.beginPath(); ctx.arc(40, 0, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawBottle(ctx, o) {
  ctx.save();
  // liquid
  ctx.fillStyle = o.liquid || '#7ed4a6';
  roundRect(ctx, o.x + 2, o.y + o.h * 0.45, o.w - 4, o.h * 0.5, 4);
  ctx.fill();
  // glass
  ctx.strokeStyle = o.color || '#9fd3e8';
  ctx.lineWidth = 2;
  roundRect(ctx, o.x, o.y + 20, o.w, o.h - 20, 5);
  ctx.stroke();
  // neck
  ctx.strokeRect(o.x + o.w * 0.3, o.y, o.w * 0.4, 22);
  // cork
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(o.x + o.w * 0.28, o.y - 6, o.w * 0.44, 10);
  // highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.moveTo(o.x + 6, o.y + 30); ctx.lineTo(o.x + 6, o.y + o.h - 10); ctx.stroke();
  ctx.restore();
}

function drawJar(ctx, o) {
  ctx.save();
  ctx.fillStyle = 'rgba(180,220,235,0.15)';
  roundRect(ctx, o.x, o.y + 8, o.w, o.h - 8, 5);
  ctx.fill();
  ctx.strokeStyle = o.color || '#9fd3e8';
  ctx.lineWidth = 2;
  roundRect(ctx, o.x, o.y + 8, o.w, o.h - 8, 5);
  ctx.stroke();
  // lid
  ctx.fillStyle = o.lid || '#6e4b35';
  roundRect(ctx, o.x - 2, o.y, o.w + 4, 12, 3);
  ctx.fill();
  // contents
  ctx.fillStyle = 'rgba(242,193,78,0.6)';
  ctx.beginPath();
  ctx.ellipse(o.x + o.w / 2, o.y + o.h - 10, o.w * 0.28, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, o) {
  ctx.save();
  // pot
  ctx.fillStyle = o.pot || '#d97a5a';
  ctx.beginPath();
  ctx.moveTo(o.x - 24, o.y);
  ctx.lineTo(o.x + 24, o.y);
  ctx.lineTo(o.x + 18, o.y + 40);
  ctx.lineTo(o.x - 18, o.y + 40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(o.x - 26, o.y - 4, 52, 8);
  // leaves
  const leaf = (dx, dy, r, rot, color) => {
    ctx.save();
    ctx.translate(o.x + dx, o.y + dy);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, -r, r * 0.45, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  leaf(0, -5, 38, 0, o.leaf);
  leaf(-18, 0, 30, -0.6, o.leaf2);
  leaf(18, 0, 30, 0.6, o.leaf2);
  leaf(-8, -10, 26, -0.25, o.leaf);
  leaf(10, -12, 26, 0.25, o.leaf);
  // stem
  ctx.strokeStyle = '#4a7a4f';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x, o.y - 30); ctx.stroke();
  ctx.restore();
}

function drawRug(ctx, o) {
  ctx.save();
  ctx.fillStyle = o.color;
  roundRect(ctx, o.x, o.y, o.w, o.h, o.h * 0.3);
  ctx.fill();
  ctx.strokeStyle = o.border || '#a06a7a';
  ctx.lineWidth = 4;
  roundRect(ctx, o.x + 10, o.y + 10, o.w - 20, o.h - 20, o.h * 0.22);
  ctx.stroke();
  // pattern
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(o.x + o.w / 2, o.y + 14); ctx.lineTo(o.x + o.w / 2, o.y + o.h - 14);
  ctx.moveTo(o.x + 20, o.y + o.h / 2); ctx.lineTo(o.x + o.w - 20, o.y + o.h / 2);
  ctx.stroke();
  ctx.restore();
}

function drawCat(ctx, o) {
  ctx.save();
  ctx.translate(o.x, o.y);
  const c = o.color || '#333';
  // body
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.ellipse(20, 10, 46, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // tail
  ctx.strokeStyle = c;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(62, 8);
  ctx.quadraticCurveTo(85, -10, 78, -28);
  ctx.stroke();
  // head
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.arc(-18, -2, 18, 0, Math.PI * 2); ctx.fill();
  // ears
  ctx.beginPath(); ctx.moveTo(-32, -14); ctx.lineTo(-26, -34); ctx.lineTo(-16, -16); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-10, -18); ctx.lineTo(0, -34); ctx.lineTo(4, -12); ctx.closePath(); ctx.fill();
  // inner ears
  ctx.fillStyle = 'rgba(255,180,180,0.4)';
  ctx.beginPath(); ctx.moveTo(-29, -16); ctx.lineTo(-25, -28); ctx.lineTo(-19, -16); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-7, -18); ctx.lineTo(-1, -28); ctx.lineTo(1, -14); ctx.closePath(); ctx.fill();
  // eyes
  ctx.fillStyle = '#f6e27a';
  ctx.beginPath(); ctx.ellipse(-24, -4, 3, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-12, -4, 3, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a2a2a';
  ctx.beginPath(); ctx.ellipse(-24, -4, 1.2, 2.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-12, -4, 1.2, 2.8, 0, 0, Math.PI * 2); ctx.fill();
  // nose
  ctx.fillStyle = '#d9a0a0';
  ctx.beginPath(); ctx.moveTo(-18, 2); ctx.lineTo(-21, 6); ctx.lineTo(-15, 6); ctx.closePath(); ctx.fill();
  // collar
  ctx.strokeStyle = o.collar || '#f2c14e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-8, 8); ctx.quadraticCurveTo(-18, 16, -28, 8); ctx.stroke();
  ctx.fillStyle = o.collar || '#f2c14e';
  ctx.beginPath(); ctx.arc(-18, 14, 3, 0, Math.PI * 2); ctx.fill();
  // paws
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.ellipse(-10, 28, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(10, 28, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawClock(ctx, o) {
  ctx.save();
  ctx.fillStyle = o.rim || '#8a6a4f';
  ctx.beginPath(); ctx.arc(o.x, o.y, o.r + 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = o.color || '#f2ead8';
  ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
  // ticks
  ctx.strokeStyle = '#555';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * 2 * i) / 12;
    const inner = i % 3 === 0 ? o.r - 10 : o.r - 6;
    ctx.beginPath();
    ctx.moveTo(o.x + Math.cos(a) * inner, o.y + Math.sin(a) * inner);
    ctx.lineTo(o.x + Math.cos(a) * (o.r - 2), o.y + Math.sin(a) * (o.r - 2));
    ctx.stroke();
  }
  // hands (fixed time for determinism)
  const hourA = -Math.PI / 2 + (10 / 12) * Math.PI * 2 + (10 / 60) * (Math.PI * 2 / 12);
  const minA = -Math.PI / 2 + (10 / 60) * Math.PI * 2;
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x + Math.cos(hourA) * o.r * 0.5, o.y + Math.sin(hourA) * o.r * 0.5); ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x + Math.cos(minA) * o.r * 0.75, o.y + Math.sin(minA) * o.r * 0.75); ctx.stroke();
  ctx.fillStyle = '#c45d5d';
  ctx.beginPath(); ctx.arc(o.x, o.y, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawHangingStar(ctx, o) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(o.x, o.y - 30); ctx.lineTo(o.x, o.y - o.size); ctx.stroke();
  drawStar(ctx, o.x, o.y, o.size, o.color);
  ctx.restore();
}

function drawMug(ctx, o) {
  ctx.save();
  ctx.fillStyle = o.color;
  roundRect(ctx, o.x, o.y, 26, 28, 4);
  ctx.fill();
  // handle
  ctx.strokeStyle = o.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(o.x + 28, o.y + 14, 8, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  // rim
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(o.x + 2, o.y + 2, 22, 4);
  // steam
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 2; i++) {
    const sx = o.x + 8 + i * 8;
    ctx.beginPath(); ctx.moveTo(sx, o.y - 2); ctx.quadraticCurveTo(sx + 4, o.y - 10, sx, o.y - 16); ctx.stroke();
  }
  ctx.restore();
}

function drawPapers(ctx, o) {
  ctx.save();
  ctx.fillStyle = o.color;
  ctx.fillRect(o.x + 4, o.y - 4, o.w - 4, o.h);
  ctx.fillStyle = '#e8dcc4';
  ctx.fillRect(o.x, o.y, o.w - 4, o.h);
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(o.x + 4, o.y + 3 + i * 4);
    ctx.lineTo(o.x + o.w - 10, o.y + 3 + i * 4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPotion(ctx, o) {
  ctx.save();
  // bottle
  ctx.strokeStyle = '#b8d8e8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(o.x + 6, o.y);
  ctx.lineTo(o.x + 14, o.y);
  ctx.lineTo(o.x + 14, o.y + 12);
  ctx.lineTo(o.x + 20, o.y + 30);
  ctx.quadraticCurveTo(o.x + 20, o.y + 42, o.x + 10, o.y + 42);
  ctx.quadraticCurveTo(o.x, o.y + 42, o.x, o.y + 30);
  ctx.lineTo(o.x + 6, o.y + 12);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = o.color;
  ctx.globalAlpha *= 0.7;
  ctx.fill();
  ctx.globalAlpha /= 0.7;
  // cork
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(o.x + 5, o.y - 5, 10, 7);
  ctx.restore();
}

function drawCandle(ctx, o) {
  ctx.save();
  ctx.fillStyle = o.color;
  roundRect(ctx, o.x, o.y + 12, 18, 36, 3);
  ctx.fill();
  // wax drip
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.moveTo(o.x + 4, o.y + 18); ctx.quadraticCurveTo(o.x + 2, o.y + 30, o.x + 5, o.y + 34);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  // wick
  ctx.strokeStyle = '#444'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(o.x + 9, o.y + 12); ctx.lineTo(o.x + 9, o.y + 4); ctx.stroke();
  // flame
  const g = ctx.createRadialGradient(o.x + 9, o.y + 2, 1, o.x + 9, o.y + 2, 14);
  g.addColorStop(0, 'rgba(255,255,220,0.9)');
  g.addColorStop(0.4, o.flame || '#ffd27a');
  g.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(o.x + 9, o.y + 2, 6, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBookStack(ctx, o) {
  ctx.save();
  ctx.fillStyle = o.color1;
  roundRect(ctx, o.x, o.y, 60, 12, 2); ctx.fill();
  ctx.fillStyle = o.color2;
  roundRect(ctx, o.x + 4, o.y - 12, 54, 12, 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(o.x + 6, o.y + 3, 40, 2);
  ctx.fillRect(o.x + 10, o.y - 9, 36, 2);
  ctx.restore();
}

function drawCrystal(ctx, o) {
  ctx.save();
  ctx.fillStyle = o.color;
  ctx.globalAlpha *= 0.75;
  ctx.beginPath();
  ctx.moveTo(o.x + 12, o.y - 24);
  ctx.lineTo(o.x + 24, o.y);
  ctx.lineTo(o.x + 12, o.y + 10);
  ctx.lineTo(o.x, o.y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha /= 0.75;
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(o.x + 12, o.y - 24); ctx.lineTo(o.x + 12, o.y + 10);
  ctx.moveTo(o.x, o.y); ctx.lineTo(o.x + 24, o.y);
  ctx.stroke();
  ctx.restore();
}

function drawSlippers(ctx, o) {
  ctx.save();
  ctx.fillStyle = o.color;
  ctx.beginPath(); ctx.ellipse(o.x, o.y, 20, 8, -0.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(o.x + 34, o.y + 4, 20, 8, 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.ellipse(o.x, o.y - 1, 12, 4, -0.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(o.x + 34, o.y + 3, 12, 4, 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSticker(ctx, o) {
  ctx.save();
  const s = o.size || 12;
  if (o.kind === 'star') {
    drawStar(ctx, o.x, o.y, s, o.color);
  } else if (o.kind === 'bow') {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(o.x - 8, o.y, 8, 5, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(o.x + 8, o.y, 8, 5, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.arc(o.x, o.y, 3, 0, Math.PI * 2); ctx.fill();
  } else if (o.kind === 'diamond') {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y - s); ctx.lineTo(o.x + s * 0.7, o.y);
    ctx.lineTo(o.x, o.y + s); ctx.lineTo(o.x - s * 0.7, o.y);
    ctx.closePath(); ctx.fill();
  } else {
    // dot
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(o.x, o.y, s * 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.arc(o.x - s * 0.15, o.y - s * 0.15, s * 0.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
