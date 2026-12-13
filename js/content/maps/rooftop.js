// =============================================================
//  Map: rooftop
//  Coordinates are display units (see js/content/kit.js); the engine
//  converts them when the content is finalized.
// =============================================================
{
const rooftop = Content.map(interior({
  id: 'rooftop',
  outdoor: true,
  title: 'CITY FM ― ROOFTOP',
  src: 'assets/map_rooftop.jpeg', img: 'assets/map_rooftop_px.png', fgImg: 'assets/fg_rooftop.png',
  bg: '#0b1222',
  ambient: [92, 96, 150],
  dayWash: [{ r: [1000, 0, 1659, 290], top: '#8ec3ea', bottom: '#5aa2cc', k: 0.5, keepBright: true }, { r: [0, 0, 1000, 90], top: '#8ec3ea', bottom: '#cfe3ee', k: 0.55, keepBright: true }],
  walk: [[560, 240, 950, 700], [110, 700, 1515, 1900], [1000, 290, 1400, 520]],
  blocks: [
    [560, 540, 700, 740], [885, 255, 935, 285],
    [110, 790, 470, 1060], [150, 1020, 270, 1240], [150, 1255, 225, 1345], [260, 1090, 355, 1195], [470, 1030, 555, 1140], [265, 1280, 360, 1380],
    [355, 1150, 530, 1260], [575, 960, 690, 1110], [625, 1110, 710, 1190], [690, 1060, 715, 1090],
    [355, 1060, 470, 1150], [225, 1195, 355, 1280],              // the floor shut in between the crates, chairs and boombox
    [1330, 870, 1515, 1030], [1375, 1000, 1425, 1065], [1440, 1050, 1515, 1130],
    [1185, 1560, 1205, 1630], [1480, 1560, 1500, 1630], [1275, 1610, 1400, 1700], [1410, 1520, 1510, 1690],
    [1000, 1740, 1140, 1880], [1130, 1800, 1200, 1880], [1390, 1810, 1510, 1900],
    [660, 1570, 1000, 1990],
    [1315, 360, 1380, 510], [1180, 290, 1230, 405],
  ].map(R),
  // the radio tower: its base and the boxes at its foot stop you; the lattice above hides whoever walks behind it
  objs: [tall('tower', 'tower', [1050, 718, 1300, 1290], 1170)],
  lights: [
    L({ x: 900, y: 140, r: 220, c: '#ffcf80', i: 0.8, g: 0.6, gr: 0.35 }),
    L({ x: 1480, y: 600, r: 200, c: '#ffcf80', i: 0.7, g: 0.6, gr: 0.35 }),
    L({ x: 530, y: 800, r: 150, c: '#ffe0a0', i: 0.55, g: 0.5, gr: 0.4 }),
    ...[180, 265, 355, 410, 470, 520, 560, 600, 640, 680].map((x, i) => L({ x, y: 880 + Math.sin(i * 0.9) * 40 + (x < 400 ? 110 : 30), r: 70, c: '#ffd890', t: 'twinkle', i: 0.55, g: 0.9, gr: 0.6 })),
    L({ x: 1195, y: 725, r: 70, c: '#ff2020', t: 'blink', p: 2.2, g: 1.3, gr: 0.7, dot: '#ff6060' }),
    L({ x: 1190, y: 930, r: 300, c: '#ff4fd8', t: 'neon', i: 0.6, g: 0.7, gr: 0.4 }),
    L({ x: 825, y: 1800, r: 100, c: '#40ff80', t: 'neon', i: 0.6, g: 0.9 }),
    L({ x: 1485, y: 890, r: 140, c: '#ffcf80', i: 0.6, g: 0.6, gr: 0.4 }),
    L({ x: 1460, y: 1600, r: 140, c: '#d8f0ff', i: 0.55, g: 0.4, gr: 0.5 }),
    L({ x: 440, y: 1200, r: 120, c: '#60ff90', t: 'bass', i: 0.3, g: 0.4, gr: 0.5 }),
    ...nightTwinkles([1460, 1520, 1580, 1630], 150), ...nightTwinkles([1100, 1180, 1270, 1350], 60),
  ],
  interact: [
    { id: 'roofDoor', icon: '!', hit: [660, 1570, 1000, 1990], zone: [560, 1790, 662, 1900], spot: [612, 1860], face: 3 },
    { id: 'roofGate', icon: '!', hit: [1120, 540, 1280, 680], zone: [1130, 700, 1270, 762], spot: [1200, 735], face: 1, to: P(1200, 495), toFace: 1 },
    { id: 'roofGate', icon: '!', hit: [1120, 540, 1280, 680], zone: [1130, 450, 1270, 520], spot: [1200, 495], face: 0, to: P(1200, 735), toFace: 0 },
    { id: 'scope', icon: '!', hit: [1180, 250, 1230, 405], zone: [1150, 405, 1265, 465], spot: [1205, 432], face: 1 },
    { id: 'bench', icon: '♪', hit: [1315, 360, 1380, 510], zone: [1250, 400, 1315, 505], spot: [1285, 450], face: 3, seat: [1345, 445] },
    { id: 'boombox', icon: '♪', hit: [355, 1150, 530, 1260], zone: [380, 1260, 520, 1325], spot: [450, 1292], face: 1 },
    { id: 'deckchair', icon: '♪', hit: [470, 1030, 555, 1140], zone: [460, 1140, 570, 1195], spot: [556, 1168], face: 1, seat: [512, 1100] },
    { id: 'deckchair', icon: '♪', hit: [265, 1280, 360, 1380], zone: [360, 1325, 430, 1390], spot: [395, 1355], face: 2, seat: [312, 1340] },
    { id: 'bbq', icon: '!', hit: [575, 960, 690, 1110], zone: [715, 990, 780, 1110], spot: [748, 1050], face: 2 },
    { id: 'cooler', icon: '!', hit: [625, 1110, 710, 1190], zone: [710, 1110, 780, 1200], spot: [745, 1155], face: 2 },
    { id: 'tower', icon: '♪', hit: [1050, 720, 1300, 1290], zone: [1100, 1290, 1250, 1355], spot: [1175, 1322], face: 1, rec: 'rec_tower' },
    { id: 'vending', icon: '!', hit: [1410, 1520, 1510, 1690], zone: [1410, 1690, 1510, 1752], spot: [1460, 1722], face: 1 },
  ],
  triggers: [],
  sea: R([1000, 120, 1659, 290]),
  puddleSpots: [pd(760, 330, 90, 30, 290), pd(960, 870, 110, 45, 800), pd(270, 1660, 90, 35, 1600), pd(1350, 1780, 110, 35, 1700)],
  noteSpots: [P(445, 1130), P(410, 1100), P(480, 1100)],
  start: P(612, 1860),
}));
rooftop.npcs = [
  { id: 'radio', spr: 'tk_radio', x: 1330, y: 1082, name: '無線の人' },
  { id: 'kuro', spr: 'ck_sit', petSpr: 'ck_pet', x: 610, y: 1292, name: 'クロ' },
];
rooftop.fg = [
  fd(285, [878, 108, 942, 285]), fd(1090, [678, 838, 722, 1090]),
  fd(1630, [1178, 1378, 1508, 1630]),                                                // washing line
];
}
