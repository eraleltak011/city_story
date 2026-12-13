// =============================================================
//  Music: what a record sounds like, what it looks like, what it costs.
//  - every track is a song for the sequencer, rolled from its genre and
//    its title (so it always sounds the same), or an audio file
//  - jackets are sprites from the asset packs, or drawn from a few colours
//    and a motif when there is no art yet
//  - the wallet, favourites, the mixtape, and what each shop has in stock
//  No DOM here except drawJacket's canvas: the Node tests load this file.
// =============================================================

// ---------------------------------------------------------------- genres
/**
 * How a genre plays. Each list is picked from with the track's seed.
 * prog: chords as [semitones from the key, quality, length in 16ths].
 */
const GENRES = {
  citypop: {
    name: 'CITY POP', bpm: [92, 116], swing: [0, 0.12], dens: [0.42, 0.58], pad: 0.4,
    prog: [
      [[5, 'maj7', 16], [4, '7', 16], [9, 'm7', 16], [7, 'm7', 8], [0, '7', 8]],
      [[5, 'maj7', 16], [7, '7', 16], [4, 'm7', 16], [9, 'm7', 16]],
      [[2, 'm9', 16], [7, '13', 16], [0, 'maj9', 16], [9, '7', 16]],
    ],
    drums: [
      { k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', o: '..............x.' },
      { k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', o: '..x...x...x...x.', c: '....x.......x..x' },
    ],
    bass: ['r..r..o.r.r..f.s', 'r.o.r.o.r.o.r.os', 'r.....r.r..f..o.'],
    ep: ['x.....x...x.....', '..x...x...x..x..', 'x.......x.....x.'],
  },
  soul: {
    name: 'SOUL', bpm: [74, 92], swing: [0.08, 0.18], dens: [0.36, 0.5], pad: 0.8,
    prog: [
      [[0, 'maj7', 16], [9, 'm7', 16], [2, 'm7', 16], [7, '7', 16]],
      [[5, 'maj7', 16], [4, 'm7', 16], [2, 'm7', 16], [0, 'maj7', 16]],
    ],
    drums: [
      { k: 'x......xx.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
      { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.xxx.x.x.xxx.x.' },
    ],
    bass: ['r.....r.r..f..o.', 'r..f..o...r..s..'],
    ep: ['x.......x.......', 'x.....x.........'],
  },
  funk: {
    name: 'FUNK', bpm: [98, 112], swing: [0.04, 0.12], dens: [0.4, 0.55], pad: 0,
    prog: [
      [[2, 'm7', 32], [7, '7', 32]],
      [[9, 'm7', 16], [2, '7', 16], [9, 'm7', 16], [2, '7', 8], [7, '7', 8]],
    ],
    drums: [
      { k: 'x..x..x...x..x..', s: '....x..x.x..x...', h: 'xxxxxxxxxxxxxxxx' },
      { k: 'x.x...x.x.x.....', s: '....x.......x.x.', h: 'xxxxxxxxxxxxxxxx', o: '..............x.' },
    ],
    bass: ['r.ro..r.o.rr..sr', 'r..r.or..r.or.s.'],
    ep: ['..x...x...x...x.', '.x..x...x..x....'],
  },
  jazz: {
    name: 'JAZZ', bpm: [84, 120], swing: [0.24, 0.32], dens: [0.4, 0.55], pad: 0.2,
    prog: [
      [[2, 'm7', 8], [7, '7', 8], [0, 'maj7', 16], [4, 'm7', 8], [9, '7', 8], [2, 'm7', 8], [7, '7', 8]],
      [[0, 'maj7', 16], [9, '7', 16], [2, 'm7', 16], [7, '7', 16]],
    ],
    drums: [
      { k: 'x.........x.....', s: '.......x.......x', h: 'x...x.xx..x.x.xx' },
      { k: 'x...............', s: '...........x....', h: 'x...x.xx..x.x.xx' },
    ],
    bass: ['r...o...f...s...', 'r...f...o...f...'],
    ep: ['x.....x.........', '...x.......x....'],
  },
  boogie: {
    name: 'BOOGIE', bpm: [104, 116], swing: [0, 0.08], dens: [0.45, 0.6], pad: 0.3,
    prog: [
      [[9, 'm7', 16], [7, 'm7', 8], [0, '7', 8], [5, 'maj7', 16], [4, '7', 16]],
      [[2, 'm9', 16], [7, '13', 16]],
    ],
    drums: [{ k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', o: '..x...x...x...x.', c: '....x.......x...' }],
    bass: ['r..rr.o.r..rr.os', 'r.r.o..rr.r.o.s.'],
    ep: ['..x...x...x...x.', 'x..x..x.........'],
  },
  disco: {
    name: 'DISCO', bpm: [116, 126], swing: [0, 0.04], dens: [0.45, 0.6], pad: 0.6,
    prog: [
      [[9, 'm7', 16], [2, 'm7', 16], [7, '7', 16], [0, 'maj7', 16]],
      [[5, 'maj7', 16], [4, 'm7', 16], [9, 'm7', 32]],
    ],
    drums: [{ k: 'x...x...x...x...', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', o: '..x...x...x...x.' }],
    bass: ['r.o.r.o.r.o.r.o.', 'ro.oro.oro.oro.s'],
    ep: ['..x...x...x...x.'],
  },
  hiphop: {
    name: 'HIP HOP', bpm: [84, 94], swing: [0.18, 0.26], dens: [0.25, 0.38], pad: 0.5,
    prog: [
      [[9, 'm9', 16], [5, 'maj7', 16]],
      [[2, 'm9', 32], [7, '13', 32]],
    ],
    drums: [
      { k: 'x.....x.x.....x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
      { k: 'x..x......x.....', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.xx' },
    ],
    bass: ['r.....r...r.....', 'r......r..f.....'],
    ep: ['x...............', 'x.......x.......'],
  },
  ambient: {
    name: 'AMBIENT', bpm: [64, 80], swing: [0, 0], dens: [0.16, 0.26], pad: 1,
    prog: [
      [[0, 'maj9', 32], [5, 'maj9', 32]],
      [[9, 'm9', 32], [5, 'maj9', 32], [0, 'maj9', 32], [7, 'sus', 32]],
    ],
    drums: [{ k: '................', s: '................', h: '................' }, { k: '................', s: '................', h: '..x.......x.....' }],
    bass: ['r...............'],
    ep: ['x...............', '................'],
  },
};
const GENRE_ORDER = ['citypop', 'soul', 'funk', 'jazz', 'boogie', 'disco', 'hiphop', 'ambient'];

const CHORD_Q = {
  maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], m9: [3, 7, 10, 14],
  maj9: [4, 7, 11, 14], 13: [4, 10, 14, 21], sus: [0, 5, 7, 10],
};
/** One chord for the sequencer: an EP voicing between E3 and G4 and a bass root around C2. */
function chordOf(root, q) {
  const c = CHORD_Q[q].map((i) => 52 + ((((root + i - 52) % 12) + 12) % 12)).sort((a, b) => a - b);
  return { c, b: 36 + (((root - 36) % 12) + 12) % 12 };
}

/** The song a track plays: same record, same track, same song, every time. */
function trackSong(recId, ti) {
  const r = RECORDS[recId], t = r.tracks[ti], g = GENRES[t.genre || r.genre];
  const rnd = seeded(hashStr(`${recId}/${ti}/${t.title}`));
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const lerp = ([a, b]) => a + (b - a) * rnd();
  const key = Math.floor(rnd() * 12);
  return {
    title: t.title, rec: recId, track: ti, file: t.file,
    bpm: Math.round(t.bpm || lerp(g.bpm)), swing: +lerp(g.swing).toFixed(2), dens: +lerp(g.dens).toFixed(2),
    seed: Math.floor(rnd() * 1e6), pad: rnd() < g.pad,
    prog: pick(g.prog).map(([deg, q, l]) => ({ ...chordOf(key + deg, q), l })),
    drums: pick(g.drums), bass: pick(g.bass), ep: pick(g.ep),
  };
}
const recSongs = (id) => RECORDS[id].tracks.map((_, i) => trackSong(id, i));
const genreName = (id) => (GENRES[id] ? GENRES[id].name : id);

// ---------------------------------------------------------------- jackets
const JACKET_MOTIFS = ['sun', 'moon', 'palms', 'city', 'waves', 'grid', 'disc', 'rain', 'stars', 'road'];
/**
 * Draw a record sleeve at (x, y) size s. Sprite jackets come from the atlas;
 * others are painted from { bg: [top, bottom], motif, ink }.
 */
function drawJacket(g, id, x, y, s) {
  const r = RECORDS[id], j = r && r.jacket;
  g.save();
  g.imageSmoothingEnabled = false;
  if (typeof j === 'string' && typeof SPR_ATLAS !== 'undefined' && SPR_ATLAS[j]) {
    const [sx, sy, w, h] = SPR_ATLAS[j];
    g.drawImage(sprImg, sx, sy, w, h, x, y, s, s);
    g.restore();
    return;
  }
  const o = j && typeof j === 'object' ? j : { bg: ['#3a2a6a', '#120a2a'], motif: 'disc' };
  const rnd = seeded(hashStr(id));
  const grd = g.createLinearGradient(x, y, x, y + s);
  grd.addColorStop(0, o.bg[0]); grd.addColorStop(1, o.bg[1]);
  g.fillStyle = grd; g.fillRect(x, y, s, s);
  const ink = o.ink || '#ffe9a8', u = s / 32;
  g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = Math.max(1, u);
  const R = (ax, ay, w, h) => g.fillRect(Math.round(x + ax * u), Math.round(y + ay * u), Math.ceil(w * u), Math.ceil(h * u));
  switch (o.motif) {
    case 'sun':
      for (let i = 0; i < 9; i++) { const w = 18 - Math.abs(i - 4) * 2.4; if (i % 3 !== 2) R(16 - w / 2, 9 + i * 1.2, w, 1.2); }
      g.globalAlpha = 0.5; R(0, 21, 32, 1); g.globalAlpha = 1; break;
    case 'moon':
      g.beginPath(); g.arc(x + 21 * u, y + 10 * u, 5 * u, 0, 7); g.fill();
      g.fillStyle = o.bg[0]; g.beginPath(); g.arc(x + 23 * u, y + 9 * u, 4.4 * u, 0, 7); g.fill(); g.fillStyle = ink; break;
    case 'palms':
      for (const px of [7, 24]) { R(px, 12, 1.2, 14); for (let k = -3; k <= 3; k++) if (k) R(px + (k > 0 ? 0 : k * 1.6), 11 + Math.abs(k) * 0.6, Math.abs(k) * 1.6, 1); }
      R(0, 26, 32, 6); break;
    case 'city':
      for (let bx = 1; bx < 31;) { const w = 2 + Math.floor(rnd() * 4), h = 6 + Math.floor(rnd() * 14); R(bx, 28 - h, w, h); bx += w + 1; }
      g.fillStyle = o.bg[1]; for (let i = 0; i < 40; i++) R(1 + rnd() * 29, 12 + rnd() * 15, 0.7, 0.7); break;
    case 'waves':
      for (let row = 0; row < 4; row++) for (let wx = 0; wx < 32; wx += 4) R(wx + (row % 2) * 2, 16 + row * 4 + Math.sin(wx) * 0.6, 2.4, 0.9); break;
    case 'grid':
      g.globalAlpha = 0.7; for (let i = 0; i <= 8; i++) { R(0, 18 + i * i * 0.2, 32, 0.6); R(16 + (i - 4) * 4, 18, 0.6, 14); } g.globalAlpha = 1; R(10, 8, 12, 1); break;
    case 'disc':
      g.beginPath(); g.arc(x + 16 * u, y + 16 * u, 10 * u, 0, 7); g.fill();
      g.fillStyle = o.bg[1]; g.beginPath(); g.arc(x + 16 * u, y + 16 * u, 3 * u, 0, 7); g.fill(); g.fillStyle = ink; break;
    case 'rain':
      g.globalAlpha = 0.8; for (let i = 0; i < 26; i++) R(rnd() * 32, rnd() * 26, 0.5, 2.4); g.globalAlpha = 1; R(4, 28, 24, 1); break;
    case 'stars':
      for (let i = 0; i < 18; i++) R(rnd() * 31, rnd() * 22, rnd() < 0.2 ? 1.2 : 0.7, rnd() < 0.2 ? 1.2 : 0.7); R(0, 27, 32, 5); break;
    case 'road':
      g.beginPath(); g.moveTo(x + 13 * u, y + 14 * u); g.lineTo(x + 19 * u, y + 14 * u); g.lineTo(x + 30 * u, y + 32 * u); g.lineTo(x + 2 * u, y + 32 * u); g.closePath();
      g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1; for (let i = 0; i < 5; i++) R(15.6, 16 + i * 3.4, 0.8, 1.6 + i * 0.4); R(0, 14, 32, 0.6); break;
    default: break;
  }
  // a band of type along the top, like an obi
  g.globalAlpha = 0.9; R(2, 2, 14 + rnd() * 12, 1.2); R(2, 4.2, 8 + rnd() * 6, 0.8); g.globalAlpha = 1;
  g.restore();
}

// ---------------------------------------------------------------- wallet, favourites, mixtape
const Music = {
  yen: 3000,
  paidDay: 0,          // allowance is paid up to this day
  fav: new Set(),
  mix: [],             // [{ rec, t }] — the tape you made, up to MIX_MAX tracks
  heard: {},           // record id -> first day you listened to it
  ALLOWANCE: 2000, CAP: 20000, MIX_MAX: 8,
  /** A little money arrives each new day (it never piles up past the cap). */
  sync() {
    const d = Clock.day;
    if (d > this.paidDay) { this.yen = Math.min(this.CAP, this.yen + (d - this.paidDay) * this.ALLOWANCE); this.paidDay = d; }
    return this.yen;
  },
  pay(n) { this.sync(); if (this.yen < n) return false; this.yen -= n; Save.soon(); return true; },
  toggleFav(id) { if (this.fav.has(id)) this.fav.delete(id); else this.fav.add(id); Save.soon(); return this.fav.has(id); },
  heardIt(id) { if (!(id in this.heard)) { this.heard[id] = Clock.day; Save.soon(); } },
  /** Owned records, the genre you own most of, and so on: for the shop owner's small talk. */
  taste() {
    const own = REC_ORDER.filter((id) => recs.has(id));
    const by = {};
    for (const id of own) by[RECORDS[id].genre] = (by[RECORDS[id].genre] || 0) + 1;
    const top = Object.keys(by).sort((a, b) => by[b] - by[a])[0] || null;
    return { own, by, top };
  },
};
Save.part('music', {
  save: () => ({ yen: Music.yen, paidDay: Music.paidDay, fav: [...Music.fav], mix: Music.mix, heard: Music.heard }),
  load: (d) => {
    if (!d) return;
    Music.yen = d.yen ?? Music.yen; Music.paidDay = d.paidDay ?? Clock.day;
    Music.fav = new Set((d.fav || []).filter((id) => RECORDS[id]));
    Music.mix = (d.mix || []).filter((m) => RECORDS[m.rec] && RECORDS[m.rec].tracks[m.t]);
    Music.heard = d.heard || {};
  },
});

// ---------------------------------------------------------------- shop stock
/**
 * What a shop has in its bins on a given day: its regular stock this week
 * (a seeded pick that changes on Mondays), plus whatever has arrived.
 * A record you already own is still in the bins, marked as yours.
 */
function shopStock(shop, day = Clock.day) {
  const mine = REC_ORDER.map((id) => RECORDS[id]).filter((r) => r.how === 'shop' && (r.shop || 'records') === shop);
  const week = Math.floor((day + 4) / 7);      // weeks turn over on Monday (day 3)
  const rnd = seeded(hashStr(`${shop}#${week}`));
  const out = [];
  for (const r of mine) {
    if (r.arrives != null) { if (day >= r.arrives) out.push(r.id); continue; }
    if (r.always || rnd() < 0.75) out.push(r.id);
  }
  return out;
}
/** Arrived in the last three days: the 新入荷 box. */
const isNewArrival = (id, day = Clock.day) => RECORDS[id].arrives != null && day - RECORDS[id].arrives < 3 && day >= RECORDS[id].arrives;
