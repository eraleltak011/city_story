// =============================================================
//  Content registry
//  The engine never names a map, a shop or a person. Content files
//  (js/content/**, listed in js/content/manifest.js) register what
//  they add here, and the engine looks things up by id.
//  See docs/CONTENT_GUIDE.md.
// =============================================================
const MAPS = {};        // map id -> map
const ALL_MAPS = [];    // in registration order (tools build pictures in this order)
const ACTIONS = {};     // interactable id -> async (it) => {...}
const NPC_TALK = {};    // npc id (or its `talk`) -> async (n) => {...}
const ITEMS = {};       // item id -> { name, desc }      (js/content/items.js)
const ITEM_ORDER = [];  // bag order
const ITEM_ICON = {};   // item id -> sprite name
const RECORDS = {};     // record sleeve id -> { name, desc }
const REC_ORDER = [];
const ARTISTS = {};     // artist id -> { name, kana, from, story }
const LABELS = {};      // label id -> { name, city }
const TOPICS = [];      // things people bring up when the time is right (js/systems/story.js)
const NEWS = [];        // dated town news for the radio
const PROGRAMS = [];    // radio shows by time of day
const RADIO_BITS = [];  // things the radio says when their moment comes
const GAMES = {};       // arcade minigames (js/systems/arcade.js)
const SCENES = {};      // close-up screens (js/systems/scenes.js)
const RESIDENTS = {};   // person id -> { name, age, job, ..., schedule }  (js/content/people/*.js)

const Content = {
  finalized: false,
  /** A map: see js/content/maps/*.js. Returns the map so the file can add to it. */
  map(m) {
    if (MAPS[m.id]) throw new Error(`map "${m.id}" is registered twice`);
    MAPS[m.id] = m;
    ALL_MAPS.push(m);
    return m;
  },
  /** What happens when the hero checks something. */
  actions(o) { Content.merge(ACTIONS, o, 'action'); },
  /** Conversations with people. */
  talk(o) { Content.merge(NPC_TALK, o, 'talk'); },
  /** A musician (js/content/music/*.js). */
  artist(a) { if (ARTISTS[a.id]) throw new Error(`artist "${a.id}" is defined twice`); ARTISTS[a.id] = a; return a; },
  /** A record label. */
  label(l) { if (LABELS[l.id]) throw new Error(`label "${l.id}" is defined twice`); LABELS[l.id] = l; return l; },
  /**
   * A record: { id, name (album title), artist, year, genre, label, desc,
   *   tracks: [{ title, file? }], jacket: sprite id or { bg: [c1, c2], motif },
   *   how: 'shop' | 'found' | 'gift', price?, shop?, arrives? (game day), story? }.
   * Each track plays a song made from its genre and its title, or `file` (an audio URL) when given.
   */
  record(r) {
    if (RECORDS[r.id]) throw new Error(`record "${r.id}" is defined twice`);
    RECORDS[r.id] = r;
    REC_ORDER.push(r.id);
    return r;
  },
  /**
   * Something a person brings up once its moment comes (a story beat, a date):
   * { id, who (npc id or action name), when(): bool, once = true, async run(n) }.
   * The first ready topic replaces their usual talk.
   */
  topic(t) { if (TOPICS.some((x) => x.id === t.id)) throw new Error(`topic "${t.id}" is defined twice`); TOPICS.push({ once: true, ...t }); return t; },
  /** Town news for the radio: { day?: game day, dow?: [0..6], when?(), text }. */
  news(n) { NEWS.push(n); return n; },
  /** A radio show: { id, name, dj, from: 'HH:MM', to: 'HH:MM', hello }. */
  program(p) { PROGRAMS.push(p); return p; },
  /** A radio moment: { id, when(): bool, text(): string, once = true, prio = 1 }. */
  radio(b) { RADIO_BITS.push({ once: true, prio: 1, ...b }); return b; },
  /**
   * An arcade game: { id, name, cost (yen), rivals: [[initials, score]...],
   *   start(st), update(st, dt, inp) -> false when over, draw(g, st, W, H), controls }.
   * See js/content/games/*.js.
   */
  game(gm) { if (GAMES[gm.id]) throw new Error(`game "${gm.id}" is defined twice`); GAMES[gm.id] = gm; return gm; },
  /** A close-up screen: { id, start(st, opt), update?(st, dt), draw(g, st, W, H), pan?, tap?, buttons?(st), end?(st) }. */
  scene(sc) { if (SCENES[sc.id]) throw new Error(`scene "${sc.id}" is defined twice`); SCENES[sc.id] = sc; return sc; },
  /** Someone who lives here: a profile and a weekly schedule (see js/systems/life.js). */
  resident(r) {
    if (RESIDENTS[r.id]) throw new Error(`resident "${r.id}" is defined twice`);
    RESIDENTS[r.id] = r;
    return r;
  },
  merge(dst, o, kind) {
    for (const k of Object.keys(o)) {
      if (k in dst) throw new Error(`${kind} "${k}" is defined twice`);
      dst[k] = o[k];
    }
  },
  /**
   * Once every content file is in: convert display units to picture pixels and
   * fill in defaults. Runs once; the tools and the tests call it too.
   */
  finalize() {
    if (Content.finalized) return;
    Content.finalized = true;
    for (const m of ALL_MAPS) {
      // world coordinates stay in the original picture's pixels (1752 x 2336 unless the map says)
      m.w = m.w || 1752; m.h = m.h || 2336;
      m.hs = m.heroH / 52;   // source px per hero art px: needed before a map is ever shown (seam spawns)
      m.triggers = m.triggers || [];
      m.interact = m.interact || [];
      m.blocks = m.blocks || [];
      m.npcs = (m.npcs || []).map((n) => ({ ...n, x: n.x * S, y: n.y * S, wander: n.wander && n.wander.map((v) => v * S), clip: n.clip && n.clip * S, talkAt: n.talkAt && [n.talkAt[0] * S, n.talkAt[1] * S, n.talkAt[2]], route: n.route && n.route.map(([x, y]) => [x * S, y * S]) }));
      if (m.rows) m.rows = m.rows.map((v) => v * S);
      for (const t of m.triggers) if (!t.spawn) { t.spawn = ENTRY; t.face = 1; }   // into a shop
      m.walk = m.walk.map((a) => (Array.isArray(a) ? R(a) : a));
      compileObjects(m);
      m.interact = m.interact.map((o) => ({ ...o }));
      for (const it of m.interact) {
        it.hit = R(it.hit);
        // several places to use it from: [[x, y, face], ...]; the first is the default
        if (it.spots) {
          it.spots = it.spots.map(([x, y, face]) => ({ ...P(x, y), face: face ?? it.face }));
          it.zones = it.spots.map((sp, i) => (it.zones && it.zones[i] ? R(it.zones[i]) : spotZone(m, sp)));
          it.spot = it.spots[0]; it.zone = it.zones[0]; it.face = it.spots[0].face;
        } else {
          it.zone = R(it.zone);
          it.spot = P(...it.spot);
        }
        if (it.seat) it.seat = P(...it.seat);
      }
      for (const a of m.anims || []) { a.x *= S; a.y *= S; }
    }
    for (const p of PROGRAMS) { p.from = hm(p.from); p.to = hm(p.to); }
    // schedules are written in display units and "HH:MM" like the maps
    for (const r of Object.values(RESIDENTS)) {
      r.schedule = r.schedule.map((s) => ({
        ...s,
        from: hm(s.from), to: hm(s.to),
        days: s.days == null || s.days === '*' ? [0, 1, 2, 3, 4, 5, 6] : s.days === 'weekday' ? [1, 2, 3, 4, 5] : s.days === 'weekend' ? [0, 6] : s.days,
        x: s.x * S, y: s.y * S, clip: s.clip && s.clip * S,
        talkAt: s.talkAt && [s.talkAt[0] * S, s.talkAt[1] * S, s.talkAt[2]],
        route: s.route && s.route.map(([x, y]) => [x * S, y * S]),
      }));
    }
  },
};

// ---------------------------------------------------------------- objects
/**
 * Furniture written object by object (js/content/maps/*.js `objs`), in display units:
 *   { id, kind, art: [x0, y0, x1, y1]        the drawn extent (tap area by default)
 *     foot: rect | [rect, ...]              what the feet bump into: the ground it stands on
 *     fg: true | rect | [rect, ...]         drawn over anyone behind it (true = art above the foot)
 *     base: y                               the sort line of the fg (default: the top of the foot)
 *     act, icon, face, rec, ...             an interaction: the action id and its fields
 *     hit, spots: [[x, y, face], ...]       tap area, the places to use it from
 *     zones: [rect, ...]                    where the check button lights up (default: around each spot)
 *     seat: [x, y], npc: true               a seat; people may use it too }
 * They become ordinary blocks (tagged with .obj), interactables (.obj) and foreground
 * pieces cut at run time (m.objFg), so maps can move to objects one piece at a time.
 */
function compileObjects(m) {
  m.objs = (m.objs || []).map((o) => ({ ...o }));
  m.objFg = [];
  const rects = (v) => (!v ? [] : Array.isArray(v[0]) ? v : [v]);
  for (const o of m.objs) {
    if (!o.id) throw new Error(`${m.id}: an object without an id`);
    const foot = rects(o.foot);
    for (const f of foot) m.blocks.push({ ...R(f), obj: o.id });
    const top = foot.length ? Math.min(...foot.map((f) => f[1])) : null;
    // the part drawn over people stands on the foot's far edge: whoever's feet are
    // north of it is behind the object, whoever is level with the foot or south of it is not
    o.base = o.base ?? (top != null ? top : o.art && o.art[3]);
    let fg = o.fg === true ? (o.art && top != null && o.art[1] < top ? [[o.art[0], o.art[1], o.art[2], top]] : []) : rects(o.fg);
    for (const r of fg) m.objFg.push({ obj: o.id, r: R(r), base: Math.round(o.base * S) });
    if (o.act) {
      const { id, kind, art, foot: _f, fg: _g, base: _b, act, ...rest } = o;
      m.interact.push({ ...rest, id: act, obj: id, hit: o.hit || art });
    }
  }
}
/** The check button's area around a place to stand: about a step either way. */
function spotZone(m, sp) {
  const hs = m.heroH / 52;
  return { x: sp.x - 14 * hs, y: sp.y - 10 * hs, w: 28 * hs, h: 18 * hs };
}
/** Is (x, y) where the check button for `it` lights up? */
function inZone(it, x, y) {
  if (it.zones) return it.zones.some((z) => inRect(z, x, y));
  return inRect(it.zone, x, y);
}
/** The place to use `it` from that is nearest to (x, y). */
function nearestSpot(it, x, y) {
  if (!it.spots) return it.spot;
  let best = it.spots[0], bd = Infinity;
  for (const s of it.spots) { const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = s; } }
  return best;
}

