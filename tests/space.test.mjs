// Walking quality: every way in leads everywhere, paths are free all the way,
// the hero's own movement gets there, people's walks are clear, aisles are
// measured. Narrow passages are listed as warnings (see docs/MAP_DESIGN.md),
// except the ones the hero could never squeeze through, which fail.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWorld } from './harness.mjs';

const G = { hero: { x: 0, y: 0 }, map: null };
const W = loadWorld({ globals: { G } });
const MAPS = W.g('MAPS'), RES = W.g('RESIDENTS'), S = W.g('S');
const collides = W.g('collides'), buildGrid = W.g('buildGrid'), findPath = W.g('findPath'), lineFree = W.g('lineFree');
const pathSafe = W.g('pathSafe'), tryMove = W.g('tryMove'), spaceOf = W.g('spaceOf'), spaceReport = W.g('spaceReport');
const reachFrom = W.g('reachFrom'), footCellNear = W.g('footCellNear'), safeSpot = W.g('safeSpot');
const seamY = W.g('seamY'), freeSpotNear = W.g('freeSpotNear'), AISLE = W.g('AISLE');
const maps = Object.values(MAPS);
const disp = (p) => `(${Math.round(p.x / S)}, ${Math.round(p.y / S)})`;
const spaces = new Map(maps.map((m) => [m.id, spaceOf(m)]));
for (const m of maps) buildGrid(m);

/** Every place a map is entered from. */
const entries = (m) => {
  const out = [];
  if (m.start) out.push({ name: 'start', p: m.start });
  for (const o of maps) for (const t of o.triggers) if (t.to === m.id) out.push({ name: `door from ${o.id}`, p: t.spawn });
  for (const it of m.interact) if (it.to) out.push({ name: `hop ${it.id}`, p: it.to });
  return out;
};
/** The places that matter: where things are used from, and the doors out. */
const targets = (m) => {
  const out = [];
  for (const it of m.interact) for (const s of it.spots || [it.spot]) out.push({ name: `${it.id}${it.obj ? `#${it.obj}` : ''}`, p: s });
  for (const t of m.triggers) out.push({ name: `door to ${t.to}`, p: { x: t.rect.x + t.rect.w / 2, y: t.rect.y + t.rect.h / 2 }, door: t });
  return out;
};
const reached = (sp, reach, p, r = 3) => { const c = footCellNear(sp, p.x, p.y, r); return c >= 0 && reach[c]; };
const doorReached = (sp, reach, t) => {
  const r = t.rect, x0 = Math.floor(r.x / sp.st), x1 = Math.ceil((r.x + r.w) / sp.st);
  for (let y = Math.max(0, Math.floor(r.y / sp.st) - 3); y < Math.min(sp.gh, Math.ceil((r.y + r.h) / sp.st) + 3); y++) {
    for (let x = Math.max(0, x0); x < Math.min(sp.gw, x1); x++) if (reach[y * sp.gw + x]) return true;
  }
  return false;
};

/** What the feet reach from p, going through in-map hops (the rooftop gate) when their spot is reached. */
function reachVia(m, sp, p) {
  const pts = [p], hops = m.interact.filter((i) => i.to);
  let reach = reachFrom(sp, pts);
  for (let changed = true; changed;) {
    changed = false;
    for (const h of hops) if (!pts.includes(h.to) && reached(sp, reach, h.spot)) { pts.push(h.to); changed = true; }
    if (changed) reach = reachFrom(sp, pts);
  }
  return reach;
}

test('from every way into a map, every spot and every door can be reached', () => {
  const bad = [];
  for (const m of maps) {
    const sp = spaces.get(m.id);
    for (const e of entries(m)) {
      const reach = reachVia(m, sp, e.p);
      for (const t of targets(m)) {
        const ok = t.door ? doorReached(sp, reach, t.door) : reached(sp, reach, t.p);
        if (!ok) bad.push(`${m.id}: ${t.name} ${disp(t.p)} cannot be reached from the ${e.name}`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('found paths are free on every leg, from where you stand to the end', () => {
  const bad = [];
  for (const m of maps) {
    const ts = targets(m).filter((t) => !t.door);
    const sp = spaces.get(m.id);
    for (const e of entries(m)) {
      const direct = reachFrom(sp, [e.p]);
      for (const t of ts) {
        if (!reached(sp, direct, t.p)) continue;   // on the far side of a hop: its own walk
        const p = findPath(m, e.p.x, e.p.y, t.p.x, t.p.y);
        if (!p || !p.length) { bad.push(`${m.id}: no path ${e.name} -> ${t.name}`); continue; }
        if (!pathSafe(m, e.p.x, e.p.y, p)) bad.push(`${m.id}: path ${e.name} -> ${t.name} crosses furniture`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

/** The hero's own walking (update.js): step toward each waypoint with tryMove at the walking speed. */
function walk(m, from, path, secs = 40) {
  G.map = m; G.hero.x = from.x; G.hero.y = from.y;
  const dt = 1 / 60, spd = 84 * m.hs * dt;
  let stuck = 0;
  const wps = [...path];
  for (let t = 0; t < secs * 60 && wps.length; t++) {
    const wp = wps[0], dx = wp.x - G.hero.x, dy = wp.y - G.hero.y, d = Math.hypot(dx, dy);
    const ox = G.hero.x, oy = G.hero.y;
    if (d <= spd) tryMove(dx, dy); else tryMove((dx / d) * spd, (dy / d) * spd);
    if (Math.hypot(wp.x - G.hero.x, wp.y - G.hero.y) <= m.hs * 1.5) { wps.shift(); stuck = 0; continue; }
    stuck = Math.hypot(G.hero.x - ox, G.hero.y - oy) < spd * 0.2 ? stuck + dt : 0;
    if (stuck > 0.35) return { ok: false, at: { ...G.hero } };
  }
  return { ok: !wps.length, at: { ...G.hero } };
}

test('walking the found paths with the real movement code gets there without snagging', () => {
  const bad = [];
  for (const m of maps) {
    const start = entries(m)[0].p, sp = spaces.get(m.id), direct = reachFrom(sp, [start]);
    for (const t of targets(m).filter((x) => !x.door)) {
      if (!reached(sp, direct, t.p)) continue;
      const p = findPath(m, start.x, start.y, t.p.x, t.p.y);
      if (!p) continue;
      const r = walk(m, start, p);
      if (!r.ok) bad.push(`${m.id}: walking to ${t.name} ${disp(t.p)} snags at ${disp(r.at)}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('quick changes of mind: a new tap halfway along still gets there', () => {
  const bad = [];
  for (const m of maps) {
    const start = entries(m)[0].p, sp = spaces.get(m.id), direct = reachFrom(sp, [start]);
    const ts = targets(m).filter((t) => !t.door && reached(sp, direct, t.p));
    if (ts.length < 3) continue;
    // walk a third of the way to one thing, then turn to the next, three times
    let at = start;
    for (let k = 0; k < 3; k++) {
      const t = ts[(k * 5 + 1) % ts.length];
      const p = findPath(m, at.x, at.y, t.p.x, t.p.y);
      if (!p) { bad.push(`${m.id}: no path to ${t.name}`); break; }
      const part = k < 2 ? p.slice(0, Math.max(1, Math.ceil(p.length / 3))) : p;
      const r = walk(m, at, part);
      if (!r.ok) { bad.push(`${m.id}: turning toward ${t.name} snags at ${disp(r.at)}`); break; }
      at = r.at;
    }
  }
  assert.deepEqual(bad, []);
});

/** Everybody who can stand or walk on a map, at any time, in any weather. */
const peopleOn = (m) => {
  const out = m.npcs.map((n) => ({ who: n.id, ...n }));
  for (const r of Object.values(RES)) for (const s of r.schedule) if (s.map === m.id) out.push({ who: `${r.id}@${s.from / 60 | 0}h`, ...s });
  return out;
};

test('people stand on free floor, and their walks are clear from point to point', () => {
  const bad = [];
  for (const m of maps) {
    for (const n of peopleOn(m)) {
      if (n.clip) continue;   // behind a counter: drawn cut off, standing in the back
      if (collides(m, n.x, n.y)) bad.push(`${m.id}: ${n.who} stands inside something at ${disp(n)}`);
      for (const tr of m.triggers) if (n.x >= tr.rect.x && n.x <= tr.rect.x + tr.rect.w && Math.abs(n.y - tr.rect.y) < 20 * m.hs && !n.route) bad.push(`${m.id}: ${n.who} stands in the doorway`);
      const r = n.route;
      if (!r) continue;
      for (let i = 1; i < r.length; i++) {
        if (!lineFree(m, r[i - 1][0], r[i - 1][1], r[i][0], r[i][1])) bad.push(`${m.id}: ${n.who} walks through something between ${disp({ x: r[i - 1][0], y: r[i - 1][1] })} and ${disp({ x: r[i][0], y: r[i][1] })}`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('with the people standing where they stand, every spot and door is still reachable', () => {
  const bad = [];
  for (const m of maps) {
    const people = peopleOn(m).filter((n) => !n.route && !n.clip && !n.wander && !(n.spr || '').startsWith('cat'));
    if (!people.length) continue;
    const hs = m.hs, bw = 9 * hs, bh = 3 * hs;
    // all of them at once: stricter than any real moment
    const blocks = m.blocks.concat(people.map((n) => ({ x: n.x - bw / 2, y: n.y - 2 * hs, w: bw, h: bh })));
    const sp = spaceOf(m, blocks);
    const reach = reachVia(m, sp, entries(m)[0].p);
    for (const t of targets(m)) {
      const ok = t.door ? doorReached(sp, reach, t.door) : reached(sp, reach, t.p);
      if (!ok) bad.push(`${m.id}: ${t.name} is cut off when everyone is in`);
    }
  }
  assert.deepEqual(bad, []);
});

test('seats: after sitting down you can stand up and walk away', () => {
  const bad = [];
  for (const m of maps) {
    const sp = spaces.get(m.id);
    for (const it of m.interact.filter((i) => i.seat)) {
      if (collides(m, it.spot.x, it.spot.y)) bad.push(`${m.id}/${it.id}: standing-up spot ${disp(it.spot)} is inside something`);
      else if (!reached(sp, sp.reach, it.spot)) bad.push(`${m.id}/${it.id}: standing-up spot ${disp(it.spot)} is cut off`);
    }
  }
  assert.deepEqual(bad, []);
});

test('street seams: every height you can cross at lands somewhere safe and connected', () => {
  const bad = [];
  for (const m of maps) {
    for (const [side, toId] of Object.entries(m.edges || {})) {
      const to = MAPS[toId], sp = spaces.get(toId);
      const x = side === 'left' ? to.w - 34 * S : 34 * S;
      for (let y = 0; y < m.h; y += 6 * m.hs) {
        if (collides(m, side === 'left' ? 20 * S : m.w - 20 * S, y)) continue;   // cannot be at the edge there
        const p = freeSpotNear(to, x, seamY(y, m.rows, to.rows), side === 'left' ? -1 : 1);
        if (collides(to, p.x, p.y)) { bad.push(`${m.id} -> ${toId}: crossing at y ${Math.round(y / S)} lands inside something`); continue; }
        if (!reached(sp, sp.reach, p)) bad.push(`${m.id} -> ${toId}: crossing at y ${Math.round(y / S)} lands in a cut-off pocket ${disp(p)}`);
      }
    }
  }
  assert.deepEqual([...new Set(bad)], []);
});

test('a saved spot from an older layout is moved somewhere safe', () => {
  for (const m of maps) {
    const sp = spaces.get(m.id);
    // the middle of the first block (inside furniture) and a far corner
    for (const p of [m.blocks[0] && { x: m.blocks[0].x + m.blocks[0].w / 2, y: m.blocks[0].y + m.blocks[0].h / 2 }, { x: 1, y: 1 }].filter(Boolean)) {
      const q = safeSpot(m, p.x, p.y);
      assert.ok(!collides(m, q.x, q.y), `${m.id}: ${disp(p)} -> ${disp(q)} is not free`);
      assert.ok(reached(sp, sp.reach, q, 1), `${m.id}: ${disp(p)} -> ${disp(q)} is cut off`);
    }
  }
});

test('aisles: nothing the hero has to walk through is narrower than the feet can pass', () => {
  const warn = [], bad = [];
  for (const m of maps) {
    const r = spaceReport(m, { sp: spaces.get(m.id), limit: AISLE.side });
    for (const n of r.narrow) {
      const line = `${m.id}: ${n.width}px ${n.dir} passage at [${n.rect.join(', ')}]`;
      (n.width < 12 && n.dir === 'vertical' ? bad : warn).push(line);
    }
    for (const p of r.pockets) warn.push(`${m.id}: unreachable floor ${p.area} px² at [${p.rect.join(', ')}]`);
  }
  if (warn.length) console.log(`\n${warn.length} space warnings (node tools/space_report.mjs for the full list):\n  ${warn.slice(0, 12).join('\n  ')}${warn.length > 12 ? '\n  ...' : ''}`);
  assert.deepEqual(bad, []);
});
