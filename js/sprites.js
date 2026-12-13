// =============================================================
//  Sprite processing & procedural pixel bitmaps
// =============================================================
const mk = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
};

// Hero frame geometry in pixels. assets/hero_px.png is the 4x4 walk sheet
// (rows: down, up, left, right) at one art pixel = one virtual pixel,
// built by tools/build_px.html from the cut-out hero sheet.
const HERO = { W: 36, H: 56, FX: 18, FY: 54 };

/** Build a canvas from a string bitmap + palette. */
function bitmap(rows, pal) {
  const h = rows.length, w = rows[0].length;
  const c = mk(w, h), g = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const col = pal[rows[y][x]];
      if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    }
  }
  return c;
}

const BUBBLE_PAL = { k: '#1a1030', w: '#fff8f0', p: '#ff3d9a', c: '#18b8e0', s: '#d8cce8' };
const BUBBLE_EXCLAIM = bitmap([
  '.kkkkkkkkkk.',
  'kwwwwwwwwwwk',
  'kwwwwppwwwwk',
  'kwwwwppwwwwk',
  'kwwwwppwwwwk',
  'kwwwwppwwwwk',
  'kwwwwwwwwwwk',
  'kwwwwppwwwwk',
  'kswwwwwwwwsk',
  '.kkkkwwkkkk.',
  '.....kwk....',
  '......k.....',
], BUBBLE_PAL);
const BUBBLE_NOTE = bitmap([
  '.kkkkkkkkkk.',
  'kwwwwwwwwwwk',
  'kwwwwwccwwwk',
  'kwwwwwcwcwwk',
  'kwwwwwcwwcwk',
  'kwwwwwcwwwwk',
  'kwwwcccwwwwk',
  'kwwwcccwwwwk',
  'kswwwwwwwwsk',
  '.kkkkwwkkkk.',
  '.....kwk....',
  '......k.....',
], BUBBLE_PAL);

const NOTE_ROWS = [
  '..kk.',
  '..k.k',
  '..k..',
  '..k..',
  'kkk..',
  'kkk..',
];
const NOTE_SPRITES = ['#ff5fb4', '#4ff0ff', '#ffe35a', '#9dff7a'].map((c) => bitmap(NOTE_ROWS, { k: c }));

/** Pixel ring / disc on a small canvas (for the virtual pad). */
function pixelCircle(n, ring, fill, stroke, highlight) {
  const c = mk(n, n), g = c.getContext('2d');
  const r = n / 2 - 0.5;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const d = Math.hypot(x - r, y - r);
      if (d > r + 0.3) continue;
      if (d > r - 1.2) { g.fillStyle = stroke; }
      else if (ring && d > r - ring) { g.fillStyle = fill; }
      else if (!ring) {
        g.fillStyle = highlight && x + y < r * 1.1 && d < r * 0.75 ? highlight : fill;
      } else continue;
      g.fillRect(x, y, 1, 1);
    }
  }
  if (ring) {
    // direction ticks
    g.fillStyle = stroke;
    const m = Math.floor(n / 2);
    g.fillRect(m - 1, 3, 2, 2); g.fillRect(m - 1, n - 5, 2, 2);
    g.fillRect(3, m - 1, 2, 2); g.fillRect(n - 5, m - 1, 2, 2);
  }
  return c;
}

const lightCache = new Map();
/** Soft radial light sprite (cached per colour). */
function lightSprite(col) {
  let c = lightCache.get(col);
  if (c) return c;
  c = mk(64, 64);
  const g = c.getContext('2d');
  const n = parseInt(col.slice(1), 16);
  const rgb = `${n >> 16},${(n >> 8) & 255},${n & 255}`;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${rgb},1)`);
  gr.addColorStop(0.22, `rgba(${rgb},.62)`);
  gr.addColorStop(0.5, `rgba(${rgb},.22)`);
  gr.addColorStop(0.78, `rgba(${rgb},.06)`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  lightCache.set(col, c);
  return c;
}
