// =============================================================
//  Lives of the townsfolk
//  A resident (Content.resident) has a profile and a weekly schedule.
//  Where someone is, is worked out from the clock alone — nobody is
//  simulated off-screen, and nobody snaps back to a start position
//  when you come back. On the map you are on, people walk in through
//  a door when their slot starts and walk out when it ends.
//  Memory: who you have met, how often, and on how many days.
//  No DOM here: the Node tests load this file.
// =============================================================
const People = {
  mem: {},
  memo(id) { return this.mem[id] || (this.mem[id] = { talks: 0, days: 0, first: null, last: null }); },
  /**
   * A talk starts: returns what was true before it (first meeting, already
   * talked today, a regular by now), then remembers this one.
   */
  meet(id) {
    const m = this.memo(id);
    const before = { talks: m.talks, days: m.days, first: m.talks === 0, today: m.last === Clock.day, regular: m.days >= 3 };
    m.talks++;
    if (m.last !== Clock.day) { m.days++; m.last = Clock.day; }
    if (m.first == null) m.first = Clock.day;
    Save.soon();
    return before;
  },
  known(id) { return (this.mem[id] || {}).talks > 0; },

  /** The schedule entry someone follows at a given time (minutes since the epoch), or null. */
  slotAt(r, min = Clock.min) {
    const day = Math.floor(min / 1440), tod = min - day * 1440;
    const dow = (d) => (5 + d) % 7;
    const wx = min === Clock.min ? Weather.now() : Weather.at(day, Clock.phaseAt(tod));
    for (const s of r.schedule) {
      if (s.weather && s.weather !== wx) continue;
      // today's slot, or yesterday's that runs past midnight
      if (s.days.includes(dow(day)) && tod >= s.from && tod < s.to) return s;
      if (s.to > 1440 && s.days.includes(dow(day - 1)) && tod + 1440 >= s.from && tod + 1440 < s.to) return s;
    }
    return null;
  },
  /** Everyone whose current slot is on this map. */
  presentOn(mapId, min = Clock.min) {
    const out = [];
    for (const r of Object.values(RESIDENTS)) {
      const s = this.slotAt(r, min);
      if (s && s.map === mapId) out.push({ r, s });
    }
    return out;
  },
  /** "喫茶店でコーヒーを飲んでいる" — for gossip and the notebook. */
  doing(id, min = Clock.min) {
    const r = RESIDENTS[id], s = r && this.slotAt(r, min);
    return s ? s.doing || '' : '';
  },
};
Save.part('people', {
  save: () => People.mem,
  load: (d) => { People.mem = d && typeof d === 'object' ? d : {}; },
});

/** Where a walker on a back-and-forth route is at time t (seconds), so re-entering a map never resets them. */
function routePos(route, t, speed, pause) {
  const segs = [];
  let len = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const d = Math.hypot(route[i + 1][0] - route[i][0], route[i + 1][1] - route[i][1]);
    segs.push(d); len += d;
  }
  const walk = len / speed, cycle = 2 * (walk + pause);
  let u = ((t % cycle) + cycle) % cycle;
  const legs = [[route, 1], [[...route].reverse(), -1]];
  for (const [pts] of legs) {
    if (u < walk) {
      let dist = u * speed;
      const sg = pts === route ? segs : [...segs].reverse();
      for (let i = 0; i < sg.length; i++) {
        if (dist <= sg[i]) {
          const k = sg[i] ? dist / sg[i] : 0;
          return { x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k, ri: pts === route ? i + 1 : route.length - 2 - i, rd: pts === route ? 1 : -1, pause: 0 };
        }
        dist -= sg[i];
      }
    }
    u -= walk;
    if (u < pause) {
      const end = pts[pts.length - 1];
      return { x: end[0], y: end[1], ri: pts === route ? route.length - 2 : 1, rd: pts === route ? -1 : 1, pause: pause - u };
    }
    u -= pause;
  }
  return { x: route[0][0], y: route[0][1], ri: 1, rd: 1, pause: 0 };
}
