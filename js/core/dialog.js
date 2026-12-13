// =============================================================
//  Dialog box, choices, toasts
// =============================================================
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
      // a question you have been asked before (a counter, a menu): skip the
      // hello you have already read and go straight to it
      if (this.choices && this.pages.length > 1 && Settings.get('reread') === 'skip' && this.pages.slice(0, -1).every((p) => Seen.has(p))) {
        this.pages = this.pages.slice(-1);
      }
      this.res = res;
      this.name = name || '';
      this.opts = opts || null;
      // the faces this talk will want: fetch them while the box opens
      if (!this.warmed) { this.warmed = true; HiRes.warm('face', Object.values(MOODS)); }
      if (NAME_PORTRAIT[this.name]) HiRes.warm('face', [NAME_PORTRAIT[this.name]]);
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
    // read before, or text set to show at once: no typing out
    const again = Seen.has(this.full) && Settings.get('reread') === 'skip';
    this.el.classList.toggle('reread', again);
    TalkLog.add(this.name, this.full);
    this.t0 = performance.now();
    if (again || Settings.cps() === Infinity) this.finish();
  },
  update(dt) {
    if (!this.typing) return;
    this.acc += dt * Settings.cps();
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
    // a page that came up whole: one quick double tap shouldn't skip past it unread
    if (performance.now() - (this.t0 || 0) < 180) return;
    if (this.shown) { if (fromAction) this.pick(this.sel); return; }
    audio.click();
    Seen.add(this.full);   // read: the player sent it on
    this.nextPage();
  },
  pick(i) {
    const c = this.choices[i];
    Seen.add(this.full);   // answered, so read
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
