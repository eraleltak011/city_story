// =============================================================
//  Weather / time-of-day switch (the HUD button)
// =============================================================
// ================================================================ weather / time switch
const skyBtn = $('#hud button.sky');
function applySkyUi() {
  document.body.dataset.sky = G.sky;
  skyBtn.textContent = SKY_INFO[G.sky].label;
  skyBtn.setAttribute('aria-label', `天気・時間：${SKY_INFO[G.sky].name}`);
}
async function setSky(mode) {
  if (G.skyBusy || G.mode === 'transition' || mode === G.sky) return;
  G.skyBusy = true;
  const fade = G.mode === 'play' || G.mode === 'chill';
  if (fade) { $('#fade').classList.add('on'); await wait(380); }
  G.sky = mode;
  try { localStorage.setItem('cityfm.sky', mode); } catch (e) { /* private mode */ }
  if (mode === 'day') ensureDay(G.map);
  refreshCast(G.map);
  unstickHero();
  G.ripples = []; G.splashes = [];
  if (G.map.windowGlass) initGlass();
  audio.setRain(mode === 'rain');
  applySkyUi();
  if (fade) { await wait(120); $('#fade').classList.remove('on'); }
  toast(SKY_INFO[mode].name, 1800);
  G.skyBusy = false;
}
const cycleSky = () => setSky(SKY_MODES[(SKY_MODES.indexOf(G.sky) + 1) % SKY_MODES.length]);
