// =============================================================
//  Close-up pictures: record sleeves and portraits at the sheets' own
//  resolution (assets/hires/, built by tools/build_hires.mjs).
//  The map keeps its pixel sprites; these are only for the record
//  viewer, the dialog face and other close-ups, and each file is
//  fetched the first time it is wanted.
// =============================================================
const HIRES = {
  // sleeves cut at 366 px (rec/<id>.png) and a 128 px copy (rec/<id>_s.png)
  rec: new Set(['rec_sunset', 'rec_highway', 'rec_pool', 'rec_tower2', 'rec_coast', 'rec_tropical', 'rec_lady', 'rec_rain', 'rec_pier', 'rec_deck',
    'rec_game', 'rec_sento', 'rec_tower', 'rec_ramen', 'rec_bay']),
  // portraits at 256 px (face/<id>.png)
  face: new Set(['pt_hero_happy', 'pt_hero_wow', 'pt_hero_calm', 'pt_hero_think', 'pt_hero_smug', 'pt_hero_sleepy', 'pt_hero_sparkle', 'pt_hero_blush',
    'pt_owner', 'pt_master', 'pt_waitress', 'pt_cat', 'pt_kenji', 'pt_grandma', 'pt_ramen', 'pt_yankee']),
};
const HiRes = {
  imgs: new Map(),
  /** The file for a close-up, or null. small: the 128 px sleeve. */
  url(kind, id, small) {
    if (!id || !HIRES[kind] || !HIRES[kind].has(id)) return null;
    return `assets/hires/${kind}/${id}${small ? '_s' : ''}.png?v=${typeof BUILD !== 'undefined' ? BUILD : 0}`;
  },
  RETRY_MS: 4000,
  /**
   * A loaded picture, or null while it is still on its way (then `ready` runs
   * once it is in). One waiting callback per owner (the element showing it),
   * so repainting while it loads doesn't pile callbacks up. A picture that
   * failed is forgotten, callbacks and all; asked for again after a few
   * seconds, it is fetched afresh (until then the sprite stands in).
   */
  get(kind, id, small, ready, owner) {
    const url = this.url(kind, id, small);
    if (!url || typeof Image === 'undefined') return null;
    let e = this.imgs.get(url);
    if (e && e.bad && this.now() - e.failedAt >= this.RETRY_MS) { this.imgs.delete(url); e = null; }
    if (!e) {
      e = { img: new Image(), ok: false, bad: false, failedAt: 0, wait: new Map() };
      e.img.decoding = 'async';
      e.img.onload = () => { e.ok = true; const w = [...e.wait.values()]; e.wait.clear(); for (const f of w) f(e.img); };
      e.img.onerror = () => { e.bad = true; e.failedAt = this.now(); e.wait.clear(); };
      e.img.src = url;
      this.imgs.set(url, e);
    }
    if (e.ok) return e.img;
    if (ready && !e.bad) e.wait.set(owner || ready, ready);
    return null;
  },
  now: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
  /** Start fetching a few (the next sleeves in the crate, a face about to speak). */
  warm(kind, ids, small) { for (const id of ids) this.get(kind, id, small); },
};
/** The sprite id of a record's sleeve picture, if it has one. */
const jacketSprite = (id) => { const j = RECORDS[id] && RECORDS[id].jacket; return typeof j === 'string' ? j : null; };

/**
 * Show a record sleeve in a box element at its CSS size: the high-resolution
 * picture when there is one (the small sprite stands in until it arrives),
 * otherwise the painted sleeve drawn at the screen's own pixel density.
 */
function showSleeve(box, id, { small = false, dark = false } = {}) {
  const spr = jacketSprite(id), cssW = box.clientWidth || 128;
  let img = box.querySelector('img'), cv = box.querySelector('canvas');
  box.classList.toggle('dark', !!dark);
  box.dataset.rec = id || '';
  const pic = spr && HiRes.get('rec', spr, small, () => { if (box.dataset.rec === id) showSleeve(box, id, { small, dark }); }, box);
  if (pic) {
    if (!img) { img = document.createElement('img'); img.alt = ''; img.draggable = false; box.appendChild(img); }
    img.src = pic.src; img.hidden = false;
    if (cv) cv.hidden = true;
    return;
  }
  if (img) img.hidden = true;
  if (!cv) { cv = document.createElement('canvas'); box.appendChild(cv); }
  cv.hidden = false;
  // painted sleeves are crisp at any size: draw them at device pixels
  const px = Math.max(32, Math.round(cssW * Math.min(3, window.devicePixelRatio || 1)));
  const s = spr ? 64 : px;   // the sprite stand-in stays small and pixelated
  if (cv.width !== s) { cv.width = s; cv.height = s; }
  cv.classList.toggle('px', !!spr);
  const g = cv.getContext('2d');
  g.clearRect(0, 0, s, s);
  if (id) drawJacket(g, id, 0, 0, s);
}
