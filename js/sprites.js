// =============================================================
//  Sprite processing & procedural pixel bitmaps
// =============================================================
const mk = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
};

// Hero frame geometry in "art pixels" (after pixelisation)
const HERO = { W: 36, H: 56, FX: 18, FY: 54, D: 8 };

/**
 * Removes the cream background (and the baked soft shadow) by flood filling
 * from each cell border, then pixelises every 512px cell down to a crisp
 * 36x56 art-pixel frame with a binary alpha channel.
 * Returns a 4x4 sheet canvas (rows: down, up, left, right).
 */
function processHero(img) {
  const cw = img.width / 4, ch = img.height / 4;
  const f = cw / 512;
  const D = HERO.D * f;
  const X0 = Math.round(112 * f), Y0 = Math.round(40 * f);
  const CW = Math.round(HERO.W * D), CH = Math.round(HERO.H * D);

  const src = mk(img.width, img.height);
  const sg = src.getContext('2d', { willReadFrequently: true });
  sg.drawImage(img, 0, 0);
  const all = sg.getImageData(0, 0, img.width, img.height).data;
  const IW = img.width;

  // background reference = average of the 4 sheet corners
  const bg = [0, 0, 0];
  for (const [x, y] of [[2, 2], [IW - 3, 2], [2, img.height - 3], [IW - 3, img.height - 3]]) {
    const i = (y * IW + x) * 4;
    bg[0] += all[i] / 4; bg[1] += all[i + 1] / 4; bg[2] += all[i + 2] / 4;
  }

  const out = mk(HERO.W * 4, HERO.H * 4);
  const og = out.getContext('2d');
  const od = og.createImageData(out.width, out.height);
  const mask = new Uint8Array(CW * CH); // 1 = background
  const stack = new Int32Array(CW * CH);

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const ox = Math.round(c * cw) + X0, oy = Math.round(r * ch) + Y0;
      const pix = (i) => ((oy + ((i / CW) | 0)) * IW + ox + (i % CW)) * 4;
      const bgLike = (i) => {
        const p = pix(i);
        const R = all[p], G = all[p + 1], B = all[p + 2];
        const d = Math.abs(R - bg[0]) + Math.abs(G - bg[1]) + Math.abs(B - bg[2]);
        if (d < 46) return true;
        const mx = Math.max(R, G, B), mn = Math.min(R, G, B);
        const lum = (R + G + B) / 3;
        return mx - mn < 34 && lum > 168 && d < 150; // soft grey drop shadow
      };
      mask.fill(0);
      let sp = 0;
      const push = (i) => { if (!mask[i] && bgLike(i)) { mask[i] = 1; stack[sp++] = i; } };
      for (let x = 0; x < CW; x++) { push(x); push((CH - 1) * CW + x); }
      for (let y = 0; y < CH; y++) { push(y * CW); push(y * CW + CW - 1); }
      while (sp) {
        const i = stack[--sp];
        const x = i % CW, y = (i / CW) | 0;
        if (x > 0) push(i - 1);
        if (x < CW - 1) push(i + 1);
        if (y > 0) push(i - CW);
        if (y < CH - 1) push(i + CW);
      }
      // pixelise: majority alpha, mean colour of foreground samples
      for (let ay = 0; ay < HERO.H; ay++) {
        for (let ax = 0; ax < HERO.W; ax++) {
          let n = 0, sr = 0, sg2 = 0, sb = 0, tot = 0;
          const y0 = Math.round(ay * D), y1 = Math.round((ay + 1) * D);
          const x0 = Math.round(ax * D), x1 = Math.round((ax + 1) * D);
          for (let y = y0; y < y1; y++) {
            for (let x = x0; x < x1; x++) {
              tot++;
              const i = y * CW + x;
              if (mask[i]) continue;
              const p = pix(i);
              n++; sr += all[p]; sg2 += all[p + 1]; sb += all[p + 2];
            }
          }
          const o = (((r * HERO.H + ay) * out.width) + c * HERO.W + ax) * 4;
          if (n >= tot * 0.45) {
            od.data[o] = sr / n; od.data[o + 1] = sg2 / n; od.data[o + 2] = sb / n; od.data[o + 3] = 255;
          }
        }
      }
    }
  }
  og.putImageData(od, 0, 0);
  return out;
}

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

/** 80s sedan, side view, 48x18 art px. */
function makeCar(body, shade, faceRight) {
  const c = mk(48, 18), g = c.getContext('2d');
  const r = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  r(3, 16, 42, 2, 'rgba(0,0,0,.35)');
  r(13, 2, 21, 1, '#141022');
  r(11, 3, 1, 5, '#141022'); r(35, 3, 1, 5, '#141022');
  r(0, 7, 48, 1, '#141022');
  r(12, 3, 23, 5, body);
  r(14, 4, 9, 3, '#1b2444'); r(25, 4, 9, 3, '#1b2444');
  r(15, 4, 3, 1, '#9ab4e8'); r(26, 4, 3, 1, '#9ab4e8');
  r(1, 8, 46, 6, body);
  r(1, 8, 46, 1, 'rgba(255,255,255,.35)');
  r(2, 10, 44, 1, 'rgba(255,255,255,.18)');
  r(1, 13, 46, 1, shade);
  r(0, 11, 2, 3, '#c8c8d4'); r(46, 11, 2, 3, '#c8c8d4');
  r(46, 8, 2, 2, '#fff6c8');
  r(0, 8, 2, 2, '#ff3030');
  for (const wx of [7, 33]) {
    r(wx, 12, 8, 5, '#0e0e14');
    r(wx + 2, 13, 4, 3, '#4e4e5a');
    r(wx + 3, 14, 2, 1, '#9a9aa8');
  }
  if (faceRight) return c;
  const f = mk(48, 18), fg = f.getContext('2d');
  fg.translate(48, 0); fg.scale(-1, 1); fg.drawImage(c, 0, 0);
  return f;
}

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
