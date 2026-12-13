// =============================================================
//  World: switching maps, doors, shops, sitting down
// =============================================================
// ================================================================ map switching
function setMap(id) {
  G.map = MAPS[id];
  applyScale();
  fitView();
  Visits.add(id);
  refreshCast(G.map);
  G.cars = []; G.ripples = []; G.sparkles = []; G.splashes = []; G.notes = [];
  G.pose = null; G.dust = []; G.twinkles = [];
  if (G.map.windowGlass) initGlass();
  if (G.sky === 'day') ensureDay(G.map);
}

/** After the cast changes, make sure nobody is standing inside someone else. */
function unstickHero() {
  const m = G.map, h = G.hero;
  if (!collides(m, h.x, h.y)) return;
  for (let r = 1; r < 40; r++) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2, x = h.x + Math.cos(a) * r * 3 * m.hs, y = h.y + Math.sin(a) * r * 3 * m.hs;
      if (!collides(m, x, y)) { h.x = x; h.y = y; return; }
    }
  }
}
async function enterShop(id, lines) {
  const m = MAPS[id];
  if (!Hours.isOpen(m)) {
    // closed: the shop's own words if it has them, then the hours on the door
    await say([...(m.closedText ? [].concat(m.closedText()) : ['シャッターが下りている。']), `札には「営業時間 ${Hours.label(m)}」。`]);
    return;
  }
  // the first time, a look at the door and a choice; after that, straight in
  if (Visits.has(id) || Guide.auto) { goTo(id, m.start, 1); return; }
  const c = await say(lines, ['入る', 'やめる']);
  if (c === 0) goTo(id, m.start, 1);
}

async function interact(it) {
  if (G.mode !== 'play' || G.acting) return;
  G.path = null; G.marker = null; G.pendingAct = null;
  G.hero.face = it.spots ? nearestSpot(it, G.hero.x, G.hero.y).face : it.face; G.hero.moving = false;
  const fn = ACTIONS[it.id];
  if (!fn) return;
  G.acting = true;
  const from = { x: G.hero.x, y: G.hero.y };
  try { await fn(it); } catch (err) { reportError(err, 'action:' + it.id); } finally { G.acting = false; }
  // went through a gate on the way to something: carry on to it (not if you stayed put)
  const next = G.afterHop;
  if (next && next.via === it) {
    G.afterHop = null;
    for (let i = 0; i < 80 && G.mode !== 'play'; i++) await wait(50);
    if (G.mode === 'play' && Math.hypot(G.hero.x - from.x, G.hero.y - from.y) > 30 * G.map.hs) approach(next.it);
  }
}

function enterChill(it) {
  G.chill = { it, seat: it.seat };
  G.chillT = 0;
  G.mode = 'chill';
  const h = G.hero;
  h.x = it.seat.x; h.y = it.seat.y; h.face = 1; h.sit = true; h.moving = false;
  document.body.classList.add('chill');
  audio.setChill(true);
  audio.arp([72, 76, 79, 83, 86, 91], 0.16);
  endJoy();
}
function exitChill() {
  if (!G.chill || G.chillT < 0.8) return;
  const it = G.chill.it;
  G.chill = null;
  const h = G.hero;
  h.sit = false; h.x = it.spot.x; h.y = it.spot.y; h.face = 0;
  document.body.classList.remove('chill');
  audio.setChill(false);
  G.mode = 'play';
}

/** "SEASIDE AVENUE ― AM 1:24": streets show the time, shops their name (by day, their day name). */
function mapTitle(m) {
  if (!m.outdoor) return (G.sky === 'day' && m.titleDay) || m.title;
  const h = Clock.hour, mm = String(Math.floor(Clock.tod % 60)).padStart(2, '0');
  return `${m.title} ― ${h < 12 ? 'AM' : 'PM'} ${h % 12 || 12}:${mm}`;
}

/**
 * Go to another map. how.seam: walking off the end of a street onto the next
 * one: a quick blink, no door sound, and the stick stays in your hand.
 * A map that is already loaded (any shop you have been in) opens quickly too.
 */
async function goTo(to, spawn, face, how = {}) {
  if (G.mode === 'transition' || G.doorWait) return false;
  // the town is repainting for a new time of day: go through right after it
  if (G.skyBusy) {
    G.doorWait = true;
    while (G.skyBusy) await wait(50);
    G.doorWait = false;
    if (G.mode === 'transition') return false;
  }
  const back = G.mode;
  const seam = !!how.seam, quick = seam || MapLoader.ready(to);
  G.mode = 'transition';
  G.path = null; G.marker = null; G.pendingAct = null;
  if (!seam) { endJoy(); audio.door(); }
  const fade = $('#fade');
  fade.classList.toggle('quick', quick);
  fade.classList.add('on');
  const [ok] = await Promise.all([MapLoader.load(to).then(() => true, () => false), wait(seam ? 130 : quick ? 210 : 520)]);
  if (!ok) {
    // the picture would not load: stay here, and let the door be tried again
    fade.classList.remove('on');
    G.armed = false;
    G.doorCool = G.t + 2;
    G.mode = back === 'transition' ? 'play' : back;
    toast('読み込みに失敗しました。\n電波の良いところで、もう一度どうぞ。', 3200);
    return false;
  }
  audio.setOutdoor(MAPS[to].outdoor, 0.5);
  setMap(to);
  MapLoader.prefetchAround(to);
  const h = G.hero;
  h.x = spawn.x; h.y = spawn.y; h.face = face; h.moving = false;
  G.armed = false;
  updateCamera(0, true);
  await wait(quick ? 30 : 120);
  fade.classList.remove('on');
  // you can move again while the picture is still coming up
  await wait(seam ? 40 : quick ? 110 : 380);
  G.mode = 'play';
  toast(mapTitle(MAPS[to]), seam ? 1400 : 2000);
  Bus.emit('mapEnter', G.map);
  Save.soon();
  return true;
}
