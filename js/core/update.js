// =============================================================
//  Per-frame update: hero, triggers, camera, lights, weather effects
// =============================================================
// ================================================================ update
function keyVec() {
  const k = G.keys;
  let x = (k.r ? 1 : 0) - (k.l ? 1 : 0), y = (k.d ? 1 : 0) - (k.u ? 1 : 0);
  if (!x && !y) return null;
  const d = Math.hypot(x, y);
  return { x: x / d, y: y / d };
}
/** Mouse press-and-hold: walk toward the cursor. */
function mouseFollowVec() {
  const r = G.mouse;
  if (!r) return null;
  if (!r.follow) {
    if (performance.now() - r.t0 < 220 && Math.hypot(r.x - r.x0, r.y - r.y0) < 14) return null;
    r.follow = true;
    G.path = null; G.marker = null; G.pendingAct = null;
    document.body.classList.add('follow');
  }
  const m = G.map, h = G.hero;
  const wx = (r.x * VPC + camL) / Z, wy = (r.y * VPC + camT) / Z;
  const dx = wx - h.x, dy = wy - (h.y - 20 * m.hs);
  const d = Math.hypot(dx, dy);
  if (d < 10 * m.hs) return null;
  return { x: dx / d, y: dy / d, s: Math.min(1, 0.45 + d / (90 * m.hs)) };
}
function setFace(vx, vy) {
  const h = G.hero, ax = Math.abs(vx), ay = Math.abs(vy);
  if (ax > ay * 1.05) h.face = vx < 0 ? 2 : 3;
  else if (ay > ax * 1.05) h.face = vy < 0 ? 1 : 0;
  else if (!((h.face === 2 && vx < 0) || (h.face === 3 && vx > 0) || (h.face === 1 && vy < 0) || (h.face === 0 && vy > 0))) h.face = vx < 0 ? 2 : 3;
}

/** Walking speed in hero-heights/52 per second (Shift / a long joystick push go faster). */
const HERO_SPEED = 84;

function updateHero(dt) {
  const h = G.hero, m = G.map;
  let vx = 0, vy = 0, sf = 1;
  if (G.mode === 'play') {
    const kv = keyVec();
    const mf = mouseFollowVec();
    const run = G.keys.shift ? 1.6 : 1;
    if (kv) { vx = kv.x; vy = kv.y; sf = run; if (G.path) { G.path = null; G.marker = null; G.pendingAct = null; } }
    else if (mf) { vx = mf.x; vy = mf.y; sf = mf.s * run; }
    else if (G.joy && G.joy.mag > 0) { vx = G.joy.vx; vy = G.joy.vy; sf = 0.45 + 0.55 * Math.min(1, (G.joy.mag - 0.18) / 0.5); }
    else if (G.path) {
      const wp = G.path[0];
      const dx = wp.x - h.x, dy = wp.y - h.y, d = Math.hypot(dx, dy);
      const step = HERO_SPEED * m.hs * dt;
      if (d <= step) {
        tryMove(dx, dy);
        // only a waypoint the hero really reached is used up; one behind a
        // corner stays, and the stuck timer below gives up on it if need be
        if (Math.hypot(wp.x - h.x, wp.y - h.y) <= m.hs * 1.5) {
          G.path.shift();
          G.stuck = 0;
          if (!G.path.length) arrive();
          h.moving = true;
          setFace(dx, dy);
          animate(dt, 1);
          return;
        }
        G.stuck += dt;
        if (G.stuck > 0.35) { G.path = null; G.marker = null; G.pendingAct = null; }
        h.moving = false;
        return;
      }
      vx = dx / d; vy = dy / d;
    }
  }
  if (vx || vy) {
    const spd = HERO_SPEED * m.hs * sf;
    const ox = h.x, oy = h.y;
    tryMove(vx * spd * dt, vy * spd * dt);
    const prog = Math.hypot(h.x - ox, h.y - oy);
    setFace(vx, vy);
    if (G.path) {
      G.stuck = prog < spd * dt * 0.2 ? G.stuck + dt : 0;
      if (G.stuck > 0.35) { G.path = null; G.marker = null; G.pendingAct = null; }
    }
    h.moving = prog > 0.01;
    animate(dt, h.moving ? sf : 0);
  } else {
    h.moving = false;
    h.anim = 0; h.frame = 0;
  }
}
function animate(dt, sf) {
  const h = G.hero;
  if (!sf) { h.frame = 0; return; }
  h.anim += dt * 10.5 * (0.6 + 0.4 * sf);
  const f = Math.floor(h.anim) % 4;
  if (f !== h.frame) {
    h.frame = f;
    if (f === 1 || f === 3) footstep();
  }
}
function footstep() {
  const m = G.map, h = G.hero;
  audio.step(m.outdoor);
  if (m.outdoor && !G.raining && G.hero.frame === 1) dustPuff(h.x + (h.face === 2 ? 3 : h.face === 3 ? -3 : 0) * m.hs, h.y + m.hs);
  if (!m.outdoor || !G.raining) return;
  for (let i = 0; i < 5; i++) {
    G.splashes.push({ x: h.x + rnd(-4, 4) * m.hs, y: h.y + rnd(-1, 1) * m.hs, vx: rnd(-28, 28), vy: rnd(-55, -25), t: 0, life: rnd(0.22, 0.38) });
  }
}
function arrive() {
  G.path = null; G.marker = null;
  const it = G.pendingAct; G.pendingAct = null;
  if (!it) return;
  if (inRect(it.zone, G.hero.x, G.hero.y)) { interact(it); return; }
  // someone who walks about: close enough to talk counts, otherwise follow them
  const n = it.npc;
  if (n) {
    const d = Math.hypot(n.cx - G.hero.x, n.cy - G.hero.y);
    if (d < 46 * G.map.hs) interact(it);
    else if ((it.chase = (it.chase || 0) + 1) < 4) walkTo(it.spot.x, it.spot.y, it, true);
  }
}
/** While walking up to a cast member who moves, keep the path pointed at them. */
function chaseNpc(dt) {
  const it = G.pendingAct;
  if (!it || !it.npc || !G.path || !G.path.length) return;
  G.chaseT = (G.chaseT || 0) + dt;
  if (G.chaseT < 0.3) return;
  G.chaseT = 0;
  const e = G.path[G.path.length - 1];
  if (Math.hypot(e.x - it.spot.x, e.y - it.spot.y) > 10 * G.map.hs) walkTo(it.spot.x, it.spot.y, it, true);
}

function updateNear(dt) {
  const m = G.map, h = G.hero;
  let best = null, bd = 1e9;
  if (G.mode === 'play') {
    for (const it of m.interact) {
      if (!inRect(it.zone, h.x, h.y)) continue;
      const d = Math.hypot(it.spot.x - h.x, it.spot.y - h.y);
      if (d < bd) { bd = d; best = it; }
    }
  }
  if (best !== G.near) {
    G.near = best;
    G.bubbleT = 0;
    actBtn.classList.toggle('near', !!best);
    actBtn.classList.toggle('music', !!best && best.icon === '♪');
    actBtn.querySelector('.ico').textContent = best ? best.icon : '!';
    if (best) audio.tone && audio.ctx && audio.tone('square', 1320, audio.ctx.currentTime, 0.04, 0.025);
  }
  G.bubbleT += dt;
}

function updateTriggers() {
  const m = G.map, h = G.hero;
  // the outdoor strips join at their left / right edges
  if (m.edges && G.mode === 'play' && G.t > (G.doorCool || 0)) {
    const ex = 18 * S;
    const side = h.x < ex ? 'left' : h.x > m.w - ex ? 'right' : null;
    if (side && m.edges[side]) { crossSeam(m, side); return; }
  }
  let hit = null;
  for (const tr of m.triggers) if (inRect(tr.rect, h.x, h.y)) hit = tr;
  if (!hit) { G.armed = true; return; }
  if (G.armed && G.mode === 'play') goTo(hit.to, hit.spawn, hit.face);
}

/** Carry the hero's height over a seam: piecewise-linear between the strips' matching row lines. */
function seamY(y, from, to) {
  if (y <= from[0]) return to[0] + (y - from[0]);
  for (let i = 1; i < from.length; i++) {
    if (y <= from[i]) { const k = (y - from[i - 1]) / Math.max(1, from[i] - from[i - 1]); return to[i - 1] + k * (to[i] - to[i - 1]); }
  }
  return to[to.length - 1];
}
/** The nearest walkable spot to (x, y), scanning up / down first and then inward. */
function freeSpotNear(m, x, y, inward) {
  const st = 3 * (m.heroH / 52);
  for (let r = 0; r < 160; r++) {
    for (const dy of r ? [r * st, -r * st] : [0]) {
      for (let k = 0; k < 4; k++) {
        const px = x + inward * k * 8 * st, py = y + dy;
        if (py > 0 && py < m.h && !collides(m, px, py)) return { x: px, y: py };
      }
    }
  }
  return { x, y };
}
function crossSeam(m, side) {
  const to = MAPS[m.edges[side]], h = G.hero;
  const y = seamY(h.y, m.rows, to.rows);
  const x = side === 'left' ? to.w - 34 * S : 34 * S;
  goTo(to.id, freeSpotNear(to, x, y, side === 'left' ? -1 : 1), side === 'left' ? 2 : 3);
}

function updateCamera(dt, snap) {
  const m = G.map, h = G.hero;
  const vw = W / Z, vh = H / Z;
  let tx = h.x, ty = h.y - 22 * m.hs;
  // let the map slide out from under the cassette HUD at the top edge
  let minY = -hudPad / Z;
  const maxY = m.h + (36 * VPC) / Z;
  if (G.chill && G.chill.it.view !== false) { ty = G.chill.seat.y - vh * 0.3; minY = -vh * 0.45; }
  tx = m.w <= vw ? m.w / 2 : clamp(tx, vw / 2, m.w - vw / 2);
  ty = maxY - minY <= vh ? (minY + maxY) / 2 : clamp(ty, minY + vh / 2, maxY - vh / 2);
  const k = snap ? 1 : 1 - Math.exp(-dt * (G.chill ? 1.4 : 6));
  G.cam.x += (tx - G.cam.x) * k;
  G.cam.y += (ty - G.cam.y) * k;
}

function updateLights(dt) {
  const t = G.t;
  for (const L of G.map.lights) {
    let v = 1;
    switch (L.t) {
      case 'lamp': v = 0.97 + 0.03 * Math.sin(t * 13 + L.ph); break;
      case 'neon':
        if (L._d > 0) { L._d -= dt; v = L._dv; }
        else {
          if (Math.random() < dt * 0.3) { L._d = rnd(0.03, 0.14); L._dv = rnd(0.15, 0.6); }
          v = 0.95 + 0.05 * Math.sin(t * 61 + L.ph);
        }
        v *= 0.78 + 0.55 * G.bass;
        break;
      case 'blink': {
        const ph = ((t + L.ph) % L.p) / L.p;
        v = ph < 0.5 ? Math.pow(Math.sin(ph * 2 * Math.PI), 2) : 0;
        break;
      }
      case 'twinkle': v = 0.62 + 0.38 * Math.sin(t * 2.3 + L.ph) * Math.sin(t * 0.73 + L.ph * 2); break;
      case 'tv':
        L._n = (L._n || 0) - dt;
        if (L._n <= 0) { L._n = rnd(0.06, 0.16); L._tv = rnd(0.45, 1.05); }
        v = G.tvOn ? L._tv : 0;
        break;
      case 'bass': v = audio.playing ? 0.2 + 1.3 * G.bass : 0.12; break;
      default: break;
    }
    L._v = v * skyLightK(L, G.map);
  }
}

function updateCars(dt) {
  const m = G.map;
  if (!m.lanes) return;
  G.carT -= dt;
  if (G.carT <= 0) { G.carT = rnd(5, 13); spawnCar(); }
  for (const c of G.cars) c.x += c.dir * c.v * dt;
  G.cars = G.cars.filter((c) => c.x > -c.len * 2 && c.x < m.w + c.len);
}
function spawnCar() {
  const m = G.map;
  const cs = m.carTypes ? m.carTypes[(Math.random() * m.carTypes.length) | 0] : m.carSprite;
  if (!cs || !cs.sprites) return;
  const lane = m.lanes[(Math.random() * m.lanes.length) | 0];
  const len = cs.len;
  const vi = (Math.random() * cs.sprites.length) | 0;
  const c = { x: lane.dir > 0 ? -len : m.w, y: lane.y, dir: lane.dir, v: rnd(150, 200) * m.hs, vi, len, cs };
  G.cars.push(c);
  const dy = Math.abs(G.hero.y - lane.y);
  const range = 260 * m.hs;
  if (dy < range && G.mode !== 'title') {
    const tCross = clamp(Math.abs(G.hero.x - (c.x + len / 2)) / c.v, 0.4, 6);
    audio.whoosh(tCross, c.dir > 0 ? -0.9 : 0.9, c.dir > 0 ? 0.9 : -0.9, 0.02 + 0.22 * (1 - dy / range));
  }
}

function initRain() {
  const n = Math.round((W * H) / 650);
  G.rain = Array.from({ length: n }, () => newDrop(true));
}
function newDrop(init) {
  const near = Math.random() < 0.32;
  return {
    x: Math.random() * (W + H * 0.3), y: init ? Math.random() * H : -Math.random() * H * 0.25,
    v: (near ? 1.45 : 0.95) * H * rnd(0.85, 1.1), near, land: H * rnd(0.1, 1.0), len: near ? 5 : 3,
  };
}
function initGlass() {
  const g = G.map.windowGlass;
  G.glass = Array.from({ length: 22 }, () => ({ x: g.x + Math.random() * g.w, y: g.y + Math.random() * g.h, v: rnd(4, 26), len: (Math.random() * 3 + 1) | 0 }));
}
function burstNotes(n, x, y) {
  const m = G.map;
  for (let i = 0; i < n; i++) {
    const sp = m.noteSpots ? m.noteSpots[(Math.random() * m.noteSpots.length) | 0] : null;
    const px = x ?? (sp ? sp.x : G.hero.x), py = y ?? (sp ? sp.y : G.hero.y - 50 * m.hs);
    G.notes.push({ x: px + rnd(-10, 10) * m.hs, y: py, t: -i * 0.12, life: rnd(2, 3), spr: NOTE_SPRITES[(Math.random() * 4) | 0], ph: Math.random() * 6 });
  }
}

function updateFx(dt) {
  const m = G.map;
  // rain + ripples
  if (m.outdoor) {
    if (G.raining) for (const d of G.rain) {
      d.y += d.v * dt; d.x -= d.v * 0.22 * dt;
      if (d.y >= d.land) {
        if (G.ripples.length < 70 && (d.near || Math.random() < 0.5)) {
          const wx = (d.x + camL) / Z, wy = (d.land + camT) / Z;
          for (const z of m.puddleSpots) if (inSpot(z, wx, wy)) { G.ripples.push({ x: wx, y: wy, t: 0, life: rnd(0.45, 0.8), r: rnd(4, 8) }); break; }
        }
        Object.assign(d, newDrop(false));
      }
    }
    if (G.raining) spawnPuddleRipples(dt);
    // sea glints
    const sea = m.sea;
    const vx0 = camL / Z, vy0 = camT / Z, vx1 = (camL + W) / Z, vy1 = (camT + H) / Z;
    const ix0 = Math.max(sea.x, vx0), iy0 = Math.max(sea.y, vy0), ix1 = Math.min(sea.x + sea.w, vx1), iy1 = Math.min(sea.y + sea.h, vy1);
    if (ix1 > ix0 && iy1 > iy0) {
      const rate = 40 * ((ix1 - ix0) * (iy1 - iy0)) / (500 * 250);
      let n = rate * dt;
      while (n > 0) {
        if (Math.random() < n) {
          G.sparkles.push({ x: rnd(ix0, ix1), y: rnd(iy0, iy1), t: 0, life: rnd(0.2, 0.8), w: rnd(3, 11), h: Math.random() < 0.7 ? 1 : 2, c: ['#fff6d0', '#bfe8ff', '#ffe08a', '#dff4ff'][(Math.random() * 4) | 0] });
        }
        n -= 1;
      }
    }
  } else if (m.windowGlass && G.raining) {
    // window rain on the glass
    const g = m.windowGlass;
    for (const d of G.glass) {
      d.y += d.v * dt;
      if (Math.random() < dt * 0.5) d.v = rnd(4, 40);
      if (d.y > g.y + g.h) { d.y = g.y; d.x = g.x + Math.random() * g.w; }
    }
  }
  if (!m.outdoor) {
    // notes while music plays
    if (audio.playing && m.noteSpots) {
      G.noteT -= dt;
      if (G.noteT <= 0) { G.noteT = rnd(0.35, 0.8) * (1.25 - G.bass * 0.6); burstNotes(1); }
    }
  }
  for (const r of G.ripples) r.t += dt;
  G.ripples = G.ripples.filter((r) => r.t < r.life);
  for (const s of G.sparkles) s.t += dt;
  G.sparkles = G.sparkles.filter((s) => s.t < s.life);
  for (const s of G.splashes) {
    s.t += dt; s.vy += 260 * dt;
    s.x += s.vx * m.hs * dt; s.y += s.vy * m.hs * dt;
  }
  G.splashes = G.splashes.filter((s) => s.t < s.life);
  for (const n of G.notes) {
    n.t += dt;
    if (n.t > 0) { n.y -= 16 * m.hs * dt; n.x += Math.sin(n.t * 3 + n.ph) * 8 * m.hs * dt; }
  }
  G.notes = G.notes.filter((n) => n.t < n.life);
  if (G.notes.length > 40) G.notes.splice(0, G.notes.length - 40);
  if (G.marker) G.marker.t += dt;
  if (G.marker && G.marker.bad && G.marker.t > 0.5) G.marker = null;
}

function update(dt) {
  chaseNpc(dt);
  G.t += dt;
  if (G.mode === 'play' || G.mode === 'chill') Clock.tick(dt, G.mode === 'chill' ? 6 : 1);
  Bus.emit('tick', dt);
  audio.sample();
  // bass level + kick transient -> drives neon / speaker / EQ glow
  const raw = audio.bass();
  G.bassAvg = (G.bassAvg || 0) + (raw - (G.bassAvg || 0)) * 0.035;
  const b = Math.min(1, clamp((raw - 0.45) / 0.35, 0, 1) * 0.45 + clamp((raw - G.bassAvg) * 7, 0, 1) * 0.75);
  G.bass += (b - G.bass) * (b > G.bass ? 0.6 : 0.09);
  Dlg.update(dt);
  if (G.mode === 'play') updateHero(dt);
  else if (G.mouse) { G.mouse = null; document.body.classList.remove('follow'); }
  if (G.mode === 'chill') G.chillT += dt;
  if (G.mode === 'play') updateNear(dt);
  if (G.mode === 'play') updateTriggers();
  padEl.classList.toggle('ghost', G.mode === 'play' && !G.joy);
  updateCamera(dt, false);
  updateLights(dt);
  updateCars(dt);
  updateFx(dt);
  updateCast(dt);
  updateParticles(dt);
  G.idleT = G.hero.moving ? 0 : G.idleT + dt;
  updateOverlays(dt);
  G.reel += dt * (audio.playing ? 7 : 0);
}
