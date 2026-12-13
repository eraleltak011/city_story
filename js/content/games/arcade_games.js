// =============================================================
//  The game center's cabinets (Content.game; the cabinet is js/systems/arcade.js).
//  update(st, dt, inp) returns false when the game is over; st.score is the score;
//  st.won marks a prize (the crane game).
//  inp: left / right / act (held), tap (this frame), x (drag position or null).
// =============================================================
{
const W = 180, H = 240;
const steer = (obj, inp, speed, dt, min, max) => {
  if (inp.x != null) obj.x += clamp(inp.x - obj.x, -speed * dt, speed * dt);
  else obj.x += ((inp.right ? 1 : 0) - (inp.left ? 1 : 0)) * speed * dt;
  obj.x = clamp(obj.x, min, max);
};
const px = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

// ---------------------------------------------------------------- NEON SWEEPER (shooter)
Content.game({
  id: 'shooter', name: 'NEON SWEEPER', cost: 100,
  how: 'ドラッグ／◀▶で移動・自動で撃つ',
  noAct: true,
  rivals: [['YNK', 24800], ['KEN', 15200], ['MIK', 9800], ['ACE', 6400], ['TOM', 3000]],
  start(st) {
    Object.assign(st, { ship: { x: W / 2, y: H - 26 }, shots: [], foes: [], bombs: [], parts: [], lives: 3, inv: 2, fire: 0, spawn: 1, wave: 0, stars: Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 10 + Math.random() * 40 })) });
  },
  update(st, dt, inp) {
    const s = st.ship;
    steer(s, inp, 150, dt, 8, W - 8);
    st.inv = Math.max(0, st.inv - dt);
    for (const p of st.stars) { p.y += p.v * dt; if (p.y > H) { p.y = 0; p.x = Math.random() * W; } }
    // auto fire
    st.fire -= dt;
    if (st.fire <= 0) { st.fire = 0.16; st.shots.push({ x: s.x - 3, y: s.y - 8 }, { x: s.x + 3, y: s.y - 8 }); if (st.shots.length % 6 === 0) audio.blip(2.2); }
    for (const b of st.shots) b.y -= 260 * dt;
    st.shots = st.shots.filter((b) => b.y > 12);
    // waves get busier
    st.spawn -= dt;
    const lvl = Math.min(8, Math.floor(st.t / 12));
    if (st.spawn <= 0) {
      st.spawn = Math.max(0.32, 0.85 - lvl * 0.07);
      const r = Math.random();
      const type = r < 0.55 ? 'drop' : r < 0.85 || lvl < 2 ? 'zig' : 'tank';
      st.foes.push({ type, x: 14 + Math.random() * (W - 28), y: 14, x0: 0, hp: type === 'tank' ? 4 : 1, t: 0, cd: 1 + Math.random() });
    }
    for (const f of st.foes) {
      f.t += dt;
      if (!f.x0) f.x0 = f.x;
      if (f.type === 'drop') f.y += (40 + lvl * 6) * dt;
      if (f.type === 'zig') { f.y += (32 + lvl * 4) * dt; f.x = clamp(f.x0 + Math.sin(f.t * 3) * 30, 8, W - 8); }
      if (f.type === 'tank') {
        f.y += 16 * dt; f.cd -= dt;
        if (f.cd <= 0) { f.cd = 1.6; const a = Math.atan2(s.y - f.y, s.x - f.x); st.bombs.push({ x: f.x, y: f.y + 6, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70 }); }
      }
      for (const b of st.shots) if (!b.dead && hit(b, f, f.type === 'tank' ? 10 : 7)) { b.dead = true; f.hp--; if (f.hp <= 0) break; }
      if (f.hp <= 0 && !f.dead) {
        f.dead = true;
        st.score += { drop: 100, zig: 150, tank: 400 }[f.type];
        audio.blip(f.type === 'tank' ? 0.6 : 1.4);
        for (let i = 0; i < 10; i++) st.parts.push({ x: f.x, y: f.y, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, t: 0.5, c: f.type === 'tank' ? '#ffe35a' : '#ff4fb0' });
      }
      if (!f.dead && st.inv <= 0 && hit(f, s, 9)) { f.dead = true; this.hurt(st); }
    }
    st.shots = st.shots.filter((b) => !b.dead);
    st.foes = st.foes.filter((f) => !f.dead && f.y < H + 10);
    for (const b of st.bombs) { b.x += b.vx * dt; b.y += b.vy * dt; if (st.inv <= 0 && hit(b, s, 5)) { b.dead = true; this.hurt(st); } }
    st.bombs = st.bombs.filter((b) => !b.dead && b.y < H && b.y > 0 && b.x > 0 && b.x < W);
    for (const p of st.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; }
    st.parts = st.parts.filter((p) => p.t > 0);
    st.score += dt * 10;
    return st.lives > 0;
  },
  hurt(st) {
    st.lives--; st.inv = 1.6;
    audio.cancel();
    for (let i = 0; i < 16; i++) st.parts.push({ x: st.ship.x, y: st.ship.y, vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160, t: 0.7, c: '#3ff0ff' });
  },
  draw(g, st) {
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#120a2a'); grd.addColorStop(1, '#2a0a3a');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    // neon grid on the floor of space
    g.globalAlpha = 0.25;
    for (let i = 0; i < 8; i++) { const y = H - 60 + ((st.t * 30 + i * 8) % 60); px(g, '#ff4fb0', 0, y, W, 1); }
    g.globalAlpha = 1;
    for (const p of st.stars) px(g, p.v > 35 ? '#fff' : '#8a7cc0', p.x, p.y, 1, 1);
    for (const b of st.shots) px(g, '#9fe8ff', b.x - 1, b.y - 3, 2, 5);
    for (const b of st.bombs) { px(g, '#ffe35a', b.x - 2, b.y - 2, 4, 4); px(g, '#fff', b.x - 1, b.y - 1, 2, 2); }
    for (const f of st.foes) {
      if (f.type === 'drop') { px(g, '#ff4fb0', f.x - 5, f.y - 4, 10, 6); px(g, '#ffe35a', f.x - 2, f.y - 1, 4, 2); px(g, '#ff4fb0', f.x - 1, f.y + 2, 2, 3); }
      if (f.type === 'zig') { px(g, '#3ff0ff', f.x - 6, f.y - 2, 12, 4); px(g, '#3ff0ff', f.x - 2, f.y - 5, 4, 10); px(g, '#fff', f.x - 1, f.y - 1, 2, 2); }
      if (f.type === 'tank') { px(g, '#ffe35a', f.x - 9, f.y - 6, 18, 10); px(g, '#7a4a26', f.x - 6, f.y - 3, 12, 4); px(g, '#ff3b5c', f.x - 1, f.y + 4, 2, 4); }
    }
    for (const p of st.parts) { g.globalAlpha = Math.min(1, p.t * 2); px(g, p.c, p.x, p.y, 2, 2); }
    g.globalAlpha = 1;
    const s = st.ship;
    if (st.inv <= 0 || Math.floor(st.t * 12) % 2) {
      px(g, '#e8e0ff', s.x - 1, s.y - 8, 2, 4); px(g, '#e8e0ff', s.x - 4, s.y - 4, 8, 6); px(g, '#3ff0ff', s.x - 8, s.y, 16, 3);
      px(g, '#ff4fb0', s.x - 2, s.y + 3, 4, 2 + (Math.floor(st.t * 20) % 2) * 2);
    }
    for (let i = 0; i < st.lives; i++) px(g, '#3ff0ff', 6 + i * 8, H - 8, 6, 3);
  },
});

// ---------------------------------------------------------------- BAYSIDE RUN (driving)
Content.game({
  id: 'racing', name: 'BAYSIDE RUN', cost: 100,
  how: '◀▶／ドラッグで車線変更・60秒でどこまで走れる？',
  noAct: true,
  rivals: [['RIZ', 4200], ['YNK', 3600], ['BKR', 3100], ['KEN', 2400], ['TOM', 1600]],
  start(st) {
    Object.assign(st, { car: { x: W / 2, y: H - 40 }, v: 60, dist: 0, cars: [], lamps: 0, spawn: 1, left: 60, crash: 0, lane: 1 });
  },
  lanes: [W / 2 - 40, W / 2, W / 2 + 40],
  update(st, dt, inp) {
    const c = st.car;
    // tap a side / hold an arrow: move one lane (drag steers freely)
    if (inp.x != null) c.x = clamp(c.x + clamp(inp.x - c.x, -160 * dt, 160 * dt), W / 2 - 52, W / 2 + 52);
    else {
      if ((inp.left || inp.right) && !st.held) { st.lane = clamp(st.lane + (inp.right ? 1 : -1), 0, 2); st.held = true; }
      if (!inp.left && !inp.right) st.held = false;
      c.x += clamp(this.lanes[st.lane] - c.x, -140 * dt, 140 * dt);
    }
    st.crash = Math.max(0, st.crash - dt);
    const top = 220;
    st.v = st.crash > 0 ? Math.max(30, st.v - 120 * dt) : Math.min(top, st.v + 22 * dt);
    st.dist += st.v * dt * 0.5;
    st.lamps = (st.lamps + st.v * dt) % 40;
    st.left -= dt;
    st.spawn -= dt * (st.v / 100);
    if (st.spawn <= 0) {
      st.spawn = 0.9 + Math.random() * 0.6;
      const lane = Math.floor(Math.random() * 3);
      st.cars.push({ x: this.lanes[lane], y: -20, v: 40 + Math.random() * 40, col: ['#ff4fb0', '#ffe35a', '#9fe8ff', '#e8e0ff'][Math.floor(Math.random() * 4)] });
    }
    for (const o of st.cars) {
      o.y += (st.v - o.v) * dt;
      if (!o.hit && Math.abs(o.x - c.x) < 16 && Math.abs(o.y - c.y) < 26) { o.hit = true; st.crash = 1.2; audio.cancel(); }
    }
    st.cars = st.cars.filter((o) => o.y < H + 30 && o.y > -60);
    st.score = st.dist;
    return st.left > 0;
  },
  draw(g, st) {
    // the bay at night, both sides
    g.fillStyle = '#0a1030'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 6) px(g, (Math.floor((y + st.dist * 2) / 6) % 2) ? '#101a40' : '#0c1436', 0, y, 26, 6);
    px(g, '#1a1a24', 26, 0, W - 52, H);
    // dashed lanes
    for (const x of [W / 2 - 20, W / 2 + 20]) for (let y = -40 + st.lamps; y < H; y += 40) px(g, '#8a8070', x - 1, y, 2, 16);
    px(g, '#ffe35a', 28, 0, 2, H); px(g, '#ffe35a', W - 30, 0, 2, H);
    // orange street lamps
    for (let y = -40 + st.lamps; y < H; y += 40) {
      for (const x of [20, W - 22]) { px(g, '#3a3020', x, y, 2, 10); px(g, '#ff9a3a', x - 1, y - 2, 4, 3); }
      g.globalAlpha = 0.08; px(g, '#ff9a3a', 30, y - 6, W - 60, 14); g.globalAlpha = 1;
    }
    // city lights on the far side
    for (let i = 0; i < 12; i++) px(g, i % 3 ? '#ffe35a' : '#ff4fb0', W - 18 + (i % 2) * 6, (i * 23 + st.dist * 1.5) % H, 2, 2);
    for (const o of st.cars) this.car(g, o.x, o.y, o.col, false);
    const c = st.car;
    this.car(g, c.x + (st.crash > 0 ? Math.sin(st.t * 60) * 2 : 0), c.y, '#3ff0ff', true);
    arcText(g, `${Math.ceil(Math.max(0, st.left))}`, W / 2, 24, st.left < 10 ? '#ff4fb0' : '#fff', 'center', 14);
    arcText(g, `${Math.round(st.v)}km/h`, W - 6, H - 8, '#9fe8ff', 'right', 8);
    if (st.crash > 0.6) arcText(g, 'CRASH!', W / 2, H / 2, '#ff4fb0', 'center', 14);
  },
  car(g, x, y, col, me) {
    px(g, '#05040a', x - 8, y - 13, 16, 27);
    px(g, col, x - 7, y - 12, 14, 25);
    px(g, '#1a2a4a', x - 5, y - 7, 10, 6);
    if (me) { px(g, '#fff8c0', x - 6, y - 13, 3, 2); px(g, '#fff8c0', x + 3, y - 13, 3, 2); }
    px(g, '#ff3b5c', x - 6, y + 11, 3, 2); px(g, '#ff3b5c', x + 3, y + 11, 3, 2);
  },
});

// ---------------------------------------------------------------- UFO CATCHER (crane)
Content.game({
  id: 'claw', name: 'UFO CATCHER', cost: 100,
  how: '●を押している間アームが右へ。はなすと下がる',
  actLabel: '▶ 押す', winText: 'GET!!', noSteer: true,
  rivals: [['MIN', 3], ['MIK', 2], ['KEN', 1], ['---', 0], ['---', 0]],
  start(st) {
    const prizes = [];
    for (let i = 0; i < 9; i++) prizes.push({ x: 52 + (i % 5) * 24 + (i > 4 ? 12 : 0), y: 190 - (i > 4 ? 16 : 0), kind: i % 3 === 1 ? 'capsule' : 'duck' });
    Object.assign(st, { arm: { x: 26, y: 40, open: 1 }, state: 'ready', tries: 3, prizes, held: null, got: 0 });
  },
  update(st, dt, inp) {
    const a = st.arm;
    if (st.state === 'ready') { if (inp.act || inp.down) st.state = 'move'; }
    else if (st.state === 'move') {
      a.x = Math.min(W - 24, a.x + 45 * dt);
      if (Math.floor(a.x) % 8 === 0) audio.click();
      if (!(inp.act || inp.down) || a.x >= W - 24) st.state = 'drop';
    } else if (st.state === 'drop') {
      a.y += 60 * dt;
      const under = st.prizes.find((p) => Math.abs(p.x - a.x) < 12 && a.y > p.y - 18);
      if (a.y > 178 || under) {
        a.open = 0;
        st.state = 'lift';
        // a good grip holds; an edge grip slips on the way up
        if (under) { const off = Math.abs(under.x - a.x); st.held = under; st.slip = off < 5 ? 9 : off < 9 ? 90 + Math.random() * 40 : 60 + Math.random() * 20; }
      }
    } else if (st.state === 'lift') {
      a.y -= 50 * dt;
      if (st.held) { st.held.x = a.x; st.held.y = a.y + 16; if (a.y < st.slip + 40 && st.slip < 150 && st.slip > 9) { st.held.fall = true; st.held = null; audio.cancel(); } }
      if (a.y <= 40) { a.y = 40; st.state = 'home'; }
    } else if (st.state === 'home') {
      a.x -= 60 * dt;
      if (st.held) st.held.x = a.x;
      if (a.x <= 26) {
        a.x = 26; a.open = 1;
        if (st.held) { st.prizes = st.prizes.filter((p) => p !== st.held); st.got++; st.won = st.won || st.held.kind; st.held = null; st.score = st.got; audio.arp([72, 79, 84, 88], 0.07); }
        st.tries--;
        st.state = st.tries > 0 ? 'ready' : 'done';
      }
    }
    for (const p of st.prizes) if (p.fall) { p.y += 120 * dt; const floor = 190; if (p.y >= floor) { p.y = floor; p.fall = false; } }
    return st.state !== 'done' || (st.doneT = (st.doneT || 0) + dt) < 0.6;
  },
  draw(g, st) {
    g.fillStyle = '#2a0a3a'; g.fillRect(0, 0, W, H);
    const grd = g.createLinearGradient(0, 20, 0, H);
    grd.addColorStop(0, '#3a1a6a'); grd.addColorStop(1, '#ff7aa8');
    g.fillStyle = grd; g.fillRect(10, 20, W - 20, H - 30);
    px(g, '#ffe35a', 10, 20, W - 20, 3);
    px(g, '#120a2a', 10, 200, W - 20, 30);
    px(g, '#05040a', 12, 176, 26, 24);      // the chute
    arcText(g, 'OUT', 25, 190, '#ffe35a', 'center', 7);
    for (const p of st.prizes) this.prize(g, p);
    const a = st.arm;
    px(g, '#c8c0e0', a.x - 1, 22, 2, a.y - 22);
    px(g, '#e8e0ff', a.x - 7, a.y - 3, 14, 5);
    const o = a.open ? 6 : 2;
    px(g, '#e8e0ff', a.x - o - 2, a.y + 2, 2, 10); px(g, '#e8e0ff', a.x + o, a.y + 2, 2, 10);
    if (st.held) this.prize(g, st.held);
    arcText(g, `TRY ${st.tries}`, 14, 212, '#fff', 'left', 9);
    arcText(g, `GET ${st.got}`, W - 14, 212, '#ffe35a', 'right', 9);
  },
  prize(g, p) {
    if (typeof SPR_ATLAS !== 'undefined' && SPR_ATLAS[`it_${p.kind}`]) {
      const [sx, sy, w, h] = SPR_ATLAS[`it_${p.kind}`];
      g.drawImage(sprImg, sx, sy, w, h, Math.round(p.x - 10), Math.round(p.y - 18), 20, 20);
    } else px(g, '#ffe35a', p.x - 8, p.y - 14, 16, 14);
  },
});
}
