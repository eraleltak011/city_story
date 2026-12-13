// =============================================================
//  Story beats: topics people bring up when their moment comes.
//  A topic (Content.topic) has a `when` condition — flags, the date, the
//  time, what you own — and runs once in place of the person's usual talk.
//  Conditions are plain functions so the tests can check them by moving
//  the clock.
// =============================================================
const Topics = {
  /** The first topic for this person whose moment has come, or null. */
  ready(who) {
    for (const t of TOPICS) {
      if (t.who !== who) continue;
      if (t.once && Flags.has(`topic:${t.id}`)) continue;
      try { if (t.when()) return t; } catch (e) { typeof reportError === "function" && reportError(e); }
    }
    return null;
  },
  /** Run a ready topic. Returns true if one ran (the caller skips its usual talk). */
  async play(who, n) {
    const t = this.ready(who);
    if (!t) return false;
    if (t.once) Flags.set(`topic:${t.id}`);
    await t.run(n);
    Save.soon();
    return true;
  },
};
/** Minutes since a flag holding a clock reading was set; NaN if never, so every comparison with it is false. */
const since = (flag) => (Flags.has(flag) ? Clock.min - Flags.get(flag) : NaN);
/** The next given weekday (0 = Sunday) on or after a day. */
function nextDow(dow, from = Clock.day) { for (let d = from; d < from + 7; d++) if (Clock.dowOf(d) === dow) return d; return from; }
