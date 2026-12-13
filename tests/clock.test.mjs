// Clock, calendar, weather forecast, opening hours and saving.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWorld } from './harness.mjs';

const W = loadWorld();
const { g } = W;
const Clock = g('Clock'), Weather = g('Weather'), Hours = g('Hours'), Save = g('Save'), Flags = g('Flags'), MAPS = g('MAPS');
const at = (day, h, m = 0) => day * 1440 + h * 60 + m;

test('calendar: the game opens on Friday 3 July 1987, 1:00 a.m.', () => {
  Clock.min = 60;
  assert.equal(Clock.dateLabel(), '7月3日（金）');
  assert.equal(Clock.timeLabel(), '1:00');
  assert.equal(Clock.phase, 'late');
  assert.equal(Clock.dateLabel(29), '8月1日（土）');
});

test('phases and time jumps only move forward', () => {
  Clock.min = at(2, 18);                 // evening
  assert.equal(Clock.phase, 'evening');
  Clock.advanceTo('noon');               // already past noon: tomorrow's
  assert.equal(Clock.day, 3); assert.equal(Clock.hour, 13);
  Clock.advanceTo('night');
  assert.equal(Clock.day, 3); assert.equal(Clock.hour, 21);
  Clock.advanceToTime(7 * 60 + 30);
  assert.equal(Clock.day, 4); assert.equal(Clock.timeLabel(), '7:30');
});

test('the clock tells listeners about new hours, phases and days', () => {
  const seen = [];
  Clock.on((ch) => { if (ch.day) seen.push('day'); if (ch.phase) seen.push('phase'); });
  Clock.min = at(5, 23, 59);
  Clock.speed = 'normal';
  Clock.tick(2);                         // 1.5 game minutes: past midnight
  assert.ok(seen.includes('day') && seen.includes('phase'));
  Clock.speed = 'stop';
  const t = Clock.min; Clock.tick(100);
  assert.equal(Clock.min, t, 'a stopped clock does not move');
  Clock.speed = 'slow';
});

test('the forecast is fixed by the date, and an override lasts one day', () => {
  assert.deepEqual(Weather.forecast(12), Weather.forecast(12));
  assert.equal(Weather.at(0, 'late'), 'rain', 'the opening night is rainy');
  let rainy = 0;
  for (let d = 1; d < 400; d++) if (Weather.at(d, 'noon') === 'rain') rainy++;
  assert.ok(rainy > 60 && rainy < 200, `about a third of days are rainy (${rainy}/399)`);
  Clock.min = at(7, 12);
  Weather.set(Weather.at(7, 'noon') === 'rain' ? 'clear' : 'rain');
  assert.notEqual(Weather.now(), Weather.at(7, 'noon'));
  Clock.min = at(8, 12);
  assert.equal(Weather.now(), Weather.at(8, 'noon'), 'the override is gone the next day');
  Weather.set(null);
});

test('opening hours, days off, and shifts that run past midnight', () => {
  const rec = MAPS.records;                       // 11:00-27:00, closed Wednesdays
  assert.equal(Hours.isOpen(rec, at(4, 15)), true);     // Tuesday afternoon
  assert.equal(Hours.isOpen(rec, at(5, 15)), false);    // Wednesday
  assert.equal(Hours.isOpen(rec, at(5, 2)), true);      // Wednesday 2 a.m. = Tuesday night
  assert.equal(Hours.isOpen(rec, at(6, 2)), false);     // Thursday 2 a.m. = Wednesday night: closed
  assert.equal(Hours.isOpen(rec, at(4, 9)), false);     // before opening
  assert.equal(Hours.isOpen(MAPS.diner, at(5, 4)), true);   // no hours: always open
  assert.match(Hours.label(rec), /11:00〜27:00・水曜定休/);
});

test('save: everything comes back; flags for today expire tomorrow; old saves migrate', () => {
  W.store.clear();
  // an old version's loose keys
  W.store.set('cityfm.items', JSON.stringify(['phones', 'umbrella', 'not-an-item']));
  W.store.set('cityfm.recs', JSON.stringify(['rec_sunset']));
  Save.parts.world = { save: () => ({ map: 'bay' }), load: () => {} };
  assert.equal(Save.load(), true);
  assert.deepEqual([...g('bag')].sort(), ['phones', 'umbrella']);
  assert.deepEqual([...g('recs')], ['rec_sunset']);
  Clock.min = at(3, 21);
  Flags.set('hiScore'); Flags.markToday('bathed');
  Save.write();
  assert.equal(W.store.get('cityfm.items'), undefined, 'legacy keys are removed once saved');
  // a fresh start reads it all back
  Flags.v = {}; Flags.days = {}; Clock.min = 0; g('bag').clear();
  Save.load();
  assert.equal(Clock.min, at(3, 21));
  assert.equal(Flags.has('hiScore'), true);
  assert.equal(Flags.today('bathed'), true);
  assert.ok(g('bag').has('umbrella'));
  Clock.min = at(4, 9);
  assert.equal(Flags.today('bathed'), false, 'a daily flag is gone the next day');
  assert.equal(Flags.has('hiScore'), true, 'a lasting flag stays');
  // a broken save does not stop the game
  W.store.set(Save.KEY, '{not json');
  assert.doesNotThrow(() => Save.load());
});
