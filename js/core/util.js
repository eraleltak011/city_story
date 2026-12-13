// =============================================================
//  Small pure helpers (no DOM): safe to load in the Node tests too
// =============================================================
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
/** Deterministic random numbers from a seed (same day -> same stock, same weather). */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** A stable 32-bit hash of a string (for seeding). */
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/**
 * A tiny event bus between systems: Bus.on('day', f), Bus.emit('day', n).
 * Events: tick(dt), mapEnter(map), phase(id), day(n), sleep(), wake(), talk(npc), item(id), record(id).
 */
const Bus = {
  h: {},
  on(name, f) { (this.h[name] = this.h[name] || []).push(f); },
  emit(name, ...args) {
    for (const f of this.h[name] || []) {
      try { f(...args); } catch (e) { if (typeof reportError === 'function') reportError(e, `bus:${name}`); else console.error(e); }
    }
  },
};
