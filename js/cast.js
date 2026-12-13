// =============================================================
//  CAST — townsfolk, shop staff and cats, hero action poses,
//  dialog portraits, emote bubbles, items and the street cars.
//  Sprites come from assets/sprites_v2.png (tools/build_sprites.html),
//  one art pixel = one virtual pixel, anchors at the feet.
// =============================================================

let sprImg = null;
const SPR_CACHE = new Map();
/** One atlas sprite as its own canvas (optionally mirrored). */
function sprCanvas(name, flip) {
  const key = name + (flip ? '|f' : '');
  if (SPR_CACHE.has(key)) return SPR_CACHE.get(key);
  const [sx, sy, w, h] = SPR_ATLAS[name];
  const c = mk(w, h), g = c.getContext('2d');
  if (flip) { g.translate(w, 0); g.scale(-1, 1); }
  g.drawImage(sprImg, sx, sy, w, h, 0, 0, w, h);
  SPR_CACHE.set(key, c);
  return c;
}
/** Draw a sprite with its anchor (feet) at virtual px (x, y). */
function drawSprAt(name, x, y, flip, rows) {
  const [, , w, h, ax, ay] = SPR_ATLAS[name];
  const c = sprCanvas(name, flip);
  const dx = flip ? x - (w - ax) : x - ax, dy = y - ay;
  const rh = rows == null ? h : Math.max(0, Math.min(h, rows));
  if (rh > 0) ctx.drawImage(c, 0, 0, w, rh, dx, dy, w, rh);
}
/** Pixel contact shadow, same style as the hero's. */
function pixelShadow(x, y, wdt) {
  ctx.fillStyle = 'rgba(20,10,6,.42)';
  ctx.fillRect(x - wdt / 2, y - 1, wdt, 1);
  ctx.fillRect(x - wdt / 2 - 1, y, wdt + 2, 1);
  ctx.fillRect(x - wdt / 2 + 1, y + 1, wdt - 2, 1);
}

// ================================================================ items
const ITEMS = {
  phones: { name: 'いつものヘッドホン', desc: 'これがないと、夜の街は少しだけ広すぎる。' },
  keys: { name: '部屋のカギ', desc: 'キーホルダーは、昔もらったラジオ局のノベルティ。' },
  album: { name: 'サンセットのLP', desc: 'ジャケットに描かれた夕焼けの海。見覚えのない1枚。' },
  vinyl: { name: '新入荷の7インチ', desc: '店主イチオシ。B面のほうがいい曲らしい。' },
  walkman: { name: 'ジャンクのウォークマン', desc: '100円。たたくと、ちゃんと動く。' },
  ticket: { name: 'ライブのチケット', desc: '「湾岸ホール 深夜公演」。会社員の人にもらった。' },
  photo: { name: '夜の街の写真', desc: 'マユが撮ったインスタント写真。ネオンがにじんでいる。' },
  umbrella: { name: 'ビニール傘', desc: 'おじいさんにもらった。雨の日に、ひらいてみよう。' },
  treats: { name: 'ねこのおやつ', desc: 'ダイナーのウェイトレスにもらった。ねこにあげられる。' },
  creamsoda: { name: 'クリームソーダ', desc: 'しゅわしゅわの緑に、まあるいアイス。' },
  shake: { name: 'ミルクシェイク', desc: 'いちごの甘い香り。ストローが重たい。' },
  burger: { name: 'バーガーセット', desc: 'バンズは毎朝焼いているらしい。' },
  icedcoffee: { name: 'アイスコーヒー', desc: 'マスターの水出し。氷がからんと鳴る。' },
  cassette: { name: 'デモテープ', desc: 'リスナーから局に届いた1本。ダビングしてもらった。' },
  pass: { name: 'ゲストパス', desc: 'CITY FM 80.5 の入館証。これで迷子あつかいされない。' },
  mic: { name: 'ノベルティのマイク', desc: '局のノベルティ。手のひらサイズ。' },
  hotcake: { name: 'ホットケーキ', desc: 'マスターの厚焼き。バターがじゅわっととけていく。' },
  napolitan: { name: 'ナポリタン', desc: '喫茶店の鉄板ナポリタン。ケチャップの甘い香り。' },
  cornsoup: { name: 'コーンスープ缶', desc: '最後の1粒が、どうしても出てこない。' },
  radio: { name: 'ポケットラジオ', desc: '売店で買った。CITY FM 80.5 にぴったり合わせてある。' },
  tote: { name: 'トートバッグ', desc: 'コンビニのくじで当たった。夕焼けのイラストつき。' },
  coin: { name: 'ゲームセンターのメダル', desc: '両替機から出てきた1枚。ポケットの中でちゃりんと鳴る。' },
  duck: { name: 'アヒルのぬいぐるみ', desc: 'クレーンゲームの景品。3回目でつかめた。' },
  capsule: { name: 'ガチャのカプセル', desc: '中身は小さなカセットテープのキーホルダー。' },
  coffeemilk: { name: 'コーヒー牛乳', desc: '湯上がりの1本。腰に手をあてて飲むのが作法。' },
  basin: { name: '黄色い洗面器', desc: '番台のおばあちゃんが「持っていき」とくれた。カコーンといい音がする。' },
  lockerkey: { name: 'ロッカーのカギ', desc: '銭湯の古いロッカーキー。「もう使ってないから記念に」とのこと。' },
  ramen: { name: '夜鳴きラーメン', desc: '深夜のしょうゆラーメン。おなかの中で、まだあたたかい。' },
  walkie: { name: 'トランシーバー', desc: '無線の人にもらった。ザザッ……ときどき、知らない誰かの声がする。' },
  startape: { name: 'ケンジのミックステープ', desc: 'ラベルに星のマーク。「夜の散歩用 ― B面がおすすめ」' },
};
const ITEM_ORDER = ['phones', 'keys', 'album', 'vinyl', 'walkman', 'ticket', 'photo', 'umbrella', 'treats', 'creamsoda', 'shake', 'burger', 'icedcoffee', 'hotcake', 'napolitan', 'cassette', 'pass', 'mic', 'radio', 'walkie', 'startape', 'cornsoup', 'tote', 'coin', 'duck', 'capsule', 'coffeemilk', 'basin', 'lockerkey', 'ramen'];
const ITEM_ICON = { hotcake: 'it_hotcake', napolitan: 'it_napolitan', cornsoup: 'it_cornsoup', radio: 'it_radio', tote: 'it_tote', coin: 'it_coin', duck: 'it_duck', capsule: 'it_capsule', coffeemilk: 'it_coffeemilk', basin: 'it_basin', lockerkey: 'it_lockerkey', ramen: 'it_ramen', walkie: 'it_walkie', startape: 'it_startape', phones: 'it_phones', keys: 'it_keys', album: 'it_album', vinyl: 'it_vinyl', walkman: 'it_walkman', ticket: 'it_ticket', photo: 'it_photo', umbrella: 'it_umbrella', treats: 'it_treats', creamsoda: 'it_creamsoda', shake: 'it_shake', burger: 'it_burger', icedcoffee: 'it_icedcoffee', cassette: 'it_cassette', pass: 'it_pass', mic: 'it_mic' };
const bag = new Set();
try { for (const id of JSON.parse(localStorage.getItem('cityfm.items') || '[]')) if (ITEMS[id]) bag.add(id); } catch (e) { /* private mode */ }
const hasItem = (id) => bag.has(id);
function saveBag() { try { localStorage.setItem('cityfm.items', JSON.stringify([...bag])); } catch (e) { /* private mode */ } }
/** Quietly add an item (no popup). */
function giveItem(id) { if (bag.has(id)) return false; bag.add(id); saveBag(); updateBagBtn(); return true; }
/** Item get: jump for joy, sparkle, then a dialog with the item icon as the portrait. */
async function getItem(id) {
  if (!giveItem(id)) return false;
  const it = ITEMS[id];
  audio.arp([72, 79, 84, 88], 0.07);
  sparkleBurst(G.hero.x, G.hero.y - 30 * G.map.hs);
  G.pose = { spr: 'hp_jump', t: 0 };
  await say([`${it.name} を手に入れた！`, it.desc], null, '', { item: id });
  if (G.pose && G.pose.spr === 'hp_jump') G.pose = null;
  return true;
}
// ---- record collection: sleeves picked up around town (separate tab of the bag)
const RECORDS = {
  rec_sunset: { name: 'SUNSET DRIVE', desc: '夕焼けの海岸線。A面1曲目から、もう窓を開けたくなる。' },
  rec_highway: { name: 'MIDNIGHT HIGHWAY', desc: '湾岸線のオレンジの街灯が、ジャケットいっぱいに流れていく。' },
  rec_pool: { name: 'POOLSIDE', desc: 'プールサイドのデッキチェア。夏の終わりの音がする。' },
  rec_tower2: { name: 'CITY LIGHTS', desc: '夜のタワーと高層ビル。ベースラインがやたらと太い。' },
  rec_coast: { name: 'COASTLINE', desc: '白い灯台と、青すぎる空。帯に「ドライブのおともに」。' },
  rec_tropical: { name: 'TROPICAL NIGHT', desc: 'ヤシの木のシルエット。B面はほとんどインスト。' },
  rec_lady: { name: 'NEON LADY', desc: 'ネオン街に立つ女の人。歌声がガラスみたいに澄んでいる。' },
  rec_rain: { name: 'RAINY CITY', desc: '雨ににじむ信号。今夜みたいな夜のための1枚。' },
  rec_pier: { name: 'PIER 80', desc: '桟橋と、遠くのコンテナ船。サックスがずっと鳴っている。' },
  rec_deck: { name: 'CASSETTE DECK', desc: 'ジャケットがそのままカセットデッキ。……レコードなのに。' },
  rec_game: { name: 'HIGH SCORE NIGHTS', desc: 'ゲームセンターのハイスコア記念。ピコピコ音のシティポップ。' },
  rec_sento: { name: 'YUKEMURI CITY', desc: '番台のおばあちゃんの、若い頃の愛聴盤らしい。' },
  rec_tower: { name: 'ANTENNA LOVE', desc: 'CITY FMの屋上で見つけた、局の古いノベルティ盤。' },
  rec_ramen: { name: 'MIDNIGHT NOODLE', desc: '大将いわく「うちの店のテーマ曲」。湯気の向こうのファンク。' },
  rec_bay: { name: 'BAYSIDE PIER', desc: '双眼鏡でのぞいた、湾岸の夜景そのままのジャケット。' },
};
const REC_ORDER = Object.keys(RECORDS);
const recs = new Set();
try { for (const id of JSON.parse(localStorage.getItem('cityfm.recs') || '[]')) if (RECORDS[id]) recs.add(id); } catch (e) { /* private mode */ }
const hasRec = (id) => recs.has(id);
/** A new sleeve for the collection, shown like an item. */
async function getRecord(id) {
  if (!id || recs.has(id)) return false;
  recs.add(id);
  try { localStorage.setItem('cityfm.recs', JSON.stringify([...recs])); } catch (e) { /* private mode */ }
  updateBagBtn();
  audio.arp([67, 71, 74, 79, 83], 0.08);
  sparkleBurst(G.hero.x, G.hero.y - 30 * G.map.hs);
  await say([`レコード「${RECORDS[id].name}」をコレクションに加えた！`, RECORDS[id].desc], null, '', { rec: id });
  return true;
}
/** The next sleeve from the record shop bins that isn't in the collection yet. */
const nextBinRecord = () => REC_ORDER.slice(0, 10).find((id) => !recs.has(id));

/** Crouched, stroking: two frames from asset pack v5 (no cat drawn in them). */
const PET = ['hp_pet0', 'hp_pet1'];

/** Run an async conversation while the hero holds a pose. */
async function withPose(pose, fn) {
  G.pose = pose;
  try { return await fn(); } finally { if (G.pose === pose) G.pose = null; }
}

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
/** Paint the dialog portrait: a painted face, the NPC's sprite head, an item, or nothing. */
function paintFace(cv, name, text, opts, mood) {
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, 64, 64);
  const blit = (n) => { const [sx, sy, w, h] = SPR_ATLAS[n]; g.drawImage(sprImg, sx, sy, w, h, 0, 0, 64, 64); };
  if (opts && (opts.item || opts.rec)) {
    g.fillStyle = '#f4ead8'; g.fillRect(0, 0, 64, 64);
    const [sx, sy, w, h] = SPR_ATLAS[opts.rec || ITEM_ICON[opts.item]];
    g.drawImage(sprImg, sx, sy, w, h, 0, 0, 64, 64);
    return true;
  }
  if (NAME_PORTRAIT[name]) { blit(NAME_PORTRAIT[name]); return true; }
  const npc = name && G.map && (G.map.cast || []).find((n) => n.name === name);
  if (npc) {
    // no painted portrait: blow up the head of the walking sprite
    const [sx, sy, w] = SPR_ATLAS[npc.spr];
    const side = Math.min(w, 30), ox = sx + Math.round((w - side) / 2);
    const grd = g.createLinearGradient(0, 0, 0, 64);
    grd.addColorStop(0, '#3a2a6a'); grd.addColorStop(1, '#1a1030');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    g.drawImage(sprImg, ox, sy, side, side, 2, 4, 60, 60);
    return true;
  }
  if (!name) { blit(MOODS[mood || heroMood(text)]); return true; }
  return false;
}

// ================================================================ NPCs
const skyKey = () => G.sky[0];   // r / c / d
/** Which characters are around on this map, for the current weather / time. */
function castFor(m) { return (m.npcs || []).filter((n) => (n.sky || 'rcd').includes(skyKey())); }

/**
 * Put the map's cast in place: their feet become small blocks, the ones you
 * can talk to become interactables, and the path grid is rebuilt.
 */
function refreshCast(m) {
  if (!m.baseBlocks) { m.baseBlocks = m.blocks; m.baseInteract = m.interact; }
  const hs = m.heroH / 52;
  m.cast = castFor(m);
  const blocks = [], its = [];
  for (const n of m.cast) {
    const [, , w, h] = SPR_ATLAS[n.spr];
    n.cx = n.x; n.cy = n.y; n.ph = n.ph ?? Math.random() * 6; n.dir = n.dir || 1; n.pause = 0; n.emote = null; n.emoteT = rnd(3, 9);
    n.w = w; n.h = h;
    const cat = n.spr.startsWith('cat');
    // only the feet block, and cats never do: narrow sidewalks stay passable
    const bw = 9 * hs, bh = 3 * hs;
    if (!cat && !n.wander && !n.route && !n.clip) blocks.push({ x: n.x - bw / 2, y: n.y - 2 * hs, w: bw, h: bh, npc: n });
    if (n.talk === false) continue;
    const it = { id: 'npc', npc: n, icon: '…', face: 1 };
    n.it = it;
    placeNpcIt(m, n, hs, blocks);
    its.push(it);
  }
  m.blocks = m.baseBlocks.concat(blocks);
  m.interact = m.baseInteract.concat(its);
  m.grid = null;
  buildGrid(m);
}
/** Interaction rects for one NPC: hit = the sprite, spot = a free place next to it. */
function placeNpcIt(m, n, hs, extraBlocks) {
  const it = n.it;
  it.hit = { x: n.cx - (n.w / 2) * hs, y: n.cy - n.h * hs, w: n.w * hs, h: (n.h + 4) * hs };
  it.zone = { x: n.cx - 36 * hs, y: n.cy - 24 * hs, w: 72 * hs, h: 54 * hs };
  // someone behind a counter is talked to from a fixed spot across it
  if (n.talkAt) {
    const [tx, ty, face] = n.talkAt;
    it.spot = { x: tx, y: ty }; it.face = face;
    it.zone = { x: tx - 40 * hs, y: ty - 16 * hs, w: 80 * hs, h: 30 * hs };
    return;
  }
  if (!extraBlocks) { it.spot = { x: n.cx, y: n.cy + 22 * hs }; return; }
  const tmp = { ...m, blocks: m.baseBlocks.concat(extraBlocks) };
  const cands = [[0, 22, 1], [-26, 3, 3], [26, 3, 2], [0, -14, 0]];
  for (const [dx, dy, face] of cands) {
    const sx = n.cx + dx * hs, sy = n.cy + dy * hs;
    if (!collides(tmp, sx, sy)) { it.spot = { x: sx, y: sy }; it.face = face; return; }
  }
  it.spot = { x: n.cx, y: n.cy + 22 * hs };
}

function updateCast(dt) {
  const m = G.map, hs = m.hs;
  if (!m.cast) return;
  for (const n of m.cast) {
    // ambient emotes
    if (n.emote) { n.emote.t += dt; if (n.emote.t > n.emote.life) n.emote = null; }
    n.emoteT -= dt;
    if (n.emoteT <= 0 && !n.emote && n.spr !== 'cat_sleep') {
      n.emoteT = rnd(8, 16);
      const cat = n.spr.startsWith('cat');
      const pick = audio.playing && !cat && Math.random() < 0.6 ? 'em_note' : cat ? (Math.random() < 0.5 ? 'em_heart' : 'em_dots') : ['em_dots', 'em_q', 'em_excl', 'em_spark'][(Math.random() * 4) | 0];
      n.emote = { s: pick, t: 0, life: 1.8 };
    }
    // Kenji walks his beat with a 4-way walk cycle and turns to you when you come close
    if (n.route) {
      const near = Math.hypot(G.hero.x - n.cx, G.hero.y - n.cy) < 56 * hs || G.near === n.it || G.pendingAct === n.it || G.mode === 'dialog';
      n.moving = false;
      if (n.ri == null) { n.ri = 1; n.rd = 1; }
      if (near) {
        const dx = G.hero.x - n.cx, dy = G.hero.y - n.cy;
        n.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd';
      } else if (n.pause > 0) n.pause -= dt;
      else {
        const [tx, ty] = n.route[n.ri], dx = tx - n.cx, dy = ty - n.cy, d = Math.hypot(dx, dy), st = 22 * hs * dt;
        if (d <= st) {
          n.cx = tx; n.cy = ty; n.pause = rnd(1.5, 4);
          if (n.ri + n.rd >= n.route.length || n.ri + n.rd < 0) n.rd = -n.rd;
          n.ri += n.rd;
        } else {
          n.cx += (dx / d) * st; n.cy += (dy / d) * st; n.moving = true;
          n.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd';
        }
      }
      n.spr = `${n.walk || 'kj'}_${n.face || 'd'}${n.moving ? Math.floor(G.t * 7) % 4 : 0}`;
      if (n.it) placeNpcIt(m, n, hs);
    }
    // the stray tabby strolls along the shop fronts and stops for you
    if (n.wander) {
      const near = Math.hypot(G.hero.x - n.cx, G.hero.y - n.cy) < 60 * hs || G.near === n.it || G.pendingAct === n.it || (G.pose && G.pose.npc === n);
      n.moving = false;
      if (n.pause > 0) n.pause -= dt;
      else if (!near) {
        n.cx += n.dir * 16 * hs * dt;
        n.moving = true;
        if (n.cx < n.wander[0]) { n.cx = n.wander[0]; n.dir = 1; n.pause = rnd(1.5, 3.5); }
        if (n.cx > n.wander[1]) { n.cx = n.wander[1]; n.dir = -1; n.pause = rnd(1.5, 3.5); }
        if (Math.random() < dt * 0.1) n.pause = rnd(2, 5);
      }
      if (n.it) placeNpcIt(m, n, hs);
    }
  }
}

/** One cast member, y-sorted with the hero and the foreground. */
function drawNpc(n) {
  const fx = wsx(n.cx), fy = wsy(n.cy);
  const cat = n.spr.startsWith('cat');
  const flip = n.wander ? n.dir < 0 : !!n.flip;
  if (!n.clip) pixelShadow(fx, fy, cat ? Math.min(n.w - 6, 16) : Math.min(n.w - 8, 14));
  let rows = null;
  if (n.clip) rows = wsy(n.clip) - (fy - SPR_ATLAS[n.spr][5]);
  if (n.route) drawSprAt(n.spr, fx, fy, false, rows);
  else if (n.moving) {
    drawSprAt(n.spr, fx, fy - ((G.t * 7) % 2 < 1 ? 1 : 0), flip, rows);
  } else if (!cat || n.spr === 'cat_sleep') {
    // breathing: the upper body rises by one pixel now and then
    const up = Math.sin(G.t * (cat ? 1.6 : 2.2) + n.ph) > 0.55;
    if (!up) drawSprAt(n.spr, fx, fy, flip, rows);
    else {
      const [, , , h, , ay] = SPR_ATLAS[n.spr];
      const legs = cat ? 6 : 12;
      const cut = rows == null ? h - legs : Math.min(rows, h - legs);
      drawSprAt(n.spr, fx, fy - 1, flip, cut);
      // legs stay planted
      const c = sprCanvas(n.spr, flip), [, , w, , ax] = SPR_ATLAS[n.spr];
      const dx = flip ? fx - (w - ax) : fx - ax;
      const lr = rows == null ? legs : Math.max(0, rows - (h - legs));
      if (lr > 0) ctx.drawImage(c, 0, h - legs, w, lr, dx, fy - ay + h - legs, w, lr);
    }
  } else drawSprAt(n.spr, fx, fy, flip, rows);
}
/** Emote bubbles over heads (drawn after the lighting so they stay readable). */
function drawCastEmotes() {
  const m = G.map;
  if (!m.cast) return;
  for (const n of m.cast) {
    let s = null, pop = 0;
    const petting = G.pose && G.pose.npc === n; // no idle bubbles mid-conversation
    if (n.spr === 'cat_sleep') s = 'em_zzz';
    if (G.mode === 'play' && G.near && G.near.npc === n) s = 'em_dots';
    else if (n.emote && !petting) { s = n.emote.s; pop = n.emote.t < 0.12 ? Math.round((1 - n.emote.t / 0.12) * 3) : 0; }
    if (!s) continue;
    const top = wsy(n.cy) - (n.clip ? SPR_ATLAS[n.spr][5] : n.h);
    const hop = Math.round(Math.abs(Math.sin(G.t * (s === 'em_zzz' ? 2 : 6) + n.ph)) * 2);
    const [, , w, h] = SPR_ATLAS[s];
    ctx.globalAlpha = n.emote && n.emote.t > n.emote.life - 0.25 ? (n.emote.life - n.emote.t) / 0.25 : 1;
    ctx.drawImage(sprCanvas(s), wsx(n.cx) - (w >> 1) + (n.spr === 'cat_sleep' ? 8 : 0), top - h - 2 - hop + pop);
    ctx.globalAlpha = 1;
  }
}
const npcBox = (n) => { const hs = G.map.hs; return [n.cx - (n.w / 2) * hs, n.cy - n.h * hs, n.cx + (n.w / 2) * hs, n.cy + 2 * hs]; };

// ================================================================ hero poses
/** The pose the hero is in right now, if any. */
function heroPose() {
  if (G.pose) return G.pose;
  const m = G.map, h = G.hero;
  if (m.outdoor && G.sky === 'rain' && hasItem('umbrella') && !h.moving && !h.sit && (G.idleT || 0) > 1.2) return { spr: 'hp_umbrella' };
  return null;
}
function drawPose(p) {
  const h = G.hero;
  // a stroking hand and the like: a pose can cycle through frames
  if (p.frames) p.spr = p.frames[Math.floor(G.t * 2.4) % p.frames.length];
  const x = p.x ?? h.x, y = p.y ?? h.y;
  const fx = wsx(x), fy = wsy(y);
  pixelShadow(fx, fy, 12);
  let lift = 0;
  if (p.spr === 'hp_jump') { p.t = (p.t || 0); lift = Math.round(Math.max(0, Math.sin(Math.min(1, p.t / 0.5) * Math.PI)) * 6); }
  drawSprAt(p.spr, fx, fy - lift, !!p.flip);
}

// ================================================================ particles: dust, sparkles
function dustPuff(x, y) { G.dust.push({ x, y, t: 0 }); }
function sparkleBurst(x, y) {
  const hs = G.map.hs;
  for (let i = 0; i < 7; i++) G.twinkles.push({ x: x + rnd(-22, 22) * hs, y: y + rnd(-26, 10) * hs, t: -i * 0.06, life: rnd(0.5, 0.9), s: `fx_spark${(Math.random() * 3) | 0}` });
}
function updateParticles(dt) {
  for (const d of G.dust) d.t += dt;
  G.dust = G.dust.filter((d) => d.t < 0.36);
  for (const s of G.twinkles) s.t += dt;
  G.twinkles = G.twinkles.filter((s) => s.t < s.life);
  if (G.pose && G.pose.spr === 'hp_jump') G.pose.t = (G.pose.t || 0) + dt;
}
function drawDust() {
  for (const d of G.dust) {
    const f = Math.min(2, Math.floor((d.t / 0.36) * 3));
    const s = `fx_dust${f}`, [, , w, h] = SPR_ATLAS[s];
    ctx.globalAlpha = 0.55 * (1 - d.t / 0.36) + 0.2;
    ctx.drawImage(sprCanvas(s, d.x % 2 > 1), wsx(d.x) - (w >> 1), wsy(d.y) - h + 1);
  }
  ctx.globalAlpha = 1;
}
function drawTwinkles() {
  for (const s of G.twinkles) {
    if (s.t < 0) continue;
    const k = s.t / s.life, [, , w, h] = SPR_ATLAS[s.s];
    ctx.globalAlpha = k < 0.3 ? k / 0.3 : (1 - k) / 0.7;
    ctx.drawImage(sprCanvas(s.s), wsx(s.x) - (w >> 1), wsy(s.y) - (h >> 1));
  }
  ctx.globalAlpha = 1;
}

// ================================================================ cars
/** The three street cars of the asset pack (sedan, hatchback, taxi), facing both ways. */
function buildCarTypes(m) {
  const Zm = m.vimg.width / m.w;
  m.carTypes = ['car_sedan', 'car_hatch', 'car_taxi', 'car_kei'].map((n) => {
    const [, , w, h, , ay] = SPR_ATLAS[n];
    const lampY = Math.round(h * 0.6);
    return {
      sprites: [{ right: sprCanvas(n), left: sprCanvas(n, true) }],
      len: w / Zm, foot: ay, w, h,
      headX: 3 / Zm, headY: (ay - lampY) / Zm, tailX: (w - 3) / Zm, tailY: (ay - lampY) / Zm,
    };
  });
}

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
    const [sx, sy, w, h] = SPR_ATLAS[BAG.tab === 'recs' ? id : ITEM_ICON[id]];
    g.drawImage(sprImg, sx, sy, w, h, 0, 0, 32, 32);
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

// ================================================================ talk
/** Conversations with the cast. `n` is the cast member. */
const NPC_TALK = {
  async mike(n) {
    const hs = G.map.hs;
    const pose = { spr: 'hp_pet0', frames: PET, x: n.cx - 24 * hs, y: n.cy + 1 * hs, npc: n };
    await withPose(pose, async () => {
      await say([bySky('アパートの軒下で、ミケが雨宿りしている。', 'アパートの前で、ミケが毛づくろいしている。', '日なたで、ミケがのびをしている。'), '（しゃがんで、そっと手をのばす）']);
      await say(['にゃあ。'], null, 'ミケ');
      if (hasItem('treats') && !G.fedMike) {
        G.fedMike = true;
        await say(['ねこのおやつを少しだけあげた。', '……夢中で食べている。かわいい。']);
      } else await say(['のどをゴロゴロ鳴らしている。']);
    });
    n.emote = { s: 'em_heart', t: 0, life: 2.2 };
  },
  async tora(n) {
    const hs = G.map.hs;
    // the tabby turns to face the hero and gets a pat on the head
    n.dir = -1; n.moving = false;
    const pose = { spr: 'hp_pet0', frames: PET, x: n.cx - 27 * hs, y: n.cy + 1 * hs, npc: n };
    await withPose(pose, async () => {
      await say(['茶トラのノラねこ。この通りのパトロール中らしい。', hasItem('treats') ? 'おやつの匂いに気づいて、すり寄ってきた！' : '……なでさせてくれた。ちょっとだけ。']);
    });
    n.emote = { s: 'em_heart', t: 0, life: 2.2 };
  },
  async moka(n) {
    await say(['看板猫のモカ。ふかふかのクッションの上で、まるくなって眠っている。', 'すー、すー……']);
    if (hasItem('treats')) await say(['おやつの袋をカサッと鳴らすと、片目だけあいた。', '……また眠ってしまった。']);
  },
  async mayu(n) {
    await withPose({ spr: 'hp_wave' }, () => say([bySky('「雨、やむまでここで雨宿り。……あ、こんばんは」', '「こんばんは！ 夜の散歩？」', '「こんにちは！ いい天気だね」')], null, n.name));
    if (!hasItem('photo')) {
      await say(['「見て、RECORDSで見つけたの。シティポップの名盤！」', '「……そうだ、さっき撮った写真、よかったらあげる」'], null, n.name);
      await getItem('photo');
    } else await say(['「CITY FM、毎晩聴いてるんだ。深夜のリクエスト、いつか読まれたいな」'], null, n.name);
  },
  async salaryman(n) {
    await withPose({ spr: 'hp_wave' }, () => say([bySky('「……雨の夜のレコード屋は、落ち着くね」', '「終電、逃しちゃってね。海でも見て帰ろうかと」', '「昼休みに海を見るのが日課でね」')], null, n.name));
    if (!hasItem('ticket')) {
      await say(['「このウォークマン、学生時代からずっと使ってるんだ」', '「そうだ、今夜のライブ、行けなくなっちゃって。よかったら」'], null, n.name);
      await getItem('ticket');
    } else await say(['「テープが伸びても、それはそれで味があるんだよ」'], null, n.name);
  },
  async skater(n) {
    await withPose({ spr: 'hp_wave' }, () => say(['「見てて！ ……あ、失敗」', '「夜は危ないから、スケボーは昼だけって母さんに言われてるんだ」'], null, n.name));
  },
  async biker(n) {
    await say(bySky(['「……雨の湾岸線は、ライトがにじんできれいなんだ」', '「この車？ 兄貴のだ。……乗せてやらねえぞ」'], ['「……いい夜だな」', '「ラジオ？ CITY FMしか聴かねえよ」'], ['「……昼間は眠いんだ」']), null, n.name);
  },
  async grandpa(n) {
    await withPose({ spr: 'hp_wave' }, () => say([bySky('「こんな雨の夜は、ここのコーヒーに限る」', '「ほっほっ、夜の散歩かね」', '「ほっほっ、いい天気じゃのう」')], null, n.name));
    if (!hasItem('umbrella')) {
      await say(['「傘、持っておらんのかい？ ほれ、これを持っていきなさい」', '「わしにはこのステッキ傘があるからの」'], null, n.name);
      await getItem('umbrella');
    } else await say(['「わしも若い頃は、この海沿いを朝まで歩いたもんじゃ」'], null, n.name);
  },
  async ken(n) {
    await say(['「いらっしゃいませ！ 今夜もいい盤、入ってますよ」', '「レジ横の新入荷は、店主のイチオシです」'], null, n.name);
  },
  async baito(n) {
    await say(['「ピッ……あ、すみません、値付け中で」'], null, n.name);
    if (!hasItem('walkman')) {
      const c = await say(['「そうだ、ジャンク箱にウォークマンが出てますよ。100円でどうです？」'], ['買う（100円）', 'やめておく'], n.name);
      if (c === 0) { audio.gakon(); await getItem('walkman'); }
    } else await say(['「そのウォークマン、たたくと直るタイプです」'], null, n.name);
  },
  async waitress(n) {
    await say(['「コーヒーのおかわり、いる？」'], null, 'ウェイトレス');
    if (!hasItem('treats')) {
      await say(['「そうだ、裏のノラちゃん用のおやつ、余ってるの。あげる！」'], null, 'ウェイトレス');
      await getItem('treats');
    } else await say(['「アパートのとこのミケちゃん、元気だった？」'], null, 'ウェイトレス');
  },
  async chef(n) {
    await say(['「うちのバーガーは、バンズを毎朝焼いてるんだ」', '「深夜にバーガー？ ……いいね、わかってるねえ」'], null, n.name);
  },
  async dj(n) {
    await say(['「やあ、迷子かい？ ……ここまで来るリスナーは初めてだ」', '「次の曲、君が選んでくれてもいいよ。コンソールはあっちだ」'], null, n.name);
    if (!hasItem('mic')) { await say(['「記念に、これあげるよ。局のノベルティ」'], null, n.name); await getItem('mic'); }
  },
  async director(n) {
    await say(['「本番中は静かにね。……今は曲中だから大丈夫」'], null, n.name);
    if (!hasItem('pass')) { await say(['「ゲストパス、渡しとくね。これがあれば迷子あつかいされないから」'], null, n.name); await getItem('pass'); }
    else await say(['「深夜番組はね、リスナーとの距離が近いのがいいんだ」'], null, n.name);
  },
  async ad(n) {
    if (!hasItem('cassette')) {
      await say(['「このデモテープ、リスナーさんから届いたんだ。雨の音が入ってて、いいんだよ」', '「ダビングしたから、1本持っていきなよ」'], null, n.name);
      await getItem('cassette');
    } else await say(['「ラジカセで聴くと、もっといいよ」'], null, n.name);
  },
  // ---- asset pack v3 / v4 cast
  async kenji(n) {
    await withPose({ spr: 'hp_talk' }, () => say([bySky('「お、また会ったな。こんな雨の夜に散歩とか、物好きだよな。……俺もだけど」', '「よう。今夜は星が出てるな。歩くにはちょうどいい」', '「昼の海もいいよな。夜とはぜんぜん違う顔してる」')], null, n.name));
    if (!hasItem('startape')) {
      await say(['「そうだ、これ。夜の散歩用に編集したテープ」', '「B面の3曲目、海沿いで聴くとやばいから」'], null, n.name);
      await getItem('startape');
      await say(['[blush]……えへへ、ありがと。大事に聴くね。']);
    } else {
      const c = await say(['「東のほうのラーメン屋、まだ開いてるぜ。その先のゲーセンもな」'], ['いっしょに歩く？', 'またね'], n.name);
      if (c === 0) await say(['「いや、俺はもうちょい海見てるわ。……気をつけてな」'], null, n.name);
    }
  },
  async mina(n) {
    await withPose({ spr: 'hp_run' }, () => say([bySky('「あ、こんばんは。……傘、忘れちゃって。雨宿り中」', '「こんばんは！ 洗濯物が乾くの待ってるの。宿題しながら」', '「こんにちは！ 放課後はだいたいこの辺を歩いてるよ」')], null, n.name));
    await say(['「ゲームセンターのガチャ、カセットのキーホルダーが出るんだって。かわいいよね」'], null, n.name);
  },
  async taisho(n) {
    await say([bySky('「らっしゃい！ 雨の日のラーメンは格別だよ」', '「らっしゃい！ 今夜もスープの出来は上々だ」', '「昼は仕込みでね。夜にまたおいで」')], null, n.name);
    if (hasItem('ramen')) await say(['「どうだった、うちの一杯は。……また来なよ」'], null, n.name);
    else await say(['「カウンターにすわんな。屋台のころからの味だ、すぐ作るよ」'], null, n.name);
  },
  async bather(n) {
    await say([G.map.id === 'east' ? '「なんだ、今日は定休日かあ。……となり町の湯まで歩くか」' : G.map.id === 'arcade' ? '「昼風呂のあとの散歩が、いちばんのぜいたくでね」' : '「ふう……湯上がりは、夜風が気持ちいいねえ」'], null, n.name);
    if (G.map.id !== 'east') await say(['「お嬢ちゃん、上がったらコーヒー牛乳だよ。腰に手をあてて、ぐいっとね」'], null, n.name);
  },
  async yankee(n) {
    await say(['「……なんだよ。今、自己ベスト更新中なんだ」'], null, n.name);
    await say(['「……左のレバー、ちょっとクセあるから。押しこみぎみで回すといいぜ」', '（意外と、やさしい）'], null, n.name);
  },
  async clerk(n) {
    await say(['「いらっしゃいませー。24時間、年中無休でーす」'], null, n.name);
    if (!hasItem('tote')) {
      await say(['「あ、いまキャンペーン中で。くじ、1回どうぞ」', '……ガラガラ。「あ、当たりです！ トートバッグ！」'], null, n.name);
      await getItem('tote');
    } else await say(['「夜中の肉まん、売れるんですよねえ」'], null, n.name);
  },
  async obaa(n) {
    const c = await say([bySky('「いらっしゃい。雨の夜は、あったまっていきな」', '「いらっしゃい。星のきれいな夜は、お湯もおいしいよ」', '「いらっしゃい。昼風呂はぜいたくだねえ」')], ['お風呂のこと', '洗面器を借りる', 'むかし話を聞く', 'やめる'], n.name);
    if (c === 0) await say(['「奥の浴室だよ。富士山のペンキ絵、見ていきな」', '「上がったら、冷蔵庫のコーヒー牛乳。これがうちの名物さね」'], null, n.name);
    else if (c === 1) {
      if (hasItem('basin')) await say(['「それはもうあんたのだよ。大事にしな」'], null, n.name);
      else {
        await say(['「ほれ、持っていき。古いのだけど、いい音がするよ」'], null, n.name);
        audio.click();
        await getItem('basin');
        await withPose({ spr: 'hp_basin' }, () => say(['両手でかかえると、ふちがつるっと冷たい。……カコーン。']));
      }
    } else if (c === 2) await say(['「この湯はね、あたしの若いころからここにあるんだ」', '「あのころは、銭湯帰りにラジオを聴きながら歩くのがはやっててね。CITY FMも、そのころからさ」'], null, n.name);
  },
  async radio(n) {
    await say(['「……こちらCITY FM屋上、受信感度良好。……あ、どうも」', '「このアンテナ、局の中継用でね。夜中はよく遠くの電波が入るんだ」'], null, n.name);
    if (!hasItem('walkie')) {
      await say(['「予備のトランシーバー、持ってく？ 街のどこかで誰かとつながるかもよ」'], null, n.name);
      await getItem('walkie');
    } else await say(['「ザザッ……今夜は湾岸の船の無線がよく聞こえる」'], null, n.name);
  },
  async kuro(n) {
    const hs = G.map.hs;
    n.flip = false;
    const pose = { spr: 'hp_pet0', frames: PET, x: n.cx - 24 * hs, y: n.cy + 1 * hs, npc: n };
    if (n.petSpr) n.spr = n.petSpr;   // eyes shut, tail up
    await withPose(pose, async () => {
      await say(['屋上の主、黒白ねこのクロ。赤い首輪の鈴が、ちりんと鳴った。', hasItem('treats') ? 'おやつの匂いに、しっぽがぴんと立った！' : '……ごろごろ。のどを鳴らしている。']);
    });
    n.spr = 'ck_sit';
    n.emote = { s: 'em_heart', t: 0, life: 2.2 };
  },
};
async function talkNpc(it) {
  const n = it.npc, fn = NPC_TALK[n.talk || n.id];
  if (fn) await fn(n);
}

// ================================================================ boot
/** Fix-ups on atlas sprites that are easier done here than in the builder. */
function patchSprites() {
  // hp_pet comes with a small cat of its own at the right; the game draws the
  // real cat (at its own size) under the hand instead, so carve that one out.
  const pet = sprCanvas('hp_pet'), pg = pet.getContext('2d');
  pg.clearRect(28, 29, 99, 2); // beside the fingertips
  pg.clearRect(27, 31, 99, 2);
  pg.clearRect(21, 33, 99, 99); // the cat's body, right of the knees
  // door hint: the pack's speech bubble with a small door + arrow in it, so it
  // reads as UI rather than as one more door painted on the building
  const src = sprCanvas('em_excl');
  const c = mk(src.width, src.height), g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
  const wi = (6 * c.width + 4) * 4, W = [px[wi], px[wi + 1], px[wi + 2]];
  for (let y = 2; y <= 11; y++) for (let x = 7; x <= 12; x++) {
    const i = (y * c.width + x) * 4;
    px[i] = W[0]; px[i + 1] = W[1]; px[i + 2] = W[2]; px[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  const R = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  R('#3a2418', 4, 3, 5, 8); // frame
  R('#b0703c', 5, 4, 3, 6); // door
  R('#d0925a', 5, 4, 3, 1); // top light
  R('#ffd34a', 7, 7, 1, 1); // knob
  R('#2fb8c8', 10, 7, 4, 1); // arrow: shaft + triangular head
  R('#2fb8c8', 12, 5, 1, 5);
  R('#2fb8c8', 13, 6, 1, 3);
  SPR_CACHE.set('bb_door', c);
}

function initCast(img) {
  sprImg = img;
  patchSprites();
  // music notes from the pack replace the procedural ones
  NOTE_SPRITES.length = 0;
  for (let i = 0; i < 4; i++) NOTE_SPRITES.push(sprCanvas(`fx_note${i}`));
  for (const m of Object.values(MAPS)) if (m.lanes) buildCarTypes(m);
  initBagUi();
  giveItem('phones');
  updateBagBtn();
}
