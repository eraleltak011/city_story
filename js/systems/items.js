// =============================================================
//  Items and the record collection: what you carry, getting new things
// =============================================================
// ================================================================ items
const bag = new Set();
const hasItem = (id) => bag.has(id);
function saveBag() { Save.soon(); }
/** Quietly add an item (no popup). */
function giveItem(id) { if (bag.has(id)) return false; bag.add(id); saveBag(); updateBagBtn(); return true; }
/** Item get: jump for joy, sparkle, then a dialog with the item icon as the portrait. */
async function getItem(id) {
  if (!giveItem(id)) return false;
  const it = ITEMS[id];
  audio.arp([72, 79, 84, 88], 0.07);
  sparkleBurst(G.hero.x, G.hero.y - 30 * G.map.hs);
  G.pose = { spr: 'hp_jump', t: 0 };
  await say([`${it.name} を手に入れた！`, it.desc], null, '', { item: id });
  if (G.pose && G.pose.spr === 'hp_jump') G.pose = null;
  return true;
}
const recs = new Set();
// unknown ids (from an older or newer version) are dropped on load
Save.part('items', { save: () => [...bag], load: (d) => { bag.clear(); for (const id of d || []) if (ITEMS[id]) bag.add(id); } });
Save.part('recs', { save: () => [...recs], load: (d) => { recs.clear(); for (const id of d || []) if (RECORDS[id]) recs.add(id); } });
const hasRec = (id) => recs.has(id);
/** A new sleeve for the collection, shown like an item. */
async function getRecord(id) {
  if (!id || recs.has(id)) return false;
  recs.add(id);
  Save.soon();
  updateBagBtn();
  audio.arp([67, 71, 74, 79, 83], 0.08);
  sparkleBurst(G.hero.x, G.hero.y - 30 * G.map.hs);
  await say([`レコード「${RECORDS[id].name}」をコレクションに加えた！`, RECORDS[id].desc], null, '', { rec: id });
  return true;
}
/** The next sleeve from the record shop bins that isn't in the collection yet. */
const nextBinRecord = () => REC_ORDER.slice(0, 10).find((id) => !recs.has(id));

/** Crouched, stroking: two frames from asset pack v5 (no cat drawn in them). */
const PET = ['hp_pet0', 'hp_pet1'];

/** Run an async conversation while the hero holds a pose. */
async function withPose(pose, fn) {
  G.pose = pose;
  try { return await fn(); } finally { if (G.pose === pose) G.pose = null; }
}
