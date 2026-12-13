// =============================================================
//  CITY FM 80.5 — the radio that knows the town.
//  Every half hour of game time the station says something: the time,
//  tomorrow's weather, town news, shop notices, listeners' letters,
//  story moments (Content.radio), and your requests. You hear it while
//  the radio is on (the HUD player on the station, not your records);
//  tap the station name to read what it said lately.
// =============================================================
const Radio = {
  log: [],              // [{ min, prog, dj, text }] newest last
  slot: null,           // the half hour last aired
  req: null,            // { rec, t, airAt } your request, waiting for the night show
  aired: {},            // bit id -> min, for once-only bits
  LOG_MAX: 16,

  program(min = Clock.min) {
    const tod = ((min % 1440) + 1440) % 1440;
    return PROGRAMS.find((p) => (p.from <= p.to ? tod >= p.from && tod < p.to : tod >= p.from || tod < p.to)) || PROGRAMS[0];
  },
  /** You hear the station: the radio is playing (not a record), or you're at the station. */
  listening() {
    if (typeof audio === 'undefined') return false;
    return (audio.playing && !audio.queue) || (G.map && G.map.id === 'studio') || (audio.playing && audio.queueName === 'CITY FM');
  },

  // ---------------------------------------------------------- what to say
  /** Candidates for this half hour, best first. */
  candidates(min = Clock.min) {
    const day = Math.floor(min / 1440), tod = min - day * 1440, h = Math.floor(tod / 60), half = tod % 60 >= 30;
    const out = [];
    for (const b of RADIO_BITS) {
      if (b.once && this.aired[b.id] != null) continue;
      let ok = false;
      try { ok = b.when(min); } catch (e) { typeof reportError === "function" && reportError(e); }
      if (ok) out.push({ id: b.id, prio: b.prio, text: b.text, once: b.once });
    }
    const today = NEWS.filter((n) => (n.day == null || n.day === day) && (n.dow == null || n.dow.includes(Clock.dowOf(day))) && (!n.when || n.when(min)));
    for (const n of today) { const id = `news:${n.day ?? ''}:${n.text.slice(0, 12)}:${day}`; if (this.aired[id] == null) out.push({ id, prio: 2, text: () => `街の話題です。${n.text}`, once: true }); }
    if (!half && [6, 12, 18, 23].includes(h)) out.push({ id: `wx:${day}:${h}`, prio: 3, once: true, text: () => this.forecastLine(day, h) });
    // new records in town
    const fresh = REC_ORDER.filter((id) => RECORDS[id].how === 'shop' && RECORDS[id].arrives === day);
    if (fresh.length && h >= 11 && h < 22) out.push({ id: `arr:${day}`, prio: 2, once: true, text: () => `RECORDS さんから。今日、${ARTISTS[RECORDS[fresh[0]].artist].name}の『${RECORDS[fresh[0]].name}』が入荷したそうです。`, });
    out.push({ id: `time:${min}`, prio: 0, once: false, text: () => this.timeLine(min) });
    return out.sort((a, b) => b.prio - a.prio);
  },
  forecastLine(day, h) {
    const now = Weather.describe(day), tm = Weather.describe(day + 1);
    return h >= 18 ? `天気予報です。明日、${Clock.dateLabel(day + 1)}は${tm}。${tm.includes('雨') ? '傘をお忘れなく。' : '散歩日和になりそうです。'}` : `天気予報です。今日は${now}、明日は${tm}でしょう。`;
  },
  timeLine(min) {
    const tod = ((min % 1440) + 1440) % 1440, p = this.program(min);
    const lines = (p.chat || []).length ? p.chat : ['CITY FM 80.5。'];
    const pick = lines[Math.floor(min / 30) % lines.length];
    return `${fmtHM(tod)}をまわりました。${pick}`;
  },

  // ---------------------------------------------------------- airing
  update() {
    const slot = Math.floor(Clock.min / 30);
    if (this.req && Clock.min >= this.req.airAt) this.airRequest();
    if (this.slot === slot) return;
    const jumped = this.slot != null && slot - this.slot > 1;
    this.slot = slot;
    if (jumped) return;           // asleep / skipped time: the radio talked without you
    const c = this.candidates()[0];
    if (c) this.say(c);
  },
  say(c) {
    const p = this.program(), text = typeof c.text === 'function' ? c.text() : c.text;
    if (c.id) this.aired[c.id] = Clock.min;
    this.log.push({ min: Clock.min, prog: p.name, dj: p.dj, text });
    if (this.log.length > this.LOG_MAX) this.log.shift();
    Bus.emit('radio', { id: c.id, text });
    if (this.listening()) RadioUi.show(p.dj, text);
  },

  // ---------------------------------------------------------- requests
  /** When a request sent now goes on air: in the late show (from 0:30), the next half hour if it's on now. */
  airTimeFor(min = Clock.min) {
    const day = Math.floor(min / 1440), tod = min - day * 1440;
    if (tod < 4 * 60 + 30) return (Math.floor(min / 30) + 1) * 30 + 30;
    return (day + 1) * 1440 + 30;
  },
  request(rec, t = 0) {
    this.req = { rec, t, airAt: this.airTimeFor(), at: Clock.min };
    Save.soon();
    return this.req;
  },
  airRequest() {
    const q = this.req, r = RECORDS[q.rec];
    this.req = null;
    Flags.set('requestAired', Clock.min);
    Flags.set(`aired:${q.rec}`, Clock.min);
    const p = this.program(), dj = p.dj;
    const text = `リクエストのコーナー。今夜は${ARTISTS[r.artist].name}『${r.tracks[q.t].title}』。……${r.year}年の盤ですね。${q.rec === 'rec_nami' ? '正直に言います、ぼくはこの曲を知りませんでした。' : 'いい趣味だなあ。'}`;
    this.log.push({ min: Clock.min, prog: p.name, dj, text });
    Bus.emit('requestAired', q);
    Save.soon();
    if (this.listening()) {
      RadioUi.show(dj, text);
      // the station plays it, then goes back to its own songs
      audio.setQueue([trackSong(q.rec, q.t), ...SONGS], 0, 'CITY FM');
    }
  },
  /** For the dialog when you tap the station name. */
  recent(n = 3) { return this.log.slice(-n); },
};
Save.part('radio', {
  save: () => ({ log: Radio.log, req: Radio.req, aired: Radio.aired }),
  load: (d) => { if (!d) return; Radio.log = d.log || []; Radio.req = d.req && RECORDS[d.req.rec] ? d.req : null; Radio.aired = d.aired || {}; },
});
Bus.on('tick', () => { if (G.mode === 'play' || G.mode === 'chill') Radio.update(); });

// ---------------------------------------------------------- the DJ's words on screen
const RadioUi = {
  el: null, queue: [], busy: false,
  show(dj, text) {
    if (typeof document === 'undefined') return;
    this.queue.push([dj, text]);
    if (!this.busy) this.next();
  },
  next() {
    if (!this.queue.length) { this.busy = false; return; }
    this.busy = true;
    // a toast (map name, a new item) has the same spot: wait until it fades
    const t = document.getElementById('toast');
    if (t && t.classList.contains('on')) { setTimeout(() => this.next(), 700); return; }
    const it = this.queue.shift();
    if (!this.el) {
      this.el = document.createElement('div');
      this.el.id = 'radioTalk';
      document.getElementById('frame').appendChild(this.el);
    }
    this.el.innerHTML = '';
    const b = document.createElement('b'); b.textContent = `📻 ${it[0]}`;
    const s = document.createElement('span'); s.textContent = it[1];
    this.el.append(b, s);
    this.el.classList.remove('on'); void this.el.offsetWidth; this.el.classList.add('on');
    const ms = Math.min(9000, 2600 + it[1].length * 90);
    // step aside early if a toast comes up meanwhile
    const until = performance.now() + ms;
    const tick = () => {
      if (performance.now() < until && !(t && t.classList.contains('on'))) { setTimeout(tick, 200); return; }
      this.el.classList.remove('on'); setTimeout(() => this.next(), 400);
    };
    setTimeout(tick, 200);
  },
};
/** Tap the station name: what's on, and what the DJ said lately. */
async function radioLog() {
  const p = Radio.program();
  const pages = [`CITY FM 80.5 ―「${p.name}」\nDJ：${p.dj}`];
  const rec = Radio.recent(3);
  if (!rec.length) pages.push('まだ何も聴いていない。ラジオをつけて、しばらく歩いてみよう。');
  for (const l of rec) pages.push(`［${fmtHM(((l.min % 1440) + 1440) % 1440)}］${l.text}`);
  if (Radio.req) pages.push(`（あなたのリクエスト：『${RECORDS[Radio.req.rec].tracks[Radio.req.t].title}』 ― 深夜の番組でかかるはず）`);
  await say(pages, null, p.dj);
}

/** Send a request: pick one of your tracks, it airs in the late-night show. */
async function requestRecord(how) {
  if (!recs.size) { await say(['リクエストしたい曲……自分のレコードが、まだ1枚もない。']); return false; }
  if (Radio.req) {
    const r = RECORDS[Radio.req.rec];
    await say([`もうリクエストを出してある。『${r.tracks[Radio.req.t].title}』。`, `深夜の「${Radio.program(Radio.req.airAt).name}」でかかるはず。`]);
    return false;
  }
  const p = await Crate.pick(how === 'card' ? 'はがきに書く曲' : '電話で伝える曲');
  if (!p) return false;
  const r = RECORDS[p.rec], q = Radio.request(p.rec, p.t), at = fmtHM(q.airAt % 1440), prog = Radio.program(q.airAt);
  if (how === 'card') await say([`はがきに『${r.tracks[p.t].title}』と書いて、リクエストボックスに入れた。`, `「${prog.name}」は${at}ごろから。……読まれるといいな。`]);
  else await say(['……プルルル、ガチャ。', `「はい、CITY FM 80.5！ ……${ARTISTS[r.artist].name}の『${r.tracks[p.t].title}』？ 了解、深夜の「${prog.name}」でかけますね！」`, `（${at}ごろ。ラジオをつけておこう）`], null, 'DJ');
  Bus.emit('requested', p);
  return true;
}
