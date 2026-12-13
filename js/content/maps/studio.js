// =============================================================
//  Map: studio
//  Coordinates are display units (see js/content/kit.js); the engine
//  converts them when the content is finalized.
// =============================================================
{
const studio = Content.map(interior({
  id: 'studio',
  title: 'CITY FM 80.5 ― STUDIO',
  windowGlass: R([505, 262, 1158, 572]),
  dayWash: [{ r: [505, 262, 1158, 572], top: '#a4d4f4', bottom: '#dceef7', k: 0.74 }],
  src: 'assets/map_studio.jpeg', img: 'assets/map_studio_px.png', fgImg: 'assets/fg_studio.png',
  ambient: [112, 116, 158],
  walk: [[110, 785, 1548, 1712]],
  blocks: [
    ...FACADE,
    [110, 700, 232, 1025],                                       // angled record rack
    [320, 760, 440, 785],                                        // equipment rack
    [490, 760, 1170, 1015],                                      // DJ console
    [1180, 760, 1290, 790], [1315, 760, 1452, 808], [1468, 760, 1540, 805], // plant, vending, water
    [110, 1075, 555, 1615], [112, 1540, 188, 1672],              // recording booth, speaker (gap above: way to the shelf)
    [1150, 1240, 1212, 1288], [1215, 1200, 1548, 1290],          // bin, shelf + plant
    [1405, 1290, 1548, 1530],                                    // sofa
    [1180, 1330, 1325, 1570],                                    // coffee table
    [1178, 1640, 1290, 1712], [1335, 1660, 1410, 1712],          // armchair, side table
    [1085, 1665, 1165, 1712], [1430, 1620, 1525, 1712],          // plants
  ].map(R),
  lights: [
    L({ x: 345, y: 355, r: 220, c: '#ff4fa8', t: 'neon', i: 0.75, g: 1.0, gr: 0.5 }),
    L({ x: 345, y: 395, r: 160, c: '#40e8ff', t: 'neon', i: 0.6, g: 0.9, gr: 0.5 }),
    L({ x: 828, y: 568, r: 140, c: '#ff2a2a', t: 'neon', i: 0.75, g: 1.1, gr: 0.5 }),
    L({ x: 828, y: 1712, r: 120, c: '#ff2a2a', t: 'neon', i: 0.6, g: 1.0, gr: 0.5 }),
    L({ x: 455, y: 290, r: 260, c: '#ffcf80', i: 0.65, g: 0.6, gr: 0.3 }),
    L({ x: 1210, y: 290, r: 260, c: '#ffcf80', i: 0.65, g: 0.6, gr: 0.3 }),
    L({ x: 1080, y: 600, r: 230, c: '#ffcf80', i: 0.8, g: 0.6, gr: 0.3 }),
    L({ x: 830, y: 430, r: 480, c: '#4a6cff', i: 0.5 }),
    L({ x: 655, y: 420, r: 120, c: '#ff7a30', t: 'twinkle', i: 0.5, g: 0.4, gr: 0.6 }),
    L({ x: 1383, y: 650, r: 180, c: '#e8f4ff', i: 0.6, g: 0.5, gr: 0.4 }),
    L({ x: 760, y: 700, r: 140, c: '#60ff90', t: 'bass', i: 0.3, g: 0.4, gr: 0.5 }),
    L({ x: 830, y: 1250, r: 520, c: '#8090ff', i: 0.25 }),
    L({ x: 1255, y: 1450, r: 200, c: '#ffcf80', i: 0.4 }),
  ],
  interact: [
    { id: 'console', icon: '♪', hit: [490, 555, 1170, 1032], zone: [600, 1032, 1060, 1110], spot: [830, 1070], face: 1 },
    { id: 'vending', icon: '!', hit: [1315, 530, 1452, 808], zone: [1300, 808, 1455, 880], spot: [1383, 845], face: 1 },
    { id: 'water', icon: '!', hit: [1468, 560, 1540, 805], zone: [1458, 805, 1548, 880], spot: [1503, 845], face: 1 },
    { id: 'stShelf', icon: '!', hit: [110, 470, 308, 1025], zone: [232, 790, 320, 880], spot: [280, 830], face: 1 },
    { id: 'stDesk', icon: '♪', hit: [1180, 1315, 1335, 1570], zone: [1095, 1350, 1180, 1560], spot: [1138, 1455], face: 3 },
    { id: 'stSofa', icon: '!', hit: [1395, 1245, 1548, 1530], zone: [1326, 1300, 1405, 1525], spot: [1366, 1420], face: 3 },
    { id: 'booth3', icon: '!', hit: [110, 1035, 555, 1615], zone: [555, 1100, 640, 1600], spot: [598, 1350], face: 2 },
    { id: 'roofStairs', icon: '!', hit: [440, 1712, 600, 1990], zone: [470, 1615, 600, 1700], spot: [560, 1662], face: 0, door: 'rooftop' },
    exitDoor,
  ],
  triggers: [exitTo(1570, 1325)],
  noteSpots: [P(760, 640), P(560, 760), P(1110, 760)],
}));
studio.npcs = [
  { id: 'dj', spr: 'st_dj', x: 1220, y: 1060, name: 'DJ' },
  { id: 'director', spr: 'st_director', x: 760, y: 1250, name: 'ディレクター' },
  { id: 'ad', spr: 'st_ad', x: 960, y: 1430, name: 'AD' },
];
studio.fg = [
  fd(1290, [1145, 1100, 1548, 1290]), fd(1570, [1175, 1310, 1340, 1570]),
  fd(1712, [1170, 1595, 1295, 1712]), fd(1712, [1065, 1615, 1175, 1712]), fd(1715, [1385, 1515, 1548, 1715]),
  fd(1672, [110, 1545, 192, 1672]),
];
studio.anims = [
  { f: ['fx_onair0', 'fx_onair0', 'fx_onair0', 'fx_onair1'], x: 829, y: 590, fps: 2, glow: true },
  { f: ['fx_eq0', 'fx_eq1', 'fx_eq2', 'fx_eq3'], x: 1003, y: 690, fps: 6, glow: true, music: true },
];
}
