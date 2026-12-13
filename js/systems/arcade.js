// =============================================================
//  Arcade cabinets: a small screen for minigames (Content.game).
//  Portrait 180×240 pixels, scaled up crisp. Drag or ◀ ▶ to steer, tap /
//  the button / Space to act. Title → play → score and the ranking.
//  Rankings are saved; the cabinets come with the town's regulars' scores.
// =============================================================
const ARC_W = 180, ARC_H = 240;
const Arcade = {
  el: null, cv: null, g: null, game: null, st: null, phase: 'title', raf: 0, last: 0,
  inp: { left: false, right: false, act: false, tap: false, x: null, down: false },
  scores: {},          // game id -> [[initials, score], ...] best first
  plays: {},
  resolve: null, result: null,

  init() {
    const el = (this.el = document.createElement('div'));
    el.id = 'arcade'; el.className = 'ui'; el.hidden = true;
    el.innerHTML = `<div class="cab"><b class="name"></b><canvas width="${ARC_W}" height="${ARC_H}"></canvas>
      <div class="pad"><button data-k="left" aria-label="左">◀</button><button data-k="act" class="act">●</button><button data-k="right" aria-label="右">▶</button></div>
      <button class="close">やめる</button></div>`;
    document.getElementById('frame').appendChild(el);
    this.cv = el.querySelector('canvas');
    this.g = this.cv.getContext('2d');
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.querySelector('.close').addEventListener('click', (e) => { e.stopPropagation(); this.close(); });
    for (const b of el.querySelectorAll('.pad button')) {
      const k = b.dataset.k;
      const on = (e) => { e.preventDefault(); e.stopPropagation(); this.inp[k] = true; if (k === 'act') this.inp.tap = true; b.classList.add('on'); };
      const off = (e) => { e.stopPropagation(); this.inp[k] = false; b.classList.remove('on'); };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
    }
    // drag on the screen steers (x in screen pixels); a tap is an action
    const pos = (e) => { const r = this.cv.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * ARC_W; };
    this.cv.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.inp.down = true; this.inp.x = pos(e); this.inp.tap = true; this.cv.setPointerCapture(e.pointerId); });
    this.cv.addEventListener('pointermove', (e) => { if (this.inp.down) this.inp.x = pos(e); });
    const up = () => { this.inp.down = false; this.inp.x = null; };
    this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up);
  },

  /** Play a game. Resolves { score, rank (1-based, or 0 if off the table), best } when the player leaves. */
  open(id) {
    if (!this.el) this.init();
    this.game = GAMES[id];
    this.el.hidden = false;
    this.el.querySelector('.name').textContent = this.game.name;
    this.el.querySelector('.act').textContent = this.game.actLabel || '●';
    this.el.classList.toggle('noact', this.game.noAct === true);
    this.el.classList.toggle('nosteer', this.game.noSteer === true);
    G.mode = 'overlay'; G.overlay = this; G.path = null; G.marker = null; endJoy();
    this.phase = 'title'; this.result = null; this.st = null;
    this.last = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame((t) => this.frame(t));
    return new Promise((res) => { this.resolve = res; });
  },
  close() {
    if (this.el.hidden) return;
    cancelAnimationFrame(this.raf);
    this.el.hidden = true;
    if (G.mode === 'overlay') G.mode = 'play';
    G.overlay = null;
    audio.cancel();
    Save.soon();
    const r = this.resolve; this.resolve = null;
    if (r) r(this.result || { score: 0, rank: 0, best: 0 });
  },
  key(c, e) {
    if (c === 'ArrowLeft' || c === 'KeyA') this.inp.left = true;
    if (c === 'ArrowRight' || c === 'KeyD') this.inp.right = true;
    if (c === 'Space' || c === 'Enter' || c === 'KeyZ') { this.inp.act = true; this.inp.tap = true; }
    e.preventDefault();
  },
  keyUp(c) {
    if (c === 'ArrowLeft' || c === 'KeyA') this.inp.left = false;
    if (c === 'ArrowRight' || c === 'KeyD') this.inp.right = false;
    if (c === 'Space' || c === 'Enter' || c === 'KeyZ') this.inp.act = false;
  },

  // ---------------------------------------------------------- ranking
  table(id) {
    if (!this.scores[id]) this.scores[id] = GAMES[id].rivals.map(([n, s]) => [n, s]);
    return this.scores[id];
  },
  /** Put a score on the table: returns its rank (1-based) or 0 if it didn't make the top five. */
  post(id, score, name = 'MID') {
    const t = this.table(id);
    t.push([name, score]);
    t.sort((a, b) => b[1] - a[1]);
    const rank = t.findIndex((r) => r[0] === name && r[1] === score) + 1;
    t.length = Math.min(t.length, 5);
    Save.soon();
    return rank <= 5 ? rank : 0;
  },

  // ---------------------------------------------------------- loop
  frame(t) {
    const dt = Math.min(1 / 30, (t - this.last) / 1000);
    this.last = t;
    try { this.step(dt); this.draw(); } catch (e) { reportError(e); this.close(); return; }
    this.inp.tap = false;
    if (!this.el.hidden) this.raf = requestAnimationFrame((n) => this.frame(n));
  },
  step(dt) {
    const gm = this.game;
    if (this.phase === 'title' || this.phase === 'over') {
      if (this.inp.tap && (this.phase === 'title' || this.overT > 0.8)) this.start();
      if (this.phase === 'over') this.overT += dt;
      return;
    }
    this.st.t += dt;
    if (gm.update(this.st, dt, this.inp) === false) this.end();
  },
  start() {
    const gm = this.game;
    if (gm.cost) {
      if (!Music.pay(gm.cost)) { audio.cancel(); toast('お金が足りない……', 1600); return; }
    }
    this.plays[gm.id] = (this.plays[gm.id] || 0) + 1;
    audio.arp([72, 76, 79, 84], 0.05);
    this.st = { t: 0, score: 0 };
    gm.start(this.st);
    this.phase = 'play';
  },
  end() {
    const gm = this.game, score = Math.floor(this.st.score);
    const rank = this.post(gm.id, score);
    const best = this.table(gm.id)[0][1];
    this.result = { score, rank, best, won: this.st.won };
    this.phase = 'over'; this.overT = 0;
    if (rank === 1) audio.arp([84, 88, 91, 96], 0.09); else audio.arp([67, 64, 60], 0.12);
    Bus.emit('arcade', { id: gm.id, score, rank, won: this.st.won });
  },
  draw() {
    const g = this.g, gm = this.game;
    g.imageSmoothingEnabled = false;
    if (this.phase === 'play' || (this.phase === 'over' && this.st)) gm.draw(g, this.st, ARC_W, ARC_H);
    else { g.fillStyle = '#0a0618'; g.fillRect(0, 0, ARC_W, ARC_H); }
    arcText(g, `SCORE ${String(this.st ? Math.floor(this.st.score) : 0).padStart(6, '0')}`, 4, 9, '#fff', 'left');
    arcText(g, `HI ${String(this.table(gm.id)[0][1]).padStart(6, '0')}`, ARC_W - 4, 9, '#ffe35a', 'right');
    if (this.phase === 'title') {
      arcText(g, gm.name, ARC_W / 2, 52, '#ff4fb0', 'center', 14);
      arcText(g, gm.how, ARC_W / 2, 74, '#9fe8ff', 'center', 8);
      this.drawTable(g, 104);
      if (Math.floor(performance.now() / 500) % 2) arcText(g, gm.cost ? `TAP TO START  ¥${gm.cost}` : 'TAP TO START', ARC_W / 2, 214, '#fff', 'center', 9);
    } else if (this.phase === 'over') {
      g.fillStyle = 'rgba(5,4,12,.72)'; g.fillRect(0, 30, ARC_W, 190);
      const r = this.result;
      arcText(g, r.won ? gm.winText || 'GET!' : 'GAME OVER', ARC_W / 2, 56, r.won ? '#ffe35a' : '#ff4fb0', 'center', 13);
      arcText(g, `${r.score}`, ARC_W / 2, 78, '#fff', 'center', 12);
      if (r.rank) arcText(g, r.rank === 1 ? 'NEW RECORD!' : `RANK ${r.rank}`, ARC_W / 2, 94, '#3ff0ff', 'center', 9);
      this.drawTable(g, 112, r.rank);
      if (this.overT > 0.8 && Math.floor(performance.now() / 500) % 2) arcText(g, 'TAP: もう一回', ARC_W / 2, 214, '#fff', 'center', 9);
    }
  },
  drawTable(g, y, hl) {
    arcText(g, '― RANKING ―', ARC_W / 2, y, '#ffe35a', 'center', 8);
    this.table(this.game.id).forEach(([n, s], i) => {
      const c = hl === i + 1 ? '#3ff0ff' : '#e8e0ff';
      arcText(g, `${i + 1}  ${n}`, 44, y + 14 + i * 12, c, 'left', 9);
      arcText(g, String(s).padStart(6, '0'), ARC_W - 44, y + 14 + i * 12, c, 'right', 9);
    });
  },
};
Save.part('arcade', { save: () => ({ scores: Arcade.scores, plays: Arcade.plays }), load: (d) => { Arcade.scores = (d && d.scores) || {}; Arcade.plays = (d && d.plays) || {}; } });
function arcText(g, s, x, y, color, align = 'left', size = 8) {
  g.font = `${size}px DotGothic16, monospace`;
  g.textAlign = align; g.textBaseline = 'middle';
  g.fillStyle = '#05040a'; g.fillText(s, x + 1, y + 1);
  g.fillStyle = color; g.fillText(s, x, y);
}
/** Circle overlap, for the games. */
const hit = (a, b, r) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r;
