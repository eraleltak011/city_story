// =============================================================
//  Collision (feet box against walk / block rects) and A* path finding
// =============================================================
// ================================================================ collision
/** Collider = the shoes only: 12 x 6 virtual px around the feet. */
function heroBox(m, x, y) {
  const w = 12 * m.hs, h = 6 * m.hs;
  return [x - w / 2, y - 4 * m.hs, w, h];
}
function collides(m, x, y) {
  const [bx, by, bw, bh] = heroBox(m, x, y);
  const cs = [[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh]];
  for (const [cx, cy] of cs) {
    let ok = false;
    for (const r of m.walk) if (inRect(r, cx, cy)) { ok = true; break; }
    if (!ok) return true;
  }
  for (const r of m.blocks) {
    if (bx < r.x + r.w && bx + bw > r.x && by < r.y + r.h && by + bh > r.y) return true;
  }
  return false;
}

/** Axis-separated movement with corner nudging: never snags on edges. */
function tryMove(dx, dy) {
  const h = G.hero, m = G.map;
  let mx = false, my = false;
  if (dx && !collides(m, h.x + dx, h.y)) { h.x += dx; mx = true; }
  if (dy && !collides(m, h.x, h.y + dy)) { h.y += dy; my = true; }
  if (dx && !mx && !my) mx = nudge('y', dx, Math.abs(dy) > 0.0001 ? Math.sign(dy) : 0);
  if (dy && !my && !mx) my = nudge('x', dy, Math.abs(dx) > 0.0001 ? Math.sign(dx) : 0);
  return mx || my;
}
function nudge(axis, d, prefer) {
  const h = G.hero, m = G.map;
  const max = 8 * m.hs, st = m.hs, sp = Math.abs(d);
  const order = prefer ? [prefer, -prefer] : [1, -1];
  for (let o = st; o <= max; o += st) {
    for (const s of order) {
      if (axis === 'y') {
        if (!collides(m, h.x + d, h.y + s * o) && !collides(m, h.x, h.y + s * o)) {
          const mv = Math.min(sp, o) * s;
          if (!collides(m, h.x, h.y + mv)) { h.y += mv; return true; }
        }
      } else if (!collides(m, h.x + s * o, h.y + d) && !collides(m, h.x + s * o, h.y)) {
        const mv = Math.min(sp, o) * s;
        if (!collides(m, h.x + mv, h.y)) { h.x += mv; return true; }
      }
    }
  }
  return false;
}

// ================================================================ path finding (A*)
function buildGrid(m) {
  const cs = (m.cs = Math.max(6, m.hs * 3));
  m.gw = Math.ceil(m.w / cs); m.gh = Math.ceil(m.h / cs);
  m.grid = new Uint8Array(m.gw * m.gh);
  for (let y = 0; y < m.gh; y++) {
    for (let x = 0; x < m.gw; x++) m.grid[y * m.gw + x] = collides(m, (x + 0.5) * cs, (y + 0.5) * cs) ? 0 : 1;
  }
}
function nearestFree(m, idx, R) {
  const gx0 = idx % m.gw, gy0 = (idx / m.gw) | 0;
  let best = -1, bd = 1e9;
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      const x = gx0 + dx, y = gy0 + dy;
      if (x < 0 || y < 0 || x >= m.gw || y >= m.gh) continue;
      const i = y * m.gw + x;
      if (!m.grid[i]) continue;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
  }
  return best;
}
function lineFree(m, x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (m.hs * 2));
  for (let i = 1; i <= n; i++) {
    const k = i / n;
    if (collides(m, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k)) return false;
  }
  return true;
}
function findPath(m, sx, sy, tx, ty) {
  const cs = m.cs, gw = m.gw, gh = m.gh, N = gw * gh;
  const cell = (x, y) => clamp(Math.floor(y / cs), 0, gh - 1) * gw + clamp(Math.floor(x / cs), 0, gw - 1);
  let goal = cell(tx, ty);
  let exact = !collides(m, tx, ty);
  if (!m.grid[goal]) { goal = nearestFree(m, goal, 40); exact = false; if (goal < 0) return null; }
  let start = cell(sx, sy);
  if (!m.grid[start]) start = nearestFree(m, start, 4);
  if (start < 0) return null;
  const gs = new Float32Array(N).fill(Infinity);
  const fs = new Float32Array(N);
  const par = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const heap = [];
  const push = (i) => {
    heap.push(i);
    let c = heap.length - 1;
    while (c > 0) { const p = (c - 1) >> 1; if (fs[heap[p]] <= fs[heap[c]]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let c = 0;
      for (;;) {
        const l = c * 2 + 1, r = l + 1;
        let s = c;
        if (l < heap.length && fs[heap[l]] < fs[heap[s]]) s = l;
        if (r < heap.length && fs[heap[r]] < fs[heap[s]]) s = r;
        if (s === c) break;
        [heap[s], heap[c]] = [heap[c], heap[s]]; c = s;
      }
    }
    return top;
  };
  const gxg = goal % gw, gyg = (goal / gw) | 0;
  const hfn = (i) => { const dx = Math.abs((i % gw) - gxg), dy = Math.abs(((i / gw) | 0) - gyg); return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy); };
  gs[start] = 0; fs[start] = hfn(start); push(start);
  let found = false, iter = 0;
  while (heap.length && iter++ < 60000) {
    const cur = pop();
    if (closed[cur]) continue;
    if (cur === goal) { found = true; break; }
    closed[cur] = 1;
    const cx = cur % gw, cy = (cur / gw) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
        const ni = ny * gw + nx;
        if (!m.grid[ni] || closed[ni]) continue;
        if (dx && dy && (!m.grid[cy * gw + nx] || !m.grid[ny * gw + cx])) continue;
        const ng = gs[cur] + (dx && dy ? Math.SQRT2 : 1);
        if (ng < gs[ni]) { gs[ni] = ng; fs[ni] = ng + hfn(ni); par[ni] = cur; push(ni); }
      }
    }
  }
  if (!found) return null;
  const pts = [];
  for (let i = goal; i !== -1 && i !== start; i = par[i]) pts.push({ x: ((i % gw) + 0.5) * cs, y: (((i / gw) | 0) + 0.5) * cs });
  pts.reverse();
  if (exact) pts.push({ x: tx, y: ty });
  if (!pts.length) pts.push({ x: tx, y: ty });
  // string pulling
  const out = [];
  let cx = sx, cy = sy, i = 0;
  while (i < pts.length) {
    let j = i;
    while (j + 1 < pts.length && j - i < 60 && lineFree(m, cx, cy, pts[j + 1].x, pts[j + 1].y)) j++;
    out.push(pts[j]);
    cx = pts[j].x; cy = pts[j].y;
    i = j + 1;
  }
  return out;
}
