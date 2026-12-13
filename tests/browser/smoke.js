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
