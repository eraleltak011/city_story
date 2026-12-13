// =============================================================
//  Rendering: map, actors, lights, post effects
// =============================================================
// ================================================================ render
const wsx = (x) => Math.round(x * Z) - camL;  // world -> virtual pixel grid
const wsy = (y) => Math.round(y * Z) - camT;

const STARS = Array.from({ length: 70 }, () => [Math.random(), Math.random(), Math.random() * 6, Math.random() < 0.15]);
function drawSky() {
  const h = -camT;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  const stops = G.sky === 'day' ? ['#5f9fd8', '#8ec3ea', '#cfe3ee'] : G.sky === 'clear' ? ['#03051a', '#0c1838', '#1c3658'] : ['#02030a', '#0a1224', '#1a3048'];
  g.addColorStop(0, stops[0]);
  g.addColorStop(0.65, stops[1]);
  g.addColorStop(1, stops[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, h);
  if (G.sky === 'clear') {
    // stars: fixed to the sky, a few twinkling
    for (const [sx, sy, ph, big] of STARS) {
      const y = Math.round(sy * h * 0.9);
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(G.t * 1.7 + ph) * (big ? 1 : 0.5);
      ctx.fillStyle = big ? '#fff6d8' : '#c8d8ff';
      ctx.fillRect(Math.round(sx * W), y, 1, 1);
    }
    ctx.globalAlpha = 1;
  }
}

function drawMoon() {
  const h = -camT;
  const mx = W * 0.72, my = h - H * 0.3;
  if (my < -H * 0.1) return;
  ctx.globalCompositeOperation = 'lighter';
  const s = lightSprite('#7f98d0');
  ctx.globalAlpha = 0.45;
  ctx.drawImage(s, mx - H * 0.16, my - H * 0.16, H * 0.32, H * 0.32);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = '#f2f0ff';
  const u = K * 2, cx = Math.round(mx / u) * u, cy = Math.round(my / u) * u;
  for (let y = -5; y <= 5; y++) {
    for (let x = -5; x <= 5; x++) {
      if (x * x + y * y > 26) continue;
      if ((x - 2.6) * (x - 2.6) + (y + 1.6) * (y + 1.6) < 20) continue;
      ctx.fillRect(cx + x * u, cy + y * u, u, u);
    }
  }
  ctx.globalAlpha = 1;
}

function drawCar(c) {
  const cs = c.cs;
  const set = (G.sky === 'day' && cs.spritesDay) || cs.sprites;
  c.spr = set[c.vi][c.dir > 0 ? 'right' : 'left'];
  const x = Math.round(c.x * Z) - camL, top = Math.round(c.y * Z) - cs.foot - camT;
  // faint mirror image on the wet asphalt
  ctx.globalAlpha = G.raining ? 0.18 : 0.08;
  ctx.setTransform(1, 0, 0, -0.5, x, top + cs.foot + Math.round(cs.foot * 0.5));
  ctx.drawImage(c.spr, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.drawImage(c.spr, x, top);
}
const carBox = (c) => [c.x, c.y - c.cs.foot / Z, c.x + c.len, c.y + 4];

const heroBoxW = () => { const hs = G.map.hs, h = G.hero; return [h.x - HERO.FX * hs, h.y - (HERO.FY + 2) * hs, h.x + HERO.FX * hs, h.y + 2 * hs]; };

// ---- light picked up by the hero (rim light + a touch of colour)
const rimC = mk(HERO.W, HERO.H), rimX = rimC.getContext('2d');
const rgbOf = (L) => L._rgb || (L._rgb = [parseInt(L.c.slice(1, 3), 16), parseInt(L.c.slice(3, 5), 16), parseInt(L.c.slice(5, 7), 16)]);
function heroLight() {
  const h = G.hero, m = G.map;
  const cx = h.x, cy = h.y - 26 * m.hs;
  let r = 0, g = 0, b = 0, dx = 0, dy = 0, tot = 0;
  for (const L of m.lights) {
    const v = L._v;
    if (!(v > 0.02)) continue;
    const ex = L.x - cx, ey = L.y - cy, d = Math.hypot(ex, ey);
    const R = L.r * 1.15;
    if (d > R) continue;
    const k = (1 - d / R) * (1 - d / R) * v * L.i * (L.t === 'neon' ? 1.4 : 1);
    const [cr, cg, cb] = rgbOf(L);
    r += cr * k; g += cg * k; b += cb * k; tot += k;
    if (d > 1) { dx += (ex / d) * k; dy += (ey / d) * k; }
  }
  if (tot < 0.04) return null;
  const dl = Math.hypot(dx, dy) || 1;
  return { c: `rgb(${Math.round(r / tot)},${Math.round(g / tot)},${Math.round(b / tot)})`, k: Math.min(1, tot), dx: dx / dl, dy: dy / dl };
}

function drawHero() {
  const pose = heroPose();
  if (pose) { drawPose(pose); return; }
  const h = G.hero;
  const fx = wsx(h.x), fy = wsy(h.y);
  const col = h.moving ? h.frame : 0;
  const up = h.moving && (h.frame === 0 || h.frame === 2);   // 1px walk bounce
  const bob = up ? -1 : 0;
  // pixel contact shadow (narrower while she is up in the air)
  ctx.fillStyle = 'rgba(20,10,6,.42)';
  const sy0 = h.sit ? fy - 2 : fy;
  const sw = up ? 10 : 12;
  ctx.fillRect(fx - sw / 2, sy0 - 1, sw, 1);
  ctx.fillRect(fx - sw / 2 - 1, sy0, sw + 2, 1);
  ctx.fillRect(fx - sw / 2 + 1, sy0 + 1, sw - 2, 1);
  const sx = col * HERO.W, sy = h.face * HERO.H;
  const cut = h.sit ? 40 : HERO.H;
  const dx = fx - HERO.FX, dy = h.sit ? fy - cut - 2 : fy - HERO.FY + bob;
  ctx.drawImage(heroSheet, sx, sy, HERO.W, cut, dx, dy, HERO.W, cut);
  // rim light from the nearest lamps / neon
  const L = heroLight();
  if (L) {
    rimX.globalCompositeOperation = 'source-over';
    rimX.clearRect(0, 0, HERO.W, HERO.H);
    rimX.drawImage(heroSheet, sx, sy, HERO.W, cut, 0, 0, HERO.W, cut);
    rimX.globalCompositeOperation = 'source-in';
    rimX.fillStyle = L.c; rimX.fillRect(0, 0, HERO.W, HERO.H);
    // overall wash of the light colour
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.16 * L.k;
    ctx.drawImage(rimC, 0, 0, HERO.W, cut, dx, dy, HERO.W, cut);
    // keep only the edge that faces the light
    rimX.globalCompositeOperation = 'destination-out';
    rimX.drawImage(heroSheet, sx, sy, HERO.W, cut, -Math.round(L.dx * 1.4), -Math.round(L.dy * 1.4), HERO.W, cut);
    ctx.globalAlpha = Math.min(0.9, 0.35 + 0.6 * L.k);
    ctx.drawImage(rimC, 0, 0, HERO.W, cut, dx, dy, HERO.W, cut);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}

/** Draw one masked foreground piece exactly over the map. */
function drawFg(pc) {
  ctx.drawImage((G.sky === 'day' && pc.imgDay) || pc.img, pc.sx, pc.sy, pc.w, pc.h, pc.vx - camL, pc.vy - camT, pc.w, pc.h);
}
const overlaps = (pc, b) => pc.x < b[2] && pc.x + pc.ww > b[0] && pc.y < b[3] && pc.y + pc.wh > b[1];

/** Hero, cars and every foreground piece standing in front of them, back to front. */
function drawActors() {
  const m = G.map;
  drawDust();
  // a pose placed off the hero's spot (petting a cat) sorts by where it is drawn
  const actors = [{ y: G.pose && G.pose.y != null ? G.pose.y : G.hero.y, box: heroBoxW(), draw: drawHero }];
  for (const c of G.cars) actors.push({ y: c.y, box: carBox(c), draw: () => drawCar(c) });
  for (const n of m.cast || []) actors.push({ y: n.cy, box: npcBox(n), draw: () => drawNpc(n) });
  const items = actors.slice();
  for (const pc of m.fgPieces || []) {
    for (const a of actors) {
      if (pc.base > a.y && overlaps(pc, a.box)) { items.push({ y: pc.base + 0.01, draw: () => drawFg(pc) }); break; }
    }
  }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();
}

/**
 * Wet-asphalt reflections: inside each puddle, rows of the lit frame above the
 * puddle's mirror line are copied upside down, stretched and wobbled.
 */
function drawReflections() {
  const m = G.map;
  if (!m.puddleSpots) return;
  let snap = false;
  for (const s of m.puddleSpots) {
    const cx = Math.round(s[0] * Z) - camL, cy = Math.round(s[1] * Z) - camT;
    const rx = Math.max(3, Math.round(s[2] * Z)), ry = Math.max(2, Math.round(s[3] * Z));
    if (cx + rx < 0 || cx - rx > W || cy + ry < 0 || cy - ry > H) continue;
    if (!snap) { rcx.clearRect(0, 0, W, H); rcx.drawImage(vc, 0, 0); snap = true; }
    const axis = Math.round(s[4] * Z) - camT;
    for (let yy = cy - ry; yy <= cy + ry; yy++) {
      if (yy < 0 || yy >= H) continue;
      const e = (yy - cy) / ry;
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - e * e)));
      if (half < 1) continue;
      const srcY = Math.round(axis - (yy - axis) * 0.62);
      if (srcY < 0 || srcY >= H) continue;
      const wob = Math.round(Math.sin(G.t * 2.4 + yy * 1.7) * 1.2);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (G.sky === 'day' ? 0.16 : 0.34) * (1 - e * e * 0.6);
      const x0 = cx - half;
      ctx.drawImage(rc, Math.max(0, x0 + wob), srcY, half * 2, 1, x0, yy, half * 2, 1);
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

function renderLights() {
  const m = G.map;
  const bx = Math.floor(camL / K), by = Math.floor(camT / K);
  const ox = bx * K - camL, oy = by * K - camT;
  const s = Z / K;
  lx.globalCompositeOperation = 'source-over';
  lx.globalAlpha = 1;
  lx.fillStyle = `rgb(${ambientOf(m)})`;
  lx.fillRect(0, 0, LW, LH);
  lx.globalCompositeOperation = 'lighter';
  gx.globalCompositeOperation = 'source-over';
  gx.clearRect(0, 0, LW, LH);
  gx.globalCompositeOperation = 'lighter';
  for (const L of m.lights) {
    const I = L._v;
    if (!(I > 0.01)) continue;
    const px = L.x * s - bx, py = L.y * s - by, rr = L.r * s;
    if (px + rr * 2 < 0 || py + rr * 3 < 0 || px - rr * 2 > LW || py - rr > LH) continue;
    const spr = lightSprite(L.c);
    lx.globalAlpha = Math.min(1, I * L.i);
    lx.drawImage(spr, px - rr, py - rr, rr * 2, rr * 2);
    if (L.g) {
      const gr = rr * L.gr * 2;
      gx.globalAlpha = Math.min(1, I * L.g);
      gx.drawImage(spr, px - gr, py - gr, gr * 2, gr * 2);
      if (L.refl) {
        const sh = 0.75 + 0.25 * Math.sin(G.t * 3.1 + L.ph);
        gx.globalAlpha = Math.min(1, I * L.g * 0.3 * sh);
        gx.drawImage(spr, px - gr * 0.3, py + gr * 0.7, gr * 0.6, gr * 3.4);
      }
    }
  }
  // headlights
  for (const c of G.sky === 'day' ? [] : G.cars) {
    const cs = c.cs;
    const hx = (c.dir > 0 ? c.x + c.len - cs.headX : c.x + cs.headX) * s - bx;
    const hy = (c.y - cs.headY) * s - by;
    const tx = (c.dir > 0 ? c.x + c.len - cs.tailX : c.x + cs.tailX) * s - bx;
    const Lb = c.len * 1.4 * s;
    lx.globalAlpha = 0.9;
    const ls = lightSprite('#fff0c8');
    lx.drawImage(ls, hx + c.dir * Lb * 0.5 - Lb * 0.6, hy - Lb * 0.35, Lb * 1.2, Lb * 0.9);
    gx.globalAlpha = 1;
    const grd = gx.createLinearGradient(hx, hy, hx + c.dir * Lb, hy);
    grd.addColorStop(0, 'rgba(255,242,205,.7)');
    grd.addColorStop(1, 'rgba(255,242,205,0)');
    gx.fillStyle = grd;
    gx.beginPath();
    gx.moveTo(hx, hy - 1); gx.lineTo(hx + c.dir * Lb, hy - Lb * 0.1);
    gx.lineTo(hx + c.dir * Lb, hy + Lb * 0.26); gx.lineTo(hx, hy + 1.5);
    gx.closePath(); gx.fill();
    const hs = 16 * s;
    gx.drawImage(ls, hx - hs, hy - hs, hs * 2, hs * 2);
    gx.globalAlpha = 0.8;
    gx.drawImage(lightSprite('#ff2a2a'), tx - hs * 0.7, hy - hs * 0.7, hs * 1.4, hs * 1.4);
  }
  lx.globalAlpha = 1; gx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = false;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(lc, ox, oy, LW * K, LH * K);
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(gc, ox, oy, LW * K, LH * K);
  ctx.globalCompositeOperation = 'source-over';
}

function drawPost() {
  const m = G.map, t = G.t;
  const u = K;
  if (m.outdoor && camT < 0 && G.sky === 'clear') drawMoon();
  ctx.globalCompositeOperation = 'lighter';
  // sea glints: 1-2px horizontal flecks at the picture's own density
  for (const s of G.sparkles) {
    const k = s.t / s.life;
    ctx.globalAlpha = (k < 0.3 ? k / 0.3 : (1 - k) / 0.7) * 0.85;
    ctx.fillStyle = s.c;
    ctx.fillRect(mx(s.x), my(s.y), Math.max(1, Math.round(s.w * Z * (0.6 + 0.4 * Math.sin(k * Math.PI)))), 1);
  }
  // blinking beacons
  for (const L of m.lights) {
    if (!L.dot || !(L._v > 0.05)) continue;
    ctx.globalAlpha = Math.min(1, L._v * 1.2);
    ctx.fillStyle = L.dot;
    ctx.fillRect(wsx(L.x) - u, wsy(L.y) - u, u * 2, u * 2);
  }
  ctx.globalCompositeOperation = 'source-over';
  // puddle ripples: two thin rings per drop, squashed into the ground plane
  ctx.fillStyle = '#c4d8ff';
  const rp = Math.max(1, Math.round(Z));
  for (const r of G.ripples) {
    const k = r.t / r.life;
    for (let ring = 0; ring < 2; ring++) {
      const kk = k - ring * 0.25;
      if (kk <= 0) continue;
      const rad = 1 + kk * r.r;
      ctx.globalAlpha = (1 - k) * (ring ? 0.25 : 0.5);
      const cx = mx(r.x), cy = my(r.y);
      const n = Math.max(10, Math.round(rad * 2.4));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        ctx.fillRect(Math.round(cx + Math.cos(a) * rad * Z), Math.round(cy + Math.sin(a) * rad * 0.38 * Z), rp, rp);
      }
    }
  }
  // splashes
  ctx.fillStyle = '#d6e6ff';
  for (const s of G.splashes) {
    ctx.globalAlpha = (1 - s.t / s.life) * 0.85;
    ctx.fillRect(wsx(s.x), wsy(s.y), u, u);
  }
  if (!m.outdoor) drawHomeOverlays();
  // rain running down the window glass
  if (m.windowGlass && G.raining) {
    ctx.fillStyle = '#b8c8ff';
    ctx.globalAlpha = 0.28;
    const hu = Math.max(1, Math.round(K / 2));
    for (const d of G.glass) {
      const x = wsx(d.x), y = wsy(d.y);
      ctx.fillRect(x, y, hu, hu * (2 + d.len * 2));
    }
  }
  // music notes
  for (const n of G.notes) {
    if (n.t < 0) continue;
    const k = n.t / n.life;
    ctx.globalAlpha = k < 0.15 ? k / 0.15 : Math.max(0, (1 - k) / 0.85);
    ctx.drawImage(n.spr, wsx(n.x), wsy(n.y));
  }
  ctx.globalAlpha = 1;
  // rain (screen space)
  if (m.outdoor && G.raining) {
    const ru = Math.max(1, Math.round(K / 2));
    for (const pass of [0, 1]) {
      ctx.fillStyle = pass ? 'rgba(214,228,255,.55)' : 'rgba(160,180,230,.28)';
      for (const d of G.rain) {
        if (d.near !== !!pass) continue;
        const bx = Math.round(d.x / ru) * ru, by = Math.round(d.y / ru) * ru;
        for (let i = 0; i < d.len; i++) ctx.fillRect(bx + Math.round(i * 0.45) * ru, by - i * ru * 2, ru, ru * 2);
      }
    }
  }
  // tap marker
  if (G.marker) {
    const mk2 = G.marker;
    const cx = wsx(mk2.x), cy = wsy(mk2.y);
    ctx.fillStyle = mk2.bad ? '#ff5070' : '#3ff0ff';
    for (let ring = 0; ring < 2; ring++) {
      const k = ((mk2.t * 1.4 + ring * 0.5) % 1);
      const rad = 1 + k * 4;
      ctx.globalAlpha = 1 - k;
      const n = Math.max(8, Math.round(rad * 6));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        ctx.fillRect(cx + Math.round(Math.cos(a) * rad * 1.6) * u, cy + Math.round(Math.sin(a) * rad * 0.8) * u, u, u);
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ff4fb0';
    const by = cy - (6 + Math.round(Math.abs(Math.sin(mk2.t * 6)) * 2)) * u;
    ctx.fillRect(cx - u, by, 3 * u, u); ctx.fillRect(cx, by + u, u, u);
  }
  drawTwinkles();
  drawCastEmotes();
  // interact bubble above head (talking to someone: the bubble sits over them instead)
  if (G.near && G.mode === 'play' && !G.near.npc) {
    const h = G.hero;
    const DOORS = ['exit', 'door', 'apt', 'records', 'cafe', 'diner', 'fm', 'roofDoor', 'roofGate'];
    const PLACE = { gamecenter: 'bb_arcade', arcadeGame: 'bb_arcade', sento: 'bb_sento', bath: 'bb_sento', ramen: 'bb_ramen', ramenPrep: 'bb_ramen', ramenEat: 'bb_ramen', roofStairs: 'bb_tower', tower: 'bb_tower' };
    const bmp = PLACE[G.near.id] || (DOORS.includes(G.near.id) ? 'bb_door' : G.near.icon === '♪' ? 'em_note' : 'em_excl');
    const bc = sprCanvas(bmp), bw = bc.width, bh = bc.height;
    const pop = G.bubbleT < 0.12 ? Math.round((1 - G.bubbleT / 0.12) * 4) : 0;
    const hop = Math.round(Math.abs(Math.sin(t * 6)) * 2);
    ctx.drawImage(bc, wsx(h.x) - (bw >> 1), wsy(h.y) - HERO.FY - bh - 1 - hop + pop);
  }
  // vignette
  ctx.drawImage(vignette, 0, 0);
}

function drawDebug() {
  const m = G.map;
  ctx.lineWidth = 2;
  const R = (r, c) => { ctx.strokeStyle = c; ctx.strokeRect(r.x * Z - camL, r.y * Z - camT, r.w * Z, r.h * Z); };
  m.walk.forEach((r) => R(r, '#0f0'));
  m.blocks.forEach((r) => R(r, '#f33'));
  m.interact.forEach((it) => { R(it.zone, '#ff0'); R(it.hit, 'rgba(255,0,255,.6)'); });
  m.triggers.forEach((t) => R(t.rect, '#0ff'));
  const [bx, by, bw, bh] = heroBox(m, G.hero.x, G.hero.y);
  R({ x: bx, y: by, w: bw, h: bh }, '#fff');
  if (G.path) {
    ctx.strokeStyle = '#0ff'; ctx.beginPath();
    ctx.moveTo(G.hero.x * Z - camL, G.hero.y * Z - camT);
    for (const p of G.path) ctx.lineTo(p.x * Z - camL, p.y * Z - camT);
    ctx.stroke();
  }
}

/** Looping props: steam, ON AIR, level meters, coffee. Glowing ones go on top of the lighting. */
function drawAnims(lit) {
  for (const a of G.map.anims || []) {
    const top = !!(a.glow || a.f[0].startsWith('fx_steam'));
    if (top !== lit) continue;
    if (a.music && !audio.playing) continue;
    const n = a.f[Math.floor(G.t * a.fps) % a.f.length], [, , w, h] = SPR_ATLAS[n];
    const x = wsx(a.x) - (w >> 1), y = wsy(a.y) - h;
    if (x > W || y > H || x + w < 0 || y + h < 0) continue;
    ctx.globalAlpha = (a.a ?? 1) * (lit && !a.glow && G.sky !== 'day' ? 0.75 : 1);
    ctx.drawImage(sprCanvas(n), x, y);
  }
  ctx.globalAlpha = 1;
}

/**
 * Time-of-day colour over the world (under the lights, so lamps still glow):
 * morning blue, evening amber, a grey overcast when it rains by day.
 */
function drawTint() {
  const t = G.tint, dayRain = G.sky === 'day' && G.raining;
  if (!t && !dayRain) return;
  ctx.save();
  if (dayRain) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(150,162,184,.55)'; ctx.fillRect(0, 0, W, H); }
  if (t === 'evening') {
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(255,170,130,.62)'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(255,120,80,.22)'); g.addColorStop(1, 'rgba(120,60,140,.10)');
    ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else if (t === 'morning') {
    ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(150,190,255,.55)'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(255,244,220,.07)'; ctx.fillRect(0, 0, W, H);
  } else if (t === 'late' && G.sky !== 'day') {
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(205,210,240,.35)'; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

function render() {
  const m = G.map;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = m.bg;
  ctx.fillRect(0, 0, W, H);
  camL = Math.round(G.cam.x * Z - W / 2);
  camT = Math.round(G.cam.y * Z - H / 2);
  if (m.outdoor && camT < 0) drawSky();
  ctx.drawImage(G.sky === 'day' ? m.vimgDay : m.vimg, -camL, -camT);
  drawActors();
  drawAnims(false);
  drawTint();
  renderLights();
  drawReflections();
  drawAnims(true);
  drawPost();
  if (DEBUG) drawDebug();
  if (window.Dbg && Dbg.on) Dbg.draw();
  // blow the virtual frame up to the screen, pixel for pixel
  screenCtx.imageSmoothingEnabled = false;
  screenCtx.drawImage(vc, 0, 0, W * SC, H * SC);
}
