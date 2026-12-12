// =============================================================
//  Collision debug editor
//   PC: C key / phone: long-press the ? button
//   red = collision rects, green = door triggers, blue = interact zones,
//   yellow = the hero's feet collider.
//   EDIT mode: drag to add a rect, tap a red rect to delete it.
//   "JSONをコピー" copies the map's blocks in data.js units (display px).
// =============================================================
const Dbg = {
  on: false, edit: true, drag: null, undo: [],
  layer: null, panel: null,

  init() {
    this.layer = document.createElement('div');
    this.layer.id = 'dbgLayer';
    frame.appendChild(this.layer);
    this.panel = document.createElement('div');
    this.panel.id = 'dbgPanel';
    this.panel.innerHTML = `
      <div class="row"><b>COLLISION DEBUG</b><span class="info"></span></div>
      <div class="legend"><i class="r"></i>当たり <i class="g"></i>ドア <i class="b"></i>調べる <i class="y"></i>足元</div>
      <div class="row btns">
        <button data-d="mode">編集中</button>
        <button data-d="undo">元に戻す</button>
        <button data-d="copy">JSONをコピー</button>
        <button data-d="close">閉じる</button>
      </div>
      <div class="hint"></div>
      <textarea readonly hidden></textarea>`;
    frame.appendChild(this.panel);
    this.panel.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.panel.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset.d;
      if (d === 'mode') { this.edit = !this.edit; this.sync(); }
      if (d === 'undo') this.doUndo();
      if (d === 'copy') this.copy();
      if (d === 'close') this.toggle(false);
    });
    const L = this.layer;
    L.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      try { L.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      const p = this.world(e);
      this.drag = { x0: p.x, y0: p.y, x1: p.x, y1: p.y, id: e.pointerId };
    });
    L.addEventListener('pointermove', (e) => {
      if (!this.drag || this.drag.id !== e.pointerId) return;
      const p = this.world(e);
      this.drag.x1 = p.x; this.drag.y1 = p.y;
    });
    const end = (e) => {
      const d = this.drag;
      if (!d || d.id !== e.pointerId) return;
      this.drag = null;
      const m = G.map;
      const minPx = 3 / Z;                              // 3 virtual px
      const w = Math.abs(d.x1 - d.x0), h = Math.abs(d.y1 - d.y0);
      if (w >= minPx && h >= minPx) {
        const r = { x: Math.min(d.x0, d.x1), y: Math.min(d.y0, d.y1), w, h };
        m.blocks.push(r);
        this.undo.push({ op: 'add', r });
        this.changed(`追加 (${this.fmt(r).join(', ')})`);
        return;
      }
      // a tap: delete the smallest rect under it
      let best = -1, area = Infinity;
      m.blocks.forEach((r, i) => { if (inRect(r, d.x0, d.y0) && r.w * r.h < area) { area = r.w * r.h; best = i; } });
      if (best >= 0) {
        const [r] = m.blocks.splice(best, 1);
        this.undo.push({ op: 'del', r, i: best });
        this.changed(`削除 (${this.fmt(r).join(', ')})`);
      }
    };
    L.addEventListener('pointerup', end);
    L.addEventListener('pointercancel', () => { this.drag = null; });
    this.sync();
  },

  world(e) {
    const r = frame.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * VPC + camL) / Z, y: ((e.clientY - r.top) * VPC + camT) / Z };
  },
  /** source px rect -> data.js display units [x0, y0, x1, y1] */
  fmt(r) { return [r.x / S, r.y / S, (r.x + r.w) / S, (r.y + r.h) / S].map((v) => Math.round(v)); },

  toggle(force) {
    this.on = force === undefined ? !this.on : force;
    if (this.on) { G.path = null; G.marker = null; endJoy(); }
    this.sync();
    toast(this.on ? 'COLLISION DEBUG ON' : 'COLLISION DEBUG OFF', 1200);
  },
  sync() {
    document.body.classList.toggle('dbg', this.on);
    document.body.classList.toggle('dbgEdit', this.on && this.edit);
    this.panel.querySelector('[data-d="mode"]').textContent = this.edit ? '編集中（タップで移動に）' : '移動中（タップで編集に）';
    this.panel.querySelector('.hint').textContent = this.edit
      ? 'ドラッグで当たり矩形を追加 / 赤い矩形をタップで削除'
      : 'いつも通り歩いて確認できます';
    if (G.map) this.panel.querySelector('.info').textContent = `${G.map.id} ・ ${G.map.blocks.length} rects`;
  },
  changed(msg) {
    const m = G.map;
    m.grid = null; buildGrid(m);
    this.sync();
    if (msg) this.panel.querySelector('.hint').textContent = msg;
  },
  doUndo() {
    const u = this.undo.pop();
    if (!u) return;
    const m = G.map;
    if (u.op === 'add') { const i = m.blocks.indexOf(u.r); if (i >= 0) m.blocks.splice(i, 1); }
    else m.blocks.splice(u.i, 0, u.r);
    this.changed('元に戻しました');
  },
  async copy() {
    const m = G.map;
    const text = `// ${m.id}.blocks (data.js display units)\n  blocks: [\n${m.blocks.map((r) => `    [${this.fmt(r).join(', ')}],`).join('\n')}\n  ].map(R),\n`;
    const ta = this.panel.querySelector('textarea');
    try {
      await navigator.clipboard.writeText(text);
      ta.hidden = true;
      this.panel.querySelector('.hint').textContent = `${m.blocks.length} 個の矩形をコピーしました（data.js の ${m.id}.blocks に貼り付け）`;
    } catch (err) {
      // no clipboard (file:// etc.): show it selectable instead
      ta.hidden = false; ta.value = text; ta.focus(); ta.select();
      this.panel.querySelector('.hint').textContent = '下のテキストを選択してコピーしてください';
    }
  },

  draw() {
    const m = G.map;
    const box = (r, fill, line) => {
      const x = Math.round(r.x * Z) - camL, y = Math.round(r.y * Z) - camT;
      const w = Math.max(1, Math.round(r.w * Z)), h = Math.max(1, Math.round(r.h * Z));
      if (x > W || y > H || x + w < 0 || y + h < 0) return;
      ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = line;
      ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1);
      ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h);
    };
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    for (const r of m.walk) box(r, 'rgba(255,255,255,0)', 'rgba(255,255,255,.25)');
    for (const it of m.interact) box(it.zone, 'rgba(60,140,255,.22)', 'rgba(90,170,255,.85)');
    for (const t of m.triggers) box(t.rect, 'rgba(40,255,110,.3)', 'rgba(60,255,130,.95)');
    for (const r of m.blocks) box(r, 'rgba(255,40,70,.3)', 'rgba(255,60,90,.95)');
    const [bx, by, bw, bh] = heroBox(m, G.hero.x, G.hero.y);
    box({ x: bx, y: by, w: bw, h: bh }, 'rgba(255,230,60,.45)', '#ffe63c');
    if (this.drag) {
      const d = this.drag;
      box({ x: Math.min(d.x0, d.x1), y: Math.min(d.y0, d.y1), w: Math.abs(d.x1 - d.x0), h: Math.abs(d.y1 - d.y0) }, 'rgba(255,255,255,.25)', '#fff');
    }
  },
};
Dbg.init();
window.Dbg = Dbg;

// long-press the ? button (phones) toggles the editor
(() => {
  const b = document.querySelector('#hud button.help');
  let t = null;
  b.addEventListener('pointerdown', () => { t = setTimeout(() => { t = null; b.dataset.long = '1'; Dbg.toggle(); if (navigator.vibrate) navigator.vibrate(30); }, 650); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { if (t) { clearTimeout(t); t = null; } });
})();
