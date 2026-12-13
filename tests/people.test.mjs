// People walking: they give way to the hero and to each other, and nobody is
// ever stuck for good.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWorld } from './harness.mjs';

const G = { hero: { x: -1e6, y: -1e6 }, map: null, mode: 'play', t: 0, near: null, pendingAct: null, pose: null };
const W = loadWorld({ extra: ['js/systems/npc.js'], globals: { G, audio: { playing: false } } });
const MAPS = W.g('MAPS'), S = W.g('S'), updateCast = W.g('updateCast');
const m = MAPS.gamecenter;
G.map = m;

/** Two walkers on the same line, heading for each other. */
function walkers(a, b) {
  const mk = (id, from, to) => ({ id, spr: 'pp_d0', walk: 'pp', route: [from, to], ri: 1, rd: 1, cx: from[0], cy: from[1], ph: 0, pause: 0, emoteT: 99, w: 16, h: 40 });
  return [mk('walkerA', a, b), mk('walkerB', b, a)];
}
function run(secs, each) {
  for (let t = 0; t < secs * 60; t++) { G.t += 1 / 60; updateCast(1 / 60); if (each) each(); }
}

test('two people meeting in an aisle: one waits, then both get past', () => {
  const y = 1770 * S, x0 = 500 * S, x1 = 1200 * S;
  m.cast = walkers([x0, y], [x1, y]);
  const [a, b] = m.cast;
  let waited = 0, aFar = false, bFar = false;
  run(40, () => {
    if ((!a.moving && a.pause <= 0) || (!b.moving && b.pause <= 0)) waited++;
    if (a.cx > x1 - 5) aFar = true;
    if (b.cx < x0 + 5) bFar = true;
  });
  assert.ok(waited > 0, 'nobody gave way');
  assert.ok(aFar, 'walker A never got past');
  assert.ok(bFar, 'walker B never got past');
});

test('a walker stops for the hero standing in the way, and goes on before long', () => {
  const y = 1770 * S;
  m.cast = walkers([500 * S, y], [1200 * S, y]).slice(0, 1);
  const [a] = m.cast;
  G.hero.x = 700 * S; G.hero.y = y;
  let stopped = false, past = false;
  run(15, () => {
    if (!a.moving && a.pause <= 0 && a.cx < G.hero.x) stopped = true;
    if (a.cx > G.hero.x + 10 * m.hs) past = true;
  });
  assert.ok(stopped, 'the walker never stopped for the hero');
  assert.ok(past, `the walker is stuck behind the hero (at ${Math.round(a.cx / S)})`);
  G.hero.x = -1e6;
});
