// =============================================================
//  Clock, calendar and weather
//  Game time is minutes since 1987-07-03 (Fri) 00:00. Time only runs
//  while you walk or sit (never in a dialog), at a speed you choose
//  ("止める" stops it: walk as long as you like).
//  The weather is a forecast rolled from the date, so the radio can
//  tell you tomorrow's weather and be right; you can still override
//  it from the time panel until the next day.
//  No DOM here: the Node tests load this file.
// =============================================================
const PHASES = [
  { id: 'late', from: 0, to: 5, name: '深夜', jump: 60 },
  { id: 'morning', from: 5, to: 10, name: '朝', jump: 7 * 60 },
  { id: 'noon', from: 10, to: 16, name: '昼', jump: 13 * 60 },
  { id: 'evening', from: 16, to: 19, name: '夕方', jump: 17 * 60 + 30 },
  { id: 'night', from: 19, to: 24, name: '夜', jump: 21 * 60 },
];
const DOW_JA = ['日', '月', '火', '水', '木', '金', '土'];
const DAY_PHASES = ['morning', 'noon', 'evening'];   // painted with the daylight pictures

/** Parse "11:00" / "27:00" (past midnight) into minutes of the day. */
const hm = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };
const fmtHM = (min) => { const h = Math.floor(min / 60) % 24, m = Math.floor(min % 60); return `${h}:${String(m).padStart(2, '0')}`; };

const Clock = {
  EPOCH: Date.UTC(1987, 6, 3),   // a Friday
  min: 60,                       // day 0, 1:00 a.m.: the night the game starts
  speed: 'slow',
  /** game minutes per real second */
  SPEEDS: { stop: 0, slow: 0.25, normal: 0.75, fast: 2, rapid: 6 },
  SPEED_NAMES: { stop: '止める', slow: 'ゆっくり', normal: 'ふつう', fast: 'はやい', rapid: 'とても速い' },
  listeners: [],

  get day() { return Math.floor(this.min / 1440); },
  get tod() { return this.min - this.day * 1440; },       // minute of the day
  get hour() { return Math.floor(this.tod / 60); },
  get dow() { return (5 + this.day) % 7; },
  dowOf(day) { return (((5 + day) % 7) + 7) % 7; },
  get phase() { return Clock.phaseAt(this.tod); },
  get phaseInfo() { return PHASES.find((p) => p.id === this.phase); },
  /** True in the daylight phases (the day pictures). */
  get daylight() { return DAY_PHASES.includes(this.phase); },
  phaseAt(tod) { const h = Math.floor(tod / 60) % 24; return PHASES.find((p) => h >= p.from && h < p.to).id; },
  dateOf(day) { const d = new Date(this.EPOCH + day * 86400000); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), dow: d.getUTCDay() }; },
  /** "7月3日（金）" */
  dateLabel(day = this.day) { const d = this.dateOf(day); return `${d.m}月${d.d}日（${DOW_JA[d.dow]}）`; },
  timeLabel() { return fmtHM(this.tod); },
  /** "深夜1時" / "午後3時" style for dialogs */
  speakTime() {
    const h = this.hour;
    if (h < 5) return `深夜${h || 12}時`;
    if (h < 12) return `午前${h}時`;
    if (h === 12) return '正午';
    return `${h < 19 ? '午後' : '夜の'}${h - 12}時`;
  },

  /** Advance by real seconds (k: extra factor, e.g. sitting still). */
  tick(dt, k = 1) {
    const r = this.SPEEDS[this.speed] * k;
    if (r) this.set(this.min + dt * r);
  },
  /** Jump forward to the next time this phase starts (time never runs backwards: days stay consistent). */
  advanceTo(phaseId) {
    const p = PHASES.find((q) => q.id === phaseId);
    let t = this.day * 1440 + p.jump;
    if (t <= this.min) t += 1440;
    this.set(t);
  },
  /** Advance to the next time of day (minutes), e.g. 7:00 tomorrow morning. */
  advanceToTime(tod) {
    let t = this.day * 1440 + tod;
    if (t <= this.min) t += 1440;
    this.set(t);
  },
  set(min) {
    const before = { min: this.min, day: this.day, phase: this.phase, hour: this.hour };
    this.min = min;
    if (Math.floor(before.min) === Math.floor(min)) return;
    const ch = { minute: true, hour: before.hour !== this.hour || before.day !== this.day, phase: before.phase !== this.phase || before.day !== this.day, day: before.day !== this.day, from: before };
    for (const f of this.listeners) f(ch);
  },
  /** f({ minute, hour, phase, day, from }) on every change */
  on(f) { this.listeners.push(f); },
};

// ---------------------------------------------------------------- weather
const Weather = {
  override: null,   // { w: 'rain' | 'clear', day } set from the time panel, lasts the day
  /**
   * The day's weather by phase, rolled from the date: rainy spells come in
   * runs, and some days turn in the evening. Day 0 is the rainy night the
   * game opens on.
   */
  forecast(day) {
    if (day === 0) return { late: 'rain', morning: 'clear', noon: 'clear', evening: 'clear', night: 'clear' };
    const r = seeded(hashStr(`weather:${day}`));
    const wetYesterday = day > 1 && seeded(hashStr(`weather:${day - 1}`))() < 0.32;
    const base = r() < (wetYesterday ? 0.45 : 0.28) ? 'rain' : 'clear';
    const turn = r() < 0.25;   // the weather changes in the evening
    const other = base === 'rain' ? 'clear' : 'rain';
    return { late: base, morning: base, noon: base, evening: turn ? other : base, night: turn ? other : base };
  },
  at(day, phase) { return this.forecast(day)[phase]; },
  now() {
    if (this.override && this.override.day === Clock.day) return this.override.w;
    return this.at(Clock.day, Clock.phase);
  },
  set(w) { this.override = w ? { w, day: Clock.day } : null; },
  /** "晴れ のち 雨" for the radio */
  describe(day) {
    const f = this.forecast(day), ja = { rain: '雨', clear: '晴れ' };
    const a = f.noon, b = f.night;
    return a === b ? ja[a] : `${ja[a]} のち ${ja[b]}`;
  },
};

// ---------------------------------------------------------------- opening hours
const Hours = {
  /** A shop is open if `hours` says so: { open, close (may pass 24:00), closed: [dow...] }. */
  isOpen(m, min = Clock.min) {
    const h = m && m.hours;
    if (!h) return true;
    const day = Math.floor(min / 1440), tod = min - day * 1440;
    const openOn = (d) => !(h.closed || []).includes((5 + d) % 7);
    for (const [o, c] of h.spans) {
      // today's span, or yesterday's that runs past midnight
      if (openOn(day) && tod >= o && tod < c) return true;
      if (c > 1440 && openOn(day - 1) && tod + 1440 >= o && tod + 1440 < c) return true;
    }
    return false;
  },
  /** "11:00〜27:00・水曜定休" */
  label(m) {
    const h = m.hours;
    if (!h) return '';
    const sp = h.spans.map(([o, c]) => `${fmtHM(o)}〜${c > 1440 ? `${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}` : fmtHM(c)}`).join('、');
    const cl = (h.closed || []).map((d) => `${DOW_JA[d]}曜`).join('・');
    return sp + (cl ? `・${cl}定休` : '');
  },
};
