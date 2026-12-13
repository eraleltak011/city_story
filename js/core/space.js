// =============================================================
//  Space analysis: how comfortable a map is to walk.
//   Everything here is measured on a grid of virtual pixels (one cell =
//   one hero art pixel = m.hs source px), the unit the hero's feet
//   (12 x 6) and the design targets in docs/MAP_DESIGN.md use.
//
//   spaceOf(m) ->
//     free   : 1 where nothing stands (inside a walk rect, outside blocks)
//     foot   : 1 where the hero's feet fit (the whole 12 x 6 box is free)
//     clear  : distance (virtual px) from the cell to the nearest obstacle
//     wx, wy : width of the free run through the cell, across x and down y
//     width  : the aisle width there = min(wx, wy) (all obstacles are
//              axis-aligned rects, so the runs measure gaps exactly)
//     reach  : 1 where the feet can get to from the map's ways in
//   spaceReport(m) -> narrow passages, unreachable pockets, unreachable spots
// =============================================================

/** Design targets for aisle widths, virtual px (docs/MAP_DESIGN.md). */
const AISLE = {
  tight: 16,        // below this the 12 px feet barely pass: always a problem
  side: 24,         // narrow side passage, the least a passage should have
  shop: 40,         // an ordinary aisle in a shop
  main: 56,         // a main aisle
  pass: 64,         // two people passing each other
  street: 80,       // an outdoor sidewalk
};

/** Obstacle grid (1 = blocked) at one cell per virtual px. */
function obstacleGrid(m, blocks) {
  const st = m.hs, gw = Math.ceil(m.w / st), gh = Math.ceil(m.h / st);
  const free = new Uint8Array(gw * gh);
  const fill = (r, v) => {
    const x0 = Math.max(0, Math.ceil(r.x / st - 0.5)), x1 = Math.min(gw, Math.ceil((r.x + r.w) / st - 0.5));
    const y0 = Math.max(0, Math.ceil(r.y / st - 0.5)), y1 = Math.min(gh, Math.ceil((r.y + r.h) / st - 0.5));
    for (let y = y0; y < y1; y++) free.fill(v, y * gw + x0, y * gw + x1);
  };
  for (const r of m.walk) fill(r, 1);
  for (const r of blocks || m.blocks) fill(r, 0);
  return { st, gw, gh, free };
}

/** Exact Euclidean distance transform (Felzenszwalb): distance to the nearest 0 cell. */
function distanceField(free, gw, gh) {
  const INF = 1e12, n = Math.max(gw, gh);
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const out = new Float64Array(gw * gh);
  for (let i = 0; i < gw * gh; i++) out[i] = free[i] ? INF : 0;
  const pass = (len, get, set) => {
    for (let q = 0; q < len; q++) f[q] = get(q);
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < len; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
    for (let q = 0; q < len; q++) set(q, d[q]);
  };
  for (let x = 0; x < gw; x++) pass(gh, (q) => out[q * gw + x], (q, val) => { out[q * gw + x] = val; });
  for (let y = 0; y < gh; y++) pass(gw, (q) => out[y * gw + q], (q, val) => { out[y * gw + q] = val; });
  const res = new Float32Array(gw * gh);
  for (let i = 0; i < gw * gh; i++) res[i] = Math.sqrt(out[i]);
  return res;
}

/** Feet box in cells, relative to the foot point: 12 wide, from 4 above to 2 below (collision.js heroBox). */
const FOOT = { x0: -6, x1: 6, y0: -4, y1: 2 };

function spaceOf(m, blocks) {
  const { st, gw, gh, free } = obstacleGrid(m, blocks);
  const N = gw * gh;
  // the strips continue past their left / right edges: an edge with a neighbour is not a wall
  const openL = !!(m.edges && m.edges.left), openR = !!(m.edges && m.edges.right);
  // summed-area table of obstacles -> does the feet box fit here?
  const sat = new Int32Array((gw + 1) * (gh + 1));
  for (let y = 0; y < gh; y++) {
    let row = 0;
    for (let x = 0; x < gw; x++) {
      row += free[y * gw + x] ? 0 : 1;
      sat[(y + 1) * (gw + 1) + x + 1] = sat[y * (gw + 1) + x + 1] + row;
    }
  }
  const boxSum = (x0, y0, x1, y1) => {
    if (x0 < 0) { if (!openL) return 1; x0 = 0; }
    if (x1 > gw) { if (!openR) return 1; x1 = gw; }
    if (y0 < 0 || y1 > gh) return 1;
    return sat[y1 * (gw + 1) + x1] - sat[y0 * (gw + 1) + x1] - sat[y1 * (gw + 1) + x0] + sat[y0 * (gw + 1) + x0];
  };
  const foot = new Uint8Array(N);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      if (!free[y * gw + x]) continue;
      if (!boxSum(x + FOOT.x0, y + FOOT.y0, x + FOOT.x1, y + FOOT.y1)) foot[y * gw + x] = 1;
    }
  }
  const clear = distanceField(free, gw, gh);
  if (openL || openR) {
    // distance to a wall that is really there: ignore the open edge
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const i = y * gw + x;
        if (!free[i]) continue;
        if (!openL) clear[i] = Math.min(clear[i], x + 0.5);
        if (!openR) clear[i] = Math.min(clear[i], gw - x - 0.5);
      }
    }
  }
  // free runs across and down
  const wx = new Uint16Array(N), wy = new Uint16Array(N);
  for (let y = 0; y < gh; y++) {
    let x = 0;
    while (x < gw) {
      if (!free[y * gw + x]) { x++; continue; }
      let e = x;
      while (e < gw && free[y * gw + e]) e++;
      const len = (x === 0 && openL) || (e === gw && openR) ? 999 : e - x;
      for (let k = x; k < e; k++) wx[y * gw + k] = Math.min(999, len);
      x = e;
    }
  }
  for (let x = 0; x < gw; x++) {
    let y = 0;
    while (y < gh) {
      if (!free[y * gw + x]) { y++; continue; }
      let e = y;
      while (e < gh && free[e * gw + x]) e++;
      for (let k = y; k < e; k++) wy[k * gw + x] = Math.min(999, e - y);
      y = e;
    }
  }
  const width = new Uint16Array(N);
  for (let i = 0; i < N; i++) width[i] = Math.min(wx[i], wy[i]);
  const sp = { m, st, gw, gh, free, foot, clear, wx, wy, width };
  sp.reach = reachFrom(sp, waysIn(m));
  return sp;
}

/** Where the hero can come into a map: its start, door spawns that lead here, in-map hops. */
function waysIn(m) {
  const pts = [m.start || (m.triggers[0] && m.triggers[0].spawn)].filter(Boolean);
  for (const o of typeof ALL_MAPS !== 'undefined' ? ALL_MAPS : []) {
    for (const t of o.triggers || []) if (t.to === m.id) pts.push(t.spawn);
  }
  for (const it of m.interact) if (it.to) pts.push(it.to);
  return pts;
}

const cellOf = (sp, x, y) => {
  const cx = Math.floor(x / sp.st), cy = Math.floor(y / sp.st);
  if (cx < 0 || cy < 0 || cx >= sp.gw || cy >= sp.gh) return -1;
  return cy * sp.gw + cx;
};
/** The nearest cell where the feet fit, within r cells. */
function footCellNear(sp, x, y, r = 4) {
  const c = cellOf(sp, x, y);
  if (c >= 0 && sp.foot[c]) return c;
  const cx = Math.floor(x / sp.st), cy = Math.floor(y / sp.st);
  let best = -1, bd = 1e9;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const X = cx + dx, Y = cy + dy;
      if (X < 0 || Y < 0 || X >= sp.gw || Y >= sp.gh || !sp.foot[Y * sp.gw + X]) continue;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = Y * sp.gw + X; }
    }
  }
  return best;
}
function reachFrom(sp, pts) {
  const { gw, gh, foot } = sp;
  const reach = new Uint8Array(gw * gh), q = new Int32Array(gw * gh);
  let qh = 0, qt = 0;
  for (const p of pts) {
    const c = footCellNear(sp, p.x, p.y);
    if (c >= 0 && !reach[c]) { reach[c] = 1; q[qt++] = c; }
  }
  while (qh < qt) {
    const c = q[qh++], x = c % gw, y = (c / gw) | 0;
    if (x > 0 && foot[c - 1] && !reach[c - 1]) { reach[c - 1] = 1; q[qt++] = c - 1; }
    if (x < gw - 1 && foot[c + 1] && !reach[c + 1]) { reach[c + 1] = 1; q[qt++] = c + 1; }
    if (y > 0 && foot[c - gw] && !reach[c - gw]) { reach[c - gw] = 1; q[qt++] = c - gw; }
    if (y < gh - 1 && foot[c + gw] && !reach[c + gw]) { reach[c + gw] = 1; q[qt++] = c + gw; }
  }
  return reach;
}

/** Connected groups of cells where pick(i) holds (4-neighbours): [{cells, x0, y0, x1, y1}]. */
function regions(sp, pick) {
  const { gw, gh } = sp, seen = new Uint8Array(gw * gh), out = [];
  const q = new Int32Array(gw * gh);
  for (let s = 0; s < gw * gh; s++) {
    if (seen[s] || !pick(s)) continue;
    let qh = 0, qt = 0;
    q[qt++] = s; seen[s] = 1;
    const g = { cells: [], x0: 1e9, y0: 1e9, x1: -1, y1: -1 };
    while (qh < qt) {
      const c = q[qh++], x = c % gw, y = (c / gw) | 0;
      g.cells.push(c);
      g.x0 = Math.min(g.x0, x); g.y0 = Math.min(g.y0, y); g.x1 = Math.max(g.x1, x); g.y1 = Math.max(g.y1, y);
      for (const n of [x > 0 ? c - 1 : -1, x < gw - 1 ? c + 1 : -1, y > 0 ? c - gw : -1, y < gh - 1 ? c + gw : -1]) {
        if (n >= 0 && !seen[n] && pick(n)) { seen[n] = 1; q[qt++] = n; }
      }
    }
    out.push(g);
  }
  return out;
}

/**
 * The places that make a map uncomfortable, worst first:
 *   narrow  : passages the hero walks through (reachable feet cells) whose
 *             width is under `limit` (default AISLE.side)
 *   nooks   : the same, but shorter than wide: a nook between two stools, not a way through
 *   pockets : walkable floor the hero can never reach (not counting the
 *             tiny slivers along walls)
 *   spots   : interaction spots / door triggers the feet cannot reach
 * Rects come back in display units (the units of js/content/maps/*.js).
 */
function spaceReport(m, opts = {}) {
  const sp = opts.sp || spaceOf(m, opts.blocks);
  const limit = opts.limit || AISLE.side;
  const k = sp.st / (typeof S !== 'undefined' ? S : 1);
  const disp = (g) => [g.x0, g.y0, g.x1 + 1, g.y1 + 1].map((v) => Math.round(v * k));
  const narrow = regions(sp, (i) => sp.reach[i] && sp.width[i] < limit)
    .filter((g) => g.cells.length >= 6)
    .map((g) => {
      let w = 999, across = 0, down = 0;
      for (const c of g.cells) {
        w = Math.min(w, sp.width[c]);
        if (sp.wx[c] <= sp.wy[c]) across++; else down++;
      }
      // a gap measured across x is a passage you walk up / down, and the other way round
      const dir = across >= down ? 'vertical' : 'horizontal';
      // a dead end (between two stools, behind a chair) is a nook, not a way through:
      // one of its two ends, along the way you would walk, is all wall
      const end = (fixed, from, to, vertical) => {
        let open = 0;
        for (let k = from; k <= to; k++) {
          const x = vertical ? k : fixed, y = vertical ? fixed : k;
          if (x >= 0 && y >= 0 && x < sp.gw && y < sp.gh && sp.reach[y * sp.gw + x]) open++;
        }
        return open;
      };
      const dead = dir === 'vertical'
        ? !end(g.y0 - 1, g.x0, g.x1, true) || !end(g.y1 + 1, g.x0, g.x1, true)
        : !end(g.x0 - 1, g.y0, g.y1, false) || !end(g.x1 + 1, g.y0, g.y1, false);
      return { rect: disp(g), width: w, dir, dead, cells: g.cells.length };
    })
    .sort((a, b) => a.width - b.width);
  const nooks = narrow.filter((n) => n.dead);
  for (const n of nooks) narrow.splice(narrow.indexOf(n), 1);
  const pockets = regions(sp, (i) => sp.foot[i] && !sp.reach[i])
    .filter((g) => g.cells.length >= 60)
    .map((g) => ({ rect: disp(g), area: g.cells.length }))
    .sort((a, b) => b.area - a.area);
  const spots = [];
  const reached = (x, y) => { const c = footCellNear(sp, x, y, 3); return c >= 0 && sp.reach[c]; };
  for (const it of m.interact) {
    if (it.npc) continue;
    for (const s of it.spots || [it.spot]) if (!reached(s.x, s.y)) spots.push({ id: it.id, obj: it.obj, at: [s.x / S, s.y / S].map(Math.round) });
  }
  for (const t of m.triggers) {
    // some foot cell inside (or right next to) the door strip must be reachable
    const r = t.rect, x0 = Math.floor(r.x / sp.st), x1 = Math.ceil((r.x + r.w) / sp.st);
    const y0 = Math.floor(r.y / sp.st) - 3, y1 = Math.ceil((r.y + r.h) / sp.st) + 3;
    let ok = false;
    for (let y = Math.max(0, y0); y < Math.min(sp.gh, y1) && !ok; y++) for (let x = Math.max(0, x0); x < Math.min(sp.gw, x1); x++) if (sp.reach[y * sp.gw + x]) { ok = true; break; }
    if (!ok) spots.push({ id: `door→${t.to}`, at: [r.x / S, r.y / S].map(Math.round) });
  }
  return { id: m.id, narrow, nooks, pockets, spots, sp };
}

/**
 * A safe place to put the hero near (x, y): where the feet fit and that can be
 * walked to from the map's ways in (a saved spot from an older layout could
 * be inside furniture, or in a pocket nobody can leave).
 */
function safeSpot(m, x, y) {
  const sp = m.space && m.space.of === m.blocks ? m.space : (m.space = Object.assign(spaceOf(m), { of: m.blocks }));
  const c = cellOf(sp, x, y);
  if (c >= 0 && sp.reach[c] && !collides(m, x, y)) return { x, y };
  const cx = Math.floor(x / sp.st), cy = Math.floor(y / sp.st);
  for (let r = 1; r < Math.max(sp.gw, sp.gh); r++) {
    let best = -1, bd = Infinity;
    for (let dy = -r; dy <= r; dy++) {
      const edge = dy === -r || dy === r;
      for (let dx = -r; dx <= r; dx += edge ? 1 : 2 * r) {
        const X = cx + dx, Y = cy + dy;
        if (X < 0 || Y < 0 || X >= sp.gw || Y >= sp.gh || !sp.reach[Y * sp.gw + X]) continue;
        const d = dx * dx + dy * dy;
        if (d < bd && !collides(m, (X + 0.5) * sp.st, (Y + 0.5) * sp.st)) { bd = d; best = Y * sp.gw + X; }
      }
    }
    if (best >= 0) return { x: ((best % sp.gw) + 0.5) * sp.st, y: (((best / sp.gw) | 0) + 0.5) * sp.st };
  }
  return { x, y };
}

/** Width of the aisle at a world point (virtual px), for the path cost and the editor read-out. */
function widthAt(sp, x, y) {
  const c = cellOf(sp, x, y);
  return c < 0 ? 0 : sp.width[c];
}
function clearAt(sp, x, y) {
  const c = cellOf(sp, x, y);
  return c < 0 ? 0 : sp.clear[c];
}
