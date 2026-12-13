// =============================================================
//  Map: ramenShop
//  Coordinates are display units (see js/content/kit.js); the engine
//  converts them when the content is finalized.
// =============================================================
{
// Both pictures show the shop front at the bottom: the floor ends at the front wall (y 1572 / 1592),
// and walking into the doorway from inside takes you back out to the street.
const ramenShop = Content.map(interior({
  id: 'ramen',
  title: '夜鳴きラーメン ― 深夜3時まで',
  hours: OPEN([['11:30', '14:30'], ['18:00', '27:00']], [2]),   // lunch and night; Tuesdays off
  closedText: () => [Clock.dow === 2 ? 'のれんが下がっていない。「火曜定休」の札。' : 'のれんが下がっていない。仕込みの時間みたいだ。'],
  titleDay: 'ラーメン ― 昼の部',
  src: 'assets/map_ramen.jpeg', img: 'assets/map_ramen_px.png', fgImg: 'assets/fg_ramen.png',
  bg: '#0d0b10',
  ambient: [150, 122, 100],
  walk: [[800, 830, 1150, 1572], [1150, 900, 1515, 1572], [140, 1440, 800, 1572]],
  blocks: [
    [140, 1130, 800, 1445], [635, 640, 800, 1290],                  // L-shaped counter
    [1155, 935, 1520, 1235], [1155, 1295, 1520, 1590],              // tables with their stools
    [1275, 690, 1515, 935],                                         // beer crates (down to the table: no crack)
  ].map(R),
  // the stools: only their feet stop you; stand right behind one and you are sitting at the counter
  objs: [
    // along the counter's long side the stools stand right against it: no way behind them
    ...[[837, 987], [966, 1116], [1095, 1245], [1238, 1389]].map(([t, b], i) => ({ ...stool(`stoolCol${i}`, 887, t, b, 94), foot: [800, b - 18, 915, b] })),
    ...[242, 432, 622].map((x, i) => stool(`stoolBar${i}`, x, 1339, 1496, 96)),
  ],
  lights: [
    L({ x: 655, y: 545, r: 230, c: '#ffcf80', i: 0.8, g: 0.6, gr: 0.35 }),
    L({ x: 405, y: 785, r: 230, c: '#ffcf80', i: 0.8, g: 0.6, gr: 0.35 }),
    L({ x: 1320, y: 640, r: 240, c: '#ffcf80', i: 0.8, g: 0.6, gr: 0.35 }),
    L({ x: 1405, y: 320, r: 160, c: '#a0c8ff', t: 'flicker', i: 0.5, g: 0.5, gr: 0.5 }),
    L({ x: 240, y: 700, r: 160, c: '#ff9040', i: 0.5, g: 0.4, gr: 0.5 }),
    ...[255, 517, 1140, 1405].map((x) => L({ x, y: 1760, r: 170, c: '#ff5a30', t: 'twinkle', i: 0.8, g: 1.0, gr: 0.4 })),
    L({ x: 830, y: 1830, r: 220, c: '#ffcf80', i: 0.55 }),
  ],
  interact: [
    // a seat at the counter: right behind any of the three stools
    { id: 'ramenEat', icon: '!', hit: [140, 1130, 800, 1445], spots: [[432, 1465, 1], [242, 1465, 1], [622, 1465, 1]], face: 1, rec: 'rec_ramen' },
    { id: 'ramenTv', icon: '!', hit: [1290, 215, 1515, 425], zone: [1150, 900, 1275, 965], spot: [1212, 922], face: 1 },
    { id: 'ramenRadio', icon: '♪', hit: [810, 590, 935, 680], zone: [935, 830, 1060, 930], spot: [995, 880], face: 1 },
    { id: 'ramenTable', icon: '!', hit: [1155, 935, 1520, 1590], zone: [1150, 1235, 1515, 1295], spot: [1330, 1265], face: 1 },
    { id: 'exit', icon: '!', hit: [640, 1600, 1020, 2050], zone: [700, 1500, 960, 1556], spot: [830, 1540], face: 0 },
  ],
  triggers: [{ rect: R([740, 1558, 920, 1572]), to: 'east', spawn: P(1925, 1000), face: 0 }],
  noteSpots: [P(905, 640), P(255, 1640), P(1405, 1640)],
  start: P(830, 1512),
}));
ramenShop.npcs = [
  // behind the counter: only the part above the counter top is drawn
];
// ---- asset pack v5 loops
ramenShop.fg = [];
ramenShop.anims = [
  { f: ['fx_steam0', 'fx_steam1', 'fx_steam2', 'fx_steam3'], x: 245, y: 690, fps: 3, a: 0.55 },
  ...[255, 517, 1140, 1405].map((x, i) => ({ f: ['fx_lan0', 'fx_lan1', 'fx_lan0', 'fx_lan3', 'fx_lan2', 'fx_lan3'].map((_, k, a) => a[(k + i) % a.length]), x, y: 1835, fps: 2.2, glow: true })),
];
}
