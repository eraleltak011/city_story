// Loads the game's pure modules and every content file into one Node vm
// context, the way the browser does (classic scripts sharing one global scope).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

// CITY_ROOT: load the game from another checkout (tools comparing before / after)
export const ROOT = process.env.CITY_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

/** Engine files with no DOM work at load time, in index.html order. */
export const PURE = ['js/core/util.js', 'js/core/registry.js', 'js/systems/clock.js', 'js/systems/save.js', 'js/systems/settings.js', 'js/systems/life.js', 'js/systems/items.js', 'js/systems/music.js', 'js/systems/story.js', 'js/systems/radio.js', 'js/systems/arcade.js', 'js/systems/scenes.js', 'js/sprite_atlas.js', 'js/fg_atlas.js', 'js/core/collision.js', 'js/core/space.js'];

/**
 * A fresh world. `extra` are more engine files to load (pure ones);
 * `globals` are stubs placed on the context first.
 */
export function loadWorld({ extra = [], globals = {} } = {}) {
  const store = new Map();
  const ctx = vm.createContext({
    console, Math, JSON, Date, Promise, setTimeout, clearTimeout,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      key: (i) => [...store.keys()][i] ?? null,
      get length() { return store.size; },
      clear: () => store.clear(),
    },
    ...globals,
  });
  const run = (p) => vm.runInContext(read(p), ctx, { filename: p });
  for (const p of PURE) run(p);
  for (const p of extra) run(p);
  run('js/content/manifest.js');
  const files = vm.runInContext('CONTENT_FILES', ctx);
  for (const f of files) run(`js/${f}`);
  vm.runInContext('Content.finalize()', ctx);
  const g = (expr) => vm.runInContext(expr, ctx);
  return { ctx, g, files, store, run };
}

export const exists = (p) => fs.existsSync(path.join(ROOT, p));
export { read };
