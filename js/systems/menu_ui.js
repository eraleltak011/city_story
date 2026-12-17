// =============================================================
//  The menu (≡ button / O key): settings, volumes, the talk log, and
//  the things that used to crowd the HUD (controls guide, LOAD, the
//  previous song). Everything set here is kept for next time.
// =============================================================
const Menu = {
  el: null, view: 'main',
  init() {
    const el = (this.el = document.createElement('div'));
    el.id = 'menu'; el.className = 'ui'; el.hidden = true;
    frame.appendChild(el);
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      e.stopPropagation();
      const a = b.dataset.a;
      if (b.dataset.k) {
        audio.click();
        Settings.set(b.dataset.k, b.dataset.v);
        this.paint();
        return;
      }
      if (b.dataset.s) {
        audio.click();
        Clock.speed = b.dataset.s; Settings.v.clock = b.dataset.s; Settings.store(); Save.soon();
        this.paint();
        return;
      }
      if (a === 'close') { audio.cancel(); this.close(); return; }
      if (a === 'back') { audio.cancel(); this.view = 'main'; this.paint(); return; }
      if (a === 'log') { audio.click(); this.view = 'log'; this.paint(); return; }
      if (a === 'map') { this.close(); TownMap.open(); return; }
      if (a === 'help') { this.close(); toggleHelp(true); return; }
      if (a === 'load') { this.close(); fileInput.click(); return; }
      if (a === 'prev') { audio.init(); audio.prev(); songToast(); return; }
      if (a === 'time') { this.close(); TimePanel.toggle(true); return; }
    });
    el.addEventListener('input', (e) => {
      const r = e.target.closest('input[data-vol]');
      if (!r) return;
      Settings.set(r.dataset.vol, +r.value / 10);
      r.nextElementSibling.textContent = r.value;
    });
    el.addEventListener('change', (e) => {
      // a sample of the channel you just set, so you can hear the level
      const k = e.target.dataset && e.target.dataset.vol;
      if (k === 'sfx') audio.select();
      if (k === 'voice') { audio.blip(); setTimeout(() => audio.blip(), 70); setTimeout(() => audio.blip(), 140); }
    });
  },
  open() {
    if (!this.el) this.init();
    if (G.mode !== 'play') return;
    audio.init();
    G.mode = 'overlay'; G.overlay = this; G.path = null; G.marker = null; endJoy();
    this.view = 'main';
    this.paint();
    this.el.hidden = false;
    this.el.scrollTop = 0;
  },
  close() {
    if (!this.el || this.el.hidden) return;
    this.el.hidden = true;
    if (G.mode === 'overlay') G.mode = 'play';
    G.overlay = null;
  },
  key(c) {
    if ((c === 'Escape' || c === 'KeyX') && this.view !== 'main') { this.view = 'main'; this.paint(); return true; }
    return false;
  },
  paint() {
    const el = this.el;
    if (this.view === 'log') {
      const lines = TalkLog.lines.map((l) => `<li>${l.name ? `<b>${esc(l.name)}</b>` : ''}<span>${esc(l.text)}</span></li>`).join('');
      el.innerHTML = `<header><b>会話の履歴</b><button data-a="back">もどる</button></header>
        <ol class="log">${lines || '<li class="none">まだ、だれとも話していない。</li>'}</ol>`;
      const log = el.querySelector('.log');
      log.scrollTop = log.scrollHeight;
      return;
    }
    const row = (k) => {
      const d = SETTING_DEFS[k], cur = Settings.get(k);
      return `<div class="row"><span class="k">${d.name}</span><div class="opts">${Object.entries(d.opts).map(([v, n]) => `<button data-k="${k}" data-v="${v}" class="${v === cur ? 'on' : ''}">${n}</button>`).join('')}</div></div>`;
    };
    const vol = (k) => {
      const v = Math.round(Settings.vol[k] * 10);
      return `<label class="vol"><span class="k">${VOLUME_DEFS[k]}</span><input type="range" min="0" max="10" step="1" value="${v}" data-vol="${k}"><output>${v}</output></label>`;
    };
    el.innerHTML = `
      <header><b>メニュー</b><button data-a="close">とじる</button></header>
      <div class="go">
        <button data-a="map">まちの地図</button><button data-a="log">会話の履歴</button>
        <button data-a="help">操作ガイド</button><button data-a="time">時間と天気</button>
        <button data-a="load">音源を読み込む</button><button data-a="prev">◀◀ 前の曲</button>
      </div>
      <h3>移動とカメラ</h3>${row('walk')}${row('stick')}${row('cam')}${row('lead')}
      <h3>会話</h3>${row('text')}${row('reread')}
      <h3>時の流れ</h3><div class="row"><div class="opts">${Object.keys(Clock.SPEEDS).map((s) => `<button data-s="${s}" class="${s === Clock.speed ? 'on' : ''}">${Clock.SPEED_NAMES[s]}</button>`).join('')}</div></div>
      <p class="note">「止める」なら散歩モード。時間は進みません。</p>
      <h3>音量</h3>${Object.keys(VOLUME_DEFS).map(vol).join('')}
      <h3>画面</h3>${row('ui')}
      <p class="note">「すっきり」：ボタンの列をしまい、近くに何かあるときだけ決定ボタンを出します。カセットの ▾ でボタンを出せます。</p>`;
  },
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** What the settings change right away. */
Settings.on((k) => {
  if (k === 'cam' && G.map) { resize(); updateCamera(0, true); }
  if (k === 'ui') applyUiMode();
  if (k in VOLUME_DEFS) audio.applyVolumes();
});
function applyUiMode() {
  document.body.classList.toggle('uimin', Settings.get('ui') === 'min');
  document.body.classList.remove('peek');
  if (G.map) resize();
}
applyUiMode();
