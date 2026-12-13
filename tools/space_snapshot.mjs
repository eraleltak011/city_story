// Draws every map's picture with its collision, doors, interactions, people,
// foreground pieces and an aisle-width heat map, for checking the space by eye.
//   node tools/space_snapshot.mjs [outDir] [mapId ...] [--plain]
// Colours: heat map red < 16 px < orange < 24 < yellow < 40 < green < 56 (virtual px);
// purple = floor the feet fit on but can never reach; red boxes = collision;
// white = walk area; green = door triggers; blue = interaction zones, cyan dot =
// where the hero stands to use it; magenta = tap area; orange = foreground pieces
// with their sort line dashed; yellow = people and their walks.
import { mkdirSync } from 'node:fs';
import { loadWorld } from '../tests/harness.mjs';
import { readPng, Pix } from './png.mjs';

const args = process.argv.slice(2);
const plain = args.includes('--plain');
// --crop x0,y0,x1,y1 (display units) --scale n : a close-up with a 50-unit grid, for reading coordinates
const ci = args.indexOf('--crop'), si = args.indexOf('--scale');
const crop = ci >= 0 ? args[ci + 1].split(',').map(Number) : null;
const scale = si >= 0 ? Number(args[si + 1]) : null;
const rest = args.filter((a, i) => !a.startsWith('--') && (ci < 0 || i !== ci + 1) && (si < 0 || i !== si + 1));
const out = rest[0] || 'space_shots';
const only = rest.slice(1);
mkdirSync(out, { recursive: true });

const W = loadWorld();
const MAPS = W.g('MAPS'), FG = W.g('FG_ATLAS'), RES = W.g('RESIDENTS'), spaceReport = W.g('spaceReport'), S = W.g('S');
const RED = [255, 40, 70], ORANGE = [255, 150, 40], YELLOW = [255, 225, 60], GREEN = [70, 230, 110], LIME = [150, 240, 150];
const BLUE = [80, 160, 255], CYAN = [60, 240, 255], MAG = [255, 60, 220], WHITE = [255, 255, 255], PURPLE = [170, 80, 255];

for (const m of Object.values(MAPS)) {
  if (only.length && !only.includes(m.id)) continue;
  const img = readPng(m.img);
  const k = scale || (img.w < 800 ? 2 : 1);             // output px per virtual px
  const p = Pix.from(img, k);
  const v = (x) => (x / m.hs) * k;                      // source px -> output px
  const R = (r, c, a, t = 1) => p.rect(v(r.x), v(r.y), v(r.x + r.w), v(r.y + r.h), c, a, t);
  const rep = spaceReport(m);
  const sp = rep.sp;
  if (!plain) {
    p.dim(0.8);
    for (let y = 0; y < sp.gh; y++) for (let x = 0; x < sp.gw; x++) {
      const i = y * sp.gw + x;
      let c = null, a = 0.42;
      if (sp.reach[i]) {
        const wd = sp.width[i];
        c = wd < 16 ? RED : wd < 24 ? ORANGE : wd < 40 ? YELLOW : wd < 56 ? LIME : null;
        a = wd < 24 ? 0.55 : 0.3;
      } else if (sp.foot[i]) { c = PURPLE; a = 0.5; }
      if (c) p.fill(x * k, y * k, x * k + k, y * k + k, c, a);
    }
    for (const r of m.walk) R(r, WHITE, 0.5);
    for (const r of m.blocks) R(r, RED, 0.95, k);
    for (const t of m.triggers) { R(t.rect, GREEN, 0.4); p.fill(v(t.rect.x), v(t.rect.y), v(t.rect.x + t.rect.w), v(t.rect.y + t.rect.h), GREEN, 0.35); }
    for (const it of m.interact) {
      R(it.zone, BLUE, 0.8);
      R(it.hit, MAG, 0.45);
      for (const s of it.spots || [it.spot]) p.dot(v(s.x), v(s.y), 2 * k, CYAN);
    }
    for (const pc of (FG[m.id] || { pieces: [] }).pieces) {
      const [, , w, h, vx, vy, base] = pc;
      p.rect(vx * k, vy * k, (vx + w) * k, (vy + h) * k, ORANGE, 0.85);
      p.dashH(vx * k, (vx + w) * k, v(base), ORANGE, 1, k);
    }
    // people: the map's own and every resident's slots here
    const people = [...m.npcs];
    for (const r of Object.values(RES)) for (const s of r.schedule) if (s.map === m.id) people.push({ ...s, id: r.id });
    for (const n of people) {
      if (n.route) for (let i = 1; i < n.route.length; i++) p.line(v(n.route[i - 1][0]), v(n.route[i - 1][1]), v(n.route[i][0]), v(n.route[i][1]), YELLOW, 0.8, k);
      p.dot(v(n.x), v(n.y), 3 * k, YELLOW);
      p.rect(v(n.x) - 4.5 * k, v(n.y) - 2 * k, v(n.x) + 4.5 * k, v(n.y) + k, YELLOW, 1);
    }
    for (const n of rep.narrow) {
      const [x0, y0, x1, y1] = n.rect.map((u) => v(u * S));
      p.rect(x0, y0, Math.max(x1, x0 + 2), Math.max(y1, y0 + 2), n.width < 16 ? RED : ORANGE, 1);
      p.text(Math.round((x0 + x1) / 2) - 4, Math.round((y0 + y1) / 2) - 5, n.width, WHITE, k === 1 ? 1 : 2);
    }
    for (const s of rep.spots) { p.dot(v(s.at[0] * S), v(s.at[1] * S), 4 * k, RED); p.text(v(s.at[0] * S) + 6, v(s.at[1] * S) - 6, 'X', RED, k); }
  }
  // a display-unit ruler every 100 units along the top and left, to read coordinates off the picture
  for (let u = 0; u * S < m.w; u += 100) { p.fill(v(u * S), 0, v(u * S) + 1, u % 500 ? 4 : 10, WHITE, 0.9); if (u % 500 === 0 && u) p.text(v(u * S) + 2, 2, u, WHITE, 1); }
  for (let u = 0; u * S < m.h; u += 100) { p.fill(0, v(u * S), u % 500 ? 4 : 10, v(u * S) + 1, WHITE, 0.9); if (u % 500 === 0 && u) p.text(2, v(u * S) + 2, u, WHITE, 1); }
  if (crop) {
    const [x0, y0, x1, y1] = crop.map((u) => Math.round(v(u * S)));
    for (let u = Math.ceil(crop[0] / 50) * 50; u <= crop[2]; u += 50) for (let y = y0; y < y1; y += 2) p.blend(v(u * S), y, u % 100 ? [120, 255, 255] : WHITE, u % 100 ? 0.35 : 0.6);
    for (let u = Math.ceil(crop[1] / 50) * 50; u <= crop[3]; u += 50) for (let x = x0; x < x1; x += 2) p.blend(x, v(u * S), u % 100 ? [120, 255, 255] : WHITE, u % 100 ? 0.35 : 0.6);
    for (let u = Math.ceil(crop[0] / 100) * 100; u <= crop[2]; u += 100) p.text(v(u * S) + 2, y0 + 2, u, WHITE, 2);
    for (let u = Math.ceil(crop[1] / 100) * 100; u <= crop[3]; u += 100) p.text(x0 + 2, v(u * S) + 2, u, WHITE, 2);
    const c = new Pix(x1 - x0, y1 - y0);
    for (let y = 0; y < c.h; y++) c.data.set(p.data.subarray(((y + y0) * p.w + x0) * 4, ((y + y0) * p.w + x1) * 4), y * c.w * 4);
    c.save(`${out}/${m.id}_crop.png`);
    console.log(`${m.id} crop ${c.w}x${c.h}`);
    continue;
  }
  p.save(`${out}/${m.id}${plain ? '_plain' : ''}.png`);
  console.log(`${m.id}: ${p.w}x${p.h}, ${rep.narrow.length} narrow, ${rep.pockets.length} pockets, ${rep.spots.length} spots`);
}
