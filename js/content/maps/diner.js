// =============================================================
//  Map: diner
//  Coordinates are display units (see js/content/kit.js); the engine
//  converts them when the content is finalized.
// =============================================================
{
const diner = Content.map(interior({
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
  triggers: [exitTo(320, 885)],
  noteSpots: [P(240, 420), P(205, 470), P(280, 470)],
}));
diner.npcs = [
  { id: 'waitress', spr: 'st_waitress', x: 860, y: 950, name: 'ウェイトレス' },
  { id: 'chef', spr: 'st_chef', x: 570, y: 740, name: 'コック' },
  { id: 'grandpa', spr: 'tf_grandpa', x: 1060, y: 1640, name: 'おじいさん', sky: 'r' },
];
diner.fg = [
  fdr(1550, [555, 934, 775, 1550]),
  fd(1712, [1318, 1600, 1430, 1712]), fd(1715, [1410, 1525, 1548, 1715]),
  fd(1500, [1066, 980, 1148, 1500]),
  fd(1570, [1180, 1430, 1382, 1570]), fdr(1560, [1410, 1368, 1530, 1560]),
];
}
