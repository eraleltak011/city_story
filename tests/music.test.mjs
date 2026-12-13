// Records: complete data, playable songs, a way to get each one, shop stock by date.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { loadWorld } from './harness.mjs';

const W = loadWorld();
const { g } = W;
const RECORDS = g('RECORDS'), REC_ORDER = g('REC_ORDER'), ARTISTS = g('ARTISTS'), LABELS = g('LABELS'), GENRES = g('GENRES');
const A = g('SPR_ATLAS'), MAPS = g('MAPS');
const trackSong = g('trackSong'), shopStock = g('shopStock'), isNewArrival = g('isNewArrival'), Music = g('Music'), Clock = g('Clock');

test('every record is complete: artist, label, genre, year, tracks, jacket', () => {
  const bad = [];
  for (const id of REC_ORDER) {
    const r = RECORDS[id];
    if (!ARTISTS[r.artist]) bad.push(`${id}: artist ${r.artist}`);
    if (!LABELS[r.label]) bad.push(`${id}: label ${r.label}`);
    if (!GENRES[r.genre]) bad.push(`${id}: genre ${r.genre}`);
    if (!(r.year >= 1950 && r.year <= 1987)) bad.push(`${id}: year ${r.year} (the game is set in 1987)`);
    if (!r.name || !r.desc) bad.push(`${id}: name / desc`);
    if (!r.tracks.length) bad.push(`${id}: no tracks`);
    for (const t of r.tracks) if (t.genre && !GENRES[t.genre]) bad.push(`${id}: track genre ${t.genre}`);
    if (typeof r.jacket === 'string' ? !A[r.jacket] : !(r.jacket && r.jacket.bg && r.jacket.bg.length === 2)) bad.push(`${id}: jacket`);
    if (!['shop', 'found', 'gift'].includes(r.how)) bad.push(`${id}: how ${r.how}`);
    if (r.how === 'shop' && !(r.price > 0 && MAPS[r.shop || 'records'])) bad.push(`${id}: shop / price`);
    if (r.file && !existsSync(new URL(`../${r.file}`, import.meta.url))) bad.push(`${id}: audio file missing`);
    for (const t of r.tracks) if (t.file && !existsSync(new URL(`../${t.file}`, import.meta.url))) bad.push(`${id}: ${t.file} missing`);
  }
  assert.deepEqual(bad, []);
});

test('every track makes a playable song, the same one every time', () => {
  for (const id of REC_ORDER) RECORDS[id].tracks.forEach((_, i) => {
    const s = trackSong(id, i);
    assert.deepEqual(s, trackSong(id, i), `${id}/${i} is not deterministic`);
    assert.ok(s.bpm >= 60 && s.bpm <= 130, `${id}/${i} bpm ${s.bpm}`);
    for (const k of ['k', 's', 'h']) assert.equal(s.drums[k].length, 16, `${id}/${i} drums ${k}`);
    assert.equal(s.bass.length, 16); assert.equal(s.ep.length, 16);
    assert.ok(s.prog.length && s.prog.every((c) => c.c.length === 4 && c.c.every((n) => n >= 52 && n < 64 + 12) && c.b >= 36 && c.b < 48 && c.l > 0), `${id}/${i} chords`);
  });
  // two tracks of one record do not sound the same
  const a = trackSong('rec_sunset', 0), b = trackSong('rec_sunset', 1);
  assert.notDeepEqual([a.bpm, a.seed], [b.bpm, b.seed]);
});

test('every record can be had: in a shop, or handed out somewhere in town', () => {
  const src = (dir) => readdirSync(new URL(dir, import.meta.url)).map((f) => readFileSync(new URL(dir + f, import.meta.url), 'utf8')).join('\n');
  const code = src('../js/content/actions/') + src('../js/content/maps/') + src('../js/content/people/') + (existsSync(new URL('../js/content/stories/', import.meta.url)) ? src('../js/content/stories/') : '');
  const missing = [...REC_ORDER].filter((id) => RECORDS[id].how !== 'shop' && !code.includes(`'${id}'`));
  assert.deepEqual(missing, [], 'found / gift records that nothing hands out');
  // over a month, every shop record shows up in the bins at least once
  const seen = new Set();
  for (let d = 0; d < 35; d++) for (const id of shopStock('records', d)) seen.add(id);
  assert.deepEqual([...REC_ORDER].filter((id) => RECORDS[id].how === 'shop' && !seen.has(id)), []);
});

test('stock follows the calendar: arrivals appear on their day, the week turns over on Monday', () => {
  for (const id of REC_ORDER) {
    const r = RECORDS[id];
    if (r.arrives == null) continue;
    assert.ok(!shopStock('records', r.arrives - 1).includes(id), `${id} is in before it arrives`);
    assert.ok(shopStock('records', r.arrives).includes(id), `${id} missing on its day`);
    assert.ok(isNewArrival(id, r.arrives) && !isNewArrival(id, r.arrives + 3));
  }
  assert.deepEqual([...shopStock('records', 3)], [...shopStock('records', 9)].filter((id) => RECORDS[id].arrives == null || RECORDS[id].arrives <= 3), 'Mon..Sun is one week');
  assert.deepEqual([...shopStock('records', 5)], [...shopStock('records', 5)]);
});

test('the wallet: a daily allowance up to a cap, no spending past zero', () => {
  Clock.min = 0; Music.yen = 3000; Music.paidDay = 0;
  Clock.min = 3 * 1440; assert.equal(Music.sync(), 9000);
  assert.equal(Music.sync(), 9000, 'paid once per day');
  Clock.min = 60 * 1440; assert.equal(Music.sync(), Music.CAP);
  assert.equal(Music.pay(Music.CAP + 1), false);
  assert.equal(Music.pay(500), true); assert.equal(Music.yen, Music.CAP - 500);
});
