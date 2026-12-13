// Arcade games and close-up scenes: they run headless without errors, end, and keep a ranking.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWorld } from './harness.mjs';

const W = loadWorld({ globals: { audio: { blip() {}, cancel() {}, click() {}, arp() {} }, G: { raining: false, mode: 'play' } } });
const { g } = W;
const GAMES = g('GAMES'), SCENES = g('SCENES'), Arcade = g('Arcade');

test('every game plays to its end with random input', () => {
  for (const id of Object.keys(GAMES)) {
    const gm = GAMES[id], rnd = g('seeded')(42);
    const st = { t: 0, score: 0 };
    gm.start(st);
    let alive = true, t = 0;
    // hold the button for a while, then let go (the crane needs both)
    while (alive && t < 240) {
      const k = Math.floor(t * 2) % 4;
      const inp = { left: k === 1, right: k === 3, act: Math.floor(t) % 3 !== 2, tap: rnd() < 0.05, x: rnd() < 0.3 ? rnd() * 180 : null, down: false };
      st.t += 1 / 30; t += 1 / 30;
      alive = gm.update(st, 1 / 30, inp) !== false;
      assert.ok(Number.isFinite(st.score), `${id}: score ${st.score}`);
    }
    if (id !== 'shooter') assert.equal(alive, false, `${id} should end by itself`);
  }
});

test('rankings keep the five best and say where you placed', () => {
  Arcade.scores = {};
  const top = Arcade.table('racing')[0][1];
  assert.equal(Arcade.post('racing', top + 1), 1);
  assert.equal(Arcade.table('racing').length, 5);
  assert.equal(Arcade.post('racing', 1), 0, 'off the table');
  assert.ok(Arcade.table('racing').every((r, i, a) => i === 0 || a[i - 1][1] >= r[1]));
});

test('scenes start and run without a screen', () => {
  for (const id of Object.keys(SCENES)) {
    const sc = SCENES[id], st = { t: 0, cap: '', opt: {} };
    sc.start(st, {});
    for (let i = 0; i < 300; i++) { st.t += 1 / 30; if (sc.update) sc.update(st, 1 / 30); }
    if (sc.pan) sc.pan(st, 30, 0);
    if (sc.tap) sc.tap(st, 120, 260);
    assert.equal(typeof st.cap, 'string', id);
  }
});
