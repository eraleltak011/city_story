// =============================================================
//  HUD canvases: cassette and equalizer
// =============================================================
// ================================================================ HUD canvases
const tape = $('#tape').getContext('2d');
const eq = $('#eq').getContext('2d');
const bands = new Float32Array(14), eqLv = new Float32Array(14), eqPk = new Float32Array(14);
function drawHud(dt) {
  // cassette
  const g = tape;
  g.clearRect(0, 0, 48, 30);
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  r(1, 1, 46, 28, '#0c0818');
  r(2, 2, 44, 26, '#3a2a6a');
  r(4, 4, 40, 9, '#f4ead8');
  r(4, 9, 40, 2, '#ff4fb0');
  r(4, 11, 40, 1, '#3ff0ff');
  r(6, 5, 14, 1, '#6a5a8a'); r(6, 7, 20, 1, '#6a5a8a');
  r(36, 5, 6, 3, '#ff4fb0');
  r(11, 14, 26, 9, '#0c0818');
  // tape spool amounts
  r(13, 15, 22, 7, '#2a1a1a');
  for (const [cx, cy] of [[17, 18], [31, 18]]) {
    r(cx - 3, cy - 2, 7, 5, '#e9e2ff');
    r(cx - 2, cy - 3, 5, 7, '#e9e2ff');
    r(cx - 1, cy - 1, 3, 3, '#0c0818');
    const a = G.reel;
    for (let k = 0; k < 3; k++) {
      const aa = a + (k * Math.PI * 2) / 3;
      r(cx + Math.round(Math.cos(aa) * 2), cy + Math.round(Math.sin(aa) * 2), 1, 1, '#6a5aa0');
    }
  }
  r(10, 24, 28, 4, '#251a48');
  r(14, 25, 2, 2, '#0c0818'); r(32, 25, 2, 2, '#0c0818');
  // EQ meter
  audio.bands(14, bands);
  const e = eq;
  e.clearRect(0, 0, 43, 20);
  for (let i = 0; i < 14; i++) {
    const target = audio.playing ? Math.min(1, bands[i] * 1.15) : 0;
    eqLv[i] = target > eqLv[i] ? target : Math.max(0, eqLv[i] - dt * 1.8);
    eqPk[i] = Math.max(eqLv[i], eqPk[i] - dt * 0.5);
    const lv = Math.round(eqLv[i] * 10);
    for (let k = 0; k < 10; k++) {
      e.fillStyle = k < lv ? (k < 6 ? '#3dff7a' : k < 8 ? '#ffe35a' : '#ff4fb0') : 'rgba(255,255,255,.08)';
      e.fillRect(1 + i * 3, 19 - k * 2 - 1, 2, 1);
    }
    const pk = Math.round(eqPk[i] * 10) - 1;
    if (pk >= 0 && audio.playing) { e.fillStyle = '#fff'; e.fillRect(1 + i * 3, 19 - pk * 2 - 1, 2, 1); }
  }
}
