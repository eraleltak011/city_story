// Residents: schedules point at real, walkable places; slots resolve by day, time and weather.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWorld } from './harness.mjs';

const W = loadWorld();
const { g } = W;
const MAPS = g('MAPS'), RES = g('RESIDENTS'), A = g('SPR_ATLAS'), TALK = g('NPC_TALK'), S = g('S');
const collides = g('collides'), People = g('People'), Clock = g('Clock'), Weather = g('Weather');
const at = (day, h, m = 0) => day * 1440 + h * 60 + m;

test('every schedule slot is on a real map, on walkable ground, with a sprite and a talk', () => {
  const bad = [];
  for (const r of Object.values(RES)) {
    if (!TALK[r.talk || r.id]) bad.push(`${r.id}: no talk`);
    for (const s of r.schedule) {
      const m = MAPS[s.map], where = `${r.id} @ ${s.map} ${(s.x / S) | 0},${(s.y / S) | 0}`;
      if (!m) { bad.push(`${where}: no such map`); continue; }
      if (!A[s.spr || r.spr]) bad.push(`${where}: sprite missing`);
      if (s.from >= s.to) bad.push(`${where}: slot ends before it starts`);
      // people behind counters (clip) stand where the hero cannot; everyone else must be on the floor
      if (!s.clip && collides(m, s.x, s.y)) bad.push(`${where}: not walkable`);
      for (const [x, y] of s.route || []) if (collides(m, x, y)) bad.push(`${where}: route point ${(x / S) | 0},${(y / S) | 0} not walkable`);
      if (s.route) for (const d of 'dulr') for (let f = 0; f < 4; f++) if (!A[`${s.walk || r.walk}_${d}${f}`]) bad.push(`${where}: walk frames missing`);
    }
  }
  assert.deepEqual(bad, []);
});

test('slots follow the day of the week, the hour and the weather', () => {
  Weather.override = null;
  // day 0 is a Friday: 4 = Tuesday, 5 = Wednesday (the record shop's day off), 6 = Thursday
  assert.equal(People.slotAt(RES.ken, at(5, 15)).map, 'cafe');
  assert.equal(People.slotAt(RES.ken, at(4, 15)).map, 'records');
  // a slot that runs past midnight belongs to the day it started on
  assert.equal(People.slotAt(RES.ken, at(1, 2, 30)).map, 'records');   // Saturday 2:30 = Friday's shift
  assert.equal(People.slotAt(RES.ken, at(6, 2, 30)), null);             // Thursday 2:30: Wednesday had no shift
  assert.equal(People.slotAt(RES.taisho, at(4, 11)).map, 'east');       // Tuesday: sweeping in front of the closed shop
  assert.equal(People.slotAt(RES.taisho, at(4, 2)).map, 'ramen');       // Monday's night shift, past midnight
  assert.equal(People.slotAt(RES.taisho, at(5, 2)), null);              // Tuesday night: closed
  // weather: the same evening, rain sends Mina under the arcade roof
  Clock.min = at(2, 20, 30);                                            // Sunday
  Weather.set('rain'); assert.equal(People.slotAt(RES.mina).map, 'arcade');
  Weather.set('clear'); assert.equal(People.slotAt(RES.mina).map, 'laundry');
  Weather.set(null);
});

test('memory: first meeting, again today, a regular after three days', () => {
  People.mem = {};
  Clock.min = at(1, 21);
  let m = People.meet('mina');
  assert.equal(m.first, true); assert.equal(m.today, false);
  m = People.meet('mina');
  assert.equal(m.first, false); assert.equal(m.today, true);
  Clock.min = at(2, 21); People.meet('mina');
  Clock.min = at(3, 21); m = People.meet('mina');
  assert.equal(m.regular, false);           // days met before this talk: 2
  Clock.min = at(4, 21); m = People.meet('mina');
  assert.equal(m.regular, true);
});

test('walkers resume mid-route: the same time gives the same place', () => {
  const routePos = g('routePos');
  const r = [[0, 0], [100, 0], [100, 50]];
  const a = routePos(r, 37.5, 10, 2), b = routePos(r, 37.5, 10, 2);
  assert.deepEqual(a, b);
  // one full cycle later it is back in the same spot
  const cyc = 2 * (150 / 10 + 2);
  const c = routePos(r, 37.5 + cyc, 10, 2);
  assert.ok(Math.abs(a.x - c.x) < 1e-6 && Math.abs(a.y - c.y) < 1e-6);
  // positions stay on the route
  for (let t = 0; t < cyc; t += 0.7) {
    const p = routePos(r, t, 10, 2);
    assert.ok((p.y === 0 && p.x >= 0 && p.x <= 100) || (p.x === 100 && p.y >= 0 && p.y <= 50), `off route at t=${t}: ${p.x},${p.y}`);
  }
});
