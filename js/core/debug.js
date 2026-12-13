// =============================================================
//  Space editor (collision debug V2)
//   PC: C key / phone: long-press the ? button
//   Shows any mix of layers over the map (walk area, collision, tap and
//   check areas, places to stand, people's walks, doors, foreground and
//   sort lines, an aisle-width heat map, unreachable floor, the feet).
//   Modes: 歩く (play as usual) / 選ぶ (tap a rect, drag to move, drag a
//   corner to resize) / 足す (drag out a new rect).
//   Undo / redo, delete, a reachability check, JSON out and in.
//   Coordinates read out and export in display units (js/content/maps/*.js).
// =============================================================
const DBG_LAYERS = [
  ['walk', '歩行', true], ['blocks', '当たり', true], ['hit', 'タップ', false], ['zone', '調べる', true],
  ['spot', '立ち位置', true], ['npc', '人と経路', true], ['door', 'ドア', true], ['fg', '前景', false],
  ['sort', 'Y線', false], ['heat', '通路幅', false], ['unreach', '到達不能', false], ['feet', '足元', true],
];
const Dbg = {
  on: false, mode: 'select', drag: null, undoS: [], redoS: [], sel: -1,
  layer: null, panel: null, show: Object.fromEntries(DBG_LAYERS.map(([k, , v]) => [k, v])),
  heat: null, ptr: null,

  init() {
    this.layer = document.createElement('div');
    this.layer.id = 'dbgLayer';
    frame.appendChild(this.layer);
    this.panel = document.createElement('div');
    this.panel.id = 'dbgPanel';
    this.panel.innerHTML = `
      <div class="row"><b>SPACE EDITOR</b><span class="info"></span></div>
      <div class="row coords"><span class="xy">—</span><span class="selinfo"></span></div>
      <div class="chips">${DBG_LAYERS.map(([k, label]) => `<button data-l="${k}">${label}</button>`).join('')}</div>
      <div class="row btns">
        <button data-d="play">歩く</button><button data-d="select">選ぶ</button><button data-d="add">足す</button>
        <button data-d="undo">↶</button><button data-d="redo">↷</button><button data-d="del">削除</button>
      </div>
      <div class="row btns">
        <button data-d="check">到達チェック</button><button data-d="copy">JSON出力</button><button data-d="paste">JSON読込</button><button data-d="close">閉じる</button>
      </div>
      <div class="hint"></div>
      <textarea hidden></textarea>
      <div class="row btns apply" hidden><button data-d="apply">この JSON を読み込む</button></div>`;
    frame.appendChild(this.panel);
    this.panel.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.panel.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.l) { this.show[b.dataset.l] = !this.show[b.dataset.l]; if ((b.dataset.l === 'heat' || b.dataset.l === 'unreach') && !this.heat) this.analyse(); this.sync(); return; }
      const d = b.dataset.d;
      if (d === 'play' || d === 'select' || d === 'add') { this.mode = d; this.sync(); }
      if (d === 'undo') this.undo();
      if (d === 'redo') this.redo();
      if (d === 'del') this.del();
      if (d === 'check') this.check();
      if (d === 'copy') this.copy();
      if (d === 'paste') this.pasteBox();
      if (d === 'apply') this.applyJson();
      if (d === 'close') this.toggle(false);
    });
    const L = this.layer;
    L.addEventListener('pointerdown', (e) => this.down(e));
    L.addEventListener('pointermove', (e) => this.move(e));
    L.addEventListener('pointerup', (e) => this.up(e));
    L.addEventListener('pointercancel', () => { this.drag = null; });
    frame.addEventListener('pointermove', (e) => { if (this.on) { this.ptr = this.world(e); this.readout(); } });
    this.sync();
  },

  // ------------------------------------------------------------ pointer
  world(e) {
    const r = frame.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * VPC + camL) / Z, y: ((e.clientY - r.top) * VPC + camT) / Z };
  },
  /** Editable rects: the map's own, not the people's feet. */
  editable(i) { const b = G.map.blocks[i]; return b && !b.npc; },
  pick(p) {
    let best = -1, area = Infinity;
    G.map.blocks.forEach((r, i) => { if (this.editable(i) && inRect(r, p.x, p.y) && r.w * r.h < area) { area = r.w * r.h; best = i; } });
    return best;
  },
  /** Which corner of the selected rect is under p (within a finger's width), or null. */
  corner(p) {
    const r = G.map.blocks[this.sel];
    if (!r || this.sel < 0) return null;
    const tol = 9 / Z / (1 / VPC);
    for (const [cx, cy, k] of [[r.x, r.y, 'tl'], [r.x + r.w, r.y, 'tr'], [r.x, r.y + r.h, 'bl'], [r.x + r.w, r.y + r.h, 'br']]) {
      if (Math.abs(p.x - cx) < tol && Math.abs(p.y - cy) < tol) return k;
    }
    return null;
  },
  down(e) {
    e.preventDefault(); e.stopPropagation();
    try { this.layer.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    const p = this.world(e);
    this.ptr = p;
    if (this.mode === 'add') { this.drag = { op: 'new', id: e.pointerId, x0: p.x, y0: p.y, x1: p.x, y1: p.y }; return; }
    const c = this.corner(p);
    if (c) { this.drag = { op: 'size', c, id: e.pointerId, p0: p, r0: { ...G.map.blocks[this.sel] } }; return; }
    const i = this.pick(p);
    this.sel = i;
    this.drag = i >= 0 ? { op: 'move', id: e.pointerId, p0: p, r0: { ...G.map.blocks[i] } } : null;
    this.sync();
  },
  move(e) {
    const d = this.drag;
    const p = this.world(e);
    this.ptr = p; this.readout();
    if (!d || d.id !== e.pointerId) return;
    const r = G.map.blocks[this.sel];
    const snap = (v) => Math.round(v / S) * S;   // whole display units
    if (d.op === 'new') { d.x1 = p.x; d.y1 = p.y; return; }
    const dx = p.x - d.p0.x, dy = p.y - d.p0.y;
    if (!d.moved && Math.hypot(dx, dy) * Z < 2) return;
    if (!d.moved) { d.moved = true; this.snapshot(); }
    if (d.op === 'move') { r.x = snap(d.r0.x + dx); r.y = snap(d.r0.y + dy); }
    if (d.op === 'size') {
      let x0 = d.r0.x, y0 = d.r0.y, x1 = d.r0.x + d.r0.w, y1 = d.r0.y + d.r0.h;
      if (d.c[1] === 'l') x0 = snap(x0 + dx); else x1 = snap(x1 + dx);
      if (d.c[0] === 't') y0 = snap(y0 + dy); else y1 = snap(y1 + dy);
      r.x = Math.min(x0, x1); r.y = Math.min(y0, y1); r.w = Math.max(S, Math.abs(x1 - x0)); r.h = Math.max(S, Math.abs(y1 - y0));
    }
    this.readout();
  },
  up(e) {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    if (d.op === 'new') {
      const w = Math.abs(d.x1 - d.x0), h = Math.abs(d.y1 - d.y0);
      if (w * Z >= 3 && h * Z >= 3) {
        this.snapshot();
        const snap = (v) => Math.round(v / S) * S;
        const r = { x: snap(Math.min(d.x0, d.x1)), y: snap(Math.min(d.y0, d.y1)), w: snap(w), h: snap(h) };
        G.map.blocks.push(r);
        this.sel = G.map.blocks.length - 1;
        this.changed(`追加 [${this.fmt(r).join(', ')}]`);
      } else { this.sel = this.pick(d); this.sync(); }
      return;
    }
    if (d.moved) this.changed(`${d.op === 'move' ? '移動' : 'サイズ変更'} [${this.fmt(G.map.blocks[this.sel]).join(', ')}]`);
  },

  // ------------------------------------------------------------ edits
  /** source px rect -> display units [x0, y0, x1, y1] */
  fmt(r) { return [r.x / S, r.y / S, (r.x + r.w) / S, (r.y + r.h) / S].map((v) => Math.round(v)); },
  own: () => G.map.blocks.filter((b) => !b.npc).map((b) => ({ ...b })),
  snapshot() { this.undoS.push(this.own()); this.redoS = []; if (this.undoS.length > 80) this.undoS.shift(); },
  restore(list) {
    const m = G.map, npc = m.blocks.filter((b) => b.npc);
    const own = list.map((b) => ({ ...b }));
    if (m.baseBlocks) m.baseBlocks = own;
    m.blocks = own.concat(npc);
    this.sel = -1;
  },
  undo() { const s = this.undoS.pop(); if (!s) return; this.redoS.push(this.own()); this.restore(s); this.changed('元に戻しました'); },
  redo() { const s = this.redoS.pop(); if (!s) return; this.undoS.push(this.own()); this.restore(s); this.changed('やり直しました'); },
  del() {
    if (this.sel < 0 || !this.editable(this.sel)) return;
    this.snapshot();
    const [r] = G.map.blocks.splice(this.sel, 1);
    if (G.map.baseBlocks) { const i = G.map.baseBlocks.indexOf(r); if (i >= 0) G.map.baseBlocks.splice(i, 1); }
    this.sel = -1;
    this.changed(`削除 [${this.fmt(r).join(', ')}]`);
  },
  changed(msg) {
    const m = G.map;
    // the people's feet sit on top of the map's own rects: keep base and live lists in step
    if (m.baseBlocks) m.baseBlocks = m.blocks.filter((b) => !b.npc);
    m.grid = null; m.clearF = null; m.space = null; this.heat = null;
    buildGrid(m);
    if (this.show.heat || this.show.unreach) this.analyse();
    this.sync();
    if (msg) this.hint(msg);
  },
  hint(t) { this.panel.querySelector('.hint').textContent = t; },

  // ------------------------------------------------------------ analysis
  analyse() {
    const m = G.map;
    const rep = spaceReport(m, { blocks: m.blocks.filter((b) => !b.npc) });
    const sp = rep.sp;
    const c = mk(sp.gw, sp.gh), g = c.getContext('2d'), img = g.createImageData(sp.gw, sp.gh);
    const col = (i) => {
      if (sp.reach[i]) {
        const w = sp.width[i];
        return w < 16 ? [255, 40, 70, 150] : w < 24 ? [255, 150, 40, 130] : w < 40 ? [255, 225, 60, 80] : w < 56 ? [150, 240, 150, 60] : null;
      }
      return sp.foot[i] ? [170, 80, 255, 140] : null;
    };
    for (let i = 0; i < sp.gw * sp.gh; i++) {
      const v = col(i);
      if (!v || (v[0] === 170 && !this.show.unreach) || (v[0] !== 170 && !this.show.heat)) continue;
      img.data.set(v, i * 4);
    }
    g.putImageData(img, 0, 0);
    this.heat = { c, sp, rep };
    return rep;
  },
  check() {
    this.show.heat = true; this.show.unreach = true;
    const rep = this.analyse();
    const worst = rep.narrow.slice(0, 3).map((n) => `${n.width}px[${n.rect.join(',')}]`).join(' ');
    this.hint(`狭い通路 ${rep.narrow.length}・行けない床 ${rep.pockets.length}・行けない場所 ${rep.spots.length}${rep.spots.length ? `（${rep.spots.map((s) => s.id).join(', ')}）` : ''}${worst ? ` ／ 最狭 ${worst}` : ''}`);
    this.sync();
  },

  // ------------------------------------------------------------ JSON
  json() {
    const m = G.map, own = m.blocks.filter((b) => !b.npc);
    const objs = {};
    for (const b of own) if (b.obj) (objs[b.obj] = objs[b.obj] || []).push(this.fmt(b));
    return { map: m.id, blocks: own.filter((b) => !b.obj).map((b) => this.fmt(b)), objs };
  },
  async copy() {
    const j = this.json();
    const text = `// ${j.map}: blocks / objs[id].foot (display units)\n${JSON.stringify({ blocks: j.blocks, objs: j.objs })}`;
    const ta = this.panel.querySelector('textarea');
    try {
      await navigator.clipboard.writeText(text);
      ta.hidden = true; this.panel.querySelector('.apply').hidden = true;
      this.hint(`当たり ${j.blocks.length} 個・オブジェクト ${Object.keys(j.objs).length} 個をコピーしました`);
    } catch (err) {
      ta.hidden = false; ta.readOnly = true; ta.value = text; ta.focus(); ta.select();
      this.hint('下のテキストを選択してコピーしてください');
    }
  },
  pasteBox() {
    const ta = this.panel.querySelector('textarea');
    ta.hidden = false; ta.readOnly = false; ta.value = ''; ta.focus();
    this.panel.querySelector('.apply').hidden = false;
    this.hint('JSON出力と同じ形の JSON を貼り付けてください');
  },
  applyJson() {
    const ta = this.panel.querySelector('textarea');
    try {
      const j = JSON.parse(ta.value.replace(/^\s*\/\/.*$/m, ''));
      const r = (a) => ({ x: a[0] * S, y: a[1] * S, w: (a[2] - a[0]) * S, h: (a[3] - a[1]) * S });
      const list = (j.blocks || []).map(r);
      for (const [id, rs] of Object.entries(j.objs || {})) for (const a of rs) list.push({ ...r(a), obj: id });
      this.snapshot();
      this.restore(list);
      ta.hidden = true; this.panel.querySelector('.apply').hidden = true;
      this.changed(`読み込みました（${list.length} 個）`);
    } catch (err) { this.hint(`読み込めません: ${err.message}`); }
  },

  // ------------------------------------------------------------ ui
  toggle(force) {
    this.on = force === undefined ? !this.on : force;
    if (this.on) { G.path = null; G.marker = null; endJoy(); this.undoS = []; this.redoS = []; this.sel = -1; this.heat = null; }
    this.sync();
    toast(this.on ? 'SPACE EDITOR ON' : 'SPACE EDITOR OFF', 1200);
  },
  sync() {
    document.body.classList.toggle('dbg', this.on);
    document.body.classList.toggle('dbgEdit', this.on && this.mode !== 'play');
    for (const b of this.panel.querySelectorAll('[data-l]')) b.classList.toggle('on', !!this.show[b.dataset.l]);
    for (const k of ['play', 'select', 'add']) this.panel.querySelector(`[data-d="${k}"]`).classList.toggle('on', this.mode === k);
    if (!this.panel.querySelector('.hint').textContent || this.lastMode !== this.mode) {
      this.hint({ play: 'いつも通り歩いて確かめられます', select: '矩形をタップで選択・ドラッグで移動・角をドラッグでサイズ変更', add: 'ドラッグで当たり矩形を追加' }[this.mode]);
      this.lastMode = this.mode;
    }
    if (G.map) this.panel.querySelector('.info').textContent = `${G.map.id} ・ ${G.map.blocks.filter((b) => !b.npc).length} rects`;
    this.readout();
  },
  readout() {
    if (!this.panel || !G.map) return;
    const p = this.ptr;
    let t = '—';
    if (p) {
      t = `(${Math.round(p.x / S)}, ${Math.round(p.y / S)})`;
      if (this.heat) { const w = widthAt(this.heat.sp, p.x, p.y); if (w) t += ` 幅 ${w >= 999 ? '∞' : w}px`; }
    }
    this.panel.querySelector('.xy').textContent = t;
    const r = G.map.blocks[this.sel];
    this.panel.querySelector('.selinfo').textContent = r && this.sel >= 0 ? `${r.obj ? `#${r.obj} ` : ''}[${this.fmt(r).join(', ')}]` : '';
  },

  // ------------------------------------------------------------ drawing
  draw() {
    const m = G.map, sh = this.show;
    const sx = (x) => Math.round(x * Z) - camL, sy = (y) => Math.round(y * Z) - camT;
    const box = (r, fill, line) => {
      const x = sx(r.x), y = sy(r.y), w = Math.max(1, Math.round(r.w * Z)), h = Math.max(1, Math.round(r.h * Z));
      if (x > W || y > H || x + w < 0 || y + h < 0) return;
      if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
      ctx.fillStyle = line;
      ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1);
      ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h);
    };
    const dot = (x, y, c, r = 1) => { ctx.fillStyle = c; ctx.fillRect(sx(x) - r, sy(y) - r, r * 2 + 1, r * 2 + 1); };
    const hline = (x0, x1, y, c, dash) => { ctx.fillStyle = c; for (let x = sx(x0); x < sx(x1); x += dash ? 4 : 1) ctx.fillRect(x, sy(y), dash ? 2 : 1, 1); };
    const seg = (a, b, c) => {
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * Z));
      ctx.fillStyle = c;
      for (let i = 0; i <= n; i += 2) ctx.fillRect(sx(a.x + ((b.x - a.x) * i) / n), sy(a.y + ((b.y - a.y) * i) / n), 1, 1);
    };
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    if ((sh.heat || sh.unreach) && this.heat) ctx.drawImage(this.heat.c, -camL, -camT);
    if (sh.walk) for (const r of m.walk) box(r, null, 'rgba(255,255,255,.35)');
    if (sh.hit) for (const it of m.interact) box(it.hit, 'rgba(255,60,220,.12)', 'rgba(255,60,220,.7)');
    if (sh.zone) for (const it of m.interact) for (const z of it.zones || [it.zone]) box(z, 'rgba(60,140,255,.16)', 'rgba(90,170,255,.85)');
    if (sh.door) for (const t of m.triggers) box(t.rect, 'rgba(40,255,110,.3)', 'rgba(60,255,130,.95)');
    if (sh.blocks) {
      m.blocks.forEach((r, i) => {
        if (r.npc) return;
        const s = i === this.sel;
        box(r, s ? 'rgba(255,255,255,.25)' : r.obj ? 'rgba(255,120,40,.22)' : 'rgba(255,40,70,.28)', s ? '#fff' : r.obj ? 'rgba(255,150,60,.95)' : 'rgba(255,60,90,.95)');
        if (s) for (const [cx, cy] of [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]]) { ctx.fillStyle = '#fff'; ctx.fillRect(sx(cx) - 2, sy(cy) - 2, 5, 5); }
      });
    }
    if (sh.fg) for (const pc of m.fgPieces || []) { box({ x: pc.x, y: pc.y, w: pc.ww, h: pc.wh }, null, 'rgba(255,170,40,.8)'); hline(pc.x, pc.x + pc.ww, pc.base, '#ffaa28', true); }
    if (sh.spot) {
      for (const it of m.interact) {
        for (const s of it.spots || [it.spot]) {
          dot(s.x, s.y, '#3cf0ff');
          const f = s.face ?? it.face, d = [[0, 3], [0, -3], [-3, 0], [3, 0]][f] || [0, 0];
          ctx.fillRect(sx(s.x) + d[0], sy(s.y) + d[1], 1, 1);
        }
      }
    }
    if (sh.npc) {
      for (const n of m.cast || []) {
        if (n.route) for (let i = 1; i < n.route.length; i++) seg({ x: n.route[i - 1][0], y: n.route[i - 1][1] }, { x: n.route[i][0], y: n.route[i][1] }, 'rgba(255,225,60,.85)');
        if (n.path) { let a = { x: n.cx, y: n.cy }; for (const p of n.path) { seg(a, p, 'rgba(255,225,60,.85)'); a = p; } }
        dot(n.cx, n.cy, '#ffe13c');
      }
      for (const b of m.blocks) if (b.npc) box(b, 'rgba(255,225,60,.25)', 'rgba(255,225,60,.9)');
      if (G.path) { let a = G.hero; for (const p of G.path) { seg(a, p, '#3cf0ff'); a = p; } }
    }
    if (sh.sort) {
      hline(G.hero.x - 20 * m.hs, G.hero.x + 20 * m.hs, G.hero.y, '#fff');
      for (const n of m.cast || []) hline(n.cx - 12 * m.hs, n.cx + 12 * m.hs, n.cy, '#ffe13c');
      for (const pc of m.fgPieces || []) hline(pc.x, pc.x + pc.ww, pc.base, '#ffaa28', true);
    }
    if (sh.feet) { const [bx, by, bw, bh] = heroBox(m, G.hero.x, G.hero.y); box({ x: bx, y: by, w: bw, h: bh }, 'rgba(255,230,60,.45)', '#ffe63c'); }
    const d = this.drag;
    if (d && d.op === 'new') box({ x: Math.min(d.x0, d.x1), y: Math.min(d.y0, d.y1), w: Math.abs(d.x1 - d.x0), h: Math.abs(d.y1 - d.y0) }, 'rgba(255,255,255,.25)', '#fff');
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
