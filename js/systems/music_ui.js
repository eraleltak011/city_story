// =============================================================
//  Music: loading your own file, the song picker menu
// =============================================================
// ================================================================ interactions
const fileInput = $('#file');
fileInput.addEventListener('change', async () => {
  const f = fileInput.files && fileInput.files[0];
  if (!f) return;
  try {
    await audio.loadFile(f);
    toast(`♪ NOW PLAYING\n${audio.title}`);
    burstNotes(10);
  } catch (e) {
    toast('この音源は読み込めませんでした');
  }
  fileInput.value = '';
});

/**
 * The menu any record player in town shows: the radio's songs, your own
 * records, your mixtape, a file of your own, stop.
 */
function songMenu() {
  const list = [];
  const onRadio = !audio.queue;
  for (let i = 0; i < SONGS.length; i++) list.push({ label: (audio.playing && onRadio && i === audio.idx ? '♪ ' : '') + SONGS[i].title, run: () => playRadio(i) });
  if (audio.custom) list.push({ label: (audio.playing && onRadio && audio.idx === SONGS.length ? '♪ ' : '') + audio.custom.title, run: () => playRadio(SONGS.length) });
  if (recs.size) list.push({ label: `自分のレコードから選ぶ（${recs.size}枚）`, run: () => Crate.shelf(), shelf: true });
  if (Music.mix.length) list.push({ label: `ミックステープ（${Music.mix.length}曲）`, run: () => playMixtape() });
  list.push({ label: '手持ちの音源を読み込む', now: () => fileInput.click() });
  list.push(audio.playing ? { label: '針を上げる（停止）', run: () => audio.stop() } : 'やめる');
  return list;
}
function playRadio(i) {
  audio.setQueue(null, i);
  toast(`♪ NOW PLAYING\n${audio.title}`);
  burstNotes(8);
}
/** Returns true when something started playing. */
async function chooseSong(prompt, name) {
  const menu = songMenu();
  const was = audio.playing ? `${audio.queueName}/${audio.idx}` : null;
  // `now` runs inside the tap (the file picker needs that), `run` after the dialog closes
  const c = await say(prompt, menu, name);
  const o = menu[c];
  if (o && o.run) await o.run();
  if (!o || !o.run || !audio.playing || o.label.startsWith('針を上げる')) return false;
  return o.shelf ? `${audio.queueName}/${audio.idx}` !== was : true;
}
