// =============================================================
//  The bag panel (items / records)
// =============================================================
// ================================================================ bag (items panel)
const BAG = { el: null, grid: null, info: null, tab: 'items' };
function initBagUi() {
  const el = document.createElement('div');
  el.id = 'bag'; el.className = 'ui'; el.hidden = true;
  el.innerHTML = '<div class="tabs"><button data-t="items">もちもの</button><button data-t="recs">レコード</button><small></small></div><div class="grid"></div><p class="info"></p><button class="close">とじる</button>';
  document.getElementById('frame').appendChild(el);
  BAG.el = el; BAG.grid = el.querySelector('.grid'); BAG.info = el.querySelector('.info');
  // the asset pack's neon window as the panel frame (skipped where canvases can't be exported, e.g. file://)
  try {
    const [sx, sy, w, h] = SPR_ATLAS.ui_neon, c = mk(w * 2, h * 2), g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(sprImg, sx, sy, w, h, 0, 0, w * 2, h * 2);
    el.style.setProperty('--neon', `url(${c.toDataURL()})`);
    el.classList.add('neon');
  } catch (e) { /* keep the plain window look */ }
  for (const t of el.querySelectorAll('.tabs button')) t.addEventListener('click', (e) => { e.stopPropagation(); audio.click(); BAG.tab = t.dataset.t; paintBag(); });
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  el.querySelector('.close').addEventListener('click', (e) => { e.stopPropagation(); toggleBag(false); });
}
const bagList = () => (BAG.tab === 'recs' ? REC_ORDER : ITEM_ORDER);
const bagHas = (id) => (BAG.tab === 'recs' ? hasRec(id) : hasItem(id));
function selectBag(id) {
  audio.click();
  for (const b of BAG.grid.children) b.classList.toggle('sel', b.dataset.id === id);
  const d = BAG.tab === 'recs' ? RECORDS[id] : ITEMS[id];
  if (BAG.tab === 'recs') {
    BAG.info.textContent = bagHas(id) ? `${d.name} ／ ${ARTISTS[d.artist].name}（${d.year}・${genreName(d.genre)}）― ${d.desc}` : `？？？ ― ${genreName(d.genre)}。まだ出会っていない盤`;
    if (bagHas(id)) {
      const b = document.createElement('button');
      b.className = 'shelfbtn'; b.textContent = '▶ 棚で聴く';
      b.addEventListener('click', (e) => { e.stopPropagation(); toggleBag(false); Crate.shelf().then(() => {}); Crate.i = Math.max(0, Crate.list.indexOf(id)); Crate.paint(); });
      BAG.info.appendChild(b);
    }
    return;
  }
  BAG.info.textContent = bagHas(id) ? `${d.name} ― ${d.desc}` : '？？？ ― まだ見つけていない';
}
function paintBag() {
  const list = bagList();
  BAG.grid.innerHTML = '';
  BAG.grid.classList.toggle('recs', BAG.tab === 'recs');
  for (const id of list) {
    const b = document.createElement('button');
    b.dataset.id = id;
    const c = mk(32, 32), g = c.getContext('2d');
    if (BAG.tab === 'recs') drawJacket(g, id, 0, 0, 32);
    else { const [sx, sy, w, h] = SPR_ATLAS[ITEM_ICON[id]]; g.drawImage(sprImg, sx, sy, w, h, 0, 0, 32, 32); }
    if (!bagHas(id)) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#2a1c52'; g.fillRect(0, 0, 32, 32); }
    b.appendChild(c);
    b.classList.toggle('have', bagHas(id));
    b.addEventListener('click', (e) => { e.stopPropagation(); selectBag(id); });
    BAG.grid.appendChild(b);
  }
  for (const t of BAG.el.querySelectorAll('.tabs button')) t.classList.toggle('on', t.dataset.t === BAG.tab);
  BAG.el.querySelector('.tabs small').textContent = `${list.filter(bagHas).length} / ${list.length}`;
  BAG.info.textContent = BAG.tab === 'recs' ? '街で見つけたレコード。選ぶと説明が出ます' : 'アイテムを選ぶと説明が出ます';
}
function toggleBag(force) {
  const open = force ?? BAG.el.hidden;
  if (open) {
    if (G.mode !== 'play') return;
    paintBag();
    BAG.el.hidden = false;
    G.mode = 'bag'; G.path = null; G.marker = null; endJoy();
    audio.select();
  } else if (!BAG.el.hidden) {
    BAG.el.hidden = true;
    if (G.mode === 'bag') G.mode = 'play';
    audio.cancel();
  }
}
function updateBagBtn() {
  const b = document.querySelector('#hud button[data-a="bag"]');
  if (b) b.dataset.n = bag.size + recs.size;
}
