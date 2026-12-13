// =============================================================
//  People: who is around, where they stand and walk, how talks start
// =============================================================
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

async function talkNpc(it) {
  const n = it.npc, fn = NPC_TALK[n.talk || n.id];
  if (fn) await fn(n);
}
