// Settings, the town map's picture of the town, and the guide's way
// from anywhere to anywhere.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWorld } from './harness.mjs';

const world = () => loadWorld({ extra: ['js/systems/townmap.js'], globals: { G: { hero: { x: 0, y: 0 } } } });

test('settings: defaults, bad values ignored, kept across a reload', () => {
  const W = world();
  const S = W.g('Settings');
  assert.equal(S.get('cam'), 'mid');
  assert.equal(S.get('walk'), 'fast');
  S.set('cam', 'far'); S.set('text', 'instant'); S.set('walk', 'warp'); S.set('music', 0.3);
  assert.equal(S.get('walk'), 'fast', 'an unknown value is refused');
  assert.equal(S.cps(), Infinity);
  assert.ok(S.zoom(true) >= 1.2 && S.zoom(true) <= 1.4, 'the street camera stands 1.2-1.4x back');
  assert.ok(S.walkK(true) > S.walkK(false), 'streets walk a little quicker than rooms');
  // a new page: same storage, fresh scripts
  W.g('Settings.v = {}; Settings.vol = { music: 0.8, amb: 0.8, sfx: 0.8, voice: 0.8 }; Settings.load()');
  assert.equal(S.get('cam'), 'far');
  assert.equal(S.get('text'), 'instant');
  assert.equal(W.g('Settings.vol.music'), 0.3);
});

test('read-before talk and visits are part of the save', () => {
  const W = world();
  W.g("Seen.add('こんばんは'); Visits.set.add('records'); Save.write()");
  W.g("Seen.set = new Set(); Visits.set = new Set(); Save.load()");
  assert.ok(W.g("Seen.has('こんばんは')"));
  assert.ok(!W.g("Seen.has('さようなら')"));
  assert.ok(W.g("Visits.has('records')"));
});

test('the clock has faster speeds, and "stop" still stops', () => {
  const W = world();
  const SP = W.g('Clock.SPEEDS');
  assert.equal(SP.stop, 0);
  assert.ok(Math.max(...Object.values(SP)) >= 4, 'a fast option for watching the day go by');
});

test('town: the streets join west to east, every room has a door on one', () => {
  const W = world();
  const streets = W.g('Town.streets()');
  assert.deepEqual([...streets], ['bay', 'town', 'east', 'arcade']);
  const MAPS = W.g('MAPS');
  const places = W.g('Town.places()');
  const ids = new Set(places.map((p) => p.id));
  for (const m of Object.values(MAPS)) if (!streets.includes(m.id)) assert.ok(ids.has(m.id), `${m.id} is on the town map`);
  for (const p of places) {
    const s = MAPS[p.street];
    assert.ok(p.x > 0 && p.x < s.w, `${p.id}: door inside ${p.street}`);
  }
});

test('guide: from every map, the hops lead to every place', () => {
  const W = world();
  const MAPS = W.g('MAPS'), places = W.g('Town.places()');
  const streets = W.g('Town.streets()');
  const hopTo = (from, dest) => {
    W.g(`G.map = MAPS['${from}']; G.hero = { x: MAPS['${from}'].w / 2, y: 900 }; Guide.dest = '${dest}'`);
    return W.g('Guide.hop()');
  };
  for (const from of Object.keys(MAPS)) {
    for (const p of places) {
      if (p.id === from) continue;
      // follow the hops like the hero would, map by map
      let at = from, steps = 0;
      while (at !== p.id && steps++ < 12) {
        const hp = hopTo(at, p.id);
        assert.ok(hp, `${at} -> ${p.id}: no way on`);
        if (hp.edge) at = MAPS[at].edges[hp.edge];
        else if (hp.it && hp.it.id === 'roofStairs') at = 'rooftop';
        else if (!streets.includes(at)) at = W.g(`Town.place('${at}').street`);
        else at = W.g(`Town.place('${p.id}').via ? Town.place('${p.id}').via.in : '${p.id}'`);
        assert.ok(at, `${from} -> ${p.id}: lost`);
      }
      assert.equal(at, p.id, `${from} -> ${p.id}`);
    }
  }
});
