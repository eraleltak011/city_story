// =============================================================
//  Map: sento
//  Coordinates are display units (see js/content/kit.js); the engine
//  converts them when the content is finalized.
// =============================================================
{
const sento = Content.map(interior({
  id: 'sento',
  title: '銭湯 ― 深夜1時まで',
  hours: OPEN([['15:00', '25:00']], [1]),   // closed on Mondays
  closedText: () => [Clock.dow === 1 ? '「本日定休日」の札。……月曜はお休みだった。' : 'のれんがまだ出ていない。'],
  titleDay: '銭湯 ― 営業中',
  src: 'assets/map_sento.jpeg', img: 'assets/map_sento_px.png', fgImg: 'assets/fg_sento.png',
  bg: '#1a120c',
  ambient: [150, 130, 120],
  walk: [[110, 1420, 1548, 1830], [530, 1830, 1130, 2080]],
  blocks: [
    [110, 1230, 555, 1440], [585, 1300, 645, 1455], [1005, 1350, 1060, 1440], [1090, 1290, 1190, 1470], [1215, 1230, 1548, 1440],
    [1490, 1400, 1548, 1710], [285, 1530, 550, 1630], [1105, 1530, 1375, 1630], [110, 1460, 170, 1700], [115, 1715, 440, 1830],
    [665, 1560, 995, 1900], [1000, 1680, 1090, 1860], [1215, 1745, 1548, 1830],
  ].map(R),
  lights: [
    L({ x: 525, y: 180, r: 200, c: '#ffe0a0', i: 0.6, g: 0.6, gr: 0.4 }), L({ x: 1300, y: 180, r: 200, c: '#ffe0a0', i: 0.6, g: 0.6, gr: 0.4 }),
    L({ x: 1100, y: 520, r: 420, c: '#a0e0ff', i: 0.4 }),
    L({ x: 1135, y: 880, r: 120, c: '#ffcf80', i: 0.6, g: 0.6, gr: 0.45 }),
    L({ x: 365, y: 1210, r: 230, c: '#ffd890', i: 0.75, g: 0.6, gr: 0.35 }),
    L({ x: 1290, y: 1210, r: 230, c: '#ffd890', i: 0.75, g: 0.6, gr: 0.35 }),
    L({ x: 1040, y: 1230, r: 180, c: '#ffa850', t: 'twinkle', i: 0.7, g: 0.7, gr: 0.45 }),
    L({ x: 830, y: 1650, r: 260, c: '#ffcf80', i: 0.55 }),
    L({ x: 1045, y: 1770, r: 120, c: '#d8f0ff', i: 0.55, g: 0.4, gr: 0.5 }),
    L({ x: 825, y: 2100, r: 200, c: '#ffcf80', i: 0.45 }),
  ],
  interact: [
    { id: 'bath', icon: '!', hit: [700, 1190, 950, 1380], zone: [700, 1420, 950, 1485], spot: [825, 1452], face: 1, rec: 'rec_sento' },
    { id: 'milk', icon: '!', hit: [1000, 1680, 1090, 1860], zone: [1090, 1690, 1205, 1830], spot: [1140, 1770], face: 2 },
    { id: 'massage', icon: '♪', hit: [1090, 1290, 1190, 1470], zone: [1080, 1470, 1205, 1528], spot: [1140, 1498], face: 1, seat: [1140, 1430] },
    { id: 'lockers', icon: '!', hit: [110, 1230, 555, 1440], zone: [180, 1440, 520, 1525], spot: [330, 1482], face: 1 },
    { id: 'scale', icon: '!', hit: [585, 1300, 645, 1455], zone: [565, 1455, 665, 1522], spot: [615, 1488], face: 1 },
    { id: 'dryer', icon: '!', hit: [110, 1460, 170, 1700], zone: [170, 1520, 280, 1700], spot: [215, 1660], face: 2 },
    { id: 'bench', icon: '♪', hit: [285, 1530, 550, 1630], zone: [300, 1630, 540, 1700], spot: [418, 1662], face: 1, seat: [418, 1592] },
    { id: 'exit', icon: '!', hit: [700, 2080, 950, 2212], zone: [700, 1985, 950, 2058], spot: [825, 2030], face: 0 },
  ],
  triggers: [{ rect: R([700, 2060, 950, 2080]), to: 'arcade', spawn: P(1495, 1205), face: 0 }],
  noteSpots: [P(830, 1600), P(365, 1300), P(1290, 1300)],
  start: P(825, 2010),
}));
sento.npcs = [
  { id: 'obaa', spr: 'tk_grandma', x: 800, y: 1760, clip: 1712, talkAt: [800, 1530, 0], name: 'おばあちゃん' },
];
sento.fg = [fd(1900, [665, 1740, 995, 1900])];                                       // the bandai's front desk
sento.anims = [
  { f: ['fx_steam0', 'fx_steam1', 'fx_steam2', 'fx_steam3'], x: 860, y: 560, fps: 2, a: 0.45 },
  { f: ['fx_steam2', 'fx_steam3', 'fx_steam0', 'fx_steam1'], x: 1200, y: 560, fps: 2, a: 0.45 },
  { f: ['fx_steam1', 'fx_steam2', 'fx_steam3', 'fx_steam0'], x: 1440, y: 780, fps: 2, a: 0.45 },
];
}
