// =============================================================
//  Map data — collision, lights, interactables, triggers.
//  All coordinates are written in "display" units of the 1659px-wide
//  reference view and converted to source-image pixels by S.
// =============================================================
const S = 1752 / 1659;

const R = (a) => ({ x: a[0] * S, y: a[1] * S, w: (a[2] - a[0]) * S, h: (a[3] - a[1]) * S });
const P = (x, y) => ({ x: x * S, y: y * S });
const L = (o) => ({ i: 1, t: 'lamp', g: 0, gr: 0.45, ph: Math.random() * 10, ...o, x: o.x * S, y: o.y * S, r: o.r * S });

// ---------------------------------------------------------------- OUTDOOR STRIPS
// Four 2720 x 1530 pictures (asset pack v4) laid side by side, west to east:
//   bay ⟷ town (center) ⟷ east ⟷ arcade
// Walking off the left / right edge of one strip lands on the next one; `rows`
// are matching y lines (promenade, main road, block, back road...) used to carry
// the hero's height across the seam.
const STRIP = { w: 2720, h: 1530, heroH: 94, outdoor: true, bg: '#0b1222' };
const nightTwinkles = (xs, y) => xs.map((x, i) => L({ x, y: y + (i % 3) * 6, r: 30, c: '#ffd890', t: 'twinkle', g: 0.8, gr: 0.8 }));
const streetLamps = (xs, top, base) => xs.flatMap((x) => [
  L({ x, y: top + 10, r: 140, c: '#ffd27a', i: 0.85, g: 0.55, gr: 0.32 }),
  L({ x, y: base + 15, r: 115, c: '#ffcf80', i: 0.45 }),
]);
const seaWash = (skyB, seaB) => [
  { r: [0, 0, 2576, skyB], top: '#8ec3ea', bottom: '#cfe3ee', k: 0.62, keepBright: true },
  { r: [0, skyB - 5, 2576, seaB], top: '#5aa2cc', bottom: '#3f86b4', k: 0.32 },
];
const benchIt = (x0, x1, y0, y1) => ({ id: 'bench', icon: '♪', hit: [x0, y0, x1, y1], zone: [x0 - 15, y1, x1 + 15, y1 + 34], spot: [(x0 + x1) / 2, y1 + 17], face: 1, seat: [(x0 + x1) / 2, y1 - 20] });
const pd = (cx, cy, rx, ry, my) => [cx * S, cy * S, rx * S, ry * S, my * S];

// ---------------------------------------------------------------- HOME

// ---------------------------------------------------------------- SHOP INTERIORS
// The four pictures share one frame: room floor x 110..1548, the shop front at
// the bottom with the door in its middle (x 700..970). The hero leaves by
// walking down into the door.
const FACADE = [[112, 1712, 1548, 1760], [575, 1680, 700, 1712], [690, 1652, 980, 1712], [970, 1680, 1095, 1712]];
const ENTRY = P(835, 1585);
const exitTo = (x, y) => ({ rect: R([705, 1622, 965, 1648]), to: 'town', spawn: P(x, y), face: 0 });
const exitDoor = { id: 'exit', icon: '!', hit: [700, 1652, 970, 1985], zone: [700, 1570, 970, 1650], spot: [835, 1615], face: 0 };
const interior = (o) => ({ outdoor: false, heroH: 236, bg: '#120e14', walk: [[110, 560, 1548, 1712]], start: ENTRY, ...o });

// ---------------------------------------------------------------- NEW INTERIORS (asset pack v4)

// ---------------------------------------------------------------- asset pack v5: ramen shop + coin laundry

// ---------------------------------------------------------------- cast (js/cast.js)

// =============================================================
//  Depth + life layers, written straight in SOURCE-IMAGE pixels.
//  fg   : pieces cut out of the map image and redrawn over anyone whose
//         feet are above (north of) the piece's base line.
//           s     -> shapes whose background is keyed out (key)
//           solid -> shapes copied as-is
//         shapes: {r:[x0,y0,x1,y1]} {e:[cx,cy,rx,ry]} {p:[x,y,x,y,...]}
// =============================================================
const rr = (x0, y0, x1, y1) => ({ r: [x0, y0, x1, y1] });
const el = (cx, cy, rx, ry) => ({ e: [cx, cy, rx, ry] });
// a foreground piece written in display units: base line + rects [x0, y0, x1, y1]
const fd = (base, ...rects) => ({ base: Math.round(base * S), solid: rects.map((a) => rr(...a.map((v) => Math.round(v * S)))) });
const fdr = (base, ...rects) => ({ ...fd(base, ...rects), raw: true });   // cut as-is, no keying

// ---- outdoor strips (asset pack v4): lamps, palms, poles, signs drawn over anyone behind them
const lampD = (x, top, base) => fd(base, [x - 14, top, x + 14, base]);
const palmD = (x, top, base) => fd(base, [x - 60, top, x + 60, base]);

// ---- objects (see compileObjects in js/core/registry.js): furniture written one piece at a time
// a bar stool: only its foot stops you, the seat is drawn over anyone behind it
const stool = (id, cx, top, bottom, w = 48) => ({ id, kind: 'stool', art: [cx - w / 2, top, cx + w / 2, bottom], foot: [cx - 15, bottom - 16, cx + 15, bottom], fg: true });
// something tall standing on the floor: its foot from `foot` down, the rest drawn over anyone behind it
const tall = (id, kind, art, footTop, more = {}) => ({ id, kind, art, foot: [art[0], footTop, art[2], art[3]], fg: true, ...more });

// Opening hours: OPEN([['11:00', '27:00']], [3]) = 11:00 to 3:00 a.m., closed on Wednesdays (0 = Sunday).
// Times past 24:00 run into the next morning. Shops without `hours` never close.
const OPEN = (spans, closed = []) => ({ spans: spans.map(([a, b]) => [hm(a), hm(b)]), closed });
