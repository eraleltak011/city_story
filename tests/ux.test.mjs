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

// (walking the guide's routes for real: tests/guide.test.mjs)

test('the speed of time you chose survives a reload and "はじめから"', () => {
  const W = world();
  W.g("Settings.v.clock = 'fast'; Settings.store()");
  // a new page: settings are read again, then a new game finds no save
  W.g("Settings.v = {}; Settings.load(); Save.wipe(); Save.load()");
  assert.equal(W.g('Settings.v.clock'), 'fast', 'Settings.load brings the clock choice back');
  assert.equal(W.g('Clock.speed'), 'fast', 'a new game starts at that speed');
  // a saved game keeps its own speed
  W.g("Clock.speed = 'slow'; Save.write(); Clock.speed = 'rapid'; Save.load()");
  assert.equal(W.g('Clock.speed'), 'slow');
});

test('nothing is saved while the title screen is up', () => {
  const W = world();
  W.g("Save.wipe(); Save.live = false; Visits.add('home'); Save.soon(); Save.write()");
  assert.equal(W.g('Save.exists()'), false, 'no save written before the game starts');
  W.g('Save.live = true; Save.write()');
  assert.equal(W.g('Save.exists()'), true);
});

test('close-ups: a failed load is tried again later, and waiting callbacks do not pile up', () => {
  const made = [];
  class FakeImage { constructor() { made.push(this); } set src(v) { this._src = v; } get src() { return this._src; } }
  const W = loadWorld({ extra: ['js/systems/hires.js'], globals: { Image: FakeImage } });
  W.g('var __t = 0; HiRes.now = () => __t');
  const H = W.g('HiRes');
  const calls = [];
  const owner = {};
  for (let i = 0; i < 5; i++) H.get('face', 'pt_owner', false, () => calls.push(i), owner);
  assert.equal(made.length, 1, 'one request while loading');
  assert.equal(W.g('[...HiRes.imgs.values()][0].wait.size'), 1, 'one callback per owner');
  made[0].onerror();
  assert.equal(H.get('face', 'pt_owner', false, () => calls.push('x'), owner), null);
  assert.equal(made.length, 1, 'not hammered right after failing');
  assert.equal(W.g('[...HiRes.imgs.values()][0].wait.size'), 0, 'callbacks dropped on failure');
  W.g('__t = HiRes.RETRY_MS + 1');
  H.get('face', 'pt_owner', false, () => calls.push('retry'), owner);
  assert.equal(made.length, 2, 'fetched again after a while');
  made[1].onload();
  assert.deepEqual(calls, ['retry'], 'only the live callback runs');
  assert.ok(H.get('face', 'pt_owner', false), 'and the picture is there now');
});

test('the talk log is kept with the save (and starts over with a new game)', () => {
  const W = world();
  W.g("TalkLog.add('店主', '「いらっしゃい」'); TalkLog.add('', 'しずかな夜だ。'); Save.write()");
  W.g('TalkLog.lines = []; Save.load()');
  assert.deepEqual(W.g('TalkLog.lines.map((l) => l.text)'), ['「いらっしゃい」', 'しずかな夜だ。']);
  W.g('Save.wipe(); Save.load()');
  assert.equal(W.g('TalkLog.lines.length'), 0);
});

test('camera scale: crisp whole numbers on 1x screens, the asked width on 2x / 3x', () => {
  const W = loadWorld({ extra: ['js/core/view.js'], globals: { VIRTUAL_W: 240 } });
  const pick = W.g('pickScale');
  const view = (cssW, dpr, zoom) => Math.ceil((cssW * dpr) / pick(cssW * dpr, dpr, zoom));
  for (const cssW of [375, 390]) {
    for (const dpr of [2, 3]) {
      assert.ok(Math.abs(view(cssW, dpr, 1.25) - 300) <= 1, `${cssW}@${dpr}x: mid is 300 wide`);
      assert.ok(Math.abs(view(cssW, dpr, 1.4) - 336) <= 1, `${cssW}@${dpr}x: far is 336 wide`);
    }
    for (const zoom of [1, 1.25, 1.4]) {
      assert.equal(pick(cssW, 1, zoom) % 1, 0, `${cssW}@1x: a whole-number scale`);
      assert.ok(view(cssW, 1, zoom) <= 240 * zoom * 1.15 + 1 || zoom === 1, `${cssW}@1x zoom ${zoom}: not much wider than asked`);
    }
  }
});
