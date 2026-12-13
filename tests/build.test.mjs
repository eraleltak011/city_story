// Release hygiene: every script index.html loads exists and carries the same build tag as the content loader.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read, exists } from './harness.mjs';

test('index.html scripts exist and share the build tag with manifest.js', () => {
  const html = read('index.html');
  const build = read('js/content/manifest.js').match(/const BUILD = '([^']+)'/)[1];
  const srcs = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(srcs.length > 20);
  for (const s of srcs) {
    const [path, q] = s.split('?');
    assert.ok(exists(path), `${path} missing`);
    assert.equal(q, `v=${build}`, `${path} has ?${q}, expected ?v=${build}`);
  }
});

test('content files in the manifest all exist', () => {
  const list = [...read('js/content/manifest.js').matchAll(/^\s+'(content\/[^']+)'/gm)].map((m) => m[1]);
  assert.ok(list.length > 20);
  for (const f of list) assert.ok(exists(`js/${f}`), f);
});
