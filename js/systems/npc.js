// =============================================================
//  People: who is around, where they stand and walk, how talks start
// =============================================================
// ================================================================ NPCs
const skyKey = () => G.sky[0];   // r / c / d
/**
 * Which characters are around on this map: the map's own people (by
 * weather / time of day, `sky`), plus the residents whose schedule puts
 * them here right now.
 */
function castFor(m) {
  const fixed = (m.npcs || []).filter((n) => (n.sky || 'rcd').includes(skyKey()));
  const res = People.presentOn(m.id).map(({ r, s }) => residentNpc(r, s));
  return fixed.concat(res);
}
/** A resident in a schedule slot, as a cast member. */
function residentNpc(r, s) {
  return {
    id: r.id, name: r.name, resident: r, slot: s, talk: r.talk,
    spr: s.spr || r.spr, walk: s.route ? s.walk || r.walk : undefined,
    x: s.x, y: s.y, clip: s.clip, talkAt: s.talkAt, route: s.route, flip: s.flip,
  };
}
/** Same person, same place: keep the live object (position, route progress) instead of resetting it. */
const castKey = (n) => `${n.id}@${n.slot ? `${n.slot.map}:${n.slot.from}` : 'fixed'}`;

/**
 * Put the map's cast in place: their feet become small blocks, the ones you
 * can talk to become interactables, and the path grid is rebuilt.
 */
function refreshCast(m) {
  if (!m.baseBlocks) { m.baseBlocks = m.blocks; m.baseInteract = m.interact; }
  const hs = m.heroH / 52;
  const live = new Map((m.cast || []).map((n) => [castKey(n), n]));
  m.cast = castFor(m).map((d) => {
    const old = live.get(castKey(d));
    if (old && !old.leaving) return old;
    const n = { ...d };
    const [, , w, h] = SPR_ATLAS[n.spr];
    n.cx = n.x; n.cy = n.y; n.ph = n.ph ?? Math.random() * 6; n.dir = n.dir || 1; n.pause = 0; n.emote = null; n.emoteT = rnd(3, 9);
    n.w = w; n.h = h;
    // walkers pick up where the clock says they are, not at the start of their route
    if (n.route) { const p = routePos(n.route, G.t + (hashStr(n.id) % 97), 22 * hs, 2.75); n.cx = p.x; n.cy = p.y; n.ri = p.ri; n.rd = p.rd; n.pause = p.pause; }
    return n;
  });
  // people walking out through a door stay on screen until they are through it
  for (const n of live.values()) if (n.leaving && !m.cast.includes(n)) m.cast.push(n);
  const blocks = [], its = [];
  for (const n of m.cast) {
    const [, , w, h] = SPR_ATLAS[n.spr];
    n.w = w; n.h = h;
    const cat = n.spr.startsWith('cat');
    // only the feet block, and cats never do: narrow sidewalks stay passable
    const bw = 9 * hs, bh = 3 * hs;
    if (!cat && !n.wander && !n.route && !n.clip && !n.leaving && !n.arriving) blocks.push({ x: n.x - bw / 2, y: n.y - 2 * hs, w: bw, h: bh, npc: n });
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
  for (const n of [...m.cast]) {
    if (n.leaving || n.arriving) { stepPathWalker(m, n, dt); continue; }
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
      // they turn to you when you come close; someone who only stands nearby is
      // looked at for a moment, then they carry on (talking keeps them, of course)
      const busy = (n.it && (G.near === n.it || G.pendingAct === n.it)) || G.mode === 'dialog';
      const close = Math.hypot(G.hero.x - n.cx, G.hero.y - n.cy) < 56 * hs;
      n.nearT = close && !busy ? (n.nearT || 0) + dt : 0;
      const near = busy || (close && n.nearT < 3);
      n.moving = false;
      if (n.ri == null) { n.ri = 1; n.rd = 1; }
      if (near) {
        const dx = G.hero.x - n.cx, dy = G.hero.y - n.cy;
        n.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd';
      } else if (n.pause > 0) n.pause -= dt;
      else if (giveWay(m, n, n.route[n.ri][0] - n.cx, n.route[n.ri][1] - n.cy, dt)) { /* waiting for someone to pass */ }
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

/**
 * Someone walking (dx, dy) stops for whoever is just ahead: the hero always,
 * another walker when it is their turn (a fixed order, so two people never
 * both wait). After a short wait they go on anyway, so nobody is ever stuck
 * for good in a narrow aisle: true for the hero too, who is never blocked by
 * people walking.
 */
const GIVE_WAY = { near: 17, wait: 1.4, grace: 1.2 };
function giveWay(m, n, dx, dy, dt) {
  const hs = m.hs, d = Math.hypot(dx, dy);
  if (n.graceT > 0) { n.graceT -= dt; return false; }
  if (d < 0.01) return false;
  const ux = dx / d, uy = dy / d;
  const ahead = (x, y) => {
    const ex = x - n.cx, ey = y - n.cy, dist = Math.hypot(ex, ey);
    return dist < GIVE_WAY.near * hs && ex * ux + ey * uy > dist * 0.35;
  };
  let who = null;
  if (G.mode !== 'transition' && ahead(G.hero.x, G.hero.y)) who = G.hero;
  else {
    for (const o of m.cast) {
      if (o === n || (o.spr || '').startsWith('cat') || !ahead(o.cx, o.cy)) continue;
      // a person standing still, or a walker whose turn it is, is waited for
      const turn = !(o.route || (o.path && o.path.length)) || hashStr(o.id) < hashStr(n.id);
      if (turn) { who = o; break; }
    }
  }
  if (!who) { n.waitT = 0; return false; }
  n.waitT = (n.waitT || 0) + dt;
  if (n.waitT > GIVE_WAY.wait) { n.waitT = 0; n.graceT = GIVE_WAY.grace; return false; }
  // look at them while waiting
  const ex = (who.cx ?? who.x) - n.cx, ey = (who.cy ?? who.y) - n.cy;
  n.face = Math.abs(ex) > Math.abs(ey) ? (ex < 0 ? 'l' : 'r') : ey < 0 ? 'u' : 'd';
  n.moving = false;
  return true;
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
  // n.mem: what was true before this talk (first meeting, talked today already, a regular)
  n.mem = People.meet(n.id);
  Bus.emit('talk', n);
  G.talkingTo = n;
  try {
    // a story beat whose moment has come comes first
    if (await Topics.play(n.id, n)) return;
    if (fn) await fn(n);
  } finally { G.talkingTo = null; }
}

// ---------------------------------------------------------------- comings and goings
/**
 * Once a second: compare who should be on this map with who is. Someone
 * whose slot ended walks to a door and leaves; someone whose slot began
 * comes in through a door and walks to their place.
 */
let lifeT = 0;
Bus.on('tick', (dt) => {
  lifeT += dt;
  if (lifeT < 1 || !G.map || G.mode === 'transition') return;
  lifeT = 0;
  const m = G.map;
  if (!m.cast) return;
  const want = new Set(People.presentOn(m.id).map(({ r, s }) => castKey(residentNpc(r, s))));
  const have = new Set(m.cast.filter((n) => n.resident && !n.leaving).map(castKey));
  let changed = false;
  for (const n of m.cast) {
    if (!n.resident || n.leaving || want.has(castKey(n))) continue;
    if (G.talkingTo === n || (G.pose && G.pose.npc === n)) continue;   // not in the middle of a talk
    startLeaving(m, n);
    changed = true;
  }
  for (const k of want) if (!have.has(k)) changed = true;
  if (changed) {
    const before = new Set(m.cast);
    refreshCast(m);
    for (const n of m.cast) if (!before.has(n) && n.resident && !n.route) startArriving(m, n);
  }
});
/** The way in / out of a map for someone going to (or coming from) another map. */
function doorOf(m, otherMap) {
  const it = m.baseInteract && m.baseInteract.find((i) => i.door === otherMap);
  if (it) return { x: it.spot.x, y: it.spot.y };
  const t = m.triggers.find((tr) => tr.to === otherMap) || m.triggers[0];
  if (t) return { x: t.rect.x + t.rect.w / 2, y: t.rect.y - 6 * m.hs };
  return { x: m.w / 2, y: m.h - 10 };
}
function walkNpcTo(m, n, x, y) {
  const p = findPath(m, n.cx, n.cy, x, y);
  n.path = p && p.length ? p : [{ x, y }];
}
function startLeaving(m, n) {
  // behind a counter: they step into the back room, no walking through the counter
  if (n.clip) { n.leaving = true; n.path = []; return; }
  const next = People.slotAt(n.resident, Clock.min + 1);
  const d = doorOf(m, next ? next.map : null);
  n.leaving = true; n.route = null; n.clip = null; n.talkAt = null;
  if (n.it) n.it.icon = '…';
  walkNpcTo(m, n, d.x, d.y);
}
function startArriving(m, n) {
  if (n.clip) return;   // out of the back room: already in place
  const prev = People.slotAt(n.resident, Clock.min - 30);
  const d = doorOf(m, prev ? prev.map : null);
  n.arriving = true;
  n.home = { x: n.cx, y: n.cy, clip: n.clip };
  n.clip = null;
  n.cx = d.x; n.cy = d.y;
  walkNpcTo(m, n, n.home.x, n.home.y);
}
/** People walking in or out along a path (called from updateCast). */
function stepPathWalker(m, n, dt) {
  const hs = m.hs, wp = n.path && n.path[0];
  if (!wp) {
    if (n.leaving) { m.cast = m.cast.filter((c) => c !== n); refreshCast(m); return; }
    if (n.arriving) { n.arriving = false; n.clip = n.home.clip; n.cx = n.home.x; n.cy = n.home.y; refreshCast(m); }
    return;
  }
  const dx = wp.x - n.cx, dy = wp.y - n.cy, d = Math.hypot(dx, dy), st = 26 * hs * dt;
  if (giveWay(m, n, dx, dy, dt)) { n.moving = false; if (n.walk) n.spr = `${n.walk}_${n.face || 'd'}0`; return; }
  if (d <= st) { n.cx = wp.x; n.cy = wp.y; n.path.shift(); }
  else { n.cx += (dx / d) * st; n.cy += (dy / d) * st; }
  n.moving = true;
  n.dir = dx < 0 ? -1 : 1;
  if (!n.walk) n.flip = dx < 0;
  if (n.walk) n.spr = `${n.walk}_${Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd'}${Math.floor(G.t * 7) % 4}`;
  if (n.it) placeNpcIt(m, n, hs);
}
