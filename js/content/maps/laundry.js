// =============================================================
//  Map: laundry
//  Coordinates are display units (see js/content/kit.js); the engine
//  converts them when the content is finalized.
// =============================================================
{
const laundry = Content.map(interior({
  id: 'laundry',
  title: 'COIN LAUNDRY ― 24h',
  src: 'assets/map_laundry.jpeg', img: 'assets/map_laundry_px.png', fgImg: 'assets/fg_laundry.png',
  bg: '#0c1016',
  ambient: [172, 182, 200],
  walk: [[380, 670, 1300, 1592]],
  blocks: [
    [110, 380, 385, 1592], [385, 690, 450, 960],                    // left washers and the open door
    [1290, 590, 1550, 1592], [1205, 690, 1300, 820], [1265, 1270, 1300, 1400],
    [470, 520, 635, 690], [640, 400, 830, 690], [845, 430, 950, 690], [960, 340, 1160, 700],  // bins, manga, changer, vending
    [585, 790, 725, 1370],                                          // bench
    [930, 925, 1150, 1320],                                         // folding table
    [960, 850, 1105, 935],                                          // the basket on the table
  ].map(R),
  // laundry carts on wheels: only the wheels stop you, the basket hides whoever walks behind it
  objs: [
    tall('cartL', 'cart', [285, 1210, 425, 1425], 1370),
    tall('cartT', 'cart', [980, 1230, 1140, 1418], 1320),        // parked under the table: no gap between them
    tall('cartR', 'cart', [1200, 870, 1300, 1080], 1030),
  ],
  lights: [
    L({ x: 535, y: 180, r: 520, c: '#e0f0ff', i: 0.55, g: 0.8, gr: 0.3 }),
    L({ x: 1125, y: 180, r: 520, c: '#e0f0ff', i: 0.55, g: 0.8, gr: 0.3 }),
    L({ x: 1060, y: 520, r: 200, c: '#d8f0ff', i: 0.6, g: 0.5, gr: 0.5 }),
    L({ x: 1245, y: 460, r: 120, c: '#a0d0ff', i: 0.45, g: 0.4, gr: 0.5 }),
    L({ x: 1185, y: 1750, r: 110, c: '#60ff90', i: 0.5, g: 0.5, gr: 0.5 }),
    L({ x: 830, y: 1800, r: 280, c: '#d0e8ff', i: 0.45 }),
  ],
  interact: [
    { id: 'washer', icon: '!', hit: [110, 700, 450, 1000], zone: [450, 830, 570, 1010], spot: [505, 925], face: 2 },
    { id: 'dryer2', icon: '!', hit: [1290, 1000, 1550, 1590], zone: [1170, 1100, 1265, 1260], spot: [1225, 1180], face: 3 },
    { id: 'lbench', icon: '♪', hit: [585, 790, 725, 1370], zone: [725, 950, 820, 1150], spot: [770, 1050], face: 2, seat: [655, 1040] },
    { id: 'manga', icon: '!', hit: [640, 400, 830, 690], zone: [640, 690, 835, 765], spot: [735, 722], face: 1 },
    { id: 'exchange', icon: '!', hit: [845, 430, 950, 690], zone: [840, 690, 955, 765], spot: [898, 722], face: 1 },
    { id: 'vending', icon: '!', hit: [960, 340, 1160, 700], zone: [960, 700, 1160, 770], spot: [1060, 732], face: 1 },
    { id: 'corkboard', icon: '!', hit: [430, 320, 620, 520], zone: [450, 690, 635, 765], spot: [545, 725], face: 1 },
    { id: 'exit', icon: '!', hit: [545, 1600, 1115, 1900], zone: [700, 1500, 960, 1575], spot: [830, 1555], face: 0 },
  ],
  triggers: [{ rect: R([730, 1578, 930, 1592]), to: 'bay', spawn: P(1380, 872), face: 0 }],
  noteSpots: [P(1060, 330), P(735, 380)],
  start: P(830, 1530),
}));
laundry.npcs = [
];
laundry.fg = [];
}
