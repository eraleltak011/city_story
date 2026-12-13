// =============================================================
//  Input: touch pad, taps, mouse, keyboard, HUD buttons
// =============================================================
// ================================================================ input
const touch = $('#touch');
const padEl = $('#pad'), knobEl = $('#padKnob');
{
  const b = pixelCircle(32, 4, 'rgba(63,240,255,.35)', 'rgba(233,226,255,.95)');
  const k = pixelCircle(14, 0, 'rgba(255,79,176,.95)', 'rgba(20,10,40,1)', 'rgba(255,190,230,1)');
  const pb = $('#padBase'), pk = $('#padKnob');
  pb.width = 32; pb.height = 32; pb.getContext('2d').drawImage(b, 0, 0);
  pk.width = 14; pk.height = 14; pk.getContext('2d').drawImage(k, 0, 0);
}
const ptrs = new Map();
const local = (e) => { const r = frame.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

function placeGhostPad() {
  if (G.joy) return;
  padEl.style.left = `${Math.max(84, CSSW * 0.2)}px`;
  padEl.style.top = `${CSSH - 118}px`;
  knobEl.style.transform = 'translate(0,0)';
  padEl.classList.remove('on');
  padEl.classList.toggle('ghost', G.mode === 'play');
}
function startJoy(rec) {
  Guide.manual();
  G.joy = { id: rec.id, ox: rec.x0, oy: rec.y0, vx: 0, vy: 0, mag: 0 };
  rec.joy = true;
  G.path = null; G.marker = null; G.pendingAct = null;
  padEl.style.left = `${rec.x0}px`; padEl.style.top = `${rec.y0}px`;
  padEl.classList.add('on'); padEl.classList.remove('ghost');
  updateJoy(rec);
}
function updateJoy(rec) {
  const j = G.joy;
  const R = 46;
  let dx = rec.x - j.ox, dy = rec.y - j.oy;
  let d = Math.hypot(dx, dy);
  if (d > R * 1.25) { // floating base follows the thumb
    const k = 1 - (R * 1.25) / d;
    j.ox += dx * k; j.oy += dy * k;
    padEl.style.left = `${j.ox}px`; padEl.style.top = `${j.oy}px`;
    dx = rec.x - j.ox; dy = rec.y - j.oy; d = Math.hypot(dx, dy);
  }
  const mag = Math.min(1, d / R);
  if (mag < 0.15) { j.mag = 0; j.vx = 0; j.vy = 0; j.sx = null; j.sy = null; }
  else {
    // any direction, pulled gently onto the 8 main ones (straight streets stay straight);
    // or the 8 alone if you prefer
    const a = Math.atan2(dy, dx), a8 = Math.round(a / (Math.PI / 4)) * (Math.PI / 4);
    const snap = Settings.get('stick') === 'eight' || Math.abs(a - a8) < (11 * Math.PI) / 180;
    j.vx = Math.cos(snap ? a8 : a); j.vy = Math.sin(snap ? a8 : a);
    j.mag = mag;
  }
  padEl.classList.toggle('run', mag >= 0.86);
  const kd = Math.min(d, R);
  const kx = d ? (dx / d) * kd : 0, ky = d ? (dy / d) * kd : 0;
  knobEl.style.transform = `translate(${Math.round(kx / 4) * 4}px,${Math.round(ky / 4) * 4}px)`;
}
function endJoy() {
  if (!G.joy) return;
  G.joy = null;
  padEl.classList.remove('run');
  for (const r of ptrs.values()) r.joy = false;
  placeGhostPad();
}

touch.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try { touch.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  const p = local(e);
  const mouse = e.pointerType === 'mouse';
  if (mouse && e.button !== 0) return;
  if (window.focus) window.focus();
  const rec = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y, t0: performance.now(), joy: false, mouse, follow: false };
  ptrs.set(e.pointerId, rec);
  if (mouse) { if (G.mode === 'play') G.mouse = rec; return; }
  if (G.mode === 'play' && !G.joy && p.x < CSSW * 0.55 && p.y > CSSH * 0.52) startJoy(rec);
});
touch.addEventListener('pointermove', (e) => {
  const rec = ptrs.get(e.pointerId);
  if (!rec) return;
  const p = local(e);
  rec.x = p.x; rec.y = p.y;
  if (rec.mouse) return; // mouse: press-and-hold follows the cursor (see updateHero)
  if (rec.joy) { updateJoy(rec); return; }
  if (G.mode === 'play' && !G.joy && Math.hypot(p.x - rec.x0, p.y - rec.y0) > 14) startJoy(rec);
});
const ptrEnd = (e) => {
  const rec = ptrs.get(e.pointerId);
  if (!rec) return;
  ptrs.delete(e.pointerId);
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
  const moved = Math.hypot(rec.x - rec.x0, rec.y - rec.y0);
  const quick = performance.now() - rec.t0 < 450;
  if (rec.mouse) {
    if (G.mouse === rec) G.mouse = null;
    document.body.classList.remove('follow');
    if (!rec.follow) onTap(rec.x, rec.y);
    return;
  }
  if (rec.joy) {
    endJoy();
    if (moved < 10 && quick) onTap(rec.x, rec.y);
    return;
  }
  if (moved < 14) onTap(rec.x, rec.y);
};
touch.addEventListener('pointerup', ptrEnd);
touch.addEventListener('pointercancel', (e) => { const rec = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); if (rec && rec.joy) endJoy(); if (rec && G.mouse === rec) G.mouse = null; });

function onTap(cx, cy) {
  if (G.mode === 'dialog') { Dlg.advance(false); return; }
  if (G.mode === 'chill') { exitChill(); return; }
  if (G.mode === 'bag') { toggleBag(false); return; }
  if (G.mode === 'panel') { TimePanel.toggle(false); return; }
  if (G.mode === 'overlay') return;   // full panels (records, minigames) close with their own button
  if (G.mode !== 'play') return;
  const wx = (cx * VPC + camL) / Z, wy = (cy * VPC + camT) / Z;
  const m = G.map;
  Guide.manual();
  const it = pickAt(m, wx, wy);
  if (it) {
    if (G.near === it) { interact(it); return; }
    approach(it);
    return;
  }
  walkTo(wx, wy, null);
}
/**
 * The thing a tap means, when several overlap: one the finger is really on
 * beats one it only grazes (the edge allowance); of those, the smaller one is
 * the more particular (a jukebox in front of a wall), and people come first.
 * A finger is wide: the allowance is ~a fingertip, not a few pixels.
 */
function pickAt(m, wx, wy) {
  const pad = Math.max(4 * m.hs, (12 * VPC) / Z);
  let best = null, bs = Infinity;
  for (const it of m.interact) {
    const r = it.hit;
    const dx = Math.max(r.x - wx, 0, wx - (r.x + r.w)), dy = Math.max(r.y - wy, 0, wy - (r.y + r.h));
    const out = Math.hypot(dx, dy);
    if (out > pad) continue;
    const area = Math.max(1, r.w * r.h) * (it.npc ? 0.35 : 1);
    const score = (out > 0 ? 1e12 + out : 0) + area;
    if (score < bs) { bs = score; best = it; }
  }
  return best;
}
/**
 * Walk up to something: of the places it can be used from, the one with the
 * shortest walk that really gets there. Says so when none can be reached.
 */
function approach(it) {
  const h = G.hero, m = G.map;
  let best = null, bl = Infinity;
  for (const s of it.spots || [it.spot]) {
    const p = findPath(m, h.x, h.y, s.x, s.y);
    if (!p || !p.length) continue;
    const e = p[p.length - 1];
    if (Math.hypot(e.x - s.x, e.y - s.y) > 4 * m.hs) continue;
    let len = 0, px = h.x, py = h.y;
    for (const q of p) { len += Math.hypot(q.x - px, q.y - py); px = q.x; py = q.y; }
    if (len < bl) { bl = len; best = { s, p }; }
  }
  if (!best) {
    // on the far side of a gate (the rooftop deck): go through it first, then on
    const gets = (p, x, y) => p && p.length && Math.hypot(p[p.length - 1].x - x, p[p.length - 1].y - y) <= 4 * m.hs;
    for (const g of m.interact) {
      if (!g.to || g === it) continue;
      const toGate = findPath(m, h.x, h.y, g.spot.x, g.spot.y);
      if (!gets(toGate, g.spot.x, g.spot.y) || !gets(findPath(m, g.to.x, g.to.y, it.spot.x, it.spot.y), it.spot.x, it.spot.y)) continue;
      G.afterHop = { via: g, it };
      walkTo(g.spot.x, g.spot.y, g, false, toGate);
      return;
    }
    cantReach(it.spot.x, it.spot.y);
    return;
  }
  if (it.spots) { it.spot = best.s; it.zone = it.zones[it.spots.indexOf(best.s)]; it.face = best.s.face; }
  walkTo(best.s.x, best.s.y, it, false, best.p);
}
/** No way there: a crossed-out marker and a word, instead of silently doing nothing. */
function cantReach(x, y) {
  G.marker = { x, y, t: 0, bad: true };
  G.path = null; G.pendingAct = null;
  if (!G.cantT || G.t - G.cantT > 2) { G.cantT = G.t; toast('そこへは行けないみたい', 1100); }
}
function walkTo(x, y, it, quiet, path) {
  const p = path || findPath(G.map, G.hero.x, G.hero.y, x, y);
  if (!p || !p.length) { cantReach(x, y); return; }
  if (it && !quiet) it.chase = 0;
  if (G.afterHop && G.afterHop.via !== it) G.afterHop = null;   // a new walk: forget the plan to go on
  G.path = p; G.pendingAct = it; G.stuck = 0; G.replans = 0;
  const e = p[p.length - 1];
  G.marker = { x: e.x, y: e.y, t: 0 };
  if (!quiet) audio.click();
}

// action button
const actBtn = $('#act');
actBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  actBtn.classList.add('pressed');
  if (navigator.vibrate) navigator.vibrate(15);
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
  doAction();
});
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) actBtn.addEventListener(ev, () => actBtn.classList.remove('pressed'));
function doAction() {
  if (G.mode === 'dialog') { Dlg.advance(true); return; }
  if (G.mode === 'chill') { exitChill(); return; }
  if (G.mode !== 'play') return;
  if (G.near) interact(G.near);
  else audio.click();
}

// keyboard
const KEYMAP = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
const OK_KEYS = ['Space', 'Enter', 'NumpadEnter', 'KeyZ'];
// controls guide: a side panel on wide PC screens, a pop-up (via ?) everywhere else
const helpEl = $('#help');
const helpWide = () => IS_PC && innerWidth >= 1100;
function toggleHelp(force) {
  const b = document.body.classList;
  if (helpWide()) { b.remove('helpOpen'); b.toggle('helpHidden', force === undefined ? undefined : !force); }
  else b.toggle('helpOpen', force);
}
helpEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (!helpWide()) toggleHelp(false); });
const songToast = () => { if (audio.playing) toast(`♪ NOW PLAYING\n${audio.title}`, 1800); };
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const c = e.code;
  if (c === 'ShiftLeft' || c === 'ShiftRight') { G.keys.shift = true; return; }
  if (G.mode === 'title') {
    if (OK_KEYS.includes(c)) { e.preventDefault(); startGame(); }
    return;
  }
  // music keys work everywhere
  if (!e.repeat) {
    if (c === 'KeyM') { audio.next(); songToast(); return; }
    if (c === 'KeyN') { audio.prev(); songToast(); return; }
    if (c === 'KeyP') { audio.toggle(); songToast(); return; }
    if (c === 'KeyL') { fileInput.click(); return; }
    if (c === 'KeyH' || c === 'Slash') { toggleHelp(); return; }
    if (c === 'KeyC' && window.Dbg) { Dbg.toggle(); return; }
    if (c === 'KeyT') { cycleSky(); return; }
    if (c === 'KeyI') { toggleBag(); return; }
    if (c === 'KeyQ') { if (G.overlay === TownMap) TownMap.close(); else TownMap.open(); return; }
    if (c === 'KeyO') { if (G.overlay === Menu) Menu.close(); else Menu.open(); return; }
  }
  if (G.mode === 'bag') {
    if (['Escape', 'KeyX', ...OK_KEYS].includes(c)) { toggleBag(false); e.preventDefault(); }
    return;
  }
  if (G.mode === 'panel') {
    if (['Escape', 'KeyX'].includes(c)) { TimePanel.toggle(false); e.preventDefault(); }
    return;
  }
  if (G.mode === 'overlay' && G.overlay) {
    // a panel may use Esc itself first (the crate's big sleeve view closes before the crate)
    if (G.overlay.key && G.overlay.key(c, e) === true) { /* handled */ }
    else if (['Escape', 'KeyX'].includes(c)) { G.overlay.close(); e.preventDefault(); }
    return;
  }
  if (G.mode === 'dialog' && Dlg.shown) {
    if (c === 'ArrowUp' || c === 'KeyW') { Dlg.setSel(Dlg.sel - 1); audio.click(); e.preventDefault(); return; }
    if (c === 'ArrowDown' || c === 'KeyS') { Dlg.setSel(Dlg.sel + 1); audio.click(); e.preventDefault(); return; }
    const n = /^(Digit|Numpad)([1-9])$/.exec(c);
    if (n && +n[2] <= Dlg.choices.length) { Dlg.pick(+n[2] - 1); e.preventDefault(); return; }
  }
  if (KEYMAP[c]) { G.keys[KEYMAP[c]] = true; if (G.mode === 'play') Guide.manual(); e.preventDefault(); return; }
  if (OK_KEYS.includes(c)) {
    if (!e.repeat) { actBtn.classList.add('pressed'); doAction(); }
    e.preventDefault();
    return;
  }
  if ((c === 'Escape' || c === 'KeyX') && !e.repeat) {
    if (G.mode === 'dialog') { if (Dlg.shown) Dlg.pick(Dlg.choices.length - 1); else Dlg.advance(false); }
    else if (G.mode === 'chill') exitChill();
    else if (G.mode === 'play' && G.path) { G.path = null; G.marker = null; G.pendingAct = null; }
    e.preventDefault();
  }
});
addEventListener('keyup', (e) => {
  if (G.mode === 'overlay' && G.overlay && G.overlay.keyUp) G.overlay.keyUp(e.code);
  if (KEYMAP[e.code]) G.keys[KEYMAP[e.code]] = false;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') G.keys.shift = false;
  if (OK_KEYS.includes(e.code)) actBtn.classList.remove('pressed');
});
// keep keyboard focus on the game: buttons never steal it (Space would re-press them)
document.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
addEventListener('blur', () => { G.keys = {}; });

// HUD
$('#hud').addEventListener('pointerdown', (e) => e.stopPropagation());
// "すっきり" UI: the ▾ on the cassette shows the button row for a while
let peekTimer = 0;
$('#hud .peek').addEventListener('click', (e) => {
  e.stopPropagation(); audio.click();
  const on = document.body.classList.toggle('peek');
  clearTimeout(peekTimer);
  if (on) peekTimer = setTimeout(() => document.body.classList.remove('peek'), 6000);
  resize();
});
$('#hud .btns').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (navigator.vibrate) navigator.vibrate(10);
  const a = b.dataset.a;
  if (a === 'sky') { TimePanel.toggle(); return; }
  if (a === 'bag') { toggleBag(); return; }
  if (a === 'map') { if (G.overlay === TownMap) TownMap.close(); else TownMap.open(); return; }
  if (a === 'menu') {
    if (b.dataset.long) { delete b.dataset.long; return; }   // long-press opened the debug editor
    if (G.overlay === Menu) Menu.close(); else Menu.open();
    return;
  }
  audio.init();
  if (a === 'play') audio.toggle();
  if (a === 'next') audio.next();
  if (a === 'prev') audio.prev();
  songToast();
});
// tap the station: what's on, what the DJ said lately
$('#hud .info').addEventListener('click', (e) => { e.stopPropagation(); if (G.mode === 'play') { audio.click(); radioLog(); } });
$('#tape').addEventListener('click', () => { audio.init(); audio.next(); toast(`♪ NOW PLAYING\n${audio.title}`, 1800); });
const songTitleEl = $('#songTitle'), playBtn = $('#playBtn');
audio.onChange = () => {
  songTitleEl.textContent = audio.playing ? nowPlayingLine() : '— PAUSE —';
  playBtn.textContent = audio.playing ? '❚❚' : '▶';
};

for (const ev of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) document.addEventListener(ev, (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => {
  if (!audio.ctx) return;
  if (document.hidden) audio.ctx.suspend(); else audio.ctx.resume();
});
