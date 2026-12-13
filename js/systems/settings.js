// =============================================================
//  Settings: how you like to play (walking speed, camera, text speed,
//  how much UI, volumes). Kept apart from the save so that starting
//  over keeps them. No DOM here: the Node tests load this file.
// =============================================================
const SETTING_DEFS = {
  // walking speed (a full stick push, Shift or a long walk goes a step faster)
  walk: { name: '歩く速さ', opts: { normal: 'ふつう', fast: 'はやい', faster: 'もっと' }, def: 'fast' },
  // the stick: any direction (a light pull towards the 8 main ones) or 8 only
  stick: { name: 'スティック', opts: { free: '360°', eight: '8方向' }, def: 'free' },
  // how far the camera stands back, on the streets (rooms a little)
  cam: { name: 'カメラ', opts: { near: '近い', mid: 'ふつう', far: '広い' }, def: 'mid' },
  // on the streets, the camera leads a little in the direction you walk
  lead: { name: '先読み', opts: { on: 'する', off: 'しない' }, def: 'on' },
  text: { name: '文字の速さ', opts: { slow: 'ゆっくり', normal: 'ふつう', fast: 'はやい', instant: '一瞬' }, def: 'normal' },
  // pages you have read before show at once
  reread: { name: '既読の会話', opts: { skip: '一瞬で表示', same: 'ふつう' }, def: 'skip' },
  ui: { name: '画面の表示', opts: { full: 'ぜんぶ', min: 'すっきり' }, def: 'full' },
};
const VOLUME_DEFS = { music: '音楽', amb: '環境音', sfx: '効果音', voice: '会話の音' };

const Settings = {
  KEY: 'cityfm.settings',
  v: {},
  vol: { music: 0.8, amb: 0.8, sfx: 0.8, voice: 0.8 },
  listeners: [],
  get(k) { return this.v[k] in SETTING_DEFS[k].opts ? this.v[k] : SETTING_DEFS[k].def; },
  set(k, val) {
    if (k in VOLUME_DEFS) this.vol[k] = Math.max(0, Math.min(1, +val || 0));
    else if (SETTING_DEFS[k] && val in SETTING_DEFS[k].opts) this.v[k] = val;
    else return;
    this.store();
    for (const f of this.listeners) f(k);
  },
  on(f) { this.listeners.push(f); },
  load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(this.KEY) || 'null'); } catch (e) { /* ignore */ }
    if (!d) return;
    for (const k of Object.keys(SETTING_DEFS)) if (d[k] in SETTING_DEFS[k].opts) this.v[k] = d[k];
    // the speed of time you last chose (Clock knows which ones exist)
    if (typeof d.clock === 'string' && typeof Clock !== 'undefined' && Clock.SPEEDS[d.clock] != null) this.v.clock = d.clock;
    for (const k of Object.keys(VOLUME_DEFS)) if (d.vol && typeof d.vol[k] === 'number') this.vol[k] = Math.max(0, Math.min(1, d.vol[k]));
  },
  store() {
    try { localStorage.setItem(this.KEY, JSON.stringify({ ...this.v, vol: this.vol })); } catch (e) { /* ignore */ }
  },

  // ---- what they mean
  /** Walking speed factor. Out on the long streets you walk a little quicker than in a room. */
  walkK(outdoor) { return { normal: 1, fast: 1.2, faster: 1.4 }[this.get('walk')] * (outdoor ? 1.15 : 1); },
  /** How many times wider than the close camera the view is. */
  zoom(outdoor) {
    const c = this.get('cam');
    return outdoor ? { near: 1, mid: 1.25, far: 1.4 }[c] : { near: 1, mid: 1, far: 1.15 }[c];
  },
  /** Characters per second while a line types out (Infinity: at once). */
  cps() { return { slow: 20, normal: 34, fast: 60, instant: Infinity }[this.get('text')]; },
};
try { Settings.load(); } catch (e) { /* no storage */ }

// ---- talk you have read before (by text), so a second reading can go fast
const Seen = {
  set: new Set(),
  MAX: 1500,
  key: (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); },
  has(s) { return this.set.has(this.key(s)); },
  add(s) {
    const k = this.key(s);
    if (this.set.has(k)) return;
    this.set.add(k);
    if (this.set.size > this.MAX) this.set.delete(this.set.values().next().value);
  },
};
Save.part('seen', { save: () => [...Seen.set], load: (d) => { Seen.set = new Set(Array.isArray(d) ? d : []); } });

// ---- the places you have been (for the town map, and shorter hellos)
const Visits = {
  set: new Set(),
  has(id) { return this.set.has(id); },
  add(id) { if (id && !this.set.has(id)) { this.set.add(id); Save.soon(); } },
};
Save.part('visits', { save: () => [...Visits.set], load: (d) => { Visits.set = new Set(Array.isArray(d) ? d : []); } });

// ---- what was said lately (the menu shows it)
// Kept with the save: after a restart you can still look back at the last
// 80 lines; "はじめから" starts a new log along with the new game.
const TalkLog = {
  lines: [],
  MAX: 80,
  add(name, text) {
    const last = this.lines[this.lines.length - 1];
    if (last && last.name === name && last.text === text) return;
    this.lines.push({ name, text });
    if (this.lines.length > this.MAX) this.lines.shift();
  },
};
Save.part('talklog', {
  save: () => TalkLog.lines,
  load: (d) => { TalkLog.lines = Array.isArray(d) ? d.filter((l) => l && typeof l.text === 'string').slice(-TalkLog.MAX) : []; },
});
