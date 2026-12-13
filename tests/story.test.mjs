// The radio and story beats: what airs when, and the 如月ナミ chain from start to end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWorld } from './harness.mjs';

const said = [];
const W = loadWorld({ globals: {
  say: async (pages) => { said.push(...[].concat(pages)); return 0; },
  wait: async () => {}, $: () => ({ classList: { add() {}, remove() {} } }),
  G: { mode: 'play', map: { id: 'town' } },
} });
const { g } = W;
const Clock = g('Clock'), Radio = g('Radio'), Topics = g('Topics'), Flags = g('Flags'), PROGRAMS = g('PROGRAMS');
const recs = g('recs'), ACTIONS = g('ACTIONS');
const at = (day, h, m = 0) => day * 1440 + h * 60 + m;

test('there is always a show on, and shows do not overlap', () => {
  for (let t = 0; t < 1440; t += 15) {
    const on = PROGRAMS.filter((p) => (p.from <= p.to ? t >= p.from && t < p.to : t >= p.from || t < p.to));
    assert.equal(on.length, 1, `at ${t} min: ${on.map((p) => p.id)}`);
  }
});

test('the radio speaks every half hour: forecast at six, news on its day, the time otherwise', () => {
  Radio.aired = {}; Radio.log = []; Radio.slot = null;
  Clock.min = at(4, 18, 0);
  const c = Radio.candidates();
  assert.match(c[0].text(), /天気予報/);
  assert.ok(c.some((x) => /七夕/.test(x.text())), 'Tanabata news on July 7');
  Clock.min = at(4, 18, 30);
  assert.ok(Radio.candidates().some((x) => /をまわりました/.test(x.text())));
  // a skipped stretch (sleep) does not make it talk; the next half hour does
  Radio.slot = Math.floor(at(4, 10) / 30);
  const n = Radio.log.length;
  Radio.update();
  assert.equal(Radio.log.length, n, 'no catching up after a jump');
  Clock.min += 30; Radio.update();
  assert.equal(Radio.log.length, n + 1);
});

test('a request airs in the late show', () => {
  assert.equal(Radio.airTimeFor(at(2, 21)), at(3, 0, 30), 'evening: tonight at 0:30');
  assert.equal(Radio.airTimeFor(at(3, 1, 10)), at(3, 2, 0), 'already late: within the hour');
  assert.equal(Radio.airTimeFor(at(3, 10)), at(4, 0, 30));
});

test('如月ナミ: request → air → the master remembers → a live date → the live → the signed sleeve', async () => {
  Flags.v = {}; Radio.req = null; Radio.aired = {};
  Clock.min = at(1, 13);
  assert.ok(g("shopStock('records', 1)").includes('rec_nami'), 'her record is in the 100-yen box from day 1');
  recs.add('rec_nami');
  Clock.min = at(2, 21);
  Radio.request('rec_nami', 0);
  assert.equal(Topics.ready('master'), null, 'nothing to say before it airs');
  Clock.min = at(3, 0, 31); Radio.update();
  assert.ok(Flags.has('aired:rec_nami') && Flags.has('requestAired'));
  Clock.min = at(3, 1, 1);
  assert.equal(Radio.candidates()[0].id, 'nami_calls', 'the phones ring that night');
  Clock.min = at(3, 3); assert.equal(Topics.ready('master'), null, 'the master is told the next day, not the same night');
  Clock.min = at(3, 10);                       // Monday morning
  assert.equal(Topics.ready('master').id, 'nami_master');
  await Topics.play('master');
  const live = Flags.get('namiLiveDay');
  assert.equal(Clock.dowOf(live), 6, 'the live is on a Saturday');
  assert.ok(live > Clock.day);
  assert.equal(Topics.ready('master'), null, 'told once');
  Clock.min = at(4, 12); assert.equal(Radio.candidates()[0].id, 'nami_announce');
  Clock.min = at(live, 13); assert.equal(Radio.candidates()[0].id, 'nami_tonight');
  // the live house: a poster before 20:00, the live after
  said.length = 0;
  W.ctx.audio = { drumFill() {}, duck() {}, setQueue() {}, arp() {} };   // what the live scene touches
  Clock.min = at(live, 19); await ACTIONS.jazz();
  assert.ok(said.some((s) => /如月ナミ/.test(s)) && !Flags.has('namiLiveSeen'));
  Clock.min = at(live, 21); await ACTIONS.jazz();
  assert.ok(Flags.has('namiLiveSeen') && Flags.has('namiSigned'));
  assert.match(g("RECORDS.rec_nami.note()"), /サイン|ナミ/);
  // and she keeps playing Saturdays
  assert.equal(g('Clock').dowOf(live + 7), 6);
});
