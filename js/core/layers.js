// =============================================================
//  Map layers: foreground cut-outs, car sprites, home overlays, puddles
// =============================================================

/**
 * Foreground pieces: silhouettes cut out of the pixel map by tools/build_px.html
 * (colour-difference masks, see FG_ATLAS). Positions are virtual px; x/y/ww/wh
 * repeat them in source px for the overlap test against actors.
 */
function buildForeground(m, atlasImg) {
  const A = FG_ATLAS[m.id];
  const Zm = m.vimg.width / m.w;
  m.fgPieces = [];
  for (const [sx, sy, w, h, vx, vy, base, car] of A.pieces) {
    const pc = { img: atlasImg, sx, sy, w, h, vx, vy, base, x: vx / Zm, y: vy / Zm, ww: w / Zm, wh: h / Zm };
    if (car) m.carPiece = pc; else m.fgPieces.push(pc);
  }
  buildObjectFg(m);
}

/**
 * Foreground of the furniture written as objects (m.objFg, see compileObjects):
 * the part of the picture above an object's foot, cut straight out of the
 * pixel map and redrawn over anyone standing behind it.
 */
function buildObjectFg(m) {
  if (!m.objFg || !m.objFg.length) return;
  const Zm = m.vimg.width / m.w;
  const boxes = m.objFg.map((f) => {
    const x0 = Math.max(0, Math.floor(f.r.x * Zm)), y0 = Math.max(0, Math.floor(f.r.y * Zm));
    const x1 = Math.min(m.vimg.width, Math.ceil((f.r.x + f.r.w) * Zm)), y1 = Math.min(m.vimg.height, Math.ceil((f.r.y + f.r.h) * Zm));
    return { f, x0, y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
  });
  // one strip atlas, so the daytime grading (sky.js ensureDay) treats it like the others
  const W = boxes.reduce((s, b) => s + b.w + 1, 0), H = Math.max(...boxes.map((b) => b.h));
  const atlas = mk(W, H), g = atlas.getContext('2d');
  let ax = 0;
  for (const b of boxes) {
    g.drawImage(m.vimg, b.x0, b.y0, b.w, b.h, ax, 0, b.w, b.h);
    m.fgPieces.push({ img: atlas, sx: ax, sy: 0, w: b.w, h: b.h, vx: b.x0, vy: b.y0, base: b.f.base, obj: b.f.obj, x: b.x0 / Zm, y: b.y0 / Zm, ww: b.w / Zm, wh: b.h / Zm });
    ax += b.w + 1;
  }
}

/** Moving-car sprites: the parked car of the town picture, recoloured. */
const CAR_TINTS = [
  null,
  { op: 'color', c: '#b8283a', a: 0.62 },
  { op: 'color', c: '#2a4cae', a: 0.66 },
  { op: 'saturation', c: '#808080', a: 1, lift: 'rgba(255,255,255,.22)' },
  { op: 'color', c: '#d6a21e', a: 0.6 },
  { op: 'multiply', c: '#3a3a44', a: 0.9 },
  { op: 'color', c: '#2a8a6a', a: 0.7 },
];
function buildCarSprites(m) {
  const cs = m.carSprite, pc = m.carPiece;
  if (!cs || !pc) return;
  const Zm = m.vimg.width / m.w;
  const w = pc.w, h = pc.h;
  const base = mk(w, h), bg = base.getContext('2d');
  bg.drawImage(pc.img, pc.sx, pc.sy, w, h, 0, 0, w, h);
  const flip = (src) => {
    const c = mk(w, h), g = c.getContext('2d');
    g.translate(w, 0); g.scale(-1, 1); g.drawImage(src, 0, 0);
    return c;
  };
  cs.w = w; cs.h = h;
  cs.len = w / Zm;                                   // length in source px
  cs.foot = Math.round(cs.base * Zm) - pc.vy;        // baseline inside the sprite (virtual px)
  cs.headX = cs.head[0] - pc.x; cs.headY = cs.base - cs.head[1];   // source px
  cs.tailX = cs.tail[0] - pc.x; cs.tailY = cs.base - cs.tail[1];
  cs.sprites = CAR_TINTS.map((t) => {
    let c = base;
    if (t) {
      c = mk(w, h);
      const g = c.getContext('2d');
      g.drawImage(base, 0, 0);
      g.globalCompositeOperation = t.op; g.globalAlpha = t.a;
      g.fillStyle = t.c; g.fillRect(0, 0, w, h);
      if (t.lift) { g.globalCompositeOperation = 'screen'; g.globalAlpha = 1; g.fillStyle = t.lift; g.fillRect(0, 0, w, h); }
      g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1;
      g.drawImage(base, 0, 0);
    }
    return { left: c, right: flip(c) };   // source faces left
  });
}

// ---------------------------------------------------------------- overlays
const ov = { spin: 0, lv: [0, 0], pk: [0, 0], bands: new Float32Array(16) };

function updateOverlays(dt) {
  // turntables: 33 1/3 rpm while the music plays, coast to a stop otherwise
  ov.spinV = (ov.spinV || 0) + ((audio.playing ? 3.49 : 0) - (ov.spinV || 0)) * Math.min(1, dt * 1.6);
  ov.spin += ov.spinV * dt;
  // mixer LED ladder follows the analyser
  audio.bands(16, ov.bands);
  for (let ch = 0; ch < 2; ch++) {
    let s = 0;
    for (let i = ch; i < 16; i += 2) s += ov.bands[i];
    const target = audio.playing ? Math.min(1, (s / 8) * 1.9 + G.bass * 0.25) : 0;
    ov.lv[ch] = target > ov.lv[ch] ? target : Math.max(0, ov.lv[ch] - dt * 2.4);
    ov.pk[ch] = Math.max(ov.lv[ch], ov.pk[ch] - dt * 0.6);
  }
  // CRT roll bar
  ov.roll = ((ov.roll || 0) + dt * 0.22) % 1;
}

/** World (source px) -> virtual px. */
const mx = (x) => Math.round(x * Z) - camL;
const my = (y) => Math.round(y * Z) - camT;
const px1 = (x, y, w = 1, h = 1) => ctx.fillRect(mx(x), my(y), w, h);

function drawHomeOverlays() {
  const d = G.map.deck;
  if (!d) return;
  // ---- records: a white glint orbiting each platter + the label mark
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#ffffff';
  for (const p of d.platters) {
    for (let k = 0; k < 2; k++) {
      const a = ov.spin + k * 0.45;
      ctx.globalAlpha = k ? 0.35 : 0.7;
      px1(p.x + Math.cos(a) * p.rx * 0.7, p.y + Math.sin(a) * p.ry * 0.7);
    }
    ctx.globalAlpha = 0.45;
    px1(p.x + Math.cos(ov.spin + Math.PI) * p.rx * 0.45, p.y + Math.sin(ov.spin + Math.PI) * p.ry * 0.45);
  }
  // ---- mixer LED ladder (green / yellow / red), one virtual pixel per step
  const mt = d.meter;
  const rows = Math.max(4, Math.round(mt.h * Z));
  const x0 = mx(mt.x), yb = my(mt.y + mt.h) - 1;
  for (let ch = 0; ch < 2; ch++) {
    const lit = Math.round(ov.lv[ch] * rows), pk = Math.round(ov.pk[ch] * rows) - 1;
    for (let k = 0; k < rows; k++) {
      const on = k < lit || (k === pk && audio.playing);
      const col = k >= rows - 1 ? '#ff3a3a' : k >= rows - 2 ? '#ffd23a' : '#3dff6a';
      ctx.globalCompositeOperation = on ? 'lighter' : 'source-over';
      ctx.globalAlpha = on ? 1 : 0.6;
      ctx.fillStyle = on ? col : '#0c1410';
      ctx.fillRect(x0 + ch, yb - k, 1, 1);
    }
  }
  // ---- CRT: blue-white flicker, scan lines and a slow roll bar
  if (G.tvOn) {
    const [a0, b0, a1, b1] = d.crt;
    const X0 = mx(a0), Y0 = my(b0), X1 = mx(a1), Y1 = my(b1);
    const tvL = G.map.lights.find((L) => L.t === 'tv');
    const fl = tvL ? tvL._v : 1;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.2 + 0.22 * fl;
    ctx.fillStyle = '#5a8cff';
    ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    ctx.globalAlpha = 0.18 + 0.12 * fl;
    ctx.fillStyle = '#d8f0ff';
    ctx.fillRect(X0, Y0 + Math.floor(ov.roll * (Y1 - Y0)), X1 - X0, 1);
    ctx.globalAlpha = 0.4;
    for (let i = 0; i < 3; i++) ctx.fillRect(X0 + ((Math.random() * (X1 - X0)) | 0), Y0 + ((Math.random() * (Y1 - Y0)) | 0), 1, 1);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#05060e';
    for (let y = Y0 + 1; y < Y1; y += 2) ctx.fillRect(X0, y, X1 - X0, 1);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- town extras
function inSpot(s, x, y) {
  const dx = (x - s[0]) / s[2], dy = (y - s[1]) / s[3];
  return dx * dx + dy * dy <= 1;
}

/** Ripples that pop up at random inside the real puddles of the picture. */
function spawnPuddleRipples(dt) {
  const m = G.map;
  if (!m.puddleSpots) return;
  const vx0 = camL / Z, vy0 = camT / Z, vx1 = (camL + W) / Z, vy1 = (camT + H) / Z;
  for (const s of m.puddleSpots) {
    if (s[0] + s[2] < vx0 || s[0] - s[2] > vx1 || s[1] + s[3] < vy0 || s[1] - s[3] > vy1) continue;
    const rate = 1.2 + (s[2] * s[3]) / 260;
    if (Math.random() < rate * dt && G.ripples.length < 90) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.85;
      G.ripples.push({ x: s[0] + Math.cos(a) * s[2] * r, y: s[1] + Math.sin(a) * s[3] * r, t: 0, life: rnd(0.5, 0.9), r: rnd(5, 10) });
    }
  }
}
