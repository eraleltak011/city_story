// The guide, walked for real: from every map to every place, each hop is
// found with the game's own path finder, the walk must really reach the
// door (inside its use zone) or cross the street end, and the next map is
// entered where the game would put you. Opening hours and the guest pass
// turn the last hop into "stand at the door and say why".
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWorld } from './harness.mjs';

const W = loadWorld({ extra: ['js/systems/townmap.js'], globals: { G: { hero: { x: 0, y: 0 } } } });
const g = W.g;
const MAPS = g('MAPS'), S = g('S'), findPath = g('findPath'), inZone = g('inZone');
const seamY = g('seamY'), freeSpotNear = g('freeSpotNear'), collides = g('collides');
const G = g('G'), Guide = g('Guide'), Town = g('Town'), Clock = g('Clock'), bag = g('bag');
const OPEN_ALL = 23 * 60;   // 23:00 on a Friday: every place in town is open
const streets = Town.streets();
for (const m of Object.values(MAPS)) g('buildGrid')(m);

const startOf = (m) => m.start || (m.triggers && m.triggers[0] ? m.triggers[0].spawn : { x: m.w / 2, y: m.h / 2 });
/** Walk with the real path finder; the end of the walk. */
function walk(m, from, to, what) {
  const p = findPath(m, from.x, from.y, to.x, to.y);
  assert.ok(p && p.length, `${m.id}: no path to ${what}`);
  return p[p.length - 1];
}
/** Where using this door puts you: [map id, spot]. */
function through(m, it) {
  if (['exit', 'door'].includes(it.id)) { const t = m.triggers[0]; return [t.to, t.spawn]; }
  if (it.id === 'roofDoor') return ['studio', MAPS.studio.interact.find((i) => i.id === 'roofStairs').spot];
  if (it.id === 'roofStairs') return ['rooftop', MAPS.rooftop.start];
  const target = Object.entries(g('ENTRY_IT')).find(([, v]) => v === it.id)[0];
  return [target, startOf(MAPS[target])];
}

/** Follow the guide from a map to a place; the hops taken, and where it ended. */
function follow(from, dest) {
  G.map = MAPS[from];
  G.hero = { ...startOf(MAPS[from]) };
  if (collides(G.map, G.hero.x, G.hero.y)) G.hero = { ...freeSpotNear(G.map, G.hero.x, G.hero.y, 1) };
  Guide.dest = dest;
  const log = [];
  for (let n = 0; n < 12 && G.map.id !== dest; n++) {
    const m = G.map, hp = Guide.hop();
    assert.ok(hp, `${from} -> ${dest}: no hop on ${m.id}`);
    if (hp.blocked) {
      const end = walk(m, G.hero, hp, `the shut door of ${dest}`);
      assert.ok(Math.hypot(end.x - hp.x, end.y - hp.y) < 6 * m.hs, `${m.id}: can stand at the shut door`);
      for (const t of m.triggers || []) {
        const r = t.rect;
        assert.ok(!(end.x >= r.x && end.x <= r.x + r.w && end.y >= r.y && end.y <= r.y + r.h), `${m.id}: standing at the shut door doesn't walk in`);
      }
      log.push(`blocked:${hp.blocked.kind}`);
      return { at: m.id, log, blocked: hp.blocked };
    }
    if (hp.edge) {
      const end = walk(m, G.hero, hp, `the ${hp.edge} end`);
      const crosses = hp.edge === 'left' ? end.x < 18 * S : end.x > m.w - 18 * S;
      assert.ok(crosses, `${m.id}: the walk to the ${hp.edge} end gets past the seam (ends at x=${end.x | 0})`);
      const to = MAPS[m.edges[hp.edge]];
      const y = seamY(end.y, m.rows, to.rows), x = hp.edge === 'left' ? to.w - 34 * S : 34 * S;
      G.map = to; G.hero = { ...freeSpotNear(to, x, y, hp.edge === 'left' ? -1 : 1) };
      log.push(`→${to.id}`);
      continue;
    }
    if (hp.it) {
      const spots = hp.it.spots || [hp.it.spot];
      const ok = spots.some((s) => {
        const end = findPath(m, G.hero.x, G.hero.y, s.x, s.y);
        const e = end && end[end.length - 1];
        return e && Math.hypot(e.x - s.x, e.y - s.y) <= 4 * m.hs && inZone(hp.it, e.x, e.y);
      });
      assert.ok(ok, `${m.id}: can walk up to ${hp.it.id} and use it`);
      const [to, spot] = through(m, hp.it);
      G.map = MAPS[to]; G.hero = { ...spot };
      log.push(`${hp.it.id}→${to}`);
      continue;
    }
    // a door you simply walk into
    const t = (m.triggers || []).find((tr) => hp.x >= tr.rect.x && hp.x <= tr.rect.x + tr.rect.w);
    assert.ok(t, `${m.id}: the hop is a door`);
    walk(m, G.hero, hp, `the door to ${t.to}`);
    G.map = MAPS[t.to]; G.hero = { ...t.spawn };
    log.push(`door→${t.to}`);
  }
  return { at: G.map.id, log };
}

test('open hours, with the pass: from every map, the guide walks into every place', () => {
  Clock.min = OPEN_ALL; bag.add('pass');
  for (const from of Object.keys(MAPS)) {
    for (const p of Town.places()) {
      if (p.id === from) continue;
      const r = follow(from, p.id);
      assert.equal(r.at, p.id, `${from} -> ${p.id}: got to ${r.at} (${r.log.join(' ')})`);
    }
  }
});

test('a shop that is shut: the guide stops at its door and says it is closed, with the hours', () => {
  Clock.min = 5 * 60;   // 5 a.m.: the record shop is shut
  assert.equal(Town.access('records').kind, 'closed');
  assert.match(Town.access('records').why, /準備中.*営業時間/);
  for (const from of ['home', 'cafe', 'bay', 'arcade', 'ramen']) {
    const r = follow(from, 'records');
    assert.equal(r.at, 'town', `${from}: led to the avenue`);
    assert.equal(r.blocked.kind, 'closed');
  }
});

test('the roof without a guest pass: into the studio, then the stairs say why', () => {
  Clock.min = OPEN_ALL; bag.delete('pass');
  assert.equal(Town.access('rooftop').kind, 'locked');
  assert.match(Town.access('rooftop').why, /ゲストパス/);
  const r = follow('bay', 'rooftop');
  assert.equal(r.at, 'studio', `walked into the studio first (${r.log.join(' ')})`);
  assert.equal(r.blocked.kind, 'locked');
  bag.add('pass');
  assert.equal(follow('bay', 'rooftop').at, 'rooftop', 'with the pass, up to the roof');
});

test('every place says whether it can be entered at any hour of the week', () => {
  bag.delete('pass');
  for (let min = 0; min < 7 * 1440; min += 30) {
    for (const p of Town.places()) {
      const a = Town.access(p.id, min);
      assert.ok(a.ok || (a.why && a.why.length > 3), `${p.id} at ${min}: a reason`);
      if (!a.ok && a.kind === 'closed') assert.equal(g('Hours').isOpen(MAPS[p.id], min), false);
    }
  }
});
