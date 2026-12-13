// =============================================================
//  Layers on top of the original map images
//   - foreground pieces cut from the map (Y-sorted occluders)
//   - the moving-car sprite, cut from the parked car in map_town.png
//   - pinpoint overlays that make the still picture move
//  Everything here is in source-image pixels.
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

// ---------------------------------------------------------------- weather / time of day
// rain: rainy night (the pictures as painted) / clear: dry night with moon and
// stars / day: the night pictures re-graded into afternoon light.
const SKY_MODES = ['rain', 'clear', 'day'];
const SKY_INFO = {
  rain: { label: '雨', name: 'RAINY NIGHT ― 雨の夜' },
  clear: { label: '夜', name: 'CLEAR NIGHT ― 晴れた夜' },
  day: { label: '昼', name: 'DAYTIME ― 昼下がり' },
};
/** Pick a line by weather: (rainy night, clear night, day). */
const bySky = (rain, clear, day) => (G.sky === 'day' ? day : G.sky === 'clear' ? clear : rain);

const DAY_GRADE = { gamma: 0.56, lift: 0.03, blueCut: 0.6, sat: 1.12, maxSat: 1.9, warm: [1.05, 1.02, 0.95] };
/**
 * Night -> afternoon: lift the luminance curve hard, strip most of the blue
 * night cast out of the chroma, keep (and slightly boost) local colour, then a
 * warm daylight white balance. Works on any canvas/image, alpha untouched.
 */
function gradeDay(src) {
  const c = mk(src.width, src.height), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(src, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data, P = DAY_GRADE;
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue;
    let r = a[i] / 255, gg = a[i + 1] / 255, b = a[i + 2] / 255;
    const l = 0.299 * r + 0.587 * gg + 0.114 * b;
    let cr = r - l, cg = gg - l, cb = b - l;
    const blue = cb - (cr + cg) / 2;
    if (blue > 0) { const k = blue * P.blueCut; cb -= k * 0.66; cr += k * 0.33; cg += k * 0.33; }
    const nl = P.lift + (1 - P.lift) * Math.pow(l, P.gamma);
    const s = Math.min(P.maxSat, nl / Math.max(l, 0.03)) * P.sat;
    a[i] = (nl + cr * s) * P.warm[0] * 255;
    a[i + 1] = (nl + cg * s) * P.warm[1] * 255;
    a[i + 2] = (nl + cb * s) * P.warm[2] * 255;
  }
  g.putImageData(d, 0, 0);
  return c;
}
/** Paint daylight over the parts of a picture that show the night outside (sky, sea, windows). */
function washDay(c, Zm, list) {
  const g = c.getContext('2d', { willReadFrequently: true });
  const hex = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  for (const w of list) {
    const x0 = Math.max(0, Math.round(w.r[0] * S * Zm)), y0 = Math.max(0, Math.round(w.r[1] * S * Zm));
    const x1 = Math.min(c.width, Math.round(w.r[2] * S * Zm)), y1 = Math.min(c.height, Math.round(w.r[3] * S * Zm));
    const ww = x1 - x0, hh = y1 - y0;
    if (ww <= 0 || hh <= 0) continue;
    const d = g.getImageData(x0, y0, ww, hh), a = d.data, A = hex(w.top), B = hex(w.bottom);
    for (let y = 0; y < hh; y++) {
      const t = hh > 1 ? y / (hh - 1) : 0;
      const col = [0, 1, 2].map((k) => A[k] + (B[k] - A[k]) * t);
      for (let x = 0; x < ww; x++) {
        const i = (y * ww + x) * 4;
        const l = (0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]) / 255;
        // keep the brightest bits (window frames, lit lamps) a little more
        const k = w.k * (w.keepBright ? Math.max(0, 1 - Math.max(0, l - 0.55) * 2.2) : 1);
        for (let ch = 0; ch < 3; ch++) a[i + ch] = a[i + ch] * (1 - k) + col[ch] * k;
      }
    }
    g.putImageData(d, x0, y0);
  }
  return c;
}
/** Build a map's daytime pictures the first time they are needed. */
function ensureDay(m) {
  if (m.vimgDay) return;
  const Zm = m.vimg.width / m.w;
  m.vimgDay = washDay(gradeDay(m.vimg), Zm, m.dayWash || []);
  const atlases = new Map();
  for (const pc of [...m.fgPieces, ...(m.carPiece ? [m.carPiece] : [])]) {
    if (!atlases.has(pc.img)) atlases.set(pc.img, gradeDay(pc.img));
    pc.imgDay = atlases.get(pc.img);
  }
  const cs = m.carSprite;
  if (cs && cs.sprites) cs.spritesDay = cs.sprites.map((s) => ({ left: gradeDay(s.left), right: gradeDay(s.right) }));
}
/** How much of a light survives in daylight. */
function skyLightK(L, m) {
  if (G.sky !== 'day') return 1;
  if (!m.outdoor) return L.t === 'neon' ? 0.45 : L.t === 'tv' ? 0.6 : 0.38;
  if (L.t === 'neon') return 0.22;
  if (L.t === 'blink') return 0.55;
  return 0;                                            // street lamps, lit windows, far city lights
}
function ambientOf(m) {
  if (G.sky === 'day') {
    if (m.outdoor) return [255, 252, 244];
    return m.ambient.map((v, i) => Math.round(v + ([250, 244, 232][i] - v) * 0.72));
  }
  if (G.sky === 'clear' && m.outdoor) return m.ambient.map((v, i) => Math.min(255, v + [14, 14, 12][i]));
  return m.ambient;
}
