// =============================================================
//  Actions — Neon arcade street
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- neon arcade
  async gamecenter() { await enterShop('gamecenter', ['GAME CENTER ― AMUSEMENT', bySky('雨の音をかき消すくらい、にぎやかな電子音。', 'ネオンの奥から、にぎやかな電子音。', '昼間なのに、中は夜みたいに暗い。')]); },
  async sento() { await enterShop('sento', ['銭湯「湯」。のれんの向こうから、あたたかい湯気。', bySky('雨の夜の銭湯なんて、最高かもしれない。', '湯上がりの夜風、きっと気持ちいい。', '昼風呂って、ちょっとぜいたく。')]); },
  async konbini() {
    const c = await say(['24時間営業のコンビニ。白い蛍光灯がまぶしい。'], ['あったかいコーンスープ', 'のぞくだけ']);
    if (c === 0) { audio.gakon(); await getItem('cornsoup'); }
  },
  async gacha() {
    audio.gakon();
    await say(['ガチャガチャ。ハンドルを回すと、ガリガリ……コロン。']);
    if (!hasItem('capsule')) await getItem('capsule');
    else await say(['……同じキーホルダーが出た。']);
  },
  async kiddie() {
    audio.arp([60, 64, 67, 72], 0.12);
    await say(['100円で動く乗り物。', 'ピロピロ〜♪ 誰も乗っていないのに、メロディだけ流れはじめた。']);
  },
  async ramenPrep() {
    await say(['ラーメン屋の引き戸に「仕込み中」の札。', 'スープを煮こむいい匂いだけがする。……東の通りのお店なら、まだ開いてるかも。']);
  },
});
