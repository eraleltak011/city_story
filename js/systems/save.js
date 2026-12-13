// =============================================================
//  Save data
//  One JSON record in localStorage. Each system registers a "part"
//  (save / load); flags live here too. Everything that should still
//  be true tomorrow goes through Save — no more loose G.* flags.
//  No DOM here: the Node tests load this file.
// =============================================================
const Save = {
  KEY: 'cityfm.save.v1',
  LEGACY: ['cityfm.items', 'cityfm.recs', 'cityfm.sky'],
  VERSION: 1,
  parts: {},
  timer: null,
  lastWrite: 0,
  /** Writes are held while the title screen is up (boot turns this off until you start). */
  live: true,

  /** A system's slice of the save: save() -> JSON-able, load(data) restores it (data may be undefined). */
  part(name, io) {
    if (this.parts[name]) throw new Error(`save part "${name}" registered twice`);
    this.parts[name] = io;
  },
  read() {
    try { return JSON.parse(localStorage.getItem(this.KEY) || 'null'); } catch (e) { return null; }
  },
  exists() { return !!this.read(); },
  /** Restore every part. Old saves (items / records / sky keys) are carried over once. */
  load() {
    let d = this.read();
    if (!d) d = this.migrate();
    for (const [name, io] of Object.entries(this.parts)) {
      try { io.load(d ? d[name] : undefined); } catch (e) { console.warn(`[save] could not load ${name}`, e); }
    }
    return !!d;
  },
  /** Older versions kept three loose keys: turn them into a save. */
  migrate() {
    let items = null, recs = null, sky = null;
    try { items = JSON.parse(localStorage.getItem('cityfm.items') || 'null'); } catch (e) { /* ignore */ }
    try { recs = JSON.parse(localStorage.getItem('cityfm.recs') || 'null'); } catch (e) { /* ignore */ }
    try { sky = localStorage.getItem('cityfm.sky'); } catch (e) { /* ignore */ }
    if (!items && !recs) return null;
    return { v: 1, items: items || [], recs: recs || [], legacySky: sky };
  },
  collect() {
    const d = { v: this.VERSION, at: Date.now() };
    for (const [name, io] of Object.entries(this.parts)) {
      try { d[name] = io.save(); } catch (e) { console.warn(`[save] could not save ${name}`, e); }
    }
    return d;
  },
  write() {
    clearTimeout(this.timer); this.timer = null;
    if (!this.live) return false;
    try {
      localStorage.setItem(this.KEY, JSON.stringify(this.collect()));
      for (const k of this.LEGACY) localStorage.removeItem(k);
      this.lastWrite = Date.now();
      return true;
    } catch (e) { return false; }   // private mode / full storage: play on without saving
  },
  /** Coalesce bursts of changes into one write. */
  soon(ms = 800) {
    if (this.timer || !this.live) return;
    this.timer = setTimeout(() => this.write(), ms);
  },
  wipe() {
    clearTimeout(this.timer); this.timer = null;
    try { localStorage.removeItem(this.KEY); for (const k of this.LEGACY) localStorage.removeItem(k); } catch (e) { /* ignore */ }
  },
};

/**
 * Story flags. Flags.set('metNami') stays set; Flags.markToday('bathed') is
 * true for the rest of today only (Clock.day), so daily things come back
 * tomorrow without a reset pass.
 */
const Flags = {
  v: {}, days: {},
  get(k) { return this.v[k]; },
  has(k) { return !!this.v[k]; },
  set(k, val = true) { this.v[k] = val; Save.soon(); return val; },
  inc(k, by = 1) { return this.set(k, (this.v[k] || 0) + by); },
  today(k) { return this.days[k] === Clock.day; },
  markToday(k) { this.days[k] = Clock.day; Save.soon(); },
};
Save.part('flags', {
  save: () => ({ v: Flags.v, days: Flags.days }),
  load: (d) => { Flags.v = (d && d.v) || {}; Flags.days = (d && d.days) || {}; },
});
Save.part('clock', {
  save: () => ({ min: Clock.min, speed: Clock.speed, override: Weather.override }),
  load: (d) => {
    Clock.min = d && typeof d.min === 'number' ? d.min : 60;
    // a new game starts at the speed you last chose
    const pref = typeof Settings !== 'undefined' && Settings.v.clock;
    Clock.speed = d && Clock.SPEEDS[d.speed] != null ? d.speed : Clock.SPEEDS[pref] != null ? pref : 'slow';
    Weather.override = (d && d.override) || null;
  },
});
