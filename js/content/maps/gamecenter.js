// =============================================================
//  Map: gamecenter
//  Coordinates are display units (see js/content/kit.js); the engine
//  converts them when the content is finalized.
// =============================================================
{
const gamecenter = Content.map(interior({
  id: 'gamecenter',
  title: 'GAME CENTER ― 深夜2時まで',
  hours: OPEN([['10:00', '26:00']]),
  closedText: () => ['シャッターが下りている。中から、かすかにデモ画面の音。'],
  titleDay: 'GAME CENTER ― OPEN',
  src: 'assets/map_gamecenter.jpeg', img: 'assets/map_gamecenter_px.png', fgImg: 'assets/fg_gamecenter.png',
  bg: '#0c0a16',
  ambient: [128, 112, 170],
  walk: [[110, 560, 1548, 1820], [610, 1820, 1045, 1900]],
  blocks: [
    [555, 540, 1100, 700], [490, 560, 540, 660], [1135, 560, 1185, 690], [925, 690, 975, 755],   // prize counter + stools
    [1450, 540, 1548, 600], [120, 540, 220, 700],
    [115, 745, 245, 1290], [115, 1290, 215, 1810],                                              // claw machines, ticket + gacha
    [400, 800, 770, 1215], [885, 800, 1265, 1215], [400, 1310, 770, 1720], [885, 1310, 1265, 1720], // cabinet islands
    [1330, 640, 1548, 1120], [1340, 1140, 1548, 1590], [1430, 1590, 1548, 1760],                // racing seats, cabinets, jukebox
  ].map(R),
  lights: [
    ...[370, 730, 925, 1285].map((x) => L({ x, y: 185, r: 230, c: '#ffcf80', i: 0.7, g: 0.6, gr: 0.3 })),
    L({ x: 738, y: 233, r: 160, c: '#ff4fd8', t: 'neon', i: 0.8, g: 1.0, gr: 0.5 }),
    L({ x: 925, y: 235, r: 150, c: '#ffa040', t: 'neon', i: 0.7, g: 1.0, gr: 0.5 }),
    L({ x: 1180, y: 240, r: 130, c: '#ff6ad8', t: 'neon', i: 0.7, g: 1.0, gr: 0.5 }),
    L({ x: 380, y: 140, r: 260, c: '#40e8ff', t: 'neon', i: 0.4, g: 0.6 }), L({ x: 1300, y: 140, r: 260, c: '#ff4fd8', t: 'neon', i: 0.4, g: 0.6 }),
    L({ x: 585, y: 1000, r: 230, c: '#60a0ff', t: 'bass', i: 0.35, g: 0.4, gr: 0.5 }),
    L({ x: 1075, y: 1000, r: 230, c: '#ff70d0', t: 'bass', i: 0.35, g: 0.4, gr: 0.5 }),
    L({ x: 585, y: 1510, r: 230, c: '#ff9040', t: 'bass', i: 0.35, g: 0.4, gr: 0.5 }),
    L({ x: 1075, y: 1510, r: 230, c: '#40e8ff', t: 'bass', i: 0.35, g: 0.4, gr: 0.5 }),
    L({ x: 180, y: 1000, r: 200, c: '#ff9ad8', i: 0.6, g: 0.5, gr: 0.4 }),
    L({ x: 1497, y: 510, r: 140, c: '#ffb040', t: 'twinkle', i: 0.6, g: 0.6, gr: 0.5 }),
    L({ x: 1490, y: 1660, r: 140, c: '#ffb040', t: 'twinkle', i: 0.6, g: 0.6, gr: 0.5 }),
    L({ x: 1250, y: 430, r: 140, c: '#ff6060', i: 0.5, g: 0.4, gr: 0.5 }), L({ x: 1380, y: 430, r: 140, c: '#d8f0ff', i: 0.5, g: 0.4, gr: 0.5 }),
    L({ x: 1500, y: 880, r: 160, c: '#40e8ff', i: 0.45, g: 0.5, gr: 0.5 }),
    L({ x: 830, y: 2000, r: 200, c: '#ffcf80', i: 0.4 }),
  ],
  interact: [
    { id: 'arcadeGame', icon: '♪', hit: [400, 800, 770, 1215], zone: [775, 880, 880, 1150], spot: [828, 1010], face: 2, rec: 'rec_game' },
    { id: 'arcadeGame', icon: '♪', hit: [885, 1310, 1265, 1720], zone: [775, 1380, 880, 1660], spot: [828, 1520], face: 3, rec: 'rec_game' },
    { id: 'claw', icon: '!', hit: [115, 745, 245, 1290], zone: [245, 860, 340, 1200], spot: [292, 1020], face: 2 },
    { id: 'gacha', icon: '!', hit: [280, 410, 380, 550], zone: [270, 560, 385, 625], spot: [330, 598], face: 1 },
    { id: 'exchange', icon: '!', hit: [400, 395, 535, 550], zone: [395, 560, 485, 625], spot: [440, 600], face: 1 },
    { id: 'prize', icon: '!', hit: [555, 300, 1100, 700], zone: [760, 700, 905, 780], spot: [840, 742], face: 1 },
    { id: 'jukebox', icon: '♪', hit: [1450, 425, 1545, 600], zone: [1340, 560, 1450, 640], spot: [1400, 605], face: 3 },
    { id: 'racing', icon: '!', hit: [1330, 640, 1548, 1120], zone: [1270, 700, 1330, 1100], spot: [1300, 900], face: 3 },
    { id: 'vending', icon: '!', hit: [1185, 310, 1435, 555], zone: [1190, 560, 1330, 615], spot: [1262, 592], face: 1 },
    { id: 'exit', icon: '!', hit: [720, 1900, 940, 2100], zone: [700, 1820, 960, 1885], spot: [830, 1862], face: 0 },
  ],
  triggers: [{ rect: R([720, 1883, 940, 1900]), to: 'arcade', spawn: P(858, 1150), face: 0 }],
  noteSpots: [P(1497, 470), P(1490, 1620), P(585, 860), P(1075, 860)],
  start: P(830, 1845),
}));
gamecenter.npcs = [
  { id: 'yankee', spr: 'pp_d0', walk: 'pp', x: 1300, y: 1240, route: [[1300, 1240], [1300, 1770], [830, 1770]], name: 'リーゼントの人' },
];
// ---- new interiors
gamecenter.fg = [];
}
