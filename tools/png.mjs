// Minimal PNG read / write for the map tools (8-bit RGB / RGBA, not interlaced).
import { inflateSync, deflateSync } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';

const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (buf) => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };

/** A file path or the bytes of a PNG -> { w, h, data: Uint8Array RGBA } */
export function readPng(path) {
  const b = Buffer.isBuffer(path) ? path : readFileSync(path);
  let p = 8, w = 0, h = 0, type = 0, depth = 0;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); depth = d[8]; type = d[9]; if (d[12]) throw new Error('interlaced PNG'); }
    if (t === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  if (depth !== 8 || (type !== 6 && type !== 2)) throw new Error(`unsupported PNG ${Buffer.isBuffer(path) ? '(bytes)' : path} (type ${type}, depth ${depth})`);
  const bpp = type === 6 ? 4 : 3, stride = w * bpp;
  const raw = inflateSync(Buffer.concat(idat));
  const px = new Uint8Array(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, row = y * stride, prev = row - stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[row + x - bpp] : 0, up = y ? px[prev + x] : 0, c = x >= bpp && y ? px[prev + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a;
      else if (f === 2) v += up;
      else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      px[row + x] = v & 255;
    }
  }
  if (bpp === 4) return { w, h, data: px };
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) { data[i * 4] = px[i * 3]; data[i * 4 + 1] = px[i * 3 + 1]; data[i * 4 + 2] = px[i * 3 + 2]; data[i * 4 + 3] = 255; }
  return { w, h, data };
}

/**
 * Write 8-bit RGBA, or RGB when every pixel is opaque, choosing the PNG row
 * filter per line (the usual "minimum sum of absolute differences" pick), so
 * detailed artwork stays lossless without being needlessly large.
 */
export function writePng(path, { w, h, data }) {
  let opaque = true;
  for (let i = 3; i < data.length; i += 4) if (data[i] !== 255) { opaque = false; break; }
  const bpp = opaque ? 3 : 4, stride = w * bpp;
  const px = new Uint8Array(stride * h);
  for (let i = 0, j = 0; i < w * h; i++) { px[j++] = data[i * 4]; px[j++] = data[i * 4 + 1]; px[j++] = data[i * 4 + 2]; if (!opaque) px[j++] = data[i * 4 + 3]; }
  const raw = Buffer.alloc((stride + 1) * h), line = new Uint8Array(stride);
  for (let y = 0; y < h; y++) {
    const row = y * stride, prev = row - stride;
    let best = 0, bestSum = Infinity, bestLine = null;
    for (let f = 0; f < 5; f++) {
      let sum = 0;
      for (let x = 0; x < stride; x++) {
        const a = x >= bpp ? px[row + x - bpp] : 0, up = y ? px[prev + x] : 0, c = x >= bpp && y ? px[prev + x - bpp] : 0;
        let p = 0;
        if (f === 1) p = a; else if (f === 2) p = up; else if (f === 3) p = (a + up) >> 1;
        else if (f === 4) { const q = a + up - c, pa = Math.abs(q - a), pb = Math.abs(q - up), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
        const v = (px[row + x] - p) & 255;
        line[x] = v; sum += v < 128 ? v : 256 - v;
      }
      if (sum < bestSum) { bestSum = sum; best = f; bestLine = line.slice(); }
    }
    raw[y * (stride + 1)] = best;
    Buffer.from(bestLine.buffer).copy(raw, y * (stride + 1) + 1);
  }
  const chunk = (t, d) => {
    const head = Buffer.alloc(8); head.writeUInt32BE(d.length, 0); head.write(t, 4, 'latin1');
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(t, 'latin1'), d])), 0);
    return Buffer.concat([head, d, crc]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = opaque ? 2 : 6;
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}

/** A small RGBA canvas with the few drawing calls the map tools need. */
export class Pix {
  constructor(w, h, data) { this.w = w; this.h = h; this.data = data || new Uint8Array(w * h * 4); }
  static from(img, scale = 1) {
    const p = new Pix(img.w * scale, img.h * scale);
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      const s = (((y / scale) | 0) * img.w + ((x / scale) | 0)) * 4, d = (y * p.w + x) * 4;
      p.data[d] = img.data[s]; p.data[d + 1] = img.data[s + 1]; p.data[d + 2] = img.data[s + 2]; p.data[d + 3] = 255;
    }
    return p;
  }
  dim(k) { for (let i = 0; i < this.data.length; i += 4) { this.data[i] *= k; this.data[i + 1] *= k; this.data[i + 2] *= k; } }
  blend(x, y, [r, g, b], a) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, d = this.data;
    d[i] += (r - d[i]) * a; d[i + 1] += (g - d[i + 1]) * a; d[i + 2] += (b - d[i + 2]) * a;
  }
  fill(x0, y0, x1, y1, c, a = 1) {
    for (let y = Math.max(0, Math.round(y0)); y < Math.min(this.h, Math.round(y1)); y++) for (let x = Math.max(0, Math.round(x0)); x < Math.min(this.w, Math.round(x1)); x++) this.blend(x, y, c, a);
  }
  rect(x0, y0, x1, y1, c, a = 1, t = 1) {
    this.fill(x0, y0, x1, y0 + t, c, a); this.fill(x0, y1 - t, x1, y1, c, a);
    this.fill(x0, y0 + t, x0 + t, y1 - t, c, a); this.fill(x1 - t, y0 + t, x1, y1 - t, c, a);
  }
  dashH(x0, x1, y, c, a = 1, t = 1) { for (let x = Math.round(x0); x < x1; x += 6) this.fill(x, y, Math.min(x1, x + 3), y + t, c, a); }
  line(x0, y0, x1, y1, c, a = 1, t = 1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; this.fill(x - t / 2, y - t / 2, x + t / 2 + 0.5, y + t / 2 + 0.5, c, a); }
  }
  dot(x, y, r, c, a = 1) { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) this.blend(x + dx, y + dy, c, a); }
  /** 3 x 5 pixel font, scaled by k: digits, A-Z, a few signs. */
  text(x, y, s, c, k = 2, bg = [0, 0, 0]) {
    const str = String(s).toUpperCase();
    this.fill(x - k, y - k, x + str.length * 4 * k + k, y + 6 * k, bg, 0.75);
    for (const ch of str) {
      const g = FONT[ch];
      if (g) for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (g[r] & (4 >> q)) this.fill(x + q * k, y + r * k, x + q * k + k, y + r * k + k, c, 1);
      x += 4 * k;
    }
  }
  save(path) { writePng(path, this); }
}

const FONT = {
  0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1],
  5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7],
  A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [7, 4, 4, 4, 7], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7],
  F: [7, 4, 6, 4, 4], G: [7, 4, 5, 5, 7], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 7],
  K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [7, 5, 5, 5, 7],
  P: [7, 5, 7, 4, 4], Q: [7, 5, 5, 7, 1], R: [7, 5, 6, 5, 5], S: [7, 4, 7, 1, 7], T: [7, 2, 2, 2, 2],
  U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5], Y: [5, 5, 2, 2, 2],
  Z: [7, 1, 2, 4, 7], '-': [0, 0, 7, 0, 0], '.': [0, 0, 0, 0, 2], ':': [0, 2, 0, 2, 0], '/': [1, 1, 2, 4, 4],
  '>': [4, 2, 1, 2, 4], '<': [1, 2, 4, 2, 1], '#': [5, 7, 5, 7, 5], '_': [0, 0, 0, 0, 7], ' ': [0, 0, 0, 0, 0],
};
