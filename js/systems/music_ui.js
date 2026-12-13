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

function songMenu() {
  const list = [];
  for (let i = 0; i < audio.songCount; i++) list.push((audio.playing && i === audio.idx ? '♪ ' : '') + audio.titleOf(i));
  list.push({ label: '手持ちの音源を読み込む', now: () => fileInput.click() });
  list.push(audio.playing ? '針を上げる（停止）' : 'やめる');
  return list;
}
async function chooseSong(prompt, name) {
  const menu = songMenu();
  const c = await say(prompt, menu, name);
  if (c >= 0 && c < audio.songCount) {
    audio.play(c);
    toast(`♪ NOW PLAYING\n${audio.title}`);
    burstNotes(8);
    return true;
  }
  if (c === menu.length - 1 && audio.playing && menu[c] === '針を上げる（停止）') audio.stop();
  return false;
}
