// =============================================================
//  Map: cafe
//  Coordinates are display units (see js/content/kit.js); the engine
//  converts them when the content is finalized.
// =============================================================
{
const cafe = Content.map(interior({
  id: 'cafe',
  title: 'CAFE ― 深夜2時まで営業',
  hours: OPEN([['7:00', '26:00']]),
  closedText: () => ['ドアに「CLOSED」の札。窓の中は真っ暗だ。'],
  titleDay: 'CAFE ― OPEN',
  src: 'assets/map_cafe.jpeg', img: 'assets/map_cafe_px.png', fgImg: 'assets/fg_cafe.png',
  ambient: [140, 116, 118],
  walk: [[110, 620, 1548, 1712]],
  blocks: [
    ...FACADE,
    [112, 600, 350, 680],                                        // speakers (and the gap behind the shelf)
    [440, 600, 1200, 803], [365, 600, 440, 770], [1200, 600, 1272, 756],   // bar counter and the floor behind its end stools
    [1278, 600, 1540, 722],                                      // piano
    [110, 675, 350, 985], [358, 870, 476, 985],                  // record shelf / crate
    [118, 990, 478, 1712],                                       // sofa booths
    [1280, 722, 1548, 975],                                      // plants (and the floor hidden behind them)
    [1210, 960, 1548, 1135], [1035, 1120, 1362, 1260], [1035, 1360, 1362, 1640], // table sets (gap between the right two)
    [1422, 1230, 1548, 1300], [1440, 1400, 1548, 1475],          // menu board / phone
    [1330, 1640, 1410, 1712], [1430, 1600, 1525, 1712],          // plants
  ].map(R),
  // the bar stools stand against the counter: you can step up to the bar between two of them
  objs: [
    ...[474, 608, 748, 890, 1031, 1165].map((x, i) => ({ ...stool(`barStool${i}`, x, 716, 830, 60), foot: [x - 25, 803, x + 25, 830] })),
    { ...stool('barStoolL', 399, 662, 792, 60), foot: [372, 770, 426, 792] },
    { ...stool('barStoolR', 1235, 646, 778, 60), foot: [1208, 756, 1262, 778] },
  ],
  lights: [
    ...[500, 720, 935, 1150].map((x) => L({ x, y: 380, r: 260, c: '#ffc070', i: 0.85, g: 0.6, gr: 0.3 })),
    L({ x: 830, y: 330, r: 320, c: '#ffb860', i: 0.5 }),
    L({ x: 345, y: 1110, r: 160, c: '#ffd08a', i: 0.75, g: 0.6, gr: 0.35 }),
    L({ x: 345, y: 1340, r: 160, c: '#ffd08a', i: 0.75, g: 0.6, gr: 0.35 }),
    L({ x: 345, y: 1580, r: 160, c: '#ffd08a', i: 0.75, g: 0.6, gr: 0.35 }),
    L({ x: 165, y: 1205, r: 150, c: '#ffd08a', i: 0.7, g: 0.6, gr: 0.35 }),
    L({ x: 165, y: 1425, r: 150, c: '#ffd08a', i: 0.7, g: 0.6, gr: 0.35 }),
    L({ x: 1385, y: 985, r: 150, c: '#ffd08a', i: 0.7, g: 0.6, gr: 0.35 }),
    L({ x: 1200, y: 1140, r: 150, c: '#ffd08a', i: 0.7, g: 0.6, gr: 0.35 }),
    L({ x: 1200, y: 1400, r: 150, c: '#ffd08a', i: 0.7, g: 0.6, gr: 0.35 }),
    L({ x: 350, y: 1815, r: 150, c: '#ffe0a0', i: 0.6, g: 0.6, gr: 0.35 }),
    L({ x: 1295, y: 1815, r: 150, c: '#ffe0a0', i: 0.6, g: 0.6, gr: 0.35 }),
    L({ x: 830, y: 1150, r: 480, c: '#ffa860', i: 0.3 }),
    L({ x: 270, y: 850, r: 90, c: '#ff60c0', t: 'bass', i: 0.2, g: 0.25, gr: 0.5 }),
  ],
  interact: [
    // the master: from the middle of the room, or leaning on the bar between two stools
    { id: 'master', icon: '!', hit: [445, 555, 1190, 790], spots: [[800, 900, 1], [678, 822, 1], [819, 822, 1], [960, 822, 1]], zones: [[560, 858, 1100, 940]], face: 1 },
    { id: 'cafeTT', icon: '♪', hit: [112, 815, 350, 985], zone: [478, 862, 575, 990], spot: [528, 930], face: 2 },
    { id: 'piano', icon: '♪', hit: [1278, 440, 1540, 720], zone: [1150, 860, 1280, 958], spot: [1228, 905], face: 1 },
    { id: 'phone', icon: '♪', hit: [1440, 1340, 1548, 1475], zone: [1365, 1380, 1440, 1480], spot: [1402, 1432], face: 3 },
    { id: 'menuBoard', icon: '!', hit: [1420, 1135, 1548, 1320], zone: [1365, 1300, 1548, 1392], spot: [1450, 1345], face: 1 },
    { id: 'sofa', icon: '!', hit: [118, 990, 478, 1712], zone: [478, 1080, 570, 1660], spot: [522, 1350], face: 2 },
    exitDoor,
  ],
  triggers: [exitTo(1350, 875)],
  noteSpots: [P(270, 820), P(240, 840), P(1400, 520)],
}));
cafe.npcs = [
  // behind the bar: only the part above the counter top (clip) is drawn
  { id: 'master', spr: 'st_master', x: 790, y: 650, clip: 690, talk: false, name: 'マスター' },
  { id: 'moka', spr: 'cat_sleep', x: 630, y: 1650, name: 'モカ' },
  { id: 'mayu', spr: 'tf_girl', x: 900, y: 1150, name: 'マユ', sky: 'r' },
];
cafe.fg = [
  fd(1320, [1418, 1130, 1548, 1320]), fd(975, [1275, 730, 1548, 975]),
  fd(1712, [1300, 1500, 1430, 1712]), fd(1715, [1385, 1495, 1548, 1715]),
];
cafe.anims = [
  { f: ['fx_cup0', 'fx_cup1', 'fx_cup2', 'fx_cup3'], x: 560, y: 760, fps: 3 },
];
}
