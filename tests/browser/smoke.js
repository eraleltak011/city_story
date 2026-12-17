// =============================================================
//  In-game smoke test: open index.html?smoke (optionally &smoke=town,bay)
//  It walks every map, checks every interactable and person, goes
//  through every door, flips the weather, and reports to
//  window.SMOKE ({ done, pass, fail, log }) and to the console.
//  Save data is backed up first and put back at the end.
// =============================================================
(() => {
  const W = (ms) => new Promise((r) => setTimeout(r, ms));
  const R = (window.SMOKE = { done: false, pass: 0, fail: [], log: [] });
  const ok = (cond, what) => { if (cond) R.pass++; else { R.fail.push(what); console.warn('[smoke] FAIL', what); } };
  const key = (code) => {
    dispatchEvent(new KeyboardEvent('keydown', { key: code, code }));
    dispatchEvent(new KeyboardEvent('keyup', { key: code, code }));
  };
  /** Click through a dialog: pick the last choice (usually "やめる") unless told otherwise. */
  async function finishDialog(pickFirst, max = 40) {
    for (let i = 0; i < max && (__G.mode === 'dialog' || __G.mode === 'overlay'); i++) {
      // full panels (record crate, minigames): look, then close
      if (__G.mode === 'overlay') { if (__G.overlay) { __G.overlay.close(); SMOKE.overlays = (SMOKE.overlays || 0) + 1; } else __G.mode = 'play'; }
      else if (Dlg.typing) Dlg.finish();
      else if (Dlg.shown) Dlg.pick(pickFirst ? 0 : Dlg.choices.length - 1);
      else Dlg.advance(false);
      await W(60);
    }
    return __G.mode !== 'dialog' && __G.mode !== 'overlay';
  }
  const settle = async () => { for (let i = 0; i < 80 && __G.mode === 'transition'; i++) await W(50); };

  /** Walk the way a player does: tap things from the door, change your mind, drag the stick. */
  async function walking(m, id) {
    const home = m.start || m.triggers[0].spawn;
    const at = (p) => { __G.hero.x = p.x; __G.hero.y = p.y; __G.path = null; __G.pendingAct = null; };
    // 1. tap each thing from the nearest way in (a door or the street's end): the hero walks up to it and it starts
    const ways = waysIn(m).filter((p) => !collides(m, p.x, p.y));
    // a street is also entered anywhere along the ends it shares with the next street
    for (const side of Object.keys(m.edges || {})) {
      const x = side === 'left' ? 40 * S : m.w - 40 * S;     // just clear of the 18-unit band that crosses to the next street
      for (let y = 0; y < m.h; y += 20 * m.hs) if (!collides(m, x, y)) ways.push({ x, y });
    }
    for (const it of m.interact.filter((i) => i.id !== 'exit' && !i.npc && !i.door && !i.to)) {
      // the way in with the shortest walk (on the streets, the crossings decide that, not the distance)
      const walk = (p) => { const q = findPath(m, p.x, p.y, it.spot.x, it.spot.y); return q ? pathLength(p.x, p.y, q) : Infinity; };
      const from = ways.reduce((a, p) => (walk(p) < walk(a) ? p : a), home);
      at(from);
      approach(it);
      let used = false, k = 0;
      for (; k < 300 && !used; k++) {
        await W(50);
        if (__G.mode !== 'play') used = true;
        else if (!__G.path && !__G.pendingAct) break;
      }
      await finishDialog(false);
      if (__G.mode === 'chill') { __G.chillT = 9; __dbg.exitChill(); }
      await settle();
      if (__G.map.id !== id) { await __dbg.goTo(id, home, 1); await settle(); }
      ok(used || inZone(it, __G.hero.x, __G.hero.y), `walk: ${id}/${it.obj || it.id} reached by tapping (from ${Math.round(from.x / S)}, ${Math.round(from.y / S)}; at ${Math.round(__G.hero.x / S)}, ${Math.round(__G.hero.y / S)} after ${k * 50} ms on ${__G.map.id})`);
      __G.mode = 'play';
    }
    // 2. quick taps one after another, then one more: no snag, no error, gets there
    at(home);
    // the things nearest the way in (on a long street, the far end is a walk of its own)
    const pts = m.interact.filter((i) => !i.npc).map((i) => i.spot)
      .map((p) => { const q = findPath(m, home.x, home.y, p.x, p.y); return { p, l: q ? pathLength(home.x, home.y, q) : Infinity }; })
      .filter((o) => o.l < Infinity).sort((a, b) => a.l - b.l).slice(0, 5).map((o) => o.p);
    for (let k = 0; k < 6; k++) { const p = pts[(k * 3) % pts.length]; walkTo(p.x, p.y, null, true); await W(180); }
    const last = pts[0];                      // end on the nearest, so the check is about the taps, not a long walk
    walkTo(last.x, last.y, null, true);
    for (let k = 0; k < 300 && __G.path; k++) await W(50);
    ok(!collides(m, __G.hero.x, __G.hero.y) && Math.hypot(__G.hero.x - last.x, __G.hero.y - last.y) < 8 * m.hs, `walk: ${id} quick taps end at the last one (at ${Math.round(__G.hero.x / S)}, ${Math.round(__G.hero.y / S)} on ${__G.map.id}, last ${Math.round(last.x / S)}, ${Math.round(last.y / S)})`);
    // 3. drag the stick around: never inside anything, and the hero does move
    at(home);
    let inside = 0, moved = 0;
    for (const [vx, vy] of [[0, -1], [1, 0], [0, 1], [-1, 0], [0.7, -0.7], [-0.7, 0.7]]) {
      __G.joy = { mag: 1, vx, vy };
      const ox = __G.hero.x, oy = __G.hero.y;
      for (let k = 0; k < 14 && __G.map.id === id; k++) { await W(50); if (__G.map.id === id && __G.mode === 'play' && collides(m, __G.hero.x, __G.hero.y)) inside++; }
      moved += Math.hypot(__G.hero.x - ox, __G.hero.y - oy);
      if (__G.map.id !== id) { __G.joy = null; await settle(); await __dbg.goTo(id, home, 1); await settle(); at(home); }
    }
    __G.joy = null;
    ok(!inside && moved > 20 * m.hs, `walk: ${id} stick drags stay on the floor (inside ${inside}, moved ${Math.round(moved / m.hs)}px)`);
    // a drag may have just stepped into a door: let that finish, then come back
    await W(300); await settle();
    if (__G.map.id !== id) { await __dbg.goTo(id, home, 1); await settle(); }
    __G.mode = 'play';
    at(home);
  }

  async function run() {
    const backup = {};
    for (const k of Object.keys(localStorage)) if (k.startsWith('cityfm')) backup[k] = localStorage.getItem(k);
    const only = new URLSearchParams(location.search).get('smoke');
    const ids = only ? only.split(',') : Object.keys(MAPS);
    document.querySelector('#title').classList.add('hide');
    __G.mode = 'play';
    try {
      for (const sky of ['clear', 'rain', 'day']) {
        await __dbg.setSky(sky);
        await W(100);
        for (const id of ids) {
          const m = MAPS[id];
          const went = await __dbg.goTo(id, m.start || m.triggers[0].spawn, 1);
          await settle();
          ok(went && __G.map.id === id, `${sky}: enter ${id}${went && __G.map.id === id ? '' : ` (went ${went}, on ${__G.map.id}, mode ${__G.mode}, skyBusy ${__G.skyBusy}, doorWait ${__G.doorWait})`}`);
          if (__G.map.id !== id) continue;
          ok(!collides(m, __G.hero.x, __G.hero.y), `${sky}: ${id} start spot is walkable`);
          // every interactable and every person answers, and the dialog closes again
          for (const it of [...m.interact]) {
            if (it.id === 'exit') continue;
            __G.hero.x = it.spot.x; __G.hero.y = it.spot.y;
            const before = __G.map.id;
            const p = __dbg.interact(it);
            await W(120);
            await finishDialog(false);
            await Promise.race([p, W(1500)]);
            await settle();
            if (__G.mode === 'chill') { __G.chillT = 9; __dbg.exitChill(); }
            if (__G.map.id !== before) await __dbg.goTo(id, m.start || m.triggers[0].spawn, 1);
            await settle();
            ok(__G.mode === 'play', `${sky}: ${id}/${it.id === 'npc' ? it.npc.id : it.id} returns to play (mode ${__G.mode})`);
            __G.mode = 'play';
          }
          if (sky === 'clear') await walking(m, id);
          // every door leads somewhere that exists, and the spawn there is walkable
          for (const t of m.triggers) {
            const to = MAPS[t.to];
            ok(!!to, `${id}: trigger to ${t.to} exists`);
            if (!to) continue;
            await MapLoader.load(t.to);
            ok(!collides(to, t.spawn.x, t.spawn.y), `${id} -> ${t.to}: spawn (${t.spawn.x | 0}, ${t.spawn.y | 0}) is walkable`);
          }
        }
      }
      // weather changes and doors never overlap
      const a = __dbg.setSky('rain'), b = __dbg.goTo('town', MAPS.town.start || MAPS.town.triggers[0].spawn, 0);
      await Promise.all([a, b]); await settle();
      ok(__G.mode === 'play', 'weather + door at once ends in play');
      ok(!document.querySelector('#fade').classList.contains('on'), 'no fade left on screen');
      // the menu and the town map open and close
      Menu.open(); ok(__G.mode === 'overlay' && !document.querySelector('#menu').hidden, 'menu opens'); Menu.close();
      TownMap.open(); ok(__G.mode === 'overlay' && document.querySelectorAll('#townmap li').length >= 8, 'town map lists the places'); TownMap.close();
      // the guide walks by itself to a place on another street (the 24 h laundry)
      Guide.set('laundry'); Guide.go();
      for (let i = 0; i < 300 && __G.map.id !== 'laundry'; i++) await new Promise((r) => setTimeout(r, 100));
      ok(__G.map.id === 'laundry', `guided walk from the avenue reaches the laundry (at ${__G.map.id})`);
      Guide.clear(); await settle();
    } catch (err) {
      ok(false, `exception: ${err && err.stack || err}`);
    }
    ok(__G.errors.length === 0, `no runtime errors (${__G.errors.map((e) => e.msg).join(' | ')})`);
    for (const k of Object.keys(localStorage)) if (k.startsWith('cityfm')) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(backup)) localStorage.setItem(k, v);
    R.done = true;
    console.log(`[smoke] ${R.pass} passed, ${R.fail.length} failed`, R.fail);
  }
  const start = () => (window.__G && __G.mode === 'title' ? run() : setTimeout(start, 200));
  start();
})();
