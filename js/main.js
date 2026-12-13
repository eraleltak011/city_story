// =============================================================
//  CITY FM 80.5: MIDNIGHT WALK — main game
// =============================================================

const $ = (s) => document.querySelector(s);
const frame = $('#frame');
const canvas = $('#c');
const screenCtx = canvas.getContext('2d', { alpha: false });
// Everything is drawn on a small virtual canvas (~240 px wide, one hero art
// pixel = one virtual pixel) and blown up by an integer factor at the very end.
const vc = mk(1, 1);
const ctx = vc.getContext('2d');
const audio = new AudioEngine();
const DEBUG = new URLSearchParams(location.search).has('debug');
// PC = a real mouse/trackpad is the primary pointer (touch laptops still get both)
const IS_PC = matchMedia('(hover: hover) and (pointer: fine)').matches;
if (IS_PC) document.body.classList.add('pc');

// ---------------------------------------------------------------- state
let DPR = 1, W = 0, H = 0, K = 1, Z = 1, camL = 0, camT = 0;
let CSSW = 0, CSSH = 0, hudPad = 0;
let SC = 1, VPC = 1;              // device px per virtual px, virtual px per CSS px
const VIRTUAL_W = 240;
let LW = 0, LH = 0;
const lc = mk(1, 1), lx = lc.getContext('2d');
const rc = mk(1, 1), rcx = rc.getContext('2d');   // frame snapshot for puddle reflections
const gc = mk(1, 1), gx = gc.getContext('2d');
let vignette = null;
let heroSheet = null;

const G = {
  mode: 'loading', t: 0, map: null,
  hero: { x: 0, y: 0, face: 0, frame: 0, anim: 0, moving: false, sit: false },
  cam: { x: 0, y: 0 },
  path: null, pendingAct: null, marker: null, stuck: 0,
  near: null, bubbleT: 0, armed: true,
  joy: null, keys: {},
  chill: null, chillT: 0,
  tvOn: true, bass: 0, reel: 0,
  cars: [], carT: 2.5,
  rain: [], ripples: [], sparkles: [], splashes: [], notes: [], glass: [],
  noteT: 0,
  sky: 'rain',
  pose: null, idleT: 0, dust: [], twinkles: [],
  errors: [], errStreak: 0, acting: false,
};
try { const v = localStorage.getItem('cityfm.sky'); if (['rain', 'clear', 'day'].includes(v)) G.sky = v; } catch (e) { /* private mode */ }

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

// ================================================================ sizing
function resize() {
  const r = frame.getBoundingClientRect();
  CSSW = r.width; CSSH = r.height;
  DPR = Math.min(window.devicePixelRatio || 1, 3);
  const DW = Math.round(CSSW * DPR), DH = Math.round(CSSH * DPR);
  canvas.width = DW; canvas.height = DH;
  SC = Math.max(1, Math.round(DW / VIRTUAL_W));
  W = Math.ceil(DW / SC); H = Math.ceil(DH / SC);
  vc.width = W; vc.height = H;
  VPC = DPR / SC;
  K = 1;
  LW = W + 2; LH = H + 2;
  lc.width = LW; lc.height = LH; gc.width = LW; gc.height = LH;
  rc.width = W; rc.height = H;
  const hb = $('#hud').getBoundingClientRect();
  hudPad = Math.max(0, hb.bottom - r.top + 4) * VPC;
  buildVignette();
  initRain();
  if (G.map) applyScale();
  placeGhostPad();
}

function applyScale() {
  const m = G.map;
  m.hs = m.heroH / 52;          // source px per hero art px (= per virtual px)
  Z = m.vimg.width / m.w;       // virtual px per source px
}

function buildVignette() {
  vignette = mk(W, H);
  const g = vignette.getContext('2d');
  const gr = g.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.35, W / 2, H * 0.48, Math.hypot(W, H) * 0.6);
  gr.addColorStop(0, 'rgba(4,2,14,0)');
  gr.addColorStop(1, 'rgba(4,2,14,.55)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}

// ================================================================ collision
/** Collider = the shoes only: 12 x 6 virtual px around the feet. */
function heroBox(m, x, y) {
  const w = 12 * m.hs, h = 6 * m.hs;
  return [x - w / 2, y - 4 * m.hs, w, h];
}
function collides(m, x, y) {
  const [bx, by, bw, bh] = heroBox(m, x, y);
  const cs = [[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh]];
  for (const [cx, cy] of cs) {
    let ok = false;
    for (const r of m.walk) if (inRect(r, cx, cy)) { ok = true; break; }
    if (!ok) return true;
  }
  for (const r of m.blocks) {
    if (bx < r.x + r.w && bx + bw > r.x && by < r.y + r.h && by + bh > r.y) return true;
  }
  return false;
}

/** Axis-separated movement with corner nudging: never snags on edges. */
function tryMove(dx, dy) {
  const h = G.hero, m = G.map;
  let mx = false, my = false;
  if (dx && !collides(m, h.x + dx, h.y)) { h.x += dx; mx = true; }
  if (dy && !collides(m, h.x, h.y + dy)) { h.y += dy; my = true; }
  if (dx && !mx && !my) mx = nudge('y', dx, Math.abs(dy) > 0.0001 ? Math.sign(dy) : 0);
  if (dy && !my && !mx) my = nudge('x', dy, Math.abs(dx) > 0.0001 ? Math.sign(dx) : 0);
  return mx || my;
}
function nudge(axis, d, prefer) {
  const h = G.hero, m = G.map;
  const max = 8 * m.hs, st = m.hs, sp = Math.abs(d);
  const order = prefer ? [prefer, -prefer] : [1, -1];
  for (let o = st; o <= max; o += st) {
    for (const s of order) {
      if (axis === 'y') {
        if (!collides(m, h.x + d, h.y + s * o) && !collides(m, h.x, h.y + s * o)) {
          const mv = Math.min(sp, o) * s;
          if (!collides(m, h.x, h.y + mv)) { h.y += mv; return true; }
        }
      } else if (!collides(m, h.x + s * o, h.y + d) && !collides(m, h.x + s * o, h.y)) {
        const mv = Math.min(sp, o) * s;
        if (!collides(m, h.x + mv, h.y)) { h.x += mv; return true; }
      }
    }
  }
  return false;
}

// ================================================================ path finding (A*)
function buildGrid(m) {
  const cs = (m.cs = Math.max(6, m.hs * 3));
  m.gw = Math.ceil(m.w / cs); m.gh = Math.ceil(m.h / cs);
  m.grid = new Uint8Array(m.gw * m.gh);
  for (let y = 0; y < m.gh; y++) {
    for (let x = 0; x < m.gw; x++) m.grid[y * m.gw + x] = collides(m, (x + 0.5) * cs, (y + 0.5) * cs) ? 0 : 1;
  }
}
function nearestFree(m, idx, R) {
  const gx0 = idx % m.gw, gy0 = (idx / m.gw) | 0;
  let best = -1, bd = 1e9;
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      const x = gx0 + dx, y = gy0 + dy;
      if (x < 0 || y < 0 || x >= m.gw || y >= m.gh) continue;
      const i = y * m.gw + x;
      if (!m.grid[i]) continue;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
  }
  return best;
}
function lineFree(m, x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (m.hs * 2));
  for (let i = 1; i <= n; i++) {
    const k = i / n;
    if (collides(m, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k)) return false;
  }
  return true;
}
function findPath(m, sx, sy, tx, ty) {
  const cs = m.cs, gw = m.gw, gh = m.gh, N = gw * gh;
  const cell = (x, y) => clamp(Math.floor(y / cs), 0, gh - 1) * gw + clamp(Math.floor(x / cs), 0, gw - 1);
  let goal = cell(tx, ty);
  let exact = !collides(m, tx, ty);
  if (!m.grid[goal]) { goal = nearestFree(m, goal, 40); exact = false; if (goal < 0) return null; }
  let start = cell(sx, sy);
  if (!m.grid[start]) start = nearestFree(m, start, 4);
  if (start < 0) return null;
  const gs = new Float32Array(N).fill(Infinity);
  const fs = new Float32Array(N);
  const par = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const heap = [];
  const push = (i) => {
    heap.push(i);
    let c = heap.length - 1;
    while (c > 0) { const p = (c - 1) >> 1; if (fs[heap[p]] <= fs[heap[c]]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let c = 0;
      for (;;) {
        const l = c * 2 + 1, r = l + 1;
        let s = c;
        if (l < heap.length && fs[heap[l]] < fs[heap[s]]) s = l;
        if (r < heap.length && fs[heap[r]] < fs[heap[s]]) s = r;
        if (s === c) break;
        [heap[s], heap[c]] = [heap[c], heap[s]]; c = s;
      }
    }
    return top;
  };
  const gxg = goal % gw, gyg = (goal / gw) | 0;
  const hfn = (i) => { const dx = Math.abs((i % gw) - gxg), dy = Math.abs(((i / gw) | 0) - gyg); return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy); };
  gs[start] = 0; fs[start] = hfn(start); push(start);
  let found = false, iter = 0;
  while (heap.length && iter++ < 60000) {
    const cur = pop();
    if (closed[cur]) continue;
    if (cur === goal) { found = true; break; }
    closed[cur] = 1;
    const cx = cur % gw, cy = (cur / gw) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
        const ni = ny * gw + nx;
        if (!m.grid[ni] || closed[ni]) continue;
        if (dx && dy && (!m.grid[cy * gw + nx] || !m.grid[ny * gw + cx])) continue;
        const ng = gs[cur] + (dx && dy ? Math.SQRT2 : 1);
        if (ng < gs[ni]) { gs[ni] = ng; fs[ni] = ng + hfn(ni); par[ni] = cur; push(ni); }
      }
    }
  }
  if (!found) return null;
  const pts = [];
  for (let i = goal; i !== -1 && i !== start; i = par[i]) pts.push({ x: ((i % gw) + 0.5) * cs, y: (((i / gw) | 0) + 0.5) * cs });
  pts.reverse();
  if (exact) pts.push({ x: tx, y: ty });
  if (!pts.length) pts.push({ x: tx, y: ty });
  // string pulling
  const out = [];
  let cx = sx, cy = sy, i = 0;
  while (i < pts.length) {
    let j = i;
    while (j + 1 < pts.length && j - i < 60 && lineFree(m, cx, cy, pts[j + 1].x, pts[j + 1].y)) j++;
    out.push(pts[j]);
    cx = pts[j].x; cy = pts[j].y;
    i = j + 1;
  }
  return out;
}

// ================================================================ map switching
function setMap(id) {
  G.map = MAPS[id];
  applyScale();
  refreshCast(G.map);
  G.cars = []; G.ripples = []; G.sparkles = []; G.splashes = []; G.notes = [];
  G.pose = null; G.dust = []; G.twinkles = [];
  if (G.map.windowGlass) initGlass();
  if (G.sky === 'day') ensureDay(G.map);
}

// ================================================================ dialog
const Dlg = {
  el: $('#dialog'), nameEl: $('#dialog .name'), textEl: $('#dialog .text'), chEl: $('#dialog .choices'), faceEl: $('#dialog .face'),
  open(pages, choices, name, opts) {
    return new Promise((res) => {
      if (G.mode !== 'dialog') this.prev = G.mode;
      G.mode = 'dialog';
      G.path = null; G.marker = null; endJoy();
      this.pages = Array.isArray(pages) ? [...pages] : [pages];
      this.choices = choices || null;
      this.res = res;
      this.name = name || '';
      this.opts = opts || null;
      this.el.hidden = false;
      document.body.classList.add('talking');
      this.nextPage();
    });
  },
  nextPage() {
    if (!this.pages.length) { this.close(-1); return; }
    this.full = this.pages.shift();
    // optional hero mood tag: "[wow]そうなの！"
    const mt = /^\[(happy|wow|calm|think|smug|sleepy|sparkle|blush)\]/.exec(this.full);
    if (mt) this.full = this.full.slice(mt[0].length);
    this.el.classList.toggle('hasface', paintFace(this.faceEl, this.name, this.full, this.opts, mt && mt[1]));
    this.i = 0; this.acc = 0; this.cnt = 0; this.typing = true; this.shown = false;
    this.textEl.textContent = '';
    this.nameEl.textContent = this.name;
    this.chEl.innerHTML = '';
    this.el.classList.remove('done');
  },
  update(dt) {
    if (!this.typing) return;
    this.acc += dt * 34;
    let changed = false;
    while (this.acc >= 1 && this.i < this.full.length) {
      this.acc -= 1;
      const ch = this.full[this.i++];
      changed = true;
      if (!' 　、。…！？「」『』・\n'.includes(ch) && this.cnt++ % 2 === 0) audio.blip();
    }
    if (changed) this.textEl.textContent = this.full.slice(0, this.i);
    if (this.i >= this.full.length) this.finish();
  },
  finish() {
    this.typing = false;
    this.textEl.textContent = this.full;
    if (!this.pages.length && this.choices) this.showChoices();
    else this.el.classList.add('done');
  },
  showChoices() {
    this.shown = true; this.sel = 0;
    this.chEl.innerHTML = '';
    this.choices.forEach((c, i) => {
      const b = document.createElement('button');
      b.textContent = typeof c === 'string' ? c : c.label;
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.setSel(i); });
      b.addEventListener('click', (e) => { e.stopPropagation(); this.pick(i); });
      this.chEl.appendChild(b);
    });
    this.setSel(0);
  },
  setSel(i) {
    if (!this.shown) return;
    const n = this.choices.length;
    this.sel = (i + n) % n;
    [...this.chEl.children].forEach((b, k) => b.classList.toggle('sel', k === this.sel));
  },
  advance(fromAction) {
    if (this.el.hidden || !this.pages) return;
    if (this.typing) { this.finish(); return; }
    if (this.shown) { if (fromAction) this.pick(this.sel); return; }
    audio.click();
    this.nextPage();
  },
  pick(i) {
    const c = this.choices[i];
    if (i === this.choices.length - 1) audio.cancel(); else audio.select();
    if (c && c.now) c.now();
    this.close(i);
  },
  close(v) {
    this.el.hidden = true;
    document.body.classList.remove('talking');
    this.shown = false;
    G.mode = this.prev && this.prev !== 'dialog' ? this.prev : 'play';
    const r = this.res; this.res = null;
    r && r(v);
  },
};
$('#dialog').addEventListener('pointerdown', (e) => { e.stopPropagation(); });
$('#dialog').addEventListener('click', () => Dlg.advance(false));
const say = (pages, choices, name, opts) => Dlg.open(pages, choices, name, opts);

let toastTimer = 0;
function toast(text, ms = 2600) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), ms);
}

// ================================================================ interactions
const fileInput = $('#file');
fileInput.addEventListener('change', async () => {
  const f = fileInput.files && fileInput.files[0];
  if (!f) return;
  try {
    await audio.loadFile(f);
    toast(`♪ NOW PLAYING\n${audio.title}`);
    burstNotes(10);
  } catch (e) {
    toast('この音源は読み込めませんでした');
  }
  fileInput.value = '';
});

function songMenu() {
  const list = [];
  for (let i = 0; i < audio.songCount; i++) list.push((audio.playing && i === audio.idx ? '♪ ' : '') + audio.titleOf(i));
  list.push({ label: '手持ちの音源を読み込む', now: () => fileInput.click() });
  list.push(audio.playing ? '針を上げる（停止）' : 'やめる');
  return list;
}
async function chooseSong(prompt, name) {
  const menu = songMenu();
  const c = await say(prompt, menu, name);
  if (c >= 0 && c < audio.songCount) {
    audio.play(c);
    toast(`♪ NOW PLAYING\n${audio.title}`);
    burstNotes(8);
    return true;
  }
  if (c === menu.length - 1 && audio.playing && menu[c] === '針を上げる（停止）') audio.stop();
  return false;
}

const ACTIONS = {
  // ---- home
  async dj() {
    await chooseSong(['DJデスク。ターンテーブルが2台、ミキサーのLEDが小さく光っている。', '今夜はどの盤をかけよう？']);
  },
  async smalltt() {
    await say(['古いポータブルプレーヤー。', '針が少しすり減っているけど、この音がいちばん落ち着く。']);
  },
  async shelf() {
    await say(['カセットテープの棚。', '手書きラベルの「MIDNIGHT MIX vol.3」……なつかしい。']);
  },
  async wagon() {
    await say(['レコードワゴン。', '「CITY POP」と書かれたジャケットがぎっしり詰まっている。']);
  },
  async bed() {
    const c = await say(['ふかふかのベッド。枕元のランプがあたたかい。', bySky('……でも今夜は、まだ眠れそうにない。', '……でも今夜は、まだ眠れそうにない。', '……昼寝には、ちょうどいい時間かも。')], ['少しだけ横になる', 'やめる']);
    if (c === 0) {
      G.mode = 'transition';
      $('#fade').classList.add('on');
      audio.duck(0.25, 0.8);
      await wait(1400);
      audio.duck(0.9, 1.2);
      $('#fade').classList.remove('on');
      await wait(500);
      G.mode = 'play';
      await say(bySky(['……雨の音で目が覚めた。', '時計の針は、まだ深夜1時半。'], ['……しんとした静けさで目が覚めた。', '時計の針は、まだ深夜1時半。'], ['……少しうとうとしていたみたい。', '窓から、午後の光がさしこんでいる。']));
    }
  },
  async tv() {
    if (G.tvOn) {
      const c = await say(bySky(
        ['深夜のテレビ。砂嵐まじりの天気予報が流れている。', '『今夜の湾岸エリアは、朝まで小雨が続くでしょう』'],
        ['深夜のテレビ。砂嵐まじりの天気予報が流れている。', '『今夜の湾岸エリアは、雲ひとつない星空が広がるでしょう』'],
        ['昼のテレビ。のんびりした天気予報が流れている。', '『湾岸エリアは一日中、さわやかな晴れ模様です』'],
      ), ['テレビを消す', 'そのままにする']);
      if (c === 0) { G.tvOn = false; audio.click(); }
    } else {
      const c = await say(['テレビは消えている。'], ['つける', 'やめる']);
      if (c === 0) { G.tvOn = true; audio.click(); }
    }
  },
  async synth() {
    audio.arp([60, 64, 67, 71, 74, 79, 83, 86], 0.09);
    burstNotes(6, G.hero.x + 20 * G.map.hs, G.hero.y - 40 * G.map.hs);
    await say(['ヴィンテージのアナログシンセ。', '♪ ポロロン…… 鍵盤に指をすべらせると、夜の空気が少しだけ明るくなった。']);
  },
  async rhythm() {
    audio.drumFill();
    await say(['リズムマシン。', 'ドッ、タッ、ドドッ、タッ。80年代のスネアは、なぜこんなにも気持ちいいんだろう。']);
  },
  async plant() {
    await say(['観葉植物のパキラ。名前は「ボサノバ」。', 'ちょっと元気がない。明日は水をあげよう。']);
  },
  async door() {
    const c = await say([bySky('玄関のドア。外は小雨みたいだ。', '玄関のドア。今夜は星が見えそうだ。', '玄関のドア。外はいい天気みたいだ。')], ['外に出る', 'やめる']);
    if (c === 0) {
      if (!hasItem('keys')) { await say(['……あ、カギ。忘れるところだった。']); await getItem('keys'); }
      goTo('town', MAPS.home.triggers[0].spawn, 0);
    }
  },
  // ---- town
  async records() { await enterShop('records', [bySky('RECORDS ― 深夜3時まで営業中。', 'RECORDS ― 深夜3時まで営業中。', 'RECORDS ― 営業中。'), 'ガラス越しに、レコードを掘る人影が見える。']); },
  async cafe() { await enterShop('cafe', [bySky('CAFE ― 深夜2時まで営業中。', 'CAFE ― 深夜2時まで営業中。', 'CAFE ― 営業中。'), bySky('コーヒーの香りと、窓ガラスをつたう雨粒。', 'コーヒーの香りと、かすかなジャズ。', '昼下がりの、コーヒーのいい香り。')]); },
  async diner() { await enterShop('diner', ['赤白のオーニング。「24 HOURS」の札がかかっている。', '夜通しあいている小さなダイナーだ。']); },
  async board() {
    await say(['黒板メニュー。', '「本日のおすすめ：ナポリタン ／ クリームソーダ ／ 夜ふかしプリン」']);
  },
  async vending() {
    const c = await say(['自販機がぼんやり光っている。'], ['あったか〜い缶コーヒー', 'メロンソーダ', 'やめる']);
    if (c === 0 || c === 1) {
      audio.gakon();
      await wait(450);
      await say([`ガコン！\n${c === 0 ? 'あったか〜い缶コーヒー' : 'メロンソーダ'}を手に入れた。`, c === 0 ? '両手で包むと、指先がじんわりあたたかい。' : 'しゅわしゅわ。夜のネオンみたいな色だ。']);
    }
  },
  async phone() {
    audio.ring();
    const c = await say(['赤い公衆電話。', '「CITY FM 80.5 リクエストダイヤル」のステッカーが貼ってある。'], ['リクエストする', 'やめる']);
    if (c === 0) {
      const ok = await chooseSong(['……プルルル、ガチャ。', '「はい、CITY FM 80.5！ 今夜のリクエストは？」'], 'DJ');
      if (ok) await say([`「リクエストありがとう！ それでは聴いてください、${audio.title}！」`], null, 'DJ');
    }
  },
  async fm() { await enterShop('studio', ['CITY FM 80.5 ― ON AIR', 'ガラス越しに、深夜番組のDJブースが見える。', '入口のドアが少しだけ開いている……']); },
  async bench(it) {
    if (!G.map.outdoor || G.map.id === 'sento') {
      const c = await say(['湯上がりの長いす。木の座面がひんやりして気持ちいい。'], ['ひと休みする', 'やめる']);
      if (c === 0) { it.view = false; enterChill(it); }
      return;
    }
    const c = await say([bySky('海沿いのベンチ。濡れていない側を見つけた。', '海沿いのベンチ。夜風が気持ちいい。', '海沿いのベンチ。日なたがぽかぽかしている。')], ['すわって海をながめる', 'やめる']);
    if (c === 0) enterChill(it);
  },
  // ---- townsfolk, staff, cats (js/cast.js)
  async npc(it) { await talkNpc(it); },
  // ---- shops (shared)
  async exit() {
    const c = await say([bySky('入口のドア。外はまだ雨が降っている。', '入口のドア。外はしずかな夜だ。', '入口のドア。外はまだ明るい。')], ['外に出る', 'もう少しいる']);
    if (c === 0) { const t = G.map.triggers[0]; goTo(t.to, t.spawn, t.face ?? 0); }
  },
  // ---- RECORDS
  async recCounter() {
    const c = await say(bySky(
      ['「いらっしゃい。こんな雨の夜に来るなんて、相当な好き者だね」', '「今夜のおすすめは、この辺の盤かな」'],
      ['「いらっしゃい。こんな夜更けに来るなんて、相当な好き者だね」', '「今夜のおすすめは、この辺の盤かな」'],
      ['「いらっしゃい。昼間から掘りに来るなんて、相当な好き者だね」', '「今日のおすすめは、この辺の盤かな」'],
    ), ['おすすめを試聴する', '新入荷の盤を買う', '常連の話を聞く', 'やめる'], '店主');
    if (c === 0) await chooseSong(['「針、落としてみようか？」'], '店主');
    else if (c === 1) {
      if (hasItem('vinyl')) await say(['「それが最後の1枚だったんだ。大事にしてね」'], null, '店主');
      else {
        await say(['「お、それに目をつけるとは。B面がいいんだよ、それ」'], null, '店主');
        audio.gakon();
        await getItem('vinyl');
      }
    } else if (c === 2) await say(['「この街のラジオ局のDJもね、よくここで掘っていくんだ」', '「深夜番組でかかってる曲、半分はうちの盤だよ。……たぶんね」'], null, '店主');
  },
  async recListen() {
    const ok = await chooseSong(['試聴コーナー。ヘッドホンとターンテーブルが並んでいる。', 'どの盤を聴いてみよう？']);
    if (ok) await say([bySky('ヘッドホンをかぶると、雨の音がすっと遠くなった。', 'ヘッドホンをかぶると、店のざわめきがすっと遠くなった。', 'ヘッドホンをかぶると、店のざわめきがすっと遠くなった。')]);
  },
  async recBin() {
    const finds = [
      ['「CITY POP」の仕切り板。', '指でジャケットを1枚ずつ送っていく。……サンセットを描いた見覚えのない1枚が出てきた。'],
      ['「和モノ ／ 80s」の箱。', '帯付きの盤がぎっしり。どれも少しだけ、潮の匂いがする気がする。'],
      ['「BLACK ／ SOUL」の箱。', 'ベースラインの太そうなジャケットばかり。今夜の気分には少し濃いかも。'],
      ['「DISCO」の箱。', 'ミラーボールのジャケットが、照明を受けてきらっと光った。'],
      ['「新入荷」の箱。', 'まだ値札のついていない盤が3枚。……あとで店主に聞いてみよう。'],
      ['「AMBIENT ／ 環境音楽」の箱。', '波の音、雨の音、深夜の高速道路の音。夜の散歩にぴったりだ。'],
    ];
    G.binI = ((G.binI ?? -1) + 1) % finds.length;
    audio.click();
    await withPose({ spr: 'hp_record' }, async () => {
      await say(finds[G.binI]);
      if (G.binI === 0 && !hasItem('album')) await getItem('album');
      else await getRecord(nextBinRecord());
    });
  },
  async recWall() {
    await say(['壁一面に飾られたジャケット。', 'どれも夜の海や、ネオンの街を描いている。', '（この店のディスプレイ、ずっと見ていられる）']);
  },
  async recTapes() {
    await say(['カセットとレコードの棚。', '手書きのPOPに「深夜のドライブに」「雨の日に」と書いてある。']);
  },
  // ---- DINER
  async jukebox() {
    audio.gakon();
    const ok = await chooseSong(['ジュークボックス。100円玉を入れると、ネオンがふわっと明るくなった。', 'どの曲にしよう？']);
    if (ok) await say(['ガチャン、と盤が入れ替わる音。店内の空気が少し変わった。']);
  },
  async dinerCounter() {
    const c = await say(['「いらっしゃい！ 好きな席にどうぞ」', '「ご注文は？」'], ['クリームソーダ', 'ミルクシェイク', 'バーガーセット', 'ホットコーヒー', 'やめる'], 'ウェイトレス');
    const lines = [
      ['しゅわしゅわのメロンソーダに、まあるいアイス。', 'ストローでつつくと、ネオンみたいな緑色がゆれた。'],
      ['いちごのミルクシェイク。ストローが立つくらい、こってり。', bySky('深夜1時のシェイクは、ちょっとした背徳の味。', '深夜1時のシェイクは、ちょっとした背徳の味。', '昼下がりのシェイクは、ちょっとしたごほうびの味。')],
      ['バンズはふかふか、ポテトはカリカリ。', bySky('深夜のバーガーは、どうしてこんなにおいしいんだろう。', '深夜のバーガーは、どうしてこんなにおいしいんだろう。', '昼のバーガーも、やっぱりおいしい。')],
      ['おかわり自由のコーヒー。', '「眠れない夜は、うちで過ごすのがいちばんよ」'],
    ];
    const item = ['creamsoda', 'shake', 'burger', null][c];
    if (c >= 0 && c < 4) {
      audio.select();
      await withPose(c === 2 ? null : { spr: 'hp_drink' }, async () => {
        await say(lines[c], null, c === 3 ? 'ウェイトレス' : '');
        if (item) await getItem(item);
      });
    }
  },
  async pie() {
    await say(['ショーケースのパイ。', 'アップル、チェリー、パンプキン。「本日最後の1切れ」の札がついている。']);
  },
  async dinerSeat() {
    await say(['カウンター席。', 'サイフォンがこぽこぽ鳴っている。隣の席では、タクシーの運転手がうとうとしていた。']);
  },
  async booth() {
    await say(['赤いビニールのボックス席。', '窓の外を、ときどき車のライトが流れていく。']);
  },
  async staff() {
    await say(['「STAFF ONLY」の扉。', '奥から、皿を洗う音と小さなラジオの声が聞こえる。']);
  },
  // ---- CAFE
  async master() {
    const c = await say([bySky('「いらっしゃい。雨、まだ降ってるかい」', '「いらっしゃい。今夜は星がきれいだろう」', '「いらっしゃい。いい天気だね」')], ['いつものブレンド', 'アイスコーヒー', 'クリームソーダ', 'ナポリタン', 'ホットケーキ', 'やめる'], 'マスター');
    const lines = [
      [bySky('「いつものブレンドね。雨の日はこれに限るよ」', '「いつものブレンドね。夜ふかしにはこれだよ」', '「いつものブレンドね。午後はこれに限るよ」'), 'あたたかい。体の芯まで、ゆっくりしみわたる……'],
      ['「水出しのアイスコーヒー。ひと晩かけて落としてるんだ」', '氷がからん、と鳴った。'],
      ['「深夜のクリームソーダ、いいねえ」', 'グラスの中で、小さな泡がのぼっていく。'],
      ['「ちょっと待ってな」', 'ケチャップの甘い香り。喫茶店のナポリタンは、なぜこんなにおいしいんだろう。'],
      ['「うちのは厚焼きだよ。焦がさないのがコツでね」', 'バターがじゅわっととけて、メープルが端からこぼれていく。'],
    ];
    const item = [null, 'icedcoffee', 'creamsoda', 'napolitan', 'hotcake'][c];
    if (c >= 0 && c < 5) {
      audio.select();
      await withPose(c < 3 ? { spr: 'hp_drink' } : null, async () => {
        await say(lines[c], null, c === 0 || c >= 3 ? 'マスター' : '');
        if (item) await getItem(item);
      });
    }
  },
  async cafeTT() {
    await chooseSong(['店のターンテーブル。マスターが「好きなのかけていいよ」と目で合図した。'], '');
  },
  async piano() {
    audio.arp([57, 60, 64, 67, 69, 72, 76], 0.14);
    burstNotes(5, G.hero.x, G.hero.y - 60 * G.map.hs);
    await say(['古いアップライトピアノ。', 'ポーン……。少しだけ調律のずれた音が、店の空気にとけていった。']);
  },
  async menuBoard() {
    await say(['黒板メニュー。', '「本日のおすすめ：ナポリタン ／ クリームソーダ ／ 夜ふかしプリン」']);
  },
  async sofa() {
    await say(['ふかふかのソファ席。', 'テーブルランプのあかりの下で、誰かが文庫本を読みかけのまま置いていった。']);
  },
  // ---- STUDIO
  async console() {
    const c = await say(['DJコンソール。ON AIRのランプが赤く灯っている。', 'マイクの前の椅子は空っぽ。……DJは休憩中らしい。'], ['次の曲をかける', 'そっとしておく']);
    if (c === 0) {
      const ok = await chooseSong(['フェーダーに指をかける。……どの盤にしよう？'], '');
      if (ok) await say([bySky(`『……CITY FM 80.5、深夜のミッドナイトウォーク。お次は ${audio.title}』`, `『……CITY FM 80.5、深夜のミッドナイトウォーク。お次は ${audio.title}』`, `『……CITY FM 80.5、午後のサンセットドライブ。お次は ${audio.title}』`), '自分の選んだ曲が、街じゅうのラジオから流れている。']);
    }
  },
  async water() {
    audio.click();
    await say(['ウォーターサーバー。', 'ごく、ごく。冷たい水で、少しだけ目がさめた。']);
  },
  async stShelf() {
    await say(['局のライブラリ。', '背表紙に「深夜帯 ／ 雨の日用」と書かれたラベルが並んでいる。']);
  },
  async stDesk() {
    audio.ring();
    await say(['ローテーブルの上に、ラジカセとカセットテープ。', 'リクエストはがきの束に「雨の日のシティポップを！」と書いてある。']);
  },
  async stSofa() {
    await say(['休憩用のソファ。', 'DJの読みかけの雑誌が置いてある。「特集：真夜中の湾岸ドライブ」']);
  },
  async booth3() {
    await say(['収録ブース。', 'ガラスの向こうでマイクが3本、静かにこちらを向いている。']);
  },
  async apt() {
    const c = await say(['アパートの玄関。'], ['部屋にもどる', 'やめる']);
    if (c === 0) goTo('home', MAPS.town.triggers[0].spawn, 1);
  },
  async busstop(it) {
    const c = await say(['バス停。時刻表の最終便は、とっくに出てしまった。', bySky('屋根の下だけ、雨の音がやわらかい。', 'ベンチに、誰かの忘れた缶コーヒー。', 'のんびりした午後の時刻表。')], ['ベンチにすわる', 'やめる']);
    if (c === 0) enterChill(it);
  },
  async seaview(it) {
    const c = await say(['防波堤の階段。下りると、すぐそこが海だ。', bySky('雨粒が、黒い海に小さな輪を描いている。', '波の音と、遠くの船の灯り。', '水面がきらきら光っている。')], ['腰かけて海をながめる', 'やめる']);
    if (c === 0) enterChill(it);
  },
  async scope(it) {
    audio.click();
    const roof = G.map.id === 'rooftop';
    await withPose({ spr: 'hp_scope' }, () => say(roof
      ? ['100円双眼鏡。レンズの向こうに、湾岸の吊り橋が光っている。', bySky('雨の向こうで、橋のライトがにじんで星みたいだ。', '橋の上を、トラックのライトがゆっくり流れていく。', '昼の橋は、思っていたより白い。'), '……街のどこかで、今もCITY FMが流れているんだろうか。']
      : ['桟橋の双眼鏡。100円を入れると、カシャッと視界がひらけた。', bySky('雨の海に、ブイの赤いランプが点滅している。', '沖の貨物船。甲板の灯りまで見える。', 'カモメが、ブイの上で昼寝している。'), '[sparkle]すごい……夜の港って、こんなにきらきらしてるんだ。']));
    await getRecord(it.rec);
  },
  // ---- bayside
  async laundry() { await enterShop('laundry', ['COIN LAUNDRY 24h。白い蛍光灯の下で、乾燥機がごうんごうんと回っている。']); },
  // ---- coin laundry
  async washer() {
    await say(['ドラム式の洗濯機。丸い窓の中で、誰かのタオルがぐるぐる回る。']);
    await withPose({ spr: 'hp_yawn' }, () => say(['[sleepy]ふあ……見てると、眠くなってくる。']));
  },
  async dryer2() {
    await say(['乾燥機の表示は「残り 8分」。', 'あたたかい風と、柔軟剤のあまい匂い。']);
  },
  async lbench(it) {
    const c = await say(['木の長いす。乾燥が終わるのを待つ人の特等席。'], ['すわって待つ', 'やめる']);
    if (c === 0) { it.view = false; enterChill(it); }
  },
  async manga() {
    await say(['ボロボロの漫画の棚。', '『夜明けのドライバー』の 7巻だけがない。……いちばんいいところなのに。']);
  },
  async corkboard() {
    await say(['コルクボードの貼り紙。', '「迷い猫さがしています ― 黒白・赤い首輪」「CITY FM 公開録音のお知らせ」「洗濯物の取り忘れにご注意ください」', '（黒白で、赤い首輪……？ どこかで見たような）']);
  },
  async video() {
    await say(['VIDEO RENTAL。「新作 1泊2日」の札。', '棚には、海とネオンのパッケージばかり。「サマー・ナイト・クルーズ」「湾岸ランナー」……', '（ビデオデッキ、うちにあったっけ）']);
  },
  async fountain() {
    audio.click();
    await say(['小さな噴水。底に、硬貨が何枚か沈んでいる。', hasItem('coin') ? 'ゲームセンターのメダルを1枚投げてみた。……ちゃぽん。何をお願いしよう。' : '水音が、夜の公園にやさしく響いている。']);
  },
  async kioskBay() {
    if (hasItem('radio')) { await say(['角のたばこ屋さん。おばあさんが、ラジオに合わせて小さく歌っている。']); return; }
    const c = await say(['角のたばこ屋さん。窓口に、小さなポケットラジオが並んでいる。', '「CITY FM、よく入るよ。ひとついかが？」'], ['買う', 'やめておく'], 'たばこ屋さん');
    if (c === 0) {
      audio.gakon();
      await getItem('radio');
      await withPose({ spr: 'hp_radio' }, () => say(['耳に当ててみると……ザザッ……「こちら CITY FM 80.5」', '[happy]ほんとだ、よく入る！']));
    }
  },
  // ---- harbor lights (east)
  async sentoClosed() {
    await say(['銭湯「ゆ」。のれんは出ているのに、引き戸に札がかかっている。', '「本日定休日」', '……東のゲームセンターのとなりにも、銭湯があったはず。']);
  },
  async jazz() {
    audio.drumFill();
    await say(['JAZZ LIVE HOUSE。地下へ下りる階段から、ウッドベースの音がもれてくる。', hasItem('ticket') ? 'もらったチケットは「湾岸ホール」のだった。……ここじゃないみたい。' : '「本日のセッション ― ミッドナイト・トリオ」']);
  },
  async ramen() {
    await enterShop('ramen', [bySky('赤ちょうちんのラーメン屋。雨の中、湯気がもくもく上がっている。', '赤ちょうちんのラーメン屋。しょうゆの香りが夜風にのってくる。', 'ラーメン屋。昼の部は、仕込みの合間にやっているらしい。')]);
  },
  // ---- ramen shop
  async ramenTv() {
    await say(['棚の上のブラウン管テレビ。深夜の天気予報が、音を消したまま流れている。', bySky('「明日も 雨 ― 降水確率 80%」', '「明日は 晴れ ― 夜は星がよく見えるでしょう」', '「午後から くもり」')]);
  },
  async ramenRadio() {
    audio.click();
    await withPose({ spr: 'hp_radio' }, () => say(['カウンターの古いラジオ。耳を近づけると、小さく CITY FM が流れていた。', '[happy]……大将も、聴いてるんだ。']));
  },
  async ramenTable() {
    await say(['テーブル席。しょうゆさしと、割りばしと、つまようじ。', '壁の時計の針が、カチ、カチ、と進む音がする。']);
  },
  async ramenEat(it) {
    const c = await say(['カウンター席。目の前で、大将が麺の湯を切っている。'], ['ラーメンを注文する', 'やめる']);
    if (c !== 0) return;
    audio.select();
    await withPose({ spr: 'hp_ramen' }, async () => {
      await say(['「へい、おまち！」', 'ずるずる……。深夜のラーメンは、どうしてこんなにしみるんだろう。'], null, '大将');
      await getItem('ramen');
    });
    await getRecord(it.rec);
  },
  async kioskEast() {
    await say(['駅前の売店。スポーツ新聞と、色とりどりのお菓子。', '「湾岸花火大会、今年は中止」の見出し。……ちょっと残念。']);
  },
  // ---- neon arcade
  async gamecenter() { await enterShop('gamecenter', ['GAME CENTER ― AMUSEMENT', bySky('雨の音をかき消すくらい、にぎやかな電子音。', 'ネオンの奥から、にぎやかな電子音。', '昼間なのに、中は夜みたいに暗い。')]); },
  async sento() { await enterShop('sento', ['銭湯「湯」。のれんの向こうから、あたたかい湯気。', bySky('雨の夜の銭湯なんて、最高かもしれない。', '湯上がりの夜風、きっと気持ちいい。', '昼風呂って、ちょっとぜいたく。')]); },
  async konbini() {
    const c = await say(['24時間営業のコンビニ。白い蛍光灯がまぶしい。'], ['あったかいコーンスープ', 'のぞくだけ']);
    if (c === 0) { audio.gakon(); await getItem('cornsoup'); }
  },
  async gacha() {
    audio.gakon();
    await say(['ガチャガチャ。ハンドルを回すと、ガリガリ……コロン。']);
    if (!hasItem('capsule')) await getItem('capsule');
    else await say(['……同じキーホルダーが出た。']);
  },
  async kiddie() {
    audio.arp([60, 64, 67, 72], 0.12);
    await say(['100円で動く乗り物。', 'ピロピロ〜♪ 誰も乗っていないのに、メロディだけ流れはじめた。']);
  },
  async ramenPrep() {
    await say(['ラーメン屋の引き戸に「仕込み中」の札。', 'スープを煮こむいい匂いだけがする。……東の通りのお店なら、まだ開いてるかも。']);
  },
  // ---- game center
  async arcadeGame(it) {
    audio.arp([72, 76, 79, 84, 79, 84, 88], 0.06);
    await withPose({ spr: 'hp_arcade' }, async () => {
      await say(['100円を入れて、スタートボタン。', 'ピコピコ……ドドドド……！']);
      if (!G.hiScore) {
        G.hiScore = true;
        audio.arp([84, 88, 91, 96], 0.09);
        await say(['[sparkle]やった、ハイスコア！ 名前を入れてください……「M・I・D」。']);
      } else await say(['……ゲームオーバー。さっきの記録は、まだ1位のまま。']);
    });
    await getRecord(it.rec);
  },
  async claw() {
    audio.click();
    const c = await say(['クレーンゲーム。アヒルのぬいぐるみが山になっている。'], ['やってみる', 'やめる']);
    if (c !== 0) return;
    const pose = { spr: 'hp_claw', flip: true };   // the machine is on her left
    if (hasItem('duck')) { await withPose(pose, () => say(['……アームがつるっとすべった。今日の運はもう使いきったみたい。'])); return; }
    await withPose(pose, () => say(['ウィーン……ガシッ。……ぽろっ。', 'もう1回。……ぽろっ。', 'もう1回！ ……ガコン！']));
    await getItem('duck');
  },
  async exchange() {
    audio.gakon();
    await say(['両替機。「両替」の文字が、黄色く光っている。']);
    if (!hasItem('coin')) await getItem('coin');
    else await say(['じゃらじゃら。……メダル、もう十分あるかも。']);
  },
  async prize() {
    await say(['景品カウンター。ぬいぐるみとおもちゃのショーケース。', '「メダル500枚でラジカセと交換」……道のりは長い。']);
  },
  async racing() {
    audio.drumFill();
    await say(['ドライブゲームの筐体。', '画面の中は、夜の湾岸線。ネオンの街を、オレンジの街灯が流れていく。']);
  },
  // ---- sento
  async bath(it) {
    const c = await say(['浴室のガラス戸。湯気でくもって、ペンキ絵の富士山がぼんやり見える。'], ['お風呂に入る', 'やめる']);
    if (c !== 0) return;
    G.mode = 'transition';
    $('#fade').classList.add('on');
    audio.duck(0.3, 0.8);
    await wait(1600);
    audio.duck(0.9, 1.2);
    $('#fade').classList.remove('on');
    await wait(500);
    G.mode = 'play';
    G.bathed = true;
    await withPose({ spr: 'hp_towel' }, () => say(['……カコーン。', 'ふう……肩までつかると、夜の街の音がぜんぶ遠くなった。', '[sleepy]ふあ……気持ちよすぎて、ねむくなっちゃう。']));
    await getRecord(it.rec);
  },
  async milk() {
    const c = await say(['ガラス扉の冷蔵庫。コーヒー牛乳、フルーツ牛乳、いちご牛乳。'], ['コーヒー牛乳を飲む', 'やめる']);
    if (c !== 0) return;
    audio.gakon();
    await withPose({ spr: 'hp_bottle' }, async () => {
      await say(['腰に手をあてて……ぐびっ、ぐびっ……', G.bathed ? '[sparkle]ぷはーっ！ 湯上がりの1本、最高！' : 'ぷはーっ。……お風呂の前だけど、がまんできなかった。']);
      await getItem('coffeemilk');
    });
  },
  async massage(it) {
    const c = await say(['年季の入ったマッサージチェア。「10分 100円」'], ['すわってみる', 'やめる']);
    if (c === 0) { it.view = false; audio.drumFill(); enterChill(it); }
  },
  async lockers() {
    audio.click();
    await say(['木の下駄箱とロッカー。番号の札が、ずらっと並んでいる。']);
    if (!hasItem('lockerkey')) {
      await say(['「15番、カギが壊れちゃってね。記念に持っていきな」'], null, 'おばあちゃん');
      await getItem('lockerkey');
    }
  },
  async scale() {
    audio.click();
    await say(['昔ながらの体重計。針がゆっくりゆれて……', '[blush]……見なかったことにしよう。']);
  },
  async dryer() {
    await say(['ボンネット型のドライヤーと、鏡台。', '「3分 20円」。……髪、まだぬれてないや。']);
  },
  // ---- CITY FM rooftop
  async roofStairs() {
    if (!hasItem('pass')) {
      await say(['非常階段の案内板。「屋上 ― 関係者以外立入禁止」', '……ゲストパスがあれば、上がれるかもしれない。']);
      return;
    }
    const c = await say(['非常階段の案内板。「屋上 ― 関係者以外立入禁止」', 'ゲストパスを見せれば、きっと大丈夫。'], ['屋上へ上がる', 'やめる']);
    if (c === 0) goTo('rooftop', MAPS.rooftop.start, 3);
  },
  async roofDoor() {
    const c = await say(['非常階段のドア。下りれば、スタジオにもどれる。'], ['スタジオにもどる', 'もう少しいる']);
    if (c === 0) goTo('studio', MAPS.studio.baseInteract.find((i) => i.id === 'roofStairs').spot, 1);
  },
  async roofGate(it) {
    const c = await say(['金網の扉。カギはかかっていない。'], ['くぐる', 'やめる']);
    if (c === 0) goTo(G.map.id, it.to, it.toFace);
  },
  async boombox() {
    const ok = await chooseSong(['ローテーブルの上のラジカセ。カセットが1本、入ったままになっている。', 'どの曲をかけよう？']);
    if (ok) await say([bySky('雨の屋上に、ラジカセの音が小さく響く。', '星空の下で聴くシティポップ。贅沢すぎる。', '昼下がりの屋上。洗濯物がゆれている。')]);
  },
  async deckchair(it) {
    const c = await say(['しましまのデッキチェア。誰かの秘密基地みたいだ。'], ['ねころがる', 'やめる']);
    if (c === 0) enterChill(it);
  },
  async bbq() {
    await say(['バーベキューグリル。網に、焦げたマシュマロがひとつ残っている。', '（局の人たち、ここでパーティーしてるのかな）']);
  },
  async cooler() {
    audio.click();
    await say(['赤いクーラーボックス。', 'ラムネが2本、氷水の中で冷えている。……誰かのだから、さわらないでおこう。']);
  },
  async tower(it) {
    audio.ring();
    await say(['CITY FM 80.5 の送信アンテナ。', '赤いランプが、ゆっくり点滅している。', 'この鉄塔から、街じゅうのラジオに音楽が届いているんだ。']);
    await getRecord(it.rec);
  },
};

// ================================================================ weather / time switch
const skyBtn = $('#hud button.sky');
function applySkyUi() {
  document.body.dataset.sky = G.sky;
  skyBtn.textContent = SKY_INFO[G.sky].label;
  skyBtn.setAttribute('aria-label', `天気・時間：${SKY_INFO[G.sky].name}`);
}
async function setSky(mode) {
  if (G.skyBusy || G.mode === 'transition' || mode === G.sky) return;
  G.skyBusy = true;
  const fade = G.mode === 'play' || G.mode === 'chill';
  if (fade) { $('#fade').classList.add('on'); await wait(380); }
  G.sky = mode;
  try { localStorage.setItem('cityfm.sky', mode); } catch (e) { /* private mode */ }
  if (mode === 'day') ensureDay(G.map);
  refreshCast(G.map);
  unstickHero();
  G.ripples = []; G.splashes = [];
  if (G.map.windowGlass) initGlass();
  audio.setRain(mode === 'rain');
  applySkyUi();
  if (fade) { await wait(120); $('#fade').classList.remove('on'); }
  toast(SKY_INFO[mode].name, 1800);
  G.skyBusy = false;
}
const cycleSky = () => setSky(SKY_MODES[(SKY_MODES.indexOf(G.sky) + 1) % SKY_MODES.length]);

/** After the cast changes, make sure nobody is standing inside someone else. */
function unstickHero() {
  const m = G.map, h = G.hero;
  if (!collides(m, h.x, h.y)) return;
  for (let r = 1; r < 40; r++) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2, x = h.x + Math.cos(a) * r * 3 * m.hs, y = h.y + Math.sin(a) * r * 3 * m.hs;
      if (!collides(m, x, y)) { h.x = x; h.y = y; return; }
    }
  }
}
async function enterShop(id, lines) {
  const c = await say(lines, ['入る', 'やめる']);
  if (c === 0) goTo(id, MAPS[id].start, 1);
}

async function interact(it) {
  if (G.mode !== 'play' || G.acting) return;
  G.path = null; G.marker = null; G.pendingAct = null;
  G.hero.face = it.face; G.hero.moving = false;
  const fn = ACTIONS[it.id];
  if (!fn) return;
  G.acting = true;
  try { await fn(it); } catch (err) { reportError(err, 'action:' + it.id); } finally { G.acting = false; }
}

function enterChill(it) {
  G.chill = { it, seat: it.seat };
  G.chillT = 0;
  G.mode = 'chill';
  const h = G.hero;
  h.x = it.seat.x; h.y = it.seat.y; h.face = 1; h.sit = true; h.moving = false;
  document.body.classList.add('chill');
  audio.setChill(true);
  audio.arp([72, 76, 79, 83, 86, 91], 0.16);
  endJoy();
}
function exitChill() {
  if (!G.chill || G.chillT < 0.8) return;
  const it = G.chill.it;
  G.chill = null;
  const h = G.hero;
  h.sit = false; h.x = it.spot.x; h.y = it.spot.y; h.face = 0;
  document.body.classList.remove('chill');
  audio.setChill(false);
  G.mode = 'play';
}

async function goTo(to, spawn, face) {
  if (G.mode === 'transition' || G.skyBusy) return false;
  const back = G.mode;
  G.mode = 'transition';
  G.path = null; G.marker = null; G.pendingAct = null; endJoy();
  audio.door();
  $('#fade').classList.add('on');
  const [ok] = await Promise.all([MapLoader.load(to).then(() => true, () => false), wait(520)]);
  if (!ok) {
    // the picture would not load: stay here, and let the door be tried again
    $('#fade').classList.remove('on');
    G.armed = false;
    G.doorCool = G.t + 2;
    G.mode = back === 'transition' ? 'play' : back;
    toast('読み込みに失敗しました。\n電波の良いところで、もう一度どうぞ。', 3200);
    return false;
  }
  audio.setOutdoor(MAPS[to].outdoor, 0.5);
  setMap(to);
  MapLoader.prefetchAround(to);
  const h = G.hero;
  h.x = spawn.x; h.y = spawn.y; h.face = face; h.moving = false;
  G.armed = false;
  updateCamera(0, true);
  await wait(120);
  $('#fade').classList.remove('on');
  await wait(380);
  G.mode = 'play';
  toast((G.sky === 'day' && MAPS[to].titleDay) || MAPS[to].title, 2000);
  return true;
}

// ================================================================ input
const touch = $('#touch');
const padEl = $('#pad'), knobEl = $('#padKnob');
{
  const b = pixelCircle(32, 4, 'rgba(63,240,255,.35)', 'rgba(233,226,255,.95)');
  const k = pixelCircle(14, 0, 'rgba(255,79,176,.95)', 'rgba(20,10,40,1)', 'rgba(255,190,230,1)');
  const pb = $('#padBase'), pk = $('#padKnob');
  pb.width = 32; pb.height = 32; pb.getContext('2d').drawImage(b, 0, 0);
  pk.width = 14; pk.height = 14; pk.getContext('2d').drawImage(k, 0, 0);
}
const ptrs = new Map();
const local = (e) => { const r = frame.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

function placeGhostPad() {
  if (G.joy) return;
  padEl.style.left = `${Math.max(84, CSSW * 0.2)}px`;
  padEl.style.top = `${CSSH - 118}px`;
  knobEl.style.transform = 'translate(0,0)';
  padEl.classList.remove('on');
  padEl.classList.toggle('ghost', G.mode === 'play');
}
function startJoy(rec) {
  G.joy = { id: rec.id, ox: rec.x0, oy: rec.y0, vx: 0, vy: 0, mag: 0 };
  rec.joy = true;
  G.path = null; G.marker = null; G.pendingAct = null;
  padEl.style.left = `${rec.x0}px`; padEl.style.top = `${rec.y0}px`;
  padEl.classList.add('on'); padEl.classList.remove('ghost');
  updateJoy(rec);
}
function updateJoy(rec) {
  const j = G.joy;
  const R = 46;
  let dx = rec.x - j.ox, dy = rec.y - j.oy;
  let d = Math.hypot(dx, dy);
  if (d > R * 1.25) { // floating base follows the thumb
    const k = 1 - (R * 1.25) / d;
    j.ox += dx * k; j.oy += dy * k;
    padEl.style.left = `${j.ox}px`; padEl.style.top = `${j.oy}px`;
    dx = rec.x - j.ox; dy = rec.y - j.oy; d = Math.hypot(dx, dy);
  }
  const mag = Math.min(1, d / R);
  if (mag < 0.18) { j.mag = 0; j.vx = 0; j.vy = 0; }
  else {
    const a8 = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
    j.vx = Math.cos(a8); j.vy = Math.sin(a8);
    j.mag = mag;
  }
  const kd = Math.min(d, R);
  const kx = d ? (dx / d) * kd : 0, ky = d ? (dy / d) * kd : 0;
  knobEl.style.transform = `translate(${Math.round(kx / 4) * 4}px,${Math.round(ky / 4) * 4}px)`;
}
function endJoy() {
  if (!G.joy) return;
  G.joy = null;
  for (const r of ptrs.values()) r.joy = false;
  placeGhostPad();
}

touch.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try { touch.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  const p = local(e);
  const mouse = e.pointerType === 'mouse';
  if (mouse && e.button !== 0) return;
  if (window.focus) window.focus();
  const rec = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y, t0: performance.now(), joy: false, mouse, follow: false };
  ptrs.set(e.pointerId, rec);
  if (mouse) { if (G.mode === 'play') G.mouse = rec; return; }
  if (G.mode === 'play' && !G.joy && p.x < CSSW * 0.55 && p.y > CSSH * 0.52) startJoy(rec);
});
touch.addEventListener('pointermove', (e) => {
  const rec = ptrs.get(e.pointerId);
  if (!rec) return;
  const p = local(e);
  rec.x = p.x; rec.y = p.y;
  if (rec.mouse) return; // mouse: press-and-hold follows the cursor (see updateHero)
  if (rec.joy) { updateJoy(rec); return; }
  if (G.mode === 'play' && !G.joy && Math.hypot(p.x - rec.x0, p.y - rec.y0) > 14) startJoy(rec);
});
const ptrEnd = (e) => {
  const rec = ptrs.get(e.pointerId);
  if (!rec) return;
  ptrs.delete(e.pointerId);
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
  const moved = Math.hypot(rec.x - rec.x0, rec.y - rec.y0);
  const quick = performance.now() - rec.t0 < 450;
  if (rec.mouse) {
    if (G.mouse === rec) G.mouse = null;
    document.body.classList.remove('follow');
    if (!rec.follow) onTap(rec.x, rec.y);
    return;
  }
  if (rec.joy) {
    endJoy();
    if (moved < 10 && quick) onTap(rec.x, rec.y);
    return;
  }
  if (moved < 14) onTap(rec.x, rec.y);
};
touch.addEventListener('pointerup', ptrEnd);
touch.addEventListener('pointercancel', (e) => { const rec = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); if (rec && rec.joy) endJoy(); if (rec && G.mouse === rec) G.mouse = null; });

function onTap(cx, cy) {
  if (G.mode === 'dialog') { Dlg.advance(false); return; }
  if (G.mode === 'chill') { exitChill(); return; }
  if (G.mode === 'bag') { toggleBag(false); return; }
  if (G.mode !== 'play') return;
  const wx = (cx * VPC + camL) / Z, wy = (cy * VPC + camT) / Z;
  const m = G.map;
  const pad = 4 * m.hs;
  for (const it of m.interact) {
    const r = it.hit;
    if (wx >= r.x - pad && wx <= r.x + r.w + pad && wy >= r.y - pad && wy <= r.y + r.h + pad) {
      if (G.near === it) { interact(it); return; }
      walkTo(it.spot.x, it.spot.y, it);
      return;
    }
  }
  walkTo(wx, wy, null);
}
function walkTo(x, y, it, quiet) {
  const p = findPath(G.map, G.hero.x, G.hero.y, x, y);
  if (!p || !p.length) { G.marker = { x, y, t: 0, bad: true }; return; }
  if (it && !quiet) it.chase = 0;
  G.path = p; G.pendingAct = it; G.stuck = 0;
  const e = p[p.length - 1];
  G.marker = { x: e.x, y: e.y, t: 0 };
  if (!quiet) audio.click();
}

// action button
const actBtn = $('#act');
actBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  actBtn.classList.add('pressed');
  if (navigator.vibrate) navigator.vibrate(15);
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
  doAction();
});
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) actBtn.addEventListener(ev, () => actBtn.classList.remove('pressed'));
function doAction() {
  if (G.mode === 'dialog') { Dlg.advance(true); return; }
  if (G.mode === 'chill') { exitChill(); return; }
  if (G.mode !== 'play') return;
  if (G.near) interact(G.near);
  else audio.click();
}

// keyboard
const KEYMAP = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
const OK_KEYS = ['Space', 'Enter', 'NumpadEnter', 'KeyZ'];
// controls guide: a side panel on wide PC screens, a pop-up (via ?) everywhere else
const helpEl = $('#help');
const helpWide = () => IS_PC && innerWidth >= 1100;
function toggleHelp(force) {
  const b = document.body.classList;
  if (helpWide()) { b.remove('helpOpen'); b.toggle('helpHidden', force === undefined ? undefined : !force); }
  else b.toggle('helpOpen', force);
}
helpEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (!helpWide()) toggleHelp(false); });
const songToast = () => { if (audio.playing) toast(`♪ NOW PLAYING\n${audio.title}`, 1800); };
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const c = e.code;
  if (c === 'ShiftLeft' || c === 'ShiftRight') { G.keys.shift = true; return; }
  if (G.mode === 'title') {
    if (OK_KEYS.includes(c)) { e.preventDefault(); startGame(); }
    return;
  }
  // music keys work everywhere
  if (!e.repeat) {
    if (c === 'KeyM') { audio.next(); songToast(); return; }
    if (c === 'KeyN') { audio.prev(); songToast(); return; }
    if (c === 'KeyP') { audio.toggle(); songToast(); return; }
    if (c === 'KeyL') { fileInput.click(); return; }
    if (c === 'KeyH' || c === 'Slash') { toggleHelp(); return; }
    if (c === 'KeyC' && window.Dbg) { Dbg.toggle(); return; }
    if (c === 'KeyT') { cycleSky(); return; }
    if (c === 'KeyI') { toggleBag(); return; }
  }
  if (G.mode === 'bag') {
    if (['Escape', 'KeyX', ...OK_KEYS].includes(c)) { toggleBag(false); e.preventDefault(); }
    return;
  }
  if (G.mode === 'dialog' && Dlg.shown) {
    if (c === 'ArrowUp' || c === 'KeyW') { Dlg.setSel(Dlg.sel - 1); audio.click(); e.preventDefault(); return; }
    if (c === 'ArrowDown' || c === 'KeyS') { Dlg.setSel(Dlg.sel + 1); audio.click(); e.preventDefault(); return; }
    const n = /^(Digit|Numpad)([1-9])$/.exec(c);
    if (n && +n[2] <= Dlg.choices.length) { Dlg.pick(+n[2] - 1); e.preventDefault(); return; }
  }
  if (KEYMAP[c]) { G.keys[KEYMAP[c]] = true; e.preventDefault(); return; }
  if (OK_KEYS.includes(c)) {
    if (!e.repeat) { actBtn.classList.add('pressed'); doAction(); }
    e.preventDefault();
    return;
  }
  if ((c === 'Escape' || c === 'KeyX') && !e.repeat) {
    if (G.mode === 'dialog') { if (Dlg.shown) Dlg.pick(Dlg.choices.length - 1); else Dlg.advance(false); }
    else if (G.mode === 'chill') exitChill();
    else if (G.mode === 'play' && G.path) { G.path = null; G.marker = null; G.pendingAct = null; }
    e.preventDefault();
  }
});
addEventListener('keyup', (e) => {
  if (KEYMAP[e.code]) G.keys[KEYMAP[e.code]] = false;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') G.keys.shift = false;
  if (OK_KEYS.includes(e.code)) actBtn.classList.remove('pressed');
});
// keep keyboard focus on the game: buttons never steal it (Space would re-press them)
document.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
addEventListener('blur', () => { G.keys = {}; });

// HUD
$('#hud').addEventListener('pointerdown', (e) => e.stopPropagation());
$('#hud .btns').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (navigator.vibrate) navigator.vibrate(10);
  const a = b.dataset.a;
  if (a === 'load') { fileInput.click(); return; }
  if (a === 'sky') { cycleSky(); return; }
  if (a === 'bag') { toggleBag(); return; }
  if (a === 'help') {
    if (b.dataset.long) { delete b.dataset.long; return; }   // long-press opened the debug editor
    toggleHelp(); return;
  }
  audio.init();
  if (a === 'play') audio.toggle();
  if (a === 'next') audio.next();
  if (a === 'prev') audio.prev();
  songToast();
});
$('#tape').addEventListener('click', () => { audio.init(); audio.next(); toast(`♪ NOW PLAYING\n${audio.title}`, 1800); });
const songTitleEl = $('#songTitle'), playBtn = $('#playBtn');
audio.onChange = () => {
  songTitleEl.textContent = audio.playing ? `${audio.title}  ･･･  CITY FM 80.5  ･･･  ` : '— PAUSE —';
  playBtn.textContent = audio.playing ? '❚❚' : '▶';
};

for (const ev of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) document.addEventListener(ev, (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => {
  if (!audio.ctx) return;
  if (document.hidden) audio.ctx.suspend(); else audio.ctx.resume();
});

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
  if (m.outdoor && G.sky !== 'rain' && G.hero.frame === 1) dustPuff(h.x + (h.face === 2 ? 3 : h.face === 3 ? -3 : 0) * m.hs, h.y + m.hs);
  if (!m.outdoor || G.sky !== 'rain') return;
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
    if (G.sky === 'rain') for (const d of G.rain) {
      d.y += d.v * dt; d.x -= d.v * 0.22 * dt;
      if (d.y >= d.land) {
        if (G.ripples.length < 70 && (d.near || Math.random() < 0.5)) {
          const wx = (d.x + camL) / Z, wy = (d.land + camT) / Z;
          for (const z of m.puddleSpots) if (inSpot(z, wx, wy)) { G.ripples.push({ x: wx, y: wy, t: 0, life: rnd(0.45, 0.8), r: rnd(4, 8) }); break; }
        }
        Object.assign(d, newDrop(false));
      }
    }
    if (G.sky === 'rain') spawnPuddleRipples(dt);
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
  } else if (m.windowGlass && G.sky === 'rain') {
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
  ctx.globalAlpha = G.sky === 'rain' ? 0.18 : 0.08;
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
  if (m.windowGlass && G.sky === 'rain') {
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
  if (m.outdoor && G.sky === 'rain') {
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

// ================================================================ HUD canvases
const tape = $('#tape').getContext('2d');
const eq = $('#eq').getContext('2d');
const bands = new Float32Array(14), eqLv = new Float32Array(14), eqPk = new Float32Array(14);
function drawHud(dt) {
  // cassette
  const g = tape;
  g.clearRect(0, 0, 48, 30);
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  r(1, 1, 46, 28, '#0c0818');
  r(2, 2, 44, 26, '#3a2a6a');
  r(4, 4, 40, 9, '#f4ead8');
  r(4, 9, 40, 2, '#ff4fb0');
  r(4, 11, 40, 1, '#3ff0ff');
  r(6, 5, 14, 1, '#6a5a8a'); r(6, 7, 20, 1, '#6a5a8a');
  r(36, 5, 6, 3, '#ff4fb0');
  r(11, 14, 26, 9, '#0c0818');
  // tape spool amounts
  r(13, 15, 22, 7, '#2a1a1a');
  for (const [cx, cy] of [[17, 18], [31, 18]]) {
    r(cx - 3, cy - 2, 7, 5, '#e9e2ff');
    r(cx - 2, cy - 3, 5, 7, '#e9e2ff');
    r(cx - 1, cy - 1, 3, 3, '#0c0818');
    const a = G.reel;
    for (let k = 0; k < 3; k++) {
      const aa = a + (k * Math.PI * 2) / 3;
      r(cx + Math.round(Math.cos(aa) * 2), cy + Math.round(Math.sin(aa) * 2), 1, 1, '#6a5aa0');
    }
  }
  r(10, 24, 28, 4, '#251a48');
  r(14, 25, 2, 2, '#0c0818'); r(32, 25, 2, 2, '#0c0818');
  // EQ meter
  audio.bands(14, bands);
  const e = eq;
  e.clearRect(0, 0, 43, 20);
  for (let i = 0; i < 14; i++) {
    const target = audio.playing ? Math.min(1, bands[i] * 1.15) : 0;
    eqLv[i] = target > eqLv[i] ? target : Math.max(0, eqLv[i] - dt * 1.8);
    eqPk[i] = Math.max(eqLv[i], eqPk[i] - dt * 0.5);
    const lv = Math.round(eqLv[i] * 10);
    for (let k = 0; k < 10; k++) {
      e.fillStyle = k < lv ? (k < 6 ? '#3dff7a' : k < 8 ? '#ffe35a' : '#ff4fb0') : 'rgba(255,255,255,.08)';
      e.fillRect(1 + i * 3, 19 - k * 2 - 1, 2, 1);
    }
    const pk = Math.round(eqPk[i] * 10) - 1;
    if (pk >= 0 && audio.playing) { e.fillStyle = '#fff'; e.fillRect(1 + i * 3, 19 - pk * 2 - 1, 2, 1); }
  }
}

// ================================================================ boot
function loadImgOnce(src) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error(`image failed: ${src}`));
    i.src = src;
  });
}
/** Images retry with a short back-off before giving up (spotty phone connections). */
async function loadImg(src, tries = 3) {
  for (let k = 0; ; k++) {
    try { return await loadImgOnce(k ? `${src}${src.includes('?') ? '&' : '?'}retry=${k}` : src); } catch (e) {
      if (k + 1 >= tries) throw e;
      await wait(400 * (k + 1));
    }
  }
}

/** Map pictures load on demand: the map you are on first, its neighbours next. */
const MapLoader = {
  jobs: new Map(),
  ready: (id) => !!(MAPS[id] && MAPS[id].fgPieces),
  load(id) {
    const m = MAPS[id];
    if (!m) return Promise.reject(new Error(`no map ${id}`));
    if (m.fgPieces) return Promise.resolve(m);
    if (this.jobs.has(id)) return this.jobs.get(id);
    const job = Promise.all([loadImg(m.img), loadImg(m.fgImg)]).then(([img, fg]) => {
      m.vimg = img;
      buildForeground(m, fg);
      if (m.carSprite) buildCarSprites(m);
      if (m.lanes && sprImg) buildCarTypes(m);
      return m;
    });
    this.jobs.set(id, job);
    job.catch(() => this.jobs.delete(id));   // a failed load may be tried again
    return job;
  },
  /** Doors and street ends lead to these: warm them up while the player looks around. */
  neighbours(id) {
    const m = MAPS[id], out = new Set();
    for (const t of m.triggers || []) out.add(t.to);
    for (const k of ['left', 'right']) if (m.edges && m.edges[k]) out.add(m.edges[k]);
    out.delete(id);
    return [...out];
  },
  prefetchAround(id) {
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
    for (const n of this.neighbours(id)) idle(() => this.load(n).catch(() => {}));
  },
};

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  requestAnimationFrame(loop);
  if (!G.map) return;
  try {
    update(dt);
    render();
    drawHud(dt);
    G.errStreak = 0;
  } catch (err) {
    // never let one bad frame freeze the game, but never hide a broken one either
    reportError(err, 'frame');
    if (++G.errStreak > 90) showCrash();
  }
}

/** Every error is kept (deduplicated) in G.errors and logged once per kind. */
function reportError(err, where) {
  const msg = `${where}: ${(err && err.message) || err}`;
  const rec = G.errors.find((e) => e.msg === msg);
  if (rec) { rec.n++; return; }
  G.errors.push({ msg, n: 1, t: G.t, stack: err && err.stack });
  if (G.errors.length > 30) G.errors.shift();
  console.error('[CITY FM]', msg, err);
}
addEventListener('error', (e) => reportError(e.error || e.message, 'window'));
addEventListener('unhandledrejection', (e) => reportError(e.reason, 'promise'));
/** Many failing frames in a row: say so on screen and offer a way out. */
function showCrash() {
  const el = $('#loading');
  if (!el.classList.contains('hide')) return;
  el.classList.remove('hide');
  el.classList.add('error');
  el.innerHTML = '<div class="msg">描画中にエラーが続いています<br><small></small></div><button>再読み込み</button>';
  el.querySelector('small').textContent = G.errors.length ? G.errors[G.errors.length - 1].msg.slice(0, 120) : '';
  el.querySelector('button').onclick = () => location.reload();
}

async function startGame() {
  if (G.mode !== 'title') return;
  audio.init();
  audio.setRain(G.sky === 'rain', 0.05);
  audio.setOutdoor(G.map.outdoor, 0.05);
  audio.play(0);
  $('#title').classList.add('hide');
  G.mode = 'play';
  await wait(700);
  await say(bySky(
    ['深夜1時。雨の音と、ラジオの声。', '……少しだけ、夜の街を歩こうかな。'],
    ['深夜1時。窓の外は、しずかな星空。', '……少しだけ、夜の街を歩こうかな。'],
    ['午後3時。窓の外は、いい天気。', '……少しだけ、街を歩こうかな。'],
  ));
  toast(IS_PC
    ? '矢印キー / WASD：移動（Shiftではや歩き）\nクリック：そこへ歩く　長押し：カーソルの方へ\nSpace / Enter：しらべる・会話を送る'
    : '左下をドラッグ：移動\nマップをタップ：そこへ歩く\nCHECK：しらべる', 5200);
}
$('#title').addEventListener('click', startGame);
$('#title').addEventListener('pointerdown', (e) => e.stopPropagation());

async function boot() {
  const q = new URLSearchParams(location.search).get('map');
  const startMap = MAPS[q] ? q : 'home';
  let imgs;
  try {
    imgs = await Promise.all([loadImg('assets/hero_px.png'), loadImg('assets/sprites_v2.png'), MapLoader.load(startMap)]);
  } catch (err) {
    reportError(err, 'boot');
    const el = $('#loading');
    el.classList.add('error');
    el.innerHTML = '<div class="msg">読み込みに失敗しました<br><small>通信状態を確認してください</small></div><button>もう一度</button>';
    el.querySelector('button').onclick = () => location.reload();
    return;
  }
  heroSheet = imgs[0];
  initCast(imgs[1]);
  if (MAPS[startMap].lanes) buildCarTypes(MAPS[startMap]);
  resize();
  setMap(startMap);
  MapLoader.prefetchAround(startMap);
  applySkyUi();
  const sp = G.map.start;
  G.hero.x = sp.x; G.hero.y = sp.y; G.hero.face = 0;
  updateCamera(0, true);
  G.mode = 'title';
  $('#loading').classList.add('hide');
  audio.onChange();
  requestAnimationFrame(loop);
  // expose for debugging
  window.__G = G; window.__audio = audio; window.__dbg = { interact, goTo, enterChill, exitChill, MAPS, update, render, setSky, getItem, bag, toggleBag, MapLoader, reportError };
}

addEventListener('resize', () => resize());
if (window.visualViewport) visualViewport.addEventListener('resize', () => resize());
boot();
