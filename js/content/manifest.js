// =============================================================
//  Content manifest: every content file, in load order.
//  To add a shop, a person or an event, add its file here — the
//  engine does not need to change. See docs/CONTENT_GUIDE.md.
//  The game, the asset tools (tools/*.html) and the tests all read
//  this list.
// =============================================================
const CONTENT_FILES = [
  // shared helpers for writing maps (units, rect helpers, shop interiors)
  'content/kit.js',
  // items and record sleeves
  'content/items.js',
  'content/music/catalog.js',
  // maps: the four outdoor strips west to east, then home and the interiors
  'content/maps/town.js',
  'content/maps/bay.js',
  'content/maps/east.js',
  'content/maps/arcade.js',
  'content/maps/home.js',
  'content/maps/records.js',
  'content/maps/diner.js',
  'content/maps/cafe.js',
  'content/maps/studio.js',
  'content/maps/gamecenter.js',
  'content/maps/sento.js',
  'content/maps/rooftop.js',
  'content/maps/ramen.js',
  'content/maps/laundry.js',
  // what you can do in each place
  'content/actions/common.js',
  'content/actions/home.js',
  'content/actions/town.js',
  'content/actions/records.js',
  'content/actions/diner.js',
  'content/actions/cafe.js',
  'content/actions/studio.js',
  'content/actions/bay.js',
  'content/actions/laundry.js',
  'content/actions/east.js',
  'content/actions/ramen.js',
  'content/actions/arcade.js',
  'content/actions/gamecenter.js',
  'content/actions/sento.js',
  'content/actions/rooftop.js',
  // people
  'content/people/talk.js',
  'content/people/residents.js',
  'content/radio/station.js',
  'content/stories/nami.js',
  'content/games/arcade_games.js',
  'content/scenes/views.js',
];

/** Load the content files in order (base = path to the js/ folder's parent), then finalize. */
/** Bump with each release so phones that cached old scripts fetch the new ones (index.html uses the same tag). */
const BUILD = '20261215';
function loadContent(base) {
  const one = (src) => new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = `${base}js/${src}?v=${BUILD}`;
    s.async = false;   // download in parallel, run in list order
    s.onload = res;
    s.onerror = () => rej(new Error(`content file failed to load: ${src}`));
    document.head.appendChild(s);
  });
  return Promise.all(CONTENT_FILES.map(one)).then(() => Content.finalize());
}
