// =============================================================
//  Layers on top of the original map images
//   - foreground pieces cut from the map (Y-sorted occluders)
//   - the moving-car sprite, cut from the parked car in map_town.png
//   - pinpoint overlays that make the still picture move
//  Everything here is in source-image pixels.
// =============================================================

function shapePath(g, shapes, ox, oy) {
  g.beginPath();
  for (const s of shapes) {
    if (s.r) g.rect(s.r[0] - ox, s.r[1] - oy, s.r[2] - s.r[0], s.r[3] - s.r[1]);
    else if (s.e) {
      g.moveTo(s.e[0] + s.e[2] - ox, s.e[1] - oy);
      g.ellipse(s.e[0] - ox, s.e[1] - oy, s.e[2], s.e[3], 0, 0, Math.PI * 2);
    } else if (s.p) {
      const p = s.p;
      g.moveTo(p[0] - ox, p[1] - oy);
      for (let i = 2; i < p.length; i += 2) g.lineTo(p[i] - ox, p[i + 1] - oy);
      g.closePath();
    }
  }
}

function shapesBox(shapes) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const add = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  for (const s of shapes) {
    if (s.r) { add(s.r[0], s.r[1]); add(s.r[2], s.r[3]); }
    else if (s.e) { add(s.e[0] - s.e[2], s.e[1] - s.e[3]); add(s.e[0] + s.e[2], s.e[1] + s.e[3]); }
    else if (s.p) for (let i = 0; i < s.p.length; i += 2) add(s.p[i], s.p[i + 1]);
  }
  return [Math.floor(x0), Math.floor(y0), Math.ceil(x1), Math.ceil(y1)];
}

// colour keys: true = background that should NOT occlude the hero
const KEYS = {
  sea: (r, g, b) => b - r > 18 && b >= g - 4,
  wood: (r, g, b) => {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    return r === mx && r > b + 30 && g > b && (mx - mn) / (mx || 1) > 0.38;
  },
};

/** Cut every foreground piece of map m out of its image. */
function buildForeground(m) {
  m.fgPieces = (m.fg || []).map((f) => {
    const all = [...(f.s || []), ...(f.solid || [])];
    const [x0, y0, x1, y1] = shapesBox(all);
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const cv = mk(w, h), g = cv.getContext('2d', { willReadFrequently: !!f.key });
    if (f.s && f.s.length) {
      g.save(); shapePath(g, f.s, x0, y0); g.clip();
      g.drawImage(m.image, -x0, -y0);
      g.restore();
      const key = KEYS[f.key];
      if (key) {
        try {
          const d = g.getImageData(0, 0, w, h), a = d.data;
          for (let i = 0; i < a.length; i += 4) if (a[i + 3] && key(a[i], a[i + 1], a[i + 2])) a[i + 3] = 0;
          g.putImageData(d, 0, 0);
        } catch (e) { /* file:// — keep the plain shape */ }
      }
    }
    if (f.solid && f.solid.length) {
      g.save(); shapePath(g, f.solid, x0, y0); g.clip();
      g.drawImage(m.image, -x0, -y0);
      g.restore();
    }
    return { cv, x: x0, y: y0, w, h, base: f.base };
  });
}

/** Moving-car sprites: the parked car in the town picture, recoloured. */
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
  const cs = m.carSprite;
  if (!cs) return;
  const [x0, y0, x1, y1] = cs.box;
  const w = x1 - x0, h = y1 - y0;
  const base = mk(w, h), bg = base.getContext('2d');
  bg.save(); shapePath(bg, [{ p: cs.poly }], x0, y0); bg.clip();
  bg.drawImage(m.image, -x0, -y0);
  bg.restore();
  const flip = (src) => {
    const c = mk(w, h), g = c.getContext('2d');
    g.translate(w, 0); g.scale(-1, 1); g.drawImage(src, 0, 0);
    return c;
  };
  cs.w = w; cs.h = h; cs.foot = cs.base - y0;
  cs.headX = cs.head[0] - x0; cs.headY = cs.base - cs.head[1];
  cs.tailX = cs.tail[0] - x0; cs.tailY = cs.base - cs.tail[1];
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

/** World (source px) -> device px, at the map's own density. */
const mx = (x) => x * Z - camL;
const my = (y) => y * Z - camT;
const dot = (x, y, w, h) => ctx.fillRect(Math.round(mx(x)), Math.round(my(y)), Math.max(1, Math.round(w * Z)), Math.max(1, Math.round(h * Z)));

function drawHomeOverlays() {
  const d = G.map.deck;
  if (!d) return;
  // ---- records: a little white glint orbiting each platter + the label mark
  ctx.globalCompositeOperation = 'lighter';
  for (const p of d.platters) {
    for (let k = 0; k < 4; k++) {
      const a = ov.spin + k * 0.2;
      const r = 0.72 - k * 0.03;
      ctx.globalAlpha = 0.55 - k * 0.11;
      ctx.fillStyle = '#ffffff';
      dot(p.x + Math.cos(a) * p.rx * r - 1, p.y + Math.sin(a) * p.ry * r - 1, 2.5, 2);
    }
    ctx.globalAlpha = 0.35;
    const a2 = ov.spin + Math.PI;
    dot(p.x + Math.cos(a2) * p.rx * 0.5 - 1, p.y + Math.sin(a2) * p.ry * 0.5 - 1, 2, 1.5);
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#fff4e0';
    dot(p.x + Math.cos(ov.spin * 1.0) * 5 - 1, p.y + Math.sin(ov.spin) * 3 - 1, 2, 2);
  }
  // ---- mixer LED ladder (green / yellow / red)
  const mt = d.meter;
  const seg = 3, gap = 0.6;
  for (let ch = 0; ch < 2; ch++) {
    const x = mt.x + ch * (mt.w + mt.gap);
    const lit = Math.round(ov.lv[ch] * mt.n), pk = Math.round(ov.pk[ch] * mt.n) - 1;
    for (let k = 0; k < mt.n; k++) {
      const y = mt.y + (mt.n - 1 - k) * (seg + gap);
      const col = k < mt.n - 3 ? '#3dff6a' : k < mt.n - 1 ? '#ffd23a' : '#ff3a3a';
      if (k < lit || (k === pk && audio.playing)) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = col;
        dot(x, y, mt.w, seg);
        ctx.globalAlpha = 0.25;
        dot(x - 1, y - 1, mt.w + 2, seg + 2);
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = '#101a12';
        dot(x, y, mt.w, seg);
      }
    }
  }
  // ---- CRT: blue-white flicker, scan lines and a slow roll bar
  if (G.tvOn) {
    const [x0, y0, x1, y1] = d.crt;
    const X0 = Math.round(mx(x0)), Y0 = Math.round(my(y0)), X1 = Math.round(mx(x1)), Y1 = Math.round(my(y1));
    if (X1 > 0 && Y1 > 0 && X0 < W && Y0 < H) {
      const tvL = G.map.lights.find((L) => L.t === 'tv');
      const fl = tvL ? tvL._v : 1;
      ctx.save();
      ctx.beginPath(); ctx.rect(X0, Y0, X1 - X0, Y1 - Y0); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.22 + 0.2 * fl;
      ctx.fillStyle = '#5a8cff';
      ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      ctx.globalAlpha = 0.12 + 0.1 * fl;
      ctx.fillStyle = '#d8f0ff';
      const rb = Y0 + ov.roll * (Y1 - Y0 + 12 * Z) - 6 * Z;
      ctx.fillRect(X0, Math.round(rb), X1 - X0, Math.max(2, Math.round(5 * Z)));
      // noise speckles
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < 6; i++) dot(rnd(x0, x1 - 2), rnd(y0, y1 - 1), 1.5, 1);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.32;
      ctx.fillStyle = '#05060e';
      const step = Math.max(2, Math.round(2 * Z));
      for (let y = Y0; y < Y1; y += step) ctx.fillRect(X0, y, X1 - X0, Math.max(1, step >> 1));
      ctx.restore();
    }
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
