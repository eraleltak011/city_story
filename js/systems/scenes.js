// =============================================================
//  Close-up scenes: a full screen to look at something (binoculars, the
//  bath, the window). A scene (Content.scene) draws itself on a 240×320
//  canvas, can be dragged (pan) and tapped (things to notice), and has a
//  caption line and buttons. Nothing to win: they are for lingering.
// =============================================================
const SC_W = 240, SC_H = 320;
const Scene = {
  el: null, cv: null, g: null, def: null, st: null, raf: 0, last: 0, resolve: null,
  init() {
    const el = (this.el = document.createElement('div'));
    el.id = 'scene'; el.className = 'ui'; el.hidden = true;
    el.innerHTML = `<canvas width="${SC_W}" height="${SC_H}"></canvas><p class="cap"></p><div class="btns"></div>`;
    document.getElementById('frame').appendChild(el);
    this.cv = el.querySelector('canvas'); this.g = this.cv.getContext('2d');
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    const pos = (e) => { const r = this.cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * SC_W, ((e.clientY - r.top) / r.height) * SC_H]; };
    let down = null;
    this.cv.addEventListener('pointerdown', (e) => { e.stopPropagation(); down = { p: pos(e), last: pos(e), moved: 0 }; this.cv.setPointerCapture(e.pointerId); });
    this.cv.addEventListener('pointermove', (e) => {
      if (!down) return;
      const p = pos(e), dx = p[0] - down.last[0], dy = p[1] - down.last[1];
      down.moved += Math.abs(dx) + Math.abs(dy); down.last = p;
      if (this.def.pan) this.def.pan(this.st, dx, dy);
    });
    this.cv.addEventListener('pointerup', (e) => { if (down && down.moved < 8 && this.def.tap) this.def.tap(this.st, ...pos(e)); down = null; });
    this.cv.addEventListener('pointercancel', () => { down = null; });
  },
  /** Open a scene by id; opt goes to its start(). Resolves the scene's state when closed. */
  open(id, opt = {}) {
    if (!this.el) this.init();
    this.def = SCENES[id];
    this.st = { t: 0, cap: '', opt };
    this.def.start(this.st, opt);
    this.el.hidden = false;
    this.el.className = `ui ${this.def.cls || ''}`;
    this.paintButtons();
    G.mode = 'overlay'; G.overlay = this; G.path = null; G.marker = null; endJoy();
    this.last = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame((t) => this.frame(t));
    return new Promise((res) => { this.resolve = res; });
  },
  paintButtons() {
    const box = this.el.querySelector('.btns');
    box.innerHTML = '';
    for (const b of (this.def.buttons ? this.def.buttons(this.st) : []).concat([{ label: this.def.closeLabel || 'もどる', close: true }])) {
      const el = document.createElement('button');
      el.textContent = b.label;
      if (b.close) el.className = 'close';
      el.addEventListener('click', (e) => { e.stopPropagation(); if (b.close) this.close(); else { b.fn(this.st); this.paintButtons(); } });
      box.appendChild(el);
    }
  },
  caption(text) { this.st.cap = text; this.el.querySelector('.cap').textContent = text; },
  key(c, e) {
    if (this.def.pan) {
      if (c === 'ArrowLeft' || c === 'KeyA') this.def.pan(this.st, 12, 0);
      if (c === 'ArrowRight' || c === 'KeyD') this.def.pan(this.st, -12, 0);
    }
    e.preventDefault();
  },
  close() {
    if (this.el.hidden) return;
    cancelAnimationFrame(this.raf);
    this.el.hidden = true;
    if (this.def.end) this.def.end(this.st);
    if (G.mode === 'overlay') G.mode = 'play';
    G.overlay = null;
    audio.cancel();
    const r = this.resolve; this.resolve = null;
    if (r) r(this.st);
  },
  frame(t) {
    const dt = Math.min(1 / 30, (t - this.last) / 1000);
    this.last = t;
    try {
      this.st.t += dt;
      if (this.def.update) this.def.update(this.st, dt);
      this.g.imageSmoothingEnabled = false;
      this.def.draw(this.g, this.st, SC_W, SC_H);
      if (this.st.cap !== this.el.querySelector('.cap').textContent) this.el.querySelector('.cap').textContent = this.st.cap;
    } catch (e) { reportError(e); this.close(); return; }
    if (!this.el.hidden) this.raf = requestAnimationFrame((n) => this.frame(n));
  },
};
