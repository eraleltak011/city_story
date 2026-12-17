// =============================================================
//  High-resolution record sleeves and portraits for the close-up screens.
//
//  node tools/build_hires.mjs
//
//  Cuts from the original sheets in assets/src/ (the asset packs' sheets,
//  ~2720 x 1530 each) and writes, without redrawing anything:
//    assets/hires/rec/<id>.png     the sleeve at the sheet's own size (~360 px)
//    assets/hires/rec/<id>_s.png   a 128 px copy for lists and the sleeves behind
//    assets/hires/face/<id>.png    the portrait, 256 px
//  The map sprites (js/sprite_atlas.js) stay as they are: these are only for
//  the record viewer, the dialog face and other close-ups.
//  macOS: the JPEG sheets are decoded with `sips` (built in).
// =============================================================
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readPng, writePng } from './png.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets', 'hires');

/** A sheet from assets/src, decoded once. */
const sheets = new Map();
function sheet(name) {
  if (sheets.has(name)) return sheets.get(name);
  const dir = mkdtempSync(path.join(tmpdir(), 'cityfm-'));
  try {
    const png = path.join(dir, 'sheet.png');
    execFileSync('sips', ['-s', 'format', 'png', path.join(ROOT, 'assets', 'src', `${name}.jpg`), '--out', png], { stdio: 'ignore' });
    const img = readPng(png);
    sheets.set(name, img);
    return img;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

const crop = (img, x0, y0, x1, y1) => {
  const w = x1 - x0, h = y1 - y0, data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) data.set(img.data.subarray(((y0 + y) * img.w + x0) * 4, ((y0 + y) * img.w + x1) * 4), y * w * 4);
  return { w, h, data };
};
/** Box-filter downscale: every source pixel counts by the area it covers (no sharpening, no blur beyond the scale). */
function shrink(img, W, H) {
  const out = new Uint8Array(W * H * 4), sx = img.w / W, sy = img.h / H;
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const x0 = X * sx, x1 = x0 + sx, y0 = Y * sy, y1 = y0 + sy;
    const acc = [0, 0, 0, 0]; let tot = 0;
    for (let y = Math.floor(y0); y < Math.ceil(y1); y++) {
      const wy = Math.min(y + 1, y1) - Math.max(y, y0);
      for (let x = Math.floor(x0); x < Math.ceil(x1); x++) {
        const wx = Math.min(x + 1, x1) - Math.max(x, x0), k = wx * wy, i = (y * img.w + x) * 4;
        for (let c = 0; c < 4; c++) acc[c] += img.data[i + c] * k;
        tot += k;
      }
    }
    for (let c = 0; c < 4; c++) out[(Y * W + X) * 4 + c] = Math.round(acc[c] / tot);
  }
  return { w: W, h: H, data: out };
}

/**
 * The sleeve inside a box that also holds the disc poking out on the right.
 * Every sleeve on these sheets is the same square (SLEEVE px); its top-left
 * corner is where the artwork starts when you come in from the plain paper
 * background (the disc is always on the right, so it never gets in the way).
 */
const SLEEVE = 366;
function findSleeve(img, [bx0, by0, bx1, by1]) {
  const bg = img.data.subarray(0, 3);
  const off = (x, y) => { const i = (y * img.w + x) * 4; return Math.abs(img.data[i] - bg[0]) + Math.abs(img.data[i + 1] - bg[1]) + Math.abs(img.data[i + 2] - bg[2]) > 36; };
  // most common first hit over a few lines, so a stray pixel cannot move the edge
  const vote = (hits) => { const n = {}; for (const h of hits) n[h] = (n[h] || 0) + 1; return +Object.entries(n).sort((a, b) => b[1] - a[1])[0][0]; };
  const midY = (by0 + by1) >> 1;
  const left = vote([-40, -20, 0, 20, 40].map((d) => { let x = bx0; while (x < bx1 && !off(x, midY + d)) x++; return x; }));
  const top = vote([60, 120, 180, 240].map((d) => { let y = by0; while (y < by1 && !off(left + d, y)) y++; return y; }));
  return [left, top, left + SLEEVE, top + SLEEVE];
}

// ---------------------------------------------------------------- sleeves
const SLEEVES = [
  ...['rec_sunset', 'rec_highway', 'rec_pool', 'rec_tower2', 'rec_coast', 'rec_tropical', 'rec_lady', 'rec_rain', 'rec_pier', 'rec_deck']
    .map((id, i) => [id, 'vinyl_sleeves_and_discs_15', [[60, 560, 1100, 1610, 2130][i % 5], i < 5 ? 90 : 560, [560, 1060, 1550, 2050, 2560][i % 5], i < 5 ? 500 : 970]]),
  ...['rec_game', 'rec_sento', 'rec_tower', 'rec_ramen', 'rec_bay']
    .map((id, i) => [id, 'collection_vinyl_cassettes_15', [[80, 570, 1100, 1610, 2120][i], 100, [570, 1060, 1550, 2040, 2540][i], 520]]),
];
// ---------------------------------------------------------------- portraits (inside their frames)
// the frame positions are the ones tools/build_sprites.html uses, measured on a 2576 px wide copy
const K = 2720 / 2576, k = (r) => r.map((v) => Math.round(v * K));
const FACES = [
  ...[['pt_hero_happy', 135, 150], ['pt_hero_wow', 735, 150], ['pt_hero_calm', 1330, 150], ['pt_hero_think', 1925, 150],
    ['pt_owner', 135, 775], ['pt_master', 735, 775], ['pt_waitress', 1330, 775], ['pt_cat', 1925, 775]]
    .map(([id, x, y]) => [id, 'portraits_8', k([x + 26, y + 30, x + 486, y + 490])]),
  ...[['pt_hero_smug', 100, 145], ['pt_hero_sleepy', 717, 145], ['pt_hero_sparkle', 1334, 145], ['pt_hero_blush', 1951, 145],
    ['pt_kenji', 100, 775], ['pt_grandma', 717, 775], ['pt_ramen', 1334, 775], ['pt_yankee', 1951, 775]]
    .map(([id, x, y]) => [id, 'portraits_extra_8', k([x + 24, y + 24, x + 502, y + 502])]),
];

mkdirSync(path.join(OUT, 'rec'), { recursive: true });
mkdirSync(path.join(OUT, 'face'), { recursive: true });
const report = [];
for (const [id, inner, box] of SLEEVES) {
  const img = sheet(inner);
  const [x0, y0, x1, y1] = findSleeve(img, box);
  // a square sleeve: trim the longer side evenly
  const s = Math.min(x1 - x0, y1 - y0), cx = x0 + Math.floor((x1 - x0 - s) / 2), cy = y0 + Math.floor((y1 - y0 - s) / 2);
  const full = crop(img, cx, cy, cx + s, cy + s);
  writePng(path.join(OUT, 'rec', `${id}.png`), full);
  writePng(path.join(OUT, 'rec', `${id}_s.png`), shrink(full, 128, 128));
  report.push(`${id}: ${s}px from ${inner} [${cx}, ${cy}]`);
}
for (const [id, inner, [x0, y0, x1, y1]] of FACES) {
  const img = sheet(inner);
  writePng(path.join(OUT, 'face', `${id}.png`), shrink(crop(img, x0, y0, x1, y1), 256, 256));
  report.push(`${id}: 256px from ${x1 - x0}px`);
}
console.log(report.join('\n'));
