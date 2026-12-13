// =============================================================
//  Time & weather in the world: the look of the town follows the clock
//  and the weather, and the HUD button opens the time panel (weather,
//  jump to a time of day, how fast time runs).
// =============================================================
const skyBtn = $('#hud button.sky');

/** Which picture set, tint and rain the current time and weather call for. */
function worldLook() {
  const raining = Weather.now() === 'rain';
  const phase = Clock.phase;
  const sky = Clock.daylight ? 'day' : raining ? 'rain' : 'clear';
  const tint = phase === 'morning' ? 'morning' : phase === 'evening' ? 'evening' : phase === 'late' ? 'late' : null;
  return { sky, raining, tint };
}

function applySkyUi() {
  document.body.dataset.sky = G.raining ? 'rain' : G.sky;
  skyBtn.textContent = `${G.raining ? '雨' : Clock.daylight ? '晴' : '夜'} ${Clock.timeLabel()}`;
  skyBtn.setAttribute('aria-label', `時間と天気：${Clock.dateLabel()} ${Clock.timeLabel()} ${G.raining ? '雨' : '晴れ'}`);
}

/**
 * Bring the screen in line with the clock and the weather. A change of
 * pictures (night <-> day) fades through black; a change of tint or rain
 * alone just happens.
 */
async function applyWorld(opts = {}) {
  const L = worldLook();
  const repaint = L.sky !== G.sky;
  const rainChange = L.raining !== G.raining;
  G.tint = L.tint;
  if (!repaint && !rainChange) { applySkyUi(); return; }
  if (G.skyBusy) { G.worldDirty = true; return; }
  G.skyBusy = true;
  const fade = repaint && !opts.instant && (G.mode === 'play' || G.mode === 'chill');
  if (fade) { $('#fade').classList.add('on'); await wait(380); }
  G.sky = L.sky;
  G.raining = L.raining;
  if (G.sky === 'day' && G.map) ensureDay(G.map);
  if (G.map) { refreshCast(G.map); unstickHero(); if (G.map.windowGlass) initGlass(); }
  G.ripples = []; G.splashes = [];
  audio.setRain(G.raining);
  applySkyUi();
  if (fade) { await wait(120); $('#fade').classList.remove('on'); }
  if (opts.toast !== false && (repaint || rainChange)) toast(`${Clock.dateLabel()} ${Clock.timeLabel()}\n${Clock.phaseInfo.name}・${G.raining ? '雨' : '晴れ'}`, 1800);
  G.skyBusy = false;
  if (G.worldDirty) { G.worldDirty = false; applyWorld(opts); }
}

// time passes: keep the HUD clock current, and repaint at the phase edges
// (only while you walk or sit: never in the middle of a dialog or a door)
Clock.on((ch) => {
  if (ch.minute && Math.floor(Clock.tod) % 5 === 0) applySkyUi();
  if (ch.phase || ch.hour) G.worldDirty = true;
  if (ch.day) Bus.emit('day', Clock.day);
  if (ch.phase) Bus.emit('phase', Clock.phase);
});
Bus.on('tick', () => {
  if (G.worldDirty && !G.skyBusy && (G.mode === 'play' || G.mode === 'chill')) { G.worldDirty = false; applyWorld(); }
});

/**
 * Quick looks (the T key, the smoke test): rainy night / clear night / day.
 * They move the clock forward to that time of day and set the weather.
 */
async function setSky(mode) {
  // a repaint already under way (the clock crossed into a new phase): switch right after it
  for (let i = 0; i < 60 && G.skyBusy; i++) await wait(50);
  if (G.skyBusy || G.mode === 'transition') return;
  if (mode === 'day') { if (!Clock.daylight) Clock.advanceTo('noon'); Weather.set(Weather.now() === 'rain' ? 'clear' : null); }
  else {
    if (Clock.daylight) Clock.advanceTo('night');
    Weather.set(mode === 'rain' ? 'rain' : 'clear');
  }
  G.worldDirty = false;
  await applyWorld();
  Save.soon();
}
const cycleSky = () => setSky(SKY_MODES[(SKY_MODES.indexOf(G.raining ? 'rain' : G.sky) + 1) % SKY_MODES.length]);

// ---------------------------------------------------------------- the time panel
const TimePanel = {
  el: null,
  init() {
    const el = (this.el = document.createElement('div'));
    el.id = 'timePanel';
    el.className = 'ui';
    el.hidden = true;
    el.innerHTML = `
      <div class="now"><b class="date"></b><span class="time"></span><span class="phase"></span></div>
      <div class="row"><span class="k">天気</span>
        <button data-w="rain">雨</button><button data-w="clear">晴れ</button><button data-w="auto">予報どおり</button></div>
      <div class="row"><span class="k">時間</span>
        ${PHASES.map((p) => `<button data-p="${p.id}">${p.name}</button>`).join('')}</div>
      <div class="row"><span class="k">時の流れ</span>
        ${Object.keys(Clock.SPEEDS).map((s) => `<button data-s="${s}">${Clock.SPEED_NAMES[s]}</button>`).join('')}</div>
      <div class="fc"></div>
      <div class="hint">時間は先にだけ進みます。「止める」なら、好きなだけ散歩できます。</div>
      <button class="close">とじる</button>`;
    frame.appendChild(el);
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      audio.click();
      if (b.classList.contains('close')) { this.toggle(false); return; }
      if (b.dataset.w) Weather.set(b.dataset.w === 'auto' ? null : b.dataset.w);
      if (b.dataset.p) Clock.advanceTo(b.dataset.p);
      if (b.dataset.s) { Clock.speed = b.dataset.s; Settings.v.clock = b.dataset.s; Settings.store(); }
      this.paint();
      Save.soon();
      if (b.dataset.w || b.dataset.p) { this.toggle(false); G.worldDirty = false; await applyWorld(); }
    });
  },
  paint() {
    const q = (s) => this.el.querySelector(s);
    q('.date').textContent = Clock.dateLabel();
    q('.time').textContent = Clock.timeLabel();
    q('.phase').textContent = `${Clock.phaseInfo.name}・${Weather.now() === 'rain' ? '雨' : '晴れ'}`;
    const ov = Weather.override && Weather.override.day === Clock.day ? Weather.override.w : 'auto';
    for (const b of this.el.querySelectorAll('[data-w]')) b.classList.toggle('on', b.dataset.w === ov);
    for (const b of this.el.querySelectorAll('[data-p]')) b.classList.toggle('on', b.dataset.p === Clock.phase);
    for (const b of this.el.querySelectorAll('[data-s]')) b.classList.toggle('on', b.dataset.s === Clock.speed);
    q('.fc').textContent = `CITY FM の予報 ― 明日 ${Clock.dateLabel(Clock.day + 1)}：${Weather.describe(Clock.day + 1)}`;
  },
  toggle(force) {
    if (!this.el) this.init();
    const open = force ?? this.el.hidden;
    if (open && G.mode !== 'play') return;
    this.el.hidden = !open;
    if (open) { this.paint(); G.mode = 'panel'; endJoy(); G.path = null; G.marker = null; }
    else if (G.mode === 'panel') G.mode = 'play';
  },
};
