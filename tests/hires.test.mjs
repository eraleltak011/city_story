// Close-up pictures: every sleeve and portrait the game asks for is there,
// at the size the close-up screens expect.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { loadWorld, ROOT, exists } from './harness.mjs';
import { readPng } from '../tools/png.mjs';

const W = loadWorld({ extra: ['js/systems/hires.js'] });
const HIRES = W.g('HIRES'), RECORDS = W.g('RECORDS'), NAME_PORTRAIT_SRC = W.g('typeof NAME_PORTRAIT') === 'undefined' ? null : W.g('NAME_PORTRAIT');
const size = (p) => { const i = readPng(path.join(ROOT, p)); return [i.w, i.h]; };

test('every record with a picture sleeve has its close-up, big and small', () => {
  for (const [id, r] of Object.entries(RECORDS)) {
    if (typeof r.jacket !== 'string') continue;
    assert.ok(HIRES.rec.has(r.jacket), `${id}: no close-up listed for ${r.jacket}`);
  }
  for (const id of HIRES.rec) {
    assert.ok(exists(`assets/hires/rec/${id}.png`), `${id}.png missing`);
    const [w, h] = size(`assets/hires/rec/${id}.png`);
    assert.ok(w === h && w >= 320 && w <= 512, `${id}: ${w}x${h}`);
    assert.deepEqual(size(`assets/hires/rec/${id}_s.png`), [128, 128], `${id}_s`);
  }
});

test('every painted portrait has its 256 px close-up', () => {
  for (const id of HIRES.face) {
    assert.ok(exists(`assets/hires/face/${id}.png`), `${id}.png missing`);
    assert.deepEqual(size(`assets/hires/face/${id}.png`), [256, 256], id);
  }
  if (NAME_PORTRAIT_SRC) for (const id of Object.values(NAME_PORTRAIT_SRC)) assert.ok(HIRES.face.has(id), id);
});
