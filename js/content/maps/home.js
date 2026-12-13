// =============================================================
//  Map: home
//  Coordinates are display units (see js/content/kit.js); the engine
//  converts them when the content is finalized.
// =============================================================
{
const home = Content.map({
  id: 'home',
  title: 'MY ROOM ／ STUDIO',
  src: 'assets/map_home.png',
  img: 'assets/map_home_px.png',
  fgImg: 'assets/fg_home.png',
  outdoor: false,
  heroH: 236,
  bg: '#171b24',
  ambient: [132, 118, 158],
  // the floor ends at the south wall: the door is a picture on that wall, so you stop in front of it
  walk: [[118, 792, 1545, 1712]].map(R),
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
    { id: 'door', icon: '!', hit: [745, 1716, 915, 1840], zone: [740, 1630, 920, 1712], spot: [830, 1690], face: 0 },
  ],
  triggers: [{ rect: R([775, 1698, 885, 1712]), to: 'town', spawn: P(975, 1312), face: 0 }],
  windowGlass: R([452, 262, 1145, 528]),
  dayWash: [{ r: [452, 262, 1145, 528], top: '#a4d4f4', bottom: '#dceef7', k: 0.74 }],
  noteSpots: [P(690, 635), P(962, 635), P(578, 540), P(1080, 540)],
  start: P(830, 1230),
});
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
}
