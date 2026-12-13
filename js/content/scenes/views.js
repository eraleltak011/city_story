// =============================================================
//  Close-up scenes (Content.scene; the screen is js/systems/scenes.js)
//  binoculars  the bay through the 100-yen binoculars: drag to look around,
//              tap what you notice (the pier and the rooftop see different sides)
//  window      the street from your room
//  bath        the sento's big bath: steam, the Fuji mural, time slows down
//  Everything follows the clock and the weather.
// =============================================================
{
const px = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
const phase = () => Clock.phase;
const night = () => !Clock.daylight;
/** Sky colours for the time of day and weather. */
function skyCols() {
  const rain = G.raining;
  const p = phase();
  if (p === 'morning') return rain ? ['#8a96a8', '#c8ccd4'] : ['#7ab8e8', '#ffd8b0'];
  if (p === 'noon') return rain ? ['#7a8494', '#a8b0bc'] : ['#4a9ae8', '#bfe4ff'];
  if (p === 'evening') return rain ? ['#5a4a6a', '#b08a8a'] : ['#3a2a7a', '#ff9a5a'];
  return rain ? ['#0c0e1e', '#1e2236'] : ['#05061a', '#1a1450'];
}

// ---------------------------------------------------------------- the bay panorama (720 wide)
const PANO = 720, SEA = 190;
function drawBay(g, st, W, H) {
  const ox = Math.round(st.ox), t = st.t, rain = G.raining, nt = night();
  const [c0, c1] = skyCols();
  const grd = g.createLinearGradient(0, 0, 0, SEA);
  grd.addColorStop(0, c0); grd.addColorStop(1, c1);
  g.fillStyle = grd; g.fillRect(0, 0, W, SEA);
  const R = seeded(7);
  if (nt && !rain) for (let i = 0; i < 70; i++) { const x = (R() * PANO - ox * 0.3) % PANO, y = R() * 120; if (x >= 0 && x < W) px(g, R() < 0.2 ? '#fff' : '#8a8ac0', x, y, 1, 1); }
  if (nt && !rain) { const mx = 470 - ox * 0.3; g.fillStyle = '#fff4c8'; g.beginPath(); g.arc(mx, 46, 10, 0, 7); g.fill(); }
  if (!nt && !rain) { const sx = (phase() === 'evening' ? 600 : 300) - ox * 0.3; g.fillStyle = phase() === 'evening' ? '#ffcf7a' : '#fff8e0'; g.beginPath(); g.arc(sx, phase() === 'evening' ? 160 : 50, 14, 0, 7); g.fill(); }
  // far skyline
  const R2 = seeded(11);
  for (let x = 0; x < PANO;) {
    const w = 8 + Math.floor(R2() * 16), h = 20 + Math.floor(R2() * 60), sx = x - ox * 0.6;
    if (x > 250 && x < 520) { x += w; continue; }                    // the bridge's stretch of open water
    if (sx > -w && sx < W) {
      px(g, nt ? '#120c2a' : rain ? '#5a6070' : '#6a7a9a', sx, SEA - h, w - 1, h);
      const lit = seeded(x);
      if (nt || phase() === 'evening') for (let wy = SEA - h + 4; wy < SEA - 3; wy += 5) for (let wx = 2; wx < w - 3; wx += 4) if (lit() < 0.35) px(g, lit() < 0.7 ? '#ffd86a' : '#9fe8ff', sx + wx, wy, 2, 2);
    }
    x += w;
  }
  // CITY FM tower
  const tx = 640 - ox * 0.6;
  px(g, nt ? '#2a2040' : '#c8c0d0', tx, SEA - 110, 3, 110);
  for (let i = 0; i < 6; i++) px(g, nt ? '#2a2040' : '#c8c0d0', tx - 6 + i, SEA - 20 - i * 16, 15 - i * 2, 1);
  if (Math.floor(t * 1.5) % 2) px(g, '#ff3b5c', tx, SEA - 114, 3, 3);
  // the bridge
  const bx = 260 - ox * 0.6, bw = 260, deck = SEA - 28;
  for (const k of [0.22, 0.78]) { const x = bx + bw * k; px(g, nt ? '#3a3050' : '#e8e0f0', x - 2, deck - 56, 5, 60); }
  g.strokeStyle = nt ? '#4a4070' : '#d8d0e8'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(bx, deck - 6);
  g.quadraticCurveTo(bx + bw * 0.11, deck - 20, bx + bw * 0.22, deck - 56);
  g.quadraticCurveTo(bx + bw * 0.5, deck + 4, bx + bw * 0.78, deck - 56);
  g.quadraticCurveTo(bx + bw * 0.89, deck - 20, bx + bw, deck - 6); g.stroke();
  px(g, nt ? '#2a2440' : '#b8b0c8', bx, deck, bw, 3);
  if (nt || phase() === 'evening') for (let i = 0; i < 26; i++) { const x = bx + 5 + i * 10, on = (Math.floor(t * 2) + i) % 9; px(g, on ? '#ffd86a' : '#fff', x, deck - 2, 2, 2); }
  // cars on the bridge
  for (let i = 0; i < 4; i++) { const x = bx + ((t * 18 + i * 70) % bw); px(g, nt ? '#fff8c0' : '#c84a4a', x, deck - 1, 3, 1); }
  // the sea
  const sg = g.createLinearGradient(0, SEA, 0, H);
  sg.addColorStop(0, nt ? '#0a1030' : rain ? '#4a5868' : '#2a6aa8'); sg.addColorStop(1, nt ? '#05061a' : rain ? '#2a3040' : '#14406a');
  g.fillStyle = sg; g.fillRect(0, SEA, W, H - SEA);
  for (let y = SEA + 3; y < H; y += 5) for (let x = (y * 7 + Math.floor(t * 8)) % 23 - 23; x < W; x += 23) px(g, nt ? '#1a2450' : '#8ac8f0', x, y, 6 + (y - SEA) / 12, 1);
  // light reflections at night
  if (nt) for (let x = 0; x < W; x += 3) { const k = Math.sin(x * 0.7 + t * 3); if (k > 0.75) px(g, '#ffd86a', x, SEA + 4 + ((x * 13) % 30), 2, 1); }
  // lighthouse
  const lx = 70 - ox * 0.8;
  px(g, '#e8e0f0', lx, SEA - 34, 6, 34); px(g, '#c84a4a', lx, SEA - 24, 6, 4); px(g, '#ffe35a', lx + 1, SEA - 38, 4, 4);
  if (nt) { g.globalAlpha = 0.18 + 0.15 * Math.sin(t * 2); g.fillStyle = '#fff8c0'; g.beginPath(); g.moveTo(lx + 3, SEA - 36); const a = Math.sin(t * 0.9) * 0.9; g.lineTo(lx + 3 + Math.cos(a) * 140, SEA - 46 + Math.sin(a) * 10); g.lineTo(lx + 3 + Math.cos(a) * 140, SEA - 26 + Math.sin(a) * 10); g.closePath(); g.fill(); g.globalAlpha = 1; }
  // a container ship crossing
  const shx = ((t * 6 + 120) % (PANO + 120)) - 60 - ox;
  px(g, '#2a2a3a', shx, SEA + 8, 60, 8); px(g, '#2a2a3a', shx + 44, SEA, 12, 8);
  for (let i = 0; i < 5; i++) px(g, ['#c84a4a', '#4a8ac8', '#e8c84a', '#4ac88a', '#c8c8c8'][i], shx + 4 + i * 8, SEA + 3, 7, 5);
  if (nt) { px(g, '#ffd86a', shx + 46, SEA + 2, 2, 2); px(g, '#ff3b5c', shx, SEA + 9, 1, 1); px(g, '#3fff8a', shx + 59, SEA + 9, 1, 1); }
  // buoys
  for (const [bxx, col] of [[160, '#ff3b5c'], [420, '#3fff8a'], [600, '#ff3b5c']]) { const x = bxx - ox, y = SEA + 46 + Math.sin(t * 2 + bxx) * 1.5; px(g, '#c84a4a', x, y, 4, 6); if (Math.floor(t + bxx) % 2) px(g, col, x + 1, y - 3, 2, 2); }
  // gulls by day
  if (!nt && !rain) for (let i = 0; i < 3; i++) { const x = ((t * 14 + i * 90) % (W + 40)) - 20, y = 90 + Math.sin(t * 2 + i) * 6 + i * 14; px(g, '#fff', x, y, 2, 1); px(g, '#fff', x + 3, y, 2, 1); px(g, '#fff', x + 2, y + 1, 1, 1); }
  if (rain) { g.globalAlpha = 0.5; for (let i = 0; i < 60; i++) { const x = (i * 37 + t * 40) % W, y = (i * 53 + t * 260) % H; px(g, '#c8d8ff', x, y, 1, 4); } g.globalAlpha = 1; }
}
const BAY_SPOTS = [
  // par: how fast it slides when you pan (far things slower), as drawn in drawBay
  { id: 'bridge', x: 390, y: 140, r: 40, par: 0.6, text: () => (night() ? '吊り橋のライトが、ひとつずつ順番にまたたいている。' : '吊り橋のケーブルが、空にきれいな弧を描いている。') },
  { id: 'tower', x: 640, y: 110, r: 22, par: 0.6, text: () => 'CITY FM のアンテナ塔。てっぺんの赤いランプは、放送中のしるし。' },
  { id: 'light', x: 73, y: 160, r: 20, par: 0.8, text: () => (night() ? '灯台の光が、ゆっくり海をなでていく。' : '白と赤の灯台。夜になると、あの光が湾をまわる。') },
  { id: 'ship', ship: true, r: 34, text: () => 'コンテナ船。色とりどりのコンテナが、まるでレコード棚みたい。' },
  { id: 'buoy', x: 420, y: 238, r: 16, par: 1, text: () => '緑のブイ。夜はランプが点滅して、船に道を教えている。' },
  { id: 'moon', x: 470, y: 46, r: 16, par: 0.3, when: () => night() && !G.raining, text: () => '月。レンズごしだと、クレーターまで見える気がする。' },
];
/** Two round lenses: everything drawn inside fn shows only through them. */
function throughLenses(g, W, H, fn) {
  g.fillStyle = '#05040a'; g.fillRect(0, 0, W, H);
  g.save();
  g.beginPath();
  g.arc(W / 2 - 52, H / 2 - 10, 92, 0, Math.PI * 2);
  g.moveTo(W / 2 + 52 + 92, H / 2 - 10);
  g.arc(W / 2 + 52, H / 2 - 10, 92, 0, Math.PI * 2);
  g.clip();
  fn();
  // a soft dark rim inside each lens
  const v = g.createRadialGradient(W / 2, H / 2 - 10, 60, W / 2, H / 2 - 10, 150);
  v.addColorStop(0, 'rgba(5,4,10,0)'); v.addColorStop(1, 'rgba(5,4,10,.65)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.restore();
}
Content.scene({
  id: 'binoculars', cls: 'binoc',
  start(st, opt) { st.ox = opt.roof ? 330 : 40; st.found = new Set(Flags.get('binocSeen') || []); st.cap = 'ドラッグで見まわす。気になるものをタップ。'; },
  pan(st, dx) { st.ox = clamp(st.ox - dx * 1.6, 0, PANO - SC_W); },
  tap(st, x, y) {
    for (const s of BAY_SPOTS) {
      if (s.when && !s.when()) continue;
      const realX = s.ship ? ((st.t * 6 + 120) % (PANO + 120)) - 60 - st.ox + 30 : s.x - st.ox * s.par;
      const sy = s.ship ? 200 : s.y;
      if ((x - realX) ** 2 + (y - sy) ** 2 < s.r ** 2) {
        st.cap = s.text();
        if (!st.found.has(s.id)) { st.found.add(s.id); audio.blip(1.6); Flags.set('binocSeen', [...st.found]); }
        return;
      }
    }
    st.cap = (night() ? ['波の音だけ。', '遠くでクラクションが鳴った。', '……レンズが少しくもっている。'] : ['光る水面。', 'まぶしい。', '……遠くで汽笛。'])[Math.floor(st.t) % 3];
  },
  draw(g, st, W, H) {
    throughLenses(g, W, H, () => drawBay(g, st, W, H));
    arcText(g, `みつけたもの ${st.found.size} / ${BAY_SPOTS.length}`, W / 2, H - 14, '#ffe35a', 'center', 9);
  },
});

// ---------------------------------------------------------------- the window at home
Content.scene({
  id: 'window', cls: 'window', closeLabel: '窓からはなれる',
  start(st) { st.ox = 200; st.drops = Array.from({ length: 26 }, () => ({ x: Math.random() * 240, y: Math.random() * 320, v: 6 + Math.random() * 20 })); st.cap = night() ? '窓の外。街の灯りと、遠くの橋。' : '窓の外。今日の街が見える。'; },
  update(st, dt) { for (const d of st.drops) { d.y += d.v * dt; if (d.y > 330) { d.y = -10; d.x = Math.random() * 240; } } },
  pan(st, dx) { st.ox = clamp(st.ox - dx, 120, 300); },
  tap(st) {
    const lines = G.raining ? ['窓ガラスを、雨つぶがゆっくり下りていく。', 'となりの部屋から、ラジオの音が小さく聞こえる。', '雨の日は、部屋がいちばん落ち着く。']
      : night() ? ['どこかの窓で、誰かもレコードを聴いているのかな。', '屋上のアンテナの赤い光が、まばたきしている。', '遠くの吊り橋が、ネックレスみたい。']
        : ['洗濯物が、風にゆれている。', '下の通りを、自転車がのんびり走っていった。', 'ひなたで、ミケがのびをしている。'];
    st.cap = lines[Math.floor(st.t / 2) % lines.length];
  },
  draw(g, st, W, H) {
    drawBay(g, st, W, H);
    if (G.raining) { g.globalAlpha = 0.55; for (const d of st.drops) { px(g, '#c8d8ff', d.x, d.y, 2, 3); px(g, '#8aa0d0', d.x, d.y - 8, 1, 8); } g.globalAlpha = 1; }
    // the window frame and the sill
    g.fillStyle = '#3a2416';
    g.fillRect(0, 0, W, 16); g.fillRect(0, 0, 14, H); g.fillRect(W - 14, 0, 14, H); g.fillRect(0, H - 40, W, 40); g.fillRect(W / 2 - 4, 0, 8, H - 40);
    px(g, '#5a3a24', 0, H - 44, W, 6);
    // on the sill: a plant and the cassette you made
    px(g, '#7a4a26', 26, H - 58, 14, 14); px(g, '#4a8a4a', 22, H - 74, 22, 16); px(g, '#6ac86a', 28, H - 80, 8, 8);
    if (Music.mix.length) { px(g, '#e8e0f0', W - 60, H - 52, 30, 8); px(g, '#ff4fb0', W - 56, H - 50, 22, 3); }
    if (night()) { g.globalAlpha = 0.12; g.fillStyle = '#ffcf7a'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  },
});

// ---------------------------------------------------------------- the big bath
Content.scene({
  id: 'bath', cls: 'bath', closeLabel: 'あがる',
  start(st, opt) {
    st.steam = Array.from({ length: 24 }, () => ({ x: Math.random() * 240, y: 150 + Math.random() * 170, v: 4 + Math.random() * 8, a: Math.random() }));
    st.rings = []; st.warm = 0; st.hori = !!opt.hori; st.said = 0;
    st.cap = 'カコーン……。肩までつかる。（水面をタップ）';
  },
  update(st, dt) {
    st.warm = Math.min(1, st.warm + dt / 24);
    for (const s of st.steam) { s.y -= s.v * dt; s.x += Math.sin(st.t + s.a * 6) * 4 * dt; if (s.y < -10) { s.y = 320; s.x = Math.random() * 240; } }
    for (const r of st.rings) r.r += 18 * dt;
    st.rings = st.rings.filter((r) => r.r < 40);
    // the man next to you talks, now and then
    if (st.hori) {
      const lines = ['「……いい湯だねえ」', '「富士山の絵ってのはね、毎年ちょっとずつ描きなおしてるんだよ」', '「港の船乗りはね、みんなここで疲れを落としていったもんさ」', '「お嬢ちゃん、のぼせる前にあがるんだよ」'];
      const k = Math.floor(st.t / 7);
      if (k > st.said && k <= lines.length) { st.said = k; st.cap = `おじさん：${lines[k - 1]}`; }
    }
    if (st.warm >= 1 && !st.done) { st.done = true; st.cap = '[ぽかぽか] 体の芯まで、あたたまった。'; }
  },
  tap(st, x, y) { if (y > 196) { st.rings.push({ x, y, r: 2 }); audio.blip(0.5 + Math.random() * 0.3); } },
  draw(g, st, W, H) {
    // the mural: sky, Fuji, the sea, pines
    const grd = g.createLinearGradient(0, 0, 0, 150);
    grd.addColorStop(0, '#4a9ae8'); grd.addColorStop(1, '#cfeaff');
    g.fillStyle = grd; g.fillRect(0, 0, W, 150);
    g.fillStyle = '#3a5aa8'; g.beginPath(); g.moveTo(40, 140); g.lineTo(120, 40); g.lineTo(200, 140); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(98, 68); g.lineTo(120, 40); g.lineTo(142, 68); g.lineTo(132, 64); g.lineTo(124, 72); g.lineTo(114, 63); g.lineTo(106, 70); g.closePath(); g.fill();
    px(g, '#2a6aa8', 0, 132, W, 18);
    for (let x = 6; x < W; x += 14) px(g, '#8ac8f0', x, 138 + (x % 3), 8, 1);
    for (const tx of [14, 214]) { px(g, '#5a3a24', tx + 4, 110, 3, 30); px(g, '#2a6a3a', tx - 4, 96, 20, 10); px(g, '#2a6a3a', tx, 88, 12, 9); }
    // tiles
    px(g, '#e8f0f0', 0, 150, W, 46);
    for (let y = 150; y < 196; y += 8) px(g, '#c8d8d8', 0, y, W, 1);
    for (let y = 150; y < 196; y += 8) for (let x = (y / 8) % 2 ? 0 : 6; x < W; x += 12) px(g, '#c8d8d8', x, y, 1, 8);
    px(g, '#7a4a26', 0, 194, W, 4);
    // the water
    const wg = g.createLinearGradient(0, 198, 0, H);
    wg.addColorStop(0, '#9fe0e8'); wg.addColorStop(1, '#4aa0b8');
    g.fillStyle = wg; g.fillRect(0, 198, W, H - 198);
    for (let y = 204; y < H; y += 7) for (let x = (y * 5 + Math.floor(st.t * 6)) % 19 - 19; x < W; x += 19) px(g, '#d8f8ff', x, y, 7, 1);
    g.strokeStyle = 'rgba(255,255,255,.7)';
    for (const r of st.rings) { g.globalAlpha = 1 - r.r / 40; g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * 0.35, 0, 0, 7); g.stroke(); }
    g.globalAlpha = 1;
    // a yellow bucket floating
    const by = 230 + Math.sin(st.t * 1.3) * 2;
    px(g, '#ffd84a', 186, by, 20, 10); px(g, '#e8b82a', 186, by + 8, 20, 3); px(g, '#c84a4a', 190, by + 3, 12, 2);
    // you, from behind: hair and a towel on your head
    const hx = 96, hy = 236;
    px(g, '#5a3a2a', hx, hy, 34, 26); px(g, '#6a4a32', hx + 4, hy - 4, 26, 8);
    px(g, '#ffffff', hx + 2, hy - 10, 30, 8); px(g, '#e8e8f0', hx + 6, hy - 14, 20, 5);
    px(g, '#f0c8a8', hx + 4, hy + 24, 26, 6);
    if (st.hori) { px(g, '#c8c0b0', 30, 224, 24, 22); px(g, '#f0c8a8', 32, 244, 20, 6); px(g, '#fff', 30, 218, 24, 6); }
    // steam
    for (const s of st.steam) { g.globalAlpha = 0.18 + 0.12 * s.a; px(g, '#ffffff', s.x, s.y, 10 + s.a * 10, 5 + s.a * 4); }
    g.globalAlpha = 1;
    // warmth
    px(g, '#05040a', 8, H - 12, 80, 6); px(g, st.warm >= 1 ? '#ff4fb0' : '#ffb07a', 9, H - 11, 78 * st.warm, 4);
    arcText(g, 'ぽかぽか', 92, H - 9, '#fff', 'left', 8);
  },
});
}
