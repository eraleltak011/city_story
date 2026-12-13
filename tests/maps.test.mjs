// Maps, doors, spawn points, reachability and asset references.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWorld, exists } from './harness.mjs';

const W = loadWorld();
const MAPS = W.g('MAPS');
const ids = Object.keys(MAPS);
const collides = W.g('collides');
const buildGrid = W.g('buildGrid');
const findPath = W.g('findPath');
const S = W.g('S');

test('every content file is in the manifest exactly once', () => {
  assert.equal(new Set(W.files).size, W.files.length);
});

test('every map has its pictures and a foreground atlas entry', () => {
  const FG = W.g('FG_ATLAS');
  for (const m of Object.values(MAPS)) {
    for (const k of ['src', 'img', 'fgImg']) assert.ok(exists(m[k]), `${m.id}: ${k} ${m[k]} is missing`);
    assert.ok(FG[m.id], `${m.id}: no entry in js/fg_atlas.js (run tools/build_px.html)`);
  }
});

test('doors lead to maps that exist, onto walkable ground', () => {
  for (const m of Object.values(MAPS)) {
    for (const t of m.triggers) {
      const to = MAPS[t.to];
      assert.ok(to, `${m.id}: door to unknown map "${t.to}"`);
      assert.ok(!collides(to, t.spawn.x, t.spawn.y), `${m.id} -> ${t.to}: spawn (${t.spawn.x | 0}, ${t.spawn.y | 0}) is not walkable`);
    }
  }
});

test('every map can be reached from home', () => {
  const seen = new Set(['home']), q = ['home'];
  while (q.length) {
    const m = MAPS[q.shift()];
    const next = [...m.triggers.map((t) => t.to), ...Object.values(m.edges || {}), ...m.interact.filter((i) => i.door).map((i) => i.door)];
    for (const n of next) if (!seen.has(n)) { seen.add(n); q.push(n); }
  }
  assert.deepEqual(ids.filter((id) => !seen.has(id)), []);
});

test('street ends join both ways', () => {
  for (const m of Object.values(MAPS)) {
    for (const [side, to] of Object.entries(m.edges || {})) {
      const back = side === 'left' ? 'right' : 'left';
      assert.equal(MAPS[to].edges && MAPS[to].edges[back], m.id, `${m.id}.${side} -> ${to} has no way back`);
      assert.equal(MAPS[to].rows.length, m.rows.length, `${m.id}/${to}: seam row lines differ`);
    }
  }
});

test('start spots and interaction spots are walkable, inside their zones, and reachable', () => {
  const bad = [];
  const ok = (c, msg) => { if (!c) bad.push(msg); return c; };
  for (const m of Object.values(MAPS)) {
    const start = m.start || m.triggers[0].spawn;
    assert.ok(!collides(m, start.x, start.y), `${m.id}: start spot is not walkable`);
    buildGrid(m);
    // places you get to by an in-map hop (the rooftop gate) count as starts too
    const starts = [start, ...m.interact.filter((i) => i.to).map((i) => i.to)];
    for (const it of m.interact) {
      const z = it.zone, s = it.spot;
      const where = `${m.id}/${it.id} spot (${(s.x / S) | 0}, ${(s.y / S) | 0})`;
      ok(s.x >= z.x && s.x <= z.x + z.w && s.y >= z.y && s.y <= z.y + z.h, `${where}: outside its zone`);
      if (!ok(!collides(m, s.x, s.y), `${where}: not walkable`)) continue;
      const paths = starts.map((a) => findPath(m, a.x, a.y, s.x, s.y)).filter((p) => p && p.length);
      const p = paths.sort((a, b) => { const ea = a[a.length - 1], eb = b[b.length - 1]; return Math.hypot(ea.x - s.x, ea.y - s.y) - Math.hypot(eb.x - s.x, eb.y - s.y); })[0];
      if (!ok(p, `${where}: no path from the start`)) continue;
      const e = p[p.length - 1];
      ok(Math.hypot(e.x - s.x, e.y - s.y) < 4 * m.hs, `${where}: path ends ${Math.hypot(e.x - s.x, e.y - s.y) | 0}px short`);
    }
  }
  assert.deepEqual(bad, []);
});

test('every interactable has an action, every person a conversation', () => {
  const ACTIONS = W.g('ACTIONS'), TALK = W.g('NPC_TALK');
  for (const m of Object.values(MAPS)) {
    for (const it of m.interact) assert.ok(ACTIONS[it.id], `${m.id}: no action for "${it.id}"`);
    for (const n of m.npcs) if (n.talk !== false) assert.ok(TALK[n.talk || n.id], `${m.id}: nobody wrote a talk for "${n.talk || n.id}"`);
  }
});

test('sprites named by maps and people are in the atlas', () => {
  const A = W.g('SPR_ATLAS');
  for (const m of Object.values(MAPS)) {
    for (const n of m.npcs) {
      assert.ok(A[n.spr], `${m.id}/${n.id}: sprite ${n.spr} missing`);
      if (n.walk) for (const d of 'dulr') for (let f = 0; f < 4; f++) assert.ok(A[`${n.walk}_${d}${f}`], `${m.id}/${n.id}: walk frame ${n.walk}_${d}${f} missing`);
    }
    for (const a of m.anims || []) for (const f of a.f) assert.ok(A[f], `${m.id}: anim frame ${f} missing`);
  }
});

test('items and record sleeves are complete', () => {
  const ITEMS = W.g('ITEMS'), ORDER = W.g('ITEM_ORDER'), ICON = W.g('ITEM_ICON'), A = W.g('SPR_ATLAS');
  for (const id of ORDER) assert.ok(ITEMS[id], `ITEM_ORDER lists unknown item ${id}`);
  for (const [id, it] of Object.entries(ITEMS)) {
    assert.ok(it.name && it.desc, `${id}: name / desc missing`);
    assert.ok(ORDER.includes(id), `${id} is not in ITEM_ORDER (it would never show in the bag)`);
  }
  for (const [id, s] of Object.entries(ICON)) assert.ok(A[s], `${id}: icon sprite ${s} missing`);
});
