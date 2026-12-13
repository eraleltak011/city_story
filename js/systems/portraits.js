// =============================================================
//  Dialog portraits and the hero's moods
// =============================================================
// ================================================================ portraits
const NAME_PORTRAIT = { 店主: 'pt_owner', マスター: 'pt_master', ウェイトレス: 'pt_waitress', ミケ: 'pt_cat', ケンジ: 'pt_kenji', おばあちゃん: 'pt_grandma', 大将: 'pt_ramen', リーゼントの人: 'pt_yankee' };
const MOODS = { happy: 'pt_hero_happy', wow: 'pt_hero_wow', calm: 'pt_hero_calm', think: 'pt_hero_think', smug: 'pt_hero_smug', sleepy: 'pt_hero_sleepy', sparkle: 'pt_hero_sparkle', blush: 'pt_hero_blush' };
/** Guess the hero's face from her line (explicit [mood] tags win). */
function heroMood(text) {
  if (/えへ|照れ|はずかし|ドキッ/.test(text)) return 'blush';
  if (/ふあ|眠|うとうと|あくび/.test(text)) return 'sleepy';
  if (/すごい|やった|きらきら|最高|ハイスコア/.test(text)) return 'sparkle';
  if (/ふふん|でしょ|まあね|さすが/.test(text)) return 'smug';
  if (/[！!]/.test(text)) return 'wow';
  if (/♪|おいしい|気持ちいい|うれしい|ぴったり|かわいい|いいねえ|きれい|ありがとう/.test(text)) return 'happy';
  if (/^……|落ち着く|あたたか|しみわたる|すー/.test(text)) return 'calm';
  return 'think';
}
/**
 * The dialog portrait. Painted faces and record sleeves use the close-up
 * pictures (HiRes, fetched when first needed; the small sprite stands in for
 * the moment it takes); an item or a sprite head stays as crisp pixels.
 * box holds an <img> and a <canvas>; returns whether there is a face.
 */
function paintFace(box, name, text, opts, mood) {
  const img = box.querySelector('img'), cv = box.querySelector('canvas'), g = cv.getContext('2d');
  const showImg = (src) => { img.src = src; img.hidden = false; cv.hidden = true; };
  const showCv = () => { img.hidden = true; cv.hidden = false; g.imageSmoothingEnabled = false; g.clearRect(0, 0, 64, 64); };
  const blit = (n) => { const [sx, sy, w, h] = SPR_ATLAS[n]; g.drawImage(sprImg, sx, sy, w, h, 0, 0, 64, 64); };
  const token = (box.dataset.n = (+box.dataset.n || 0) + 1);
  const later = () => { if (+box.dataset.n === token) paintFace(box, name, text, opts, mood); };
  /** A close-up if it is here, else the pixel sprite until it is. */
  const face = (kind, id, small, sprite) => {
    const pic = HiRes.get(kind, id, small, later, box);
    if (pic) { showImg(pic.src); return; }
    showCv();
    if (sprite) sprite();
  };
  box.classList.remove('item');
  if (opts && opts.rec) {
    const spr = jacketSprite(opts.rec);
    if (spr && HiRes.url('rec', spr, true)) face('rec', spr, true, () => drawJacket(g, opts.rec, 0, 0, 64));
    else { showCv(); drawJacket(g, opts.rec, 0, 0, 64); }
    return true;
  }
  if (opts && opts.item) {
    showCv(); box.classList.add('item');
    g.fillStyle = '#f4ead8'; g.fillRect(0, 0, 64, 64);
    const [sx, sy, w, h] = SPR_ATLAS[ITEM_ICON[opts.item]];
    g.drawImage(sprImg, sx, sy, w, h, 0, 0, 64, 64);
    return true;
  }
  if (NAME_PORTRAIT[name]) { face('face', NAME_PORTRAIT[name], false, () => blit(NAME_PORTRAIT[name])); return true; }
  const npc = name && G.map && (G.map.cast || []).find((n) => n.name === name);
  if (npc) {
    // no painted portrait: blow up the head of the walking sprite
    showCv(); box.classList.add('item');
    const [sx, sy, w] = SPR_ATLAS[npc.spr];
    const side = Math.min(w, 30), ox = sx + Math.round((w - side) / 2);
    const grd = g.createLinearGradient(0, 0, 0, 64);
    grd.addColorStop(0, '#3a2a6a'); grd.addColorStop(1, '#1a1030');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    g.drawImage(sprImg, ox, sy, side, side, 2, 4, 60, 60);
    return true;
  }
  if (!name) { const m = MOODS[mood || heroMood(text)]; face('face', m, false, () => blit(m)); return true; }
  return false;
}
