// =============================================================
//  Map data — collision, lights, interactables, triggers.
//  All coordinates are written in "display" units of the 1659px-wide
//  reference view and converted to source-image pixels by S.
// =============================================================
const S = 1752 / 1659;

const R = (a) => ({ x: a[0] * S, y: a[1] * S, w: (a[2] - a[0]) * S, h: (a[3] - a[1]) * S });
const P = (x, y) => ({ x: x * S, y: y * S });
const L = (o) => ({ i: 1, t: 'lamp', g: 0, gr: 0.45, ph: Math.random() * 10, ...o, x: o.x * S, y: o.y * S, r: o.r * S });

// ---------------------------------------------------------------- TOWN
const town = {
  id: 'town',
  title: 'SEASIDE AVENUE ― AM 1:24',
  titleDay: 'SEASIDE AVENUE ― PM 3:10',
  // daytime: wash the painted night sky and sea (display units)
  dayWash: [
    { r: [0, 0, 1659, 118], top: '#8ec3ea', bottom: '#cfe3ee', k: 0.62, keepBright: true },
    { r: [0, 112, 1659, 372], top: '#5aa2cc', bottom: '#3f86b4', k: 0.32 },
  ],
  src: 'assets/map_town.png',            // original picture (tools/build_px.html)
  img: 'assets/map_town_px.png',
  fgImg: 'assets/fg_town.png',
  outdoor: true,
  heroH: 142,               // hero height in source px on this map
  bg: '#0b1222',
  ambient: [92, 104, 168],      // deep blue-black multiply
  walk: [[0, 440, 1659, 2208]].map(R),
  blocks: [
    [35, 440, 115, 505], [720, 440, 800, 505], [1390, 440, 1470, 505],            // palm planters
    [188, 430, 224, 478], [618, 430, 654, 478], [1060, 430, 1097, 478], [1554, 430, 1592, 478], // lamp bases
    [862, 415, 993, 493], [1218, 415, 1348, 493],                                  // benches
    [256, 555, 284, 592], [520, 555, 545, 592],                                    // signal / sign
    [0, 535, 242, 592], [563, 535, 783, 592], [1513, 535, 1659, 592],             // fences
    [852, 548, 878, 592], [1022, 548, 1048, 592], [1242, 548, 1268, 592],          // bollards
    [1383, 522, 1427, 590],                                                        // hydrant
    [722, 745, 992, 855],                                                          // parked car
    [510, 840, 542, 892], [572, 835, 712, 885], [1032, 830, 1052, 888], [1118, 830, 1142, 888],
    [1066, 860, 1092, 895], [1150, 855, 1172, 895],
    [0, 800, 225, 1180],                                                           // left building
    [8, 1170, 262, 1318],                                                          // vending + bins
    [222, 975, 292, 1288],                                                         // gate
    [290, 912, 724, 1262],                                                         // RECORDS
    [268, 1226, 330, 1310], [620, 1250, 702, 1310],                               // pot / planter
    [722, 975, 800, 1288],                                                         // gate
    [798, 895, 1200, 1262],                                                        // CAFE
    [806, 1232, 880, 1325], [996, 1232, 1102, 1302], [1138, 1150, 1198, 1278],    // board / stools / plant
    [1440, 960, 1488, 1105], [1448, 1158, 1502, 1300], [1462, 1298, 1488, 1335],
    [1495, 795, 1659, 1310],                                                       // right buildings
    [0, 1470, 712, 1955],                                                          // apartment block
    [283, 1950, 326, 1985], [497, 1950, 656, 1986],                               // door plant / planter boxes
    [0, 1950, 212, 1998],                                                          // bicycle
    [220, 2035, 262, 2095], [0, 2038, 208, 2095], [286, 2035, 502, 2095], [616, 2026, 662, 2100],
    [962, 1500, 994, 1542], [1003, 1508, 1052, 1562],
    [962, 1700, 1048, 1888],                                                       // phone booth
    [1048, 1438, 1498, 1958],                                                      // CITY FM
    [1012, 2030, 1042, 2080], [1050, 2055, 1085, 2095], [1378, 1920, 1448, 2012],
    [1495, 1490, 1659, 1990], [1393, 2036, 1659, 2097],
  ].map(R),
  lights: [
    // sea-side street lamps
    ...[205, 635, 1078, 1572].flatMap((x) => [
      L({ x, y: 262, r: 200, c: '#ffd27a', i: 0.9, g: 0.55, gr: 0.32 }),
      L({ x, y: 478, r: 165, c: '#ffcf80', i: 0.5 }),
    ]),
    L({ x: 283, y: 425, r: 55, c: '#ff4040', i: 0.6, g: 0.8, gr: 0.6 }),
    L({ x: 722, y: 1262, r: 220, c: '#ffd890', i: 0.85, g: 0.5, gr: 0.3 }),
    L({ x: 722, y: 1345, r: 190, c: '#ffd890', i: 0.45 }),
    // RECORDS
    L({ x: 505, y: 1088, r: 230, c: '#ff4fa8', t: 'neon', i: 0.85, g: 1.0, gr: 0.6, refl: true }),
    L({ x: 345, y: 1088, r: 130, c: '#3ff0ff', t: 'neon', i: 0.6, g: 0.75 }),
    L({ x: 665, y: 1088, r: 130, c: '#3ff0ff', t: 'neon', i: 0.6, g: 0.75 }),
    L({ x: 400, y: 1195, r: 165, c: '#ffc070', i: 0.6 }),
    L({ x: 630, y: 1195, r: 165, c: '#ffc070', i: 0.6 }),
    L({ x: 503, y: 1235, r: 150, c: '#ffc070', i: 0.55 }),
    // CAFE
    L({ x: 975, y: 1058, r: 200, c: '#ffae40', t: 'neon', i: 0.85, g: 1.0, gr: 0.55, refl: true }),
    L({ x: 1175, y: 1050, r: 130, c: '#ff9a30', t: 'neon', i: 0.6, g: 0.9 }),
    L({ x: 820, y: 1165, r: 90, c: '#ffcf7a', i: 0.6, g: 0.5 }),
    L({ x: 1128, y: 1165, r: 90, c: '#ffcf7a', i: 0.6, g: 0.5 }),
    L({ x: 1040, y: 1200, r: 190, c: '#ffb860', i: 0.6 }),
    L({ x: 938, y: 1230, r: 130, c: '#ffb860', i: 0.5 }),
    // misc signs + windows
    L({ x: 1462, y: 1040, r: 150, c: '#40f0ff', t: 'neon', i: 0.7, g: 0.9 }),
    L({ x: 90, y: 1240, r: 150, c: '#d8f0ff', i: 0.75, g: 0.35, gr: 0.5 }),
    L({ x: 180, y: 1240, r: 150, c: '#c8ffd8', i: 0.75, g: 0.35, gr: 0.5 }),
    L({ x: 130, y: 1045, r: 110, c: '#ffc870', i: 0.45 }),
    L({ x: 1590, y: 1065, r: 110, c: '#ffc870', i: 0.45 }),
    L({ x: 360, y: 1700, r: 110, c: '#ffc870', i: 0.45 }),
    L({ x: 565, y: 1700, r: 110, c: '#ffc870', i: 0.45 }),
    L({ x: 310, y: 1822, r: 150, c: '#ffcf80', i: 0.75, g: 0.4, gr: 0.35 }),
    L({ x: 375, y: 1890, r: 120, c: '#ffc070', i: 0.55 }),
    L({ x: 692, y: 1712, r: 140, c: '#ff6a3a', t: 'neon', i: 0.6, g: 0.9 }),
    L({ x: 1005, y: 1790, r: 170, c: '#ff3a3a', i: 0.65, g: 0.5, gr: 0.45 }),
    // CITY FM 80.5
    L({ x: 1275, y: 1742, r: 280, c: '#ff4fc8', t: 'neon', i: 0.85, g: 0.8, gr: 0.5, refl: true }),
    L({ x: 1275, y: 1784, r: 150, c: '#40e8ff', t: 'neon', i: 0.7, g: 1.0 }),
    L({ x: 1260, y: 1900, r: 230, c: '#ffcc80', i: 0.7 }),
    // aviation + buoys (blink)
    L({ x: 1382, y: 1318, r: 70, c: '#ff2020', t: 'blink', p: 2.2, g: 1.2, gr: 0.7, dot: '#ff6060' }),
    L({ x: 1272, y: 168, r: 80, c: '#ff3030', t: 'blink', p: 1.7, g: 1.0, gr: 0.7, dot: '#ff7070' }),
    L({ x: 372, y: 182, r: 70, c: '#ffe060', t: 'blink', p: 2.5, g: 1.0, gr: 0.7, dot: '#fff0a0' }),
    L({ x: 1197, y: 92, r: 40, c: '#40ffb0', t: 'twinkle', g: 0.55, gr: 0.6 }),
    L({ x: 1022, y: 100, r: 50, c: '#ff4040', t: 'blink', p: 3.1, g: 0.9, gr: 0.7, dot: '#ff8080' }),
    ...[[45, 105], [140, 105], [330, 100], [432, 100], [1445, 92], [1500, 100], [1620, 92], [1375, 95], [1560, 60]].map(([x, y]) =>
      L({ x, y, r: 36, c: '#ffd890', t: 'twinkle', g: 0.8, gr: 0.8 })),
  ],
  interact: [
    { id: 'records', icon: '!', hit: [290, 912, 724, 1262], zone: [430, 1240, 575, 1335], spot: [503, 1300], face: 1 },
    { id: 'cafe', icon: '!', hit: [798, 895, 1150, 1232], zone: [880, 1240, 995, 1330], spot: [938, 1300], face: 1 },
    { id: 'diner', icon: '!', hit: [1530, 1180, 1615, 1310], zone: [1510, 1318, 1625, 1375], spot: [1567, 1345], face: 1 },
    { id: 'board', icon: '!', hit: [806, 1232, 880, 1325], zone: [790, 1318, 900, 1375], spot: [843, 1345], face: 1 },
    { id: 'vending', icon: '!', hit: [48, 1170, 222, 1318], zone: [40, 1305, 232, 1375], spot: [135, 1342], face: 1 },
    { id: 'phone', icon: '♪', hit: [962, 1700, 1048, 1888], zone: [945, 1880, 1062, 1945], spot: [1005, 1912], face: 1 },
    { id: 'fm', icon: '♪', hit: [1048, 1438, 1498, 1958], zone: [1170, 1950, 1350, 2025], spot: [1260, 1995], face: 1 },
    { id: 'bench', icon: '♪', hit: [862, 415, 993, 493], zone: [845, 488, 1010, 560], spot: [928, 520], face: 1, seat: [928, 478] },
    { id: 'bench', icon: '♪', hit: [1218, 415, 1348, 493], zone: [1200, 488, 1365, 560], spot: [1283, 520], face: 1, seat: [1283, 478] },
    { id: 'apt', icon: '!', hit: [320, 1790, 430, 1955], zone: [318, 1945, 432, 2040], spot: [375, 2012], face: 1 },
  ],
  triggers: [
    { rect: R([334, 1950, 416, 1986]), to: 'home', spawn: P(830, 1870), face: 1 },
    // shop doors (just under each facade; the hero's feet reach them only when walking into the door)
    { rect: R([470, 1272, 538, 1290]), to: 'records' },
    { rect: R([905, 1272, 972, 1290]), to: 'cafe' },
    { rect: R([1543, 1322, 1592, 1338]), to: 'diner' },
    { rect: R([1218, 1970, 1302, 1986]), to: 'studio' },
  ],
  sea: R([0, 118, 1659, 368]),
  lanes: [{ y: 782, dir: -1 }, { y: 1540, dir: 1 }],   // car baselines, source px
  start: P(375, 2012),
};

// ---------------------------------------------------------------- HOME
const home = {
  id: 'home',
  title: 'MY ROOM ／ STUDIO',
  src: 'assets/map_home.png',
  img: 'assets/map_home_px.png',
  fgImg: 'assets/fg_home.png',
  outdoor: false,
  heroH: 236,
  bg: '#171b24',
  ambient: [132, 118, 158],
  walk: [[118, 792, 1545, 1712], [585, 1700, 1075, 1875], [748, 1860, 912, 1998]].map(R),
  blocks: [
    [520, 780, 1140, 848],      // DJ desk
    [1140, 780, 1336, 806],     // record wagon
    [120, 935, 218, 1050],      // crate
    [112, 1030, 320, 1398],     // bed
    [116, 1330, 230, 1485],     // night stand
    [118, 1495, 330, 1715],     // TV
    [330, 1588, 470, 1715],     // record crate
    [1425, 826, 1550, 1168],    // keyboard
    [1395, 1175, 1550, 1390],   // plant
    [1438, 1415, 1550, 1715],   // rhythm rack
  ].map(R),
  lights: [
    L({ x: 960, y: 505, r: 430, c: '#ffd08a', i: 0.95, g: 0.55, gr: 0.22 }),
    L({ x: 170, y: 1290, r: 340, c: '#ffc070', i: 0.95, g: 0.55, gr: 0.25 }),
    L({ x: 215, y: 1565, r: 310, c: '#5aa8ff', t: 'tv', i: 0.9, g: 0.75, gr: 0.4 }),
    L({ x: 800, y: 400, r: 520, c: '#3f5cff', i: 0.35 }),
    L({ x: 498, y: 466, r: 75, c: '#ff4fa8', t: 'neon', i: 0.5, g: 0.7 }),
    L({ x: 842, y: 468, r: 65, c: '#ff4fa8', t: 'neon', i: 0.45, g: 0.6 }),
    L({ x: 500, y: 448, r: 55, c: '#40e8ff', t: 'neon', i: 0.4, g: 0.6 }),
    L({ x: 557, y: 420, r: 170, c: '#ff7a30', t: 'twinkle', i: 0.5, g: 0.4, gr: 0.6 }),
    L({ x: 557, y: 279, r: 40, c: '#ff2020', t: 'blink', p: 3.4, g: 1.1, gr: 0.8, dot: '#ff6a6a' }),
    L({ x: 640, y: 352, r: 34, c: '#ff2020', t: 'blink', p: 3.1, g: 1.0, gr: 0.8, dot: '#ff6a6a' }),
    L({ x: 908, y: 358, r: 34, c: '#ff2020', t: 'blink', p: 2.8, g: 1.0, gr: 0.8, dot: '#ff6a6a' }),
    L({ x: 1052, y: 332, r: 34, c: '#ff2020', t: 'blink', p: 3.4, g: 1.0, gr: 0.8, dot: '#ff6a6a' }),
    L({ x: 1110, y: 372, r: 34, c: '#ff2020', t: 'blink', p: 2.4, g: 1.0, gr: 0.8, dot: '#ff6a6a' }),
    L({ x: 830, y: 640, r: 80, c: '#60ff90', t: 'bass', i: 0.35, g: 0.45, gr: 0.5 }),
    L({ x: 578, y: 520, r: 120, c: '#ff60c0', t: 'bass', i: 0.18, g: 0.22, gr: 0.5 }),
    L({ x: 1080, y: 520, r: 120, c: '#40d8ff', t: 'bass', i: 0.18, g: 0.22, gr: 0.5 }),
    L({ x: 1513, y: 940, r: 55, c: '#ffa030', i: 0.5, g: 0.6, gr: 0.6 }),
    L({ x: 243, y: 490, r: 50, c: '#80ff80', i: 0.4, g: 0.5, gr: 0.6 }),
  ],
  interact: [
    { id: 'dj', icon: '♪', hit: [522, 585, 1138, 848], zone: [600, 840, 1060, 960], spot: [830, 885], face: 1 },
    { id: 'smalltt', icon: '♪', hit: [315, 540, 512, 790], zone: [315, 792, 510, 880], spot: [415, 835], face: 1 },
    { id: 'shelf', icon: '!', hit: [118, 470, 312, 790], zone: [118, 792, 312, 880], spot: [215, 835], face: 1 },
    { id: 'wagon', icon: '!', hit: [1142, 590, 1338, 806], zone: [1142, 800, 1338, 885], spot: [1238, 845], face: 1 },
    { id: 'bed', icon: '!', hit: [112, 1030, 320, 1398], zone: [318, 1060, 420, 1380], spot: [362, 1215], face: 2 },
    { id: 'tv', icon: '!', hit: [118, 1495, 330, 1715], zone: [330, 1485, 480, 1590], spot: [400, 1552], face: 2 },
    { id: 'synth', icon: '♪', hit: [1425, 826, 1550, 1168], zone: [1330, 860, 1428, 1150], spot: [1385, 1000], face: 3 },
    { id: 'plant', icon: '!', hit: [1395, 1100, 1550, 1390], zone: [1320, 1200, 1398, 1385], spot: [1358, 1290], face: 3 },
    { id: 'rhythm', icon: '♪', hit: [1438, 1415, 1550, 1715], zone: [1340, 1430, 1440, 1700], spot: [1395, 1560], face: 3 },
    { id: 'door', icon: '!', hit: [745, 1740, 915, 1998], zone: [740, 1880, 920, 1998], spot: [830, 1975], face: 0 },
  ],
  triggers: [{ rect: R([752, 1952, 908, 1998]), to: 'town', spawn: P(375, 2018), face: 0 }],
  windowGlass: R([452, 262, 1145, 528]),
  dayWash: [{ r: [452, 262, 1145, 528], top: '#a4d4f4', bottom: '#dceef7', k: 0.74 }],
  noteSpots: [P(690, 635), P(962, 635), P(578, 540), P(1080, 540)],
  start: P(830, 1230),
};


// ---------------------------------------------------------------- SHOP INTERIORS
// The four pictures share one frame: room floor x 110..1548, the shop front at
// the bottom with the door in its middle (x 700..970). The hero leaves by
// walking down into the door.
const FACADE = [[112, 1712, 1548, 1760], [575, 1680, 700, 1712], [690, 1652, 980, 1712], [970, 1680, 1095, 1712]];
const ENTRY = P(835, 1585);
const exitTo = (x, y) => ({ rect: R([705, 1622, 965, 1648]), to: 'town', spawn: P(x, y), face: 0 });
const exitDoor = { id: 'exit', icon: '!', hit: [700, 1652, 970, 1985], zone: [700, 1570, 970, 1650], spot: [835, 1615], face: 0 };
const interior = (o) => ({ outdoor: false, heroH: 236, bg: '#120e14', walk: [[110, 560, 1548, 1712]], start: ENTRY, ...o });

const records = interior({
  id: 'records',
  title: 'RECORDS ― 深夜3時まで営業',
  titleDay: 'RECORDS ― OPEN',
  src: 'assets/map_records.jpeg', img: 'assets/map_records_px.png', fgImg: 'assets/fg_records.png',
  ambient: [150, 128, 150],
  walk: [[110, 790, 1548, 1712]],
  blocks: [
    ...FACADE,
    [958, 760, 1548, 832],                                       // counter
    [1450, 850, 1525, 925],                                      // plant
    [1500, 860, 1548, 1090], [1466, 1090, 1548, 1195], [1440, 1210, 1548, 1480], // wall racks
    [112, 820, 230, 1465],                                       // listening desk
    [242, 1100, 308, 1165], [242, 1400, 308, 1448],              // stools
    [400, 1050, 614, 1212], [738, 1050, 952, 1192], [1075, 1050, 1289, 1215],   // record bins
    [400, 1400, 614, 1565], [738, 1400, 952, 1542], [1075, 1400, 1289, 1565],
    [148, 1640, 235, 1712], [1325, 1655, 1405, 1712], [1430, 1625, 1525, 1712], // plants
  ].map(R),
  lights: [
    L({ x: 285, y: 290, r: 220, c: '#ff4fa8', t: 'neon', i: 0.55, g: 0.7, gr: 0.5 }),
    L({ x: 875, y: 290, r: 330, c: '#ff4fa8', t: 'neon', i: 0.55, g: 0.7, gr: 0.4 }),
    L({ x: 1420, y: 290, r: 200, c: '#ff4fa8', t: 'neon', i: 0.55, g: 0.7, gr: 0.5 }),
    L({ x: 875, y: 300, r: 260, c: '#40e8ff', t: 'neon', i: 0.35, g: 0.5, gr: 0.4 }),
    L({ x: 525, y: 320, r: 420, c: '#ffc47a', i: 0.85, g: 0.5, gr: 0.25 }),
    L({ x: 1225, y: 320, r: 420, c: '#ffc47a', i: 0.85, g: 0.5, gr: 0.25 }),
    L({ x: 1480, y: 600, r: 230, c: '#ffcf80', i: 0.8, g: 0.6, gr: 0.3 }),
    L({ x: 175, y: 880, r: 170, c: '#ffd08a', i: 0.6, g: 0.5, gr: 0.4 }),
    L({ x: 175, y: 1190, r: 170, c: '#ffd08a', i: 0.6, g: 0.5, gr: 0.4 }),
    L({ x: 830, y: 1150, r: 520, c: '#ffb870', i: 0.45 }),
    L({ x: 340, y: 1800, r: 170, c: '#ffd08a', i: 0.6, g: 0.5, gr: 0.3 }),
    L({ x: 1310, y: 1800, r: 170, c: '#ffd08a', i: 0.6, g: 0.5, gr: 0.3 }),
    L({ x: 168, y: 1060, r: 90, c: '#ff60c0', t: 'bass', i: 0.25, g: 0.3, gr: 0.5 }),
    L({ x: 168, y: 1365, r: 90, c: '#40d8ff', t: 'bass', i: 0.25, g: 0.3, gr: 0.5 }),
  ],
  interact: [
    { id: 'recCounter', icon: '!', hit: [958, 580, 1548, 832], zone: [990, 830, 1330, 905], spot: [1150, 870], face: 1 },
    { id: 'recListen', icon: '♪', hit: [112, 930, 230, 1460], zone: [232, 1170, 340, 1335], spot: [292, 1255], face: 2 },
    { id: 'recBin', icon: '!', hit: [400, 925, 614, 1212], zone: [400, 1212, 614, 1300], spot: [507, 1255], face: 1 },
    { id: 'recBin', icon: '!', hit: [738, 925, 952, 1192], zone: [738, 1195, 952, 1300], spot: [845, 1255], face: 1 },
    { id: 'recBin', icon: '!', hit: [1075, 925, 1289, 1215], zone: [1075, 1215, 1289, 1300], spot: [1182, 1258], face: 1 },
    { id: 'recBin', icon: '!', hit: [400, 1280, 614, 1565], zone: [400, 1565, 614, 1640], spot: [507, 1600], face: 1 },
    { id: 'recBin', icon: '!', hit: [738, 1280, 952, 1542], zone: [738, 1545, 952, 1580], spot: [845, 1565], face: 1 },
    { id: 'recBin', icon: '!', hit: [1075, 1280, 1289, 1565], zone: [1075, 1565, 1289, 1640], spot: [1182, 1600], face: 1 },
    { id: 'recWall', icon: '!', hit: [330, 350, 728, 785], zone: [330, 790, 728, 870], spot: [530, 830], face: 1 },
    { id: 'recTapes', icon: '!', hit: [745, 390, 945, 785], zone: [745, 790, 945, 870], spot: [845, 830], face: 1 },
    exitDoor,
  ],
  triggers: [exitTo(503, 1300)],
  noteSpots: [P(168, 1040), P(168, 1340), P(1398, 640)],
});

const diner = interior({
  id: 'diner',
  title: 'DINER ― 24 HOURS',
  src: 'assets/map_diner.jpeg', img: 'assets/map_diner_px.png', fgImg: 'assets/fg_diner.png',
  ambient: [158, 140, 150],
  blocks: [
    ...FACADE,
    [160, 560, 322, 632],                                        // jukebox
    [610, 560, 775, 812],                                        // kitchen counter end
    [958, 560, 1548, 810],                                       // main counter
    [110, 730, 378, 1712],                                       // booths along the wall
    [553, 995, 775, 1550],                                       // middle booths
    [1072, 1045, 1142, 1500],                                    // counter stools
    [1160, 935, 1548, 1430], [1180, 1440, 1380, 1565],           // counter island + stools
    [1410, 1430, 1530, 1560],                                    // ticket machine
    [1335, 1650, 1420, 1712], [1440, 1600, 1530, 1712],          // plants
  ].map(R),
  lights: [
    L({ x: 240, y: 290, r: 200, c: '#ff4fa8', t: 'neon', i: 0.5, g: 0.7, gr: 0.5 }),
    L({ x: 865, y: 290, r: 320, c: '#ff4fa8', t: 'neon', i: 0.5, g: 0.7, gr: 0.4 }),
    L({ x: 1415, y: 290, r: 200, c: '#40e8ff', t: 'neon', i: 0.45, g: 0.7, gr: 0.5 }),
    L({ x: 305, y: 320, r: 330, c: '#ffd08a', i: 0.8, g: 0.5, gr: 0.3 }),
    L({ x: 1225, y: 320, r: 330, c: '#ffd08a', i: 0.8, g: 0.5, gr: 0.3 }),
    L({ x: 240, y: 470, r: 190, c: '#ff7ab8', t: 'bass', i: 0.45, g: 0.6, gr: 0.45 }),
    ...[770, 1010, 1255, 1495].map((y) => L({ x: 245, y, r: 190, c: '#ffcf80', i: 0.75, g: 0.55, gr: 0.35 })),
    L({ x: 830, y: 1150, r: 520, c: '#fff0d0', i: 0.35 }),
    L({ x: 1340, y: 1050, r: 360, c: '#ffe0b0', i: 0.45 }),
    L({ x: 235, y: 1870, r: 150, c: '#ff4060', t: 'neon', i: 0.6, g: 1.0, gr: 0.5 }),
    L({ x: 455, y: 1885, r: 140, c: '#ff70d0', t: 'neon', i: 0.55, g: 0.9, gr: 0.5 }),
    L({ x: 1215, y: 1862, r: 130, c: '#ff70c0', t: 'neon', i: 0.5, g: 0.9, gr: 0.5 }),
    L({ x: 1410, y: 1870, r: 130, c: '#40e8ff', t: 'neon', i: 0.5, g: 0.9, gr: 0.5 }),
  ],
  interact: [
    { id: 'jukebox', icon: '♪', hit: [160, 365, 322, 630], zone: [150, 632, 345, 725], spot: [242, 672], face: 1 },
    { id: 'dinerCounter', icon: '!', hit: [958, 640, 1210, 808], zone: [960, 810, 1190, 885], spot: [1075, 850], face: 1 },
    { id: 'pie', icon: '!', hit: [1225, 580, 1420, 700], zone: [1195, 810, 1430, 885], spot: [1312, 850], face: 1 },
    { id: 'dinerSeat', icon: '!', hit: [1160, 885, 1548, 1490], zone: [990, 1080, 1070, 1420], spot: [1032, 1250], face: 3 },
    { id: 'booth', icon: '!', hit: [553, 935, 775, 1550], zone: [775, 1080, 870, 1420], spot: [820, 1250], face: 2 },
    { id: 'booth', icon: '!', hit: [110, 730, 378, 1712], zone: [378, 820, 470, 1680], spot: [425, 1250], face: 2 },
    { id: 'staff', icon: '!', hit: [388, 298, 552, 555], zone: [380, 560, 560, 650], spot: [470, 600], face: 1 },
    exitDoor,
  ],
  triggers: [exitTo(1567, 1350)],
  noteSpots: [P(240, 420), P(205, 470), P(280, 470)],
});

const cafe = interior({
  id: 'cafe',
  title: 'CAFE ― 深夜2時まで営業',
  titleDay: 'CAFE ― OPEN',
  src: 'assets/map_cafe.jpeg', img: 'assets/map_cafe_px.png', fgImg: 'assets/fg_cafe.png',
  ambient: [140, 116, 118],
  walk: [[110, 620, 1548, 1712]],
  blocks: [
    ...FACADE,
    [112, 600, 225, 680],                                        // speakers
    [365, 600, 1272, 858],                                       // bar counter + stools
    [1278, 600, 1540, 722],                                      // piano
    [110, 675, 350, 985], [358, 870, 476, 985],                  // record shelf / crate
    [118, 990, 478, 1712],                                       // sofa booths
    [1280, 880, 1548, 975],                                      // plants
    [1210, 960, 1548, 1135], [1035, 1120, 1362, 1260], [1035, 1360, 1362, 1640], // table sets (gap between the right two)
    [1422, 1230, 1548, 1300], [1440, 1400, 1548, 1475],          // menu board / phone
    [1330, 1640, 1410, 1712], [1430, 1600, 1525, 1712],          // plants
  ].map(R),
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
    { id: 'master', icon: '!', hit: [445, 555, 1190, 790], zone: [560, 858, 1100, 940], spot: [800, 900], face: 1 },
    { id: 'cafeTT', icon: '♪', hit: [112, 815, 350, 985], zone: [478, 862, 575, 990], spot: [528, 930], face: 2 },
    { id: 'piano', icon: '♪', hit: [1278, 440, 1540, 720], zone: [1150, 860, 1280, 958], spot: [1228, 905], face: 1 },
    { id: 'phone', icon: '♪', hit: [1440, 1340, 1548, 1475], zone: [1365, 1380, 1440, 1480], spot: [1402, 1432], face: 3 },
    { id: 'menuBoard', icon: '!', hit: [1420, 1135, 1548, 1320], zone: [1365, 1300, 1548, 1392], spot: [1450, 1345], face: 1 },
    { id: 'sofa', icon: '!', hit: [118, 990, 478, 1712], zone: [478, 1080, 570, 1660], spot: [522, 1350], face: 2 },
    exitDoor,
  ],
  triggers: [exitTo(938, 1300)],
  noteSpots: [P(270, 820), P(240, 840), P(1400, 520)],
});

const studio = interior({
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
    exitDoor,
  ],
  triggers: [exitTo(1260, 2000)],
  noteSpots: [P(760, 640), P(560, 760), P(1110, 760)],
});

// ---------------------------------------------------------------- cast (js/cast.js)
// Feet positions in display units. sky = when they are around:
// r = rainy night, c = clear night, d = daytime (default: always).
town.npcs = [
  { id: 'mike', spr: 'cat_sit', x: 462, y: 2017, name: 'ミケ' },
  { id: 'tora', spr: 'cat_walk', x: 600, y: 1412, wander: [250, 1150], name: '茶トラ', sky: 'cd' },
  { id: 'mayu', spr: 'tf_girl', x: 590, y: 1335, name: 'マユ', sky: 'cd' },
  { id: 'salaryman', spr: 'tf_walkman', x: 590, y: 515, name: '会社員', sky: 'cd' },
  { id: 'skater', spr: 'tf_skater', x: 275, y: 1350, name: 'スケボー少年', sky: 'd' },
  { id: 'biker', spr: 'tf_biker', x: 1012, y: 815, name: '革ジャンの人', sky: 'rc' },
  { id: 'grandpa', spr: 'tf_grandpa', x: 1110, y: 520, name: 'おじいさん', sky: 'cd' },
];
records.npcs = [
  { id: 'ken', spr: 'st_records', x: 1350, y: 960, name: 'ケン' },
  { id: 'baito', spr: 'st_clerk', x: 1330, y: 1450, name: 'バイトくん' },
  { id: 'salaryman', spr: 'tf_walkman', x: 570, y: 1380, name: '会社員', sky: 'r' },
];
diner.npcs = [
  { id: 'waitress', spr: 'st_waitress', x: 860, y: 950, name: 'ウェイトレス' },
  { id: 'chef', spr: 'st_chef', x: 570, y: 740, name: 'コック' },
  { id: 'grandpa', spr: 'tf_grandpa', x: 1060, y: 1640, name: 'おじいさん', sky: 'r' },
];
cafe.npcs = [
  // behind the bar: only the part above the counter top (clip) is drawn
  { id: 'master', spr: 'st_master', x: 790, y: 650, clip: 690, talk: false, name: 'マスター' },
  { id: 'moka', spr: 'cat_sleep', x: 630, y: 1650, name: 'モカ' },
  { id: 'mayu', spr: 'tf_girl', x: 900, y: 1150, name: 'マユ', sky: 'r' },
];
studio.npcs = [
  { id: 'dj', spr: 'st_dj', x: 1220, y: 1060, name: 'DJ' },
  { id: 'director', spr: 'st_director', x: 760, y: 1250, name: 'ディレクター' },
  { id: 'ad', spr: 'st_ad', x: 960, y: 1430, name: 'AD' },
];

for (const m of [town, home, records, diner, cafe, studio]) {
  m.npcs = (m.npcs || []).map((n) => ({ ...n, x: n.x * S, y: n.y * S, wander: n.wander && n.wander.map((v) => v * S), clip: n.clip && n.clip * S }));
  for (const t of m.triggers) if (!t.spawn) { t.spawn = ENTRY; t.face = 1; }   // into a shop
  m.walk = m.walk.map((a) => (Array.isArray(a) ? R(a) : a));
  m.interact = m.interact.map((o) => ({ ...o }));
  for (const it of m.interact) {
    it.hit = R(it.hit);
    it.zone = R(it.zone);
    it.spot = P(...it.spot);
    if (it.seat) it.seat = P(...it.seat);
  }
}

const MAPS = { town, home, records, diner, cafe, studio };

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
const lamp = (x0, x1) => ({ base: 498, key: 'sea', s: [rr(x0, 240, x1, 302), rr(x0 + 10, 300, x1 - 10, 440), rr(x0 + 3, 428, x1 - 2, 498)] });
const palm = (cx, cy, rx, trunk, pl) => ({ base: 505, key: 'sea', s: [el(cx, cy, rx, 74), { p: trunk }], solid: [pl] });

town.fg = [
  // promenade
  palm(84, 292, 84, [70, 505, 88, 505, 95, 318, 77, 318], rr(39, 475, 121, 532)),
  palm(787, 292, 76, [789, 505, 807, 505, 809, 318, 791, 318], rr(758, 475, 841, 532)),
  palm(1508, 290, 87, [1499, 505, 1517, 505, 1513, 318, 1495, 318], rr(1468, 475, 1551, 533)),
  lamp(196, 236), lamp(652, 692), lamp(1119, 1159), lamp(1641, 1681),
  { base: 622, solid: [rr(289, 433, 312, 492), rr(278, 430, 292, 622)] },                 // traffic signal
  { base: 620, solid: [rr(544, 440, 584, 540), rr(557, 538, 569, 620)] },                 // yield / crossing sign
  { base: 622, solid: [rr(1, 560, 254, 622)] },                                           // guard rails
  { base: 622, solid: [rr(597, 560, 827, 622)] },
  { base: 622, solid: [rr(1597, 558, 1752, 622)] },
  { base: 622, solid: [rr(1463, 548, 1505, 622)] },                                       // hydrant
  { base: 622, solid: [rr(905, 560, 925, 622)] },                                         // bollards
  { base: 622, solid: [rr(1083, 560, 1102, 622)] },
  { base: 622, solid: [rr(1318, 560, 1337, 622)] },
  // parked car
  { base: 899, solid: [{ p: [767, 825, 785, 810, 847, 803, 870, 788, 888, 782, 965, 782, 996, 790, 1025, 800, 1036, 805, 1044, 838, 1044, 874, 1005, 881, 990, 900, 950, 894, 845, 891, 820, 900, 799, 889, 769, 876, 763, 853] }] },
  // north-side street furniture of the middle block
  { base: 942, solid: [rr(544, 746, 584, 800), rr(555, 798, 568, 942)] },
  { base: 936, solid: [rr(1123, 757, 1153, 810), rr(1131, 808, 1146, 936)] },
  { base: 940, solid: [rr(1207, 746, 1249, 802), rr(1220, 800, 1235, 940)] },
  { base: 934, solid: [rr(1093, 873, 1109, 934)] },
  { base: 934, solid: [rr(1185, 873, 1202, 934)] },
  { base: 934, solid: [rr(603, 873, 750, 934)] },
  { base: 1032, solid: [rr(1494, 696, 1588, 852), rr(1528, 850, 1558, 1032)] },          // utility pole
  { base: 1300, solid: [rr(876, 1153, 1218, 1212)] },                                     // CAFE awning
  { base: 1300, solid: [rr(1607, 1188, 1752, 1242)] },                                    // shop awning (right)
  { base: 1380, solid: [rr(290, 1298, 347, 1382)] },                                      // potted plant
  { base: 1380, solid: [rr(658, 1318, 737, 1382)] },                                      // planter box
  { base: 1400, solid: [rr(850, 1303, 928, 1400)] },                                      // cafe board
  { base: 1375, solid: [rr(1053, 1312, 1159, 1377)] },                                    // stools
  { base: 1345, solid: [rr(1210, 1218, 1262, 1347)] },                                    // cafe plant
  { base: 1368, solid: [rr(1535, 1273, 1577, 1370)] },
  { base: 1434, solid: [rr(1549, 1372, 1568, 1434)] },
  { base: 1712, solid: [rr(736, 1311, 793, 1370), rr(739, 1366, 763, 1712)] },           // curved street lamp
  // south block
  { base: 1682, solid: [rr(1009, 1526, 1058, 1600), rr(1026, 1598, 1041, 1682)] },        // yield sign
  { base: 1997, solid: [rr(1021, 1803, 1102, 1997)] },                                    // phone booth
  { base: 2010, solid: [rr(1, 1886, 188, 1947)] },                                        // shop awning (left)
  { base: 2010, solid: [rr(334, 1901, 455, 1939)] },                                      // apartment canopy
  { base: 2040, solid: [rr(1224, 1891, 1463, 1942)] },                                    // CITY FM canopy
  { base: 2042, solid: [rr(696, 1888, 748, 2042)] },                                      // mailbox + bins
  { base: 2102, solid: [rr(296, 1990, 343, 2102)] },                                      // potted plant
  { base: 2117, solid: [rr(71, 2018, 221, 2117)] },                                       // bicycle
  { base: 2130, solid: [rr(1457, 2038, 1523, 2130)] },                                    // A-board
  { base: 2212, solid: [rr(204, 1786, 302, 1912), rr(240, 1760, 264, 2212)] },           // utility pole
  { base: 2217, solid: [rr(1, 2153, 217, 2217)] },
  { base: 2217, solid: [rr(304, 2150, 528, 2217)] },                                      // bike racks
  { base: 2217, solid: [rr(649, 2143, 696, 2217)] },                                      // hydrant
  { base: 2217, solid: [rr(1062, 2026, 1093, 2217), rr(1103, 2022, 1151, 2086), rr(1120, 2084, 1132, 2217)] },
  { base: 2220, solid: [rr(1470, 2153, 1740, 2220)] },
];

// the parked car doubles as the moving-car sprite
town.carSprite = {
  box: [760, 778, 1048, 902], base: 899,
  poly: town.fg.find((f) => f.base === 899).solid[0].p,
  head: [777, 860], tail: [1034, 856],                 // lamp positions (car faces left)
};

// wet patches on the asphalt: [cx, cy, rx, ry, mirrorLineY] — the mirror line is
// where the reflected things stand (lamp bases, shop fronts...)
town.puddleSpots = [
  [216, 704, 52, 14, 500], [676, 708, 56, 13, 500], [1140, 704, 46, 13, 500], [1300, 712, 60, 12, 500], [1662, 706, 46, 13, 500],
  [470, 1492, 124, 18, 1335], [950, 1494, 88, 16, 1335], [1420, 1330, 36, 36, 1240], [1380, 1120, 30, 24, 1030],
  [395, 2300, 64, 15, 2050], [880, 2296, 74, 14, 2050], [1180, 2304, 66, 14, 2045], [1580, 2300, 54, 14, 2045],
];

home.fg = [
  { base: 895, solid: [rr(546, 728, 1206, 896)] },                                        // DJ desk front edge
  { base: 851, key: 'wood', s: [rr(1208, 740, 1404, 852)] },                              // record wagon
  { base: 1234, key: 'wood', s: [rr(1530, 1110, 1630, 1236)], solid: [rr(1495, 873, 1642, 1112)] }, // keyboard
  { base: 1458, key: 'wood', s: [el(1538, 1262, 100, 108)], solid: [rr(1512, 1340, 1612, 1460)] },  // plant
  { base: 1478, solid: [rr(119, 1378, 339, 1480)] },                                      // bed (foot end)
  { base: 1566, solid: [rr(119, 1410, 240, 1566), el(180, 1388, 43, 67)] },               // night stand + lamp
  { base: 1806, key: 'wood', s: [rr(1516, 1495, 1642, 1806)] },                           // rhythm rack
  { base: 1811, solid: [{ p: [170, 1590, 310, 1590, 312, 1695, 342, 1700, 342, 1810, 128, 1810, 130, 1700, 165, 1695] }, rr(353, 1683, 494, 1811)] }, // CRT + crate
];

home.deck = {
  platters: [{ x: 730, y: 660, rx: 42, ry: 23 }, { x: 998, y: 660, rx: 42, ry: 23 }],
  meter: { x: 907, y: 640, h: 28 },                                  // LED ladder on the mixer
  crt: [174, 1643, 254, 1699],                                      // CRT glass
};

// ---- shop interiors: things the hero can walk behind
records.fg = [
  fd(1212, [400, 925, 614, 1212]), fd(1192, [738, 925, 952, 1192]), fd(1215, [1075, 925, 1289, 1215]),
  fd(1565, [400, 1278, 614, 1565]), fd(1542, [738, 1278, 952, 1542]), fd(1565, [1075, 1278, 1289, 1565]),
  fd(1165, [236, 1035, 314, 1165]), fd(1448, [236, 1335, 314, 1448]),
  fd(1715, [108, 1510, 275, 1715]), fd(1712, [1300, 1600, 1425, 1712]), fd(1715, [1400, 1505, 1548, 1715]),
  fd(925, [1420, 740, 1548, 925]),
];
diner.fg = [
  fdr(1550, [555, 934, 775, 1550]),
  fd(1712, [1318, 1600, 1430, 1712]), fd(1715, [1410, 1525, 1548, 1715]),
  fd(1500, [1066, 980, 1148, 1500]),
  fd(1570, [1180, 1430, 1382, 1570]), fdr(1560, [1410, 1368, 1530, 1560]),
];
cafe.fg = [
  fd(1320, [1418, 1130, 1548, 1320]), fd(975, [1275, 730, 1548, 975]),
  fd(1712, [1300, 1500, 1430, 1712]), fd(1715, [1385, 1495, 1548, 1715]),
];
studio.fg = [
  fd(1290, [1145, 1100, 1548, 1290]), fd(1570, [1175, 1310, 1340, 1570]),
  fd(1712, [1170, 1595, 1295, 1712]), fd(1712, [1065, 1615, 1175, 1712]), fd(1715, [1385, 1515, 1548, 1715]),
  fd(1672, [110, 1545, 192, 1672]),
];
