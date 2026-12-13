// =============================================================
//  Weather / time-of-day looks: modes, daylight grading, ambient light
// =============================================================
// ---------------------------------------------------------------- weather / time of day
// rain: rainy night (the pictures as painted) / clear: dry night with moon and
// stars / day: the night pictures re-graded into afternoon light.
const SKY_MODES = ['rain', 'clear', 'day'];
const SKY_INFO = {
  rain: { label: '雨', name: 'RAINY NIGHT ― 雨の夜' },
  clear: { label: '夜', name: 'CLEAR NIGHT ― 晴れた夜' },
  day: { label: '昼', name: 'DAYTIME ― 昼下がり' },
};
/** Pick a line by weather and time: (rainy night, clear night, day[, rainy day]). */
const bySky = (rain, clear, day, dayRain) => (G.sky === 'day' ? (G.raining && dayRain !== undefined ? dayRain : day) : G.sky === 'clear' ? clear : rain);

const DAY_GRADE = { gamma: 0.56, lift: 0.03, blueCut: 0.6, sat: 1.12, maxSat: 1.9, warm: [1.05, 1.02, 0.95] };
/**
 * Night -> afternoon: lift the luminance curve hard, strip most of the blue
 * night cast out of the chroma, keep (and slightly boost) local colour, then a
 * warm daylight white balance. Works on any canvas/image, alpha untouched.
 */
function gradeDay(src) {
  const c = mk(src.width, src.height), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(src, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data, P = DAY_GRADE;
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue;
    let r = a[i] / 255, gg = a[i + 1] / 255, b = a[i + 2] / 255;
    const l = 0.299 * r + 0.587 * gg + 0.114 * b;
    let cr = r - l, cg = gg - l, cb = b - l;
    const blue = cb - (cr + cg) / 2;
    if (blue > 0) { const k = blue * P.blueCut; cb -= k * 0.66; cr += k * 0.33; cg += k * 0.33; }
    const nl = P.lift + (1 - P.lift) * Math.pow(l, P.gamma);
    const s = Math.min(P.maxSat, nl / Math.max(l, 0.03)) * P.sat;
    a[i] = (nl + cr * s) * P.warm[0] * 255;
    a[i + 1] = (nl + cg * s) * P.warm[1] * 255;
    a[i + 2] = (nl + cb * s) * P.warm[2] * 255;
  }
  g.putImageData(d, 0, 0);
  return c;
}
/** Paint daylight over the parts of a picture that show the night outside (sky, sea, windows). */
function washDay(c, Zm, list) {
  const g = c.getContext('2d', { willReadFrequently: true });
  const hex = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  for (const w of list) {
    const x0 = Math.max(0, Math.round(w.r[0] * S * Zm)), y0 = Math.max(0, Math.round(w.r[1] * S * Zm));
    const x1 = Math.min(c.width, Math.round(w.r[2] * S * Zm)), y1 = Math.min(c.height, Math.round(w.r[3] * S * Zm));
    const ww = x1 - x0, hh = y1 - y0;
    if (ww <= 0 || hh <= 0) continue;
    const d = g.getImageData(x0, y0, ww, hh), a = d.data, A = hex(w.top), B = hex(w.bottom);
    for (let y = 0; y < hh; y++) {
      const t = hh > 1 ? y / (hh - 1) : 0;
      const col = [0, 1, 2].map((k) => A[k] + (B[k] - A[k]) * t);
      for (let x = 0; x < ww; x++) {
        const i = (y * ww + x) * 4;
        const l = (0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]) / 255;
        // keep the brightest bits (window frames, lit lamps) a little more
        const k = w.k * (w.keepBright ? Math.max(0, 1 - Math.max(0, l - 0.55) * 2.2) : 1);
        for (let ch = 0; ch < 3; ch++) a[i + ch] = a[i + ch] * (1 - k) + col[ch] * k;
      }
    }
    g.putImageData(d, x0, y0);
  }
  return c;
}
/** Build a map's daytime pictures the first time they are needed. */
function ensureDay(m) {
  if (m.vimgDay) return;
  const Zm = m.vimg.width / m.w;
  m.vimgDay = washDay(gradeDay(m.vimg), Zm, m.dayWash || []);
  const atlases = new Map();
  for (const pc of [...m.fgPieces, ...(m.carPiece ? [m.carPiece] : [])]) {
    if (!atlases.has(pc.img)) atlases.set(pc.img, gradeDay(pc.img));
    pc.imgDay = atlases.get(pc.img);
  }
  const cs = m.carSprite;
  if (cs && cs.sprites) cs.spritesDay = cs.sprites.map((s) => ({ left: gradeDay(s.left), right: gradeDay(s.right) }));
}
/** How much of a light survives in daylight. */
function skyLightK(L, m) {
  if (G.sky !== 'day') return 1;
  // dusk: the shop signs and street lamps come on
  if (G.tint === 'evening') return !m.outdoor ? 0.75 : L.t === 'neon' ? 0.7 : L.t === 'blink' ? 0.8 : 0.45;
  if (!m.outdoor) return L.t === 'neon' ? 0.45 : L.t === 'tv' ? 0.6 : 0.38;
  if (L.t === 'neon') return 0.22;
  if (L.t === 'blink') return 0.55;
  return 0;                                            // street lamps, lit windows, far city lights
}
function ambientOf(m) {
  if (G.sky === 'day') {
    if (G.tint === 'evening') return m.outdoor ? [236, 206, 196] : m.ambient.map((v, i) => Math.round(v + ([226, 200, 190][i] - v) * 0.6));
    if (m.outdoor) return G.raining ? [226, 230, 236] : [255, 252, 244];
    return m.ambient.map((v, i) => Math.round(v + ([250, 244, 232][i] - v) * 0.72));
  }
  if (G.sky === 'clear' && m.outdoor) return m.ambient.map((v, i) => Math.min(255, v + [14, 14, 12][i]));
  return m.ambient;
}
