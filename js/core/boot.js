// =============================================================
//  Boot: map loader, game loop, error reporting, start
// =============================================================
// ================================================================ boot
function loadImgOnce(src) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error(`image failed: ${src}`));
    i.src = src;
  });
}
/** Images retry with a short back-off before giving up (spotty phone connections). */
async function loadImg(src, tries = 3) {
  for (let k = 0; ; k++) {
    try { return await loadImgOnce(k ? `${src}${src.includes('?') ? '&' : '?'}retry=${k}` : src); } catch (e) {
      if (k + 1 >= tries) throw e;
      await wait(400 * (k + 1));
    }
  }
}

/** Map pictures load on demand: the map you are on first, its neighbours next. */
const MapLoader = {
  jobs: new Map(),
  ready: (id) => !!(MAPS[id] && MAPS[id].fgPieces),
  load(id) {
    const m = MAPS[id];
    if (!m) return Promise.reject(new Error(`no map ${id}`));
    if (m.fgPieces) return Promise.resolve(m);
    if (this.jobs.has(id)) return this.jobs.get(id);
    const job = Promise.all([loadImg(m.img), loadImg(m.fgImg)]).then(([img, fg]) => {
      m.vimg = img;
      buildForeground(m, fg);
      if (m.carSprite) buildCarSprites(m);
      if (m.lanes && sprImg) buildCarTypes(m);
      return m;
    });
    this.jobs.set(id, job);
    job.catch(() => this.jobs.delete(id));   // a failed load may be tried again
    return job;
  },
  /** Doors and street ends lead to these: warm them up while the player looks around. */
  neighbours(id) {
    const m = MAPS[id], out = new Set();
    for (const t of m.triggers || []) out.add(t.to);
    for (const k of ['left', 'right']) if (m.edges && m.edges[k]) out.add(m.edges[k]);
    out.delete(id);
    return [...out];
  },
  prefetchAround(id) {
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
    for (const n of this.neighbours(id)) idle(() => this.load(n).catch(() => {}));
  },
};

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  requestAnimationFrame(loop);
  if (!G.map) return;
  try {
    update(dt);
    render();
    drawHud(dt);
    Guide.frame();
    G.errStreak = 0;
  } catch (err) {
    // never let one bad frame freeze the game, but never hide a broken one either
    reportError(err, 'frame');
    if (++G.errStreak > 90) showCrash();
  }
}

/** Every error is kept (deduplicated) in G.errors and logged once per kind. */
function reportError(err, where) {
  const msg = `${where}: ${(err && err.message) || err}`;
  const rec = G.errors.find((e) => e.msg === msg);
  if (rec) { rec.n++; return; }
  G.errors.push({ msg, n: 1, t: G.t, stack: err && err.stack });
  if (G.errors.length > 30) G.errors.shift();
  console.error('[CITY FM]', msg, err);
}
addEventListener('error', (e) => reportError(e.error || e.message, 'window'));
addEventListener('unhandledrejection', (e) => reportError(e.reason, 'promise'));
/** Many failing frames in a row: say so on screen and offer a way out. */
function showCrash() {
  const el = $('#loading');
  if (!el.classList.contains('hide')) return;
  el.classList.remove('hide');
  el.classList.add('error');
  el.innerHTML = '<div class="msg">描画中にエラーが続いています<br><small></small></div><button>再読み込み</button>';
  el.querySelector('small').textContent = G.errors.length ? G.errors[G.errors.length - 1].msg.slice(0, 120) : '';
  el.querySelector('button').onclick = () => location.reload();
}

// ---------------------------------------------------------------- where you were
Save.part('world', {
  save: () => ({ map: G.map.id, x: Math.round(G.hero.x), y: Math.round(G.hero.y), face: G.hero.face }),
  load: (d) => { G.resume = d && MAPS[d.map] ? d : null; },
});
// keep the save fresh: on every map change (world.js), every 20 s of play, and when the page goes away
setInterval(() => { if (G.mode === 'play' || G.mode === 'chill') Save.write(); }, 20000);
addEventListener('pagehide', () => { if (G.started) Save.write(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.started) Save.write(); });

async function startGame() {
  if (G.mode !== 'title') return;
  audio.init();
  audio.setRain(G.raining, 0.05);
  audio.setOutdoor(G.map.outdoor, 0.05);
  audio.play(0);
  $('#title').classList.add('hide');
  G.mode = 'play';
  G.started = true;
  Save.live = true;
  await wait(700);
  if (G.continued) {
    await say([`${Clock.dateLabel()}、${Clock.speakTime()}。`, bySky('雨の音と、ラジオの声。', 'しずかな夜。ラジオの声だけが聞こえる。', '窓の外は、いい天気。', '窓の外は、しとしと雨。'), '……さて、どこへ行こうかな。']);
  } else {
    await say(bySky(
      ['深夜1時。雨の音と、ラジオの声。', '……少しだけ、夜の街を歩こうかな。'],
      ['深夜1時。窓の外は、しずかな星空。', '……少しだけ、夜の街を歩こうかな。'],
      ['午後3時。窓の外は、いい天気。', '……少しだけ、街を歩こうかな。'],
    ));
  }
  Save.write();
  toast(IS_PC
    ? '矢印キー / WASD：移動（Shiftではや歩き）\nクリック：そこへ歩く　長押し：カーソルの方へ\nSpace / Enter：しらべる・会話を送る'
    : '左下をドラッグ：移動\nマップをタップ：そこへ歩く\nCHECK：しらべる', 5200);
}
$('#title').addEventListener('click', (e) => {
  if (e.target.closest('.newgame')) {
    e.stopPropagation();
    if (confirm('はじめから遊びますか？\n（いまのセーブデータは消えます）')) { Save.wipe(); location.href = location.pathname; }
    return;
  }
  startGame();
});
$('#title').addEventListener('pointerdown', (e) => e.stopPropagation());

async function boot() {
  // looking at the title screen saves nothing: the first write is when you start
  Save.live = false;
  G.continued = Save.load();
  const q = new URLSearchParams(location.search).get('map');
  const startMap = MAPS[q] ? q : G.resume ? G.resume.map : 'home';
  let imgs;
  try {
    imgs = await Promise.all([loadImg('assets/hero_px.png'), loadImg('assets/sprites_v2.png'), MapLoader.load(startMap)]);
  } catch (err) {
    bootFailed(err, '通信状態を確認してください');
    return;
  }
  heroSheet = imgs[0];
  initCast(imgs[1]);
  if (MAPS[startMap].lanes) buildCarTypes(MAPS[startMap]);
  resize();
  // the look of the town comes from the clock and the weather
  const L = worldLook();
  G.sky = L.sky; G.raining = L.raining; G.tint = L.tint;
  setMap(startMap);
  MapLoader.prefetchAround(startMap);
  applySkyUi();
  const sp = G.map.start || G.map.triggers[0].spawn;
  const r = G.resume && G.resume.map === startMap && !q ? G.resume : null;
  // a spot saved under an older layout may now be inside furniture: the nearest safe one
  if (r) { const p = safeSpot(G.map, r.x, r.y); G.hero.x = p.x; G.hero.y = p.y; G.hero.face = r.face || 0; }
  else { G.hero.x = sp.x; G.hero.y = sp.y; G.hero.face = 0; }
  unstickHero();
  updateCamera(0, true);
  if (G.continued) {
    $('#title .start .sp').textContent = 'TAP TO CONTINUE';
    $('#title .start .pc').textContent = 'CLICK / ENTER TO CONTINUE';
    const info = document.createElement('div');
    info.className = 'saveinfo';
    info.textContent = `${Clock.dateLabel()} ${Clock.timeLabel()} ・ ${G.map.title}`;
    const nb = document.createElement('button');
    nb.className = 'newgame';
    nb.textContent = 'はじめから';
    $('#title').append(info, nb);
  }
  Bus.emit('boot');
  G.mode = 'title';
  $('#loading').classList.add('hide');
  audio.onChange();
  requestAnimationFrame(loop);
  // expose for debugging
  // index.html?smoke runs the in-game smoke test (tests/browser/smoke.js)
  if (new URLSearchParams(location.search).has('smoke')) { const t = document.createElement('script'); t.src = 'tests/browser/smoke.js'; document.head.appendChild(t); }
  window.__G = G; window.__audio = audio; window.__dbg = { interact, goTo, enterChill, exitChill, MAPS, update, render, setSky, getItem, bag, toggleBag, MapLoader, reportError, Clock, Weather, Save, Flags, applyWorld };
}

addEventListener('resize', () => resize());
if (window.visualViewport) visualViewport.addEventListener('resize', () => resize());
// content files are listed in js/content/manifest.js; the game starts once they are in
loadContent('').then(boot).catch((err) => bootFailed(err));

/** Something stopped the game from starting: say so, and offer to try again. */
function bootFailed(err, hint) {
  reportError(err, 'boot');
  const el = $('#loading');
  el.classList.remove('hide');
  el.classList.add('error');
  el.innerHTML = '<div class="msg">読み込みに失敗しました<br><small></small></div><button>もう一度</button>';
  el.querySelector('small').textContent = hint || String((err && err.message) || err).slice(0, 140);
  el.querySelector('button').onclick = () => location.reload();
}
