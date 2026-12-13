// =============================================================
//  Actions — CITY FM rooftop
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- CITY FM rooftop
  async roofStairs() {
    if (!hasItem('pass')) {
      await say(['非常階段の案内板。「屋上 ― 関係者以外立入禁止」', '……ゲストパスがあれば、上がれるかもしれない。']);
      return;
    }
    const c = await say(['非常階段の案内板。「屋上 ― 関係者以外立入禁止」', 'ゲストパスを見せれば、きっと大丈夫。'], ['屋上へ上がる', 'やめる']);
    if (c === 0) goTo('rooftop', MAPS.rooftop.start, 3);
  },
  async roofDoor() {
    const c = await say(['非常階段のドア。下りれば、スタジオにもどれる。'], ['スタジオにもどる', 'もう少しいる']);
    if (c === 0) goTo('studio', MAPS.studio.baseInteract.find((i) => i.id === 'roofStairs').spot, 1);
  },
  async roofGate(it) {
    const c = await say(['金網の扉。カギはかかっていない。'], ['くぐる', 'やめる']);
    if (c === 0) goTo(G.map.id, it.to, it.toFace);
  },
  async boombox() {
    const ok = await chooseSong(['ローテーブルの上のラジカセ。カセットが1本、入ったままになっている。', 'どの曲をかけよう？']);
    if (ok) await say([bySky('雨の屋上に、ラジカセの音が小さく響く。', '星空の下で聴くシティポップ。贅沢すぎる。', '昼下がりの屋上。洗濯物がゆれている。')]);
  },
  async deckchair(it) {
    const c = await say(['しましまのデッキチェア。誰かの秘密基地みたいだ。'], ['ねころがる', 'やめる']);
    if (c === 0) enterChill(it);
  },
  async bbq() {
    await say(['バーベキューグリル。網に、焦げたマシュマロがひとつ残っている。', '（局の人たち、ここでパーティーしてるのかな）']);
  },
  async cooler() {
    audio.click();
    await say(['赤いクーラーボックス。', 'ラムネが2本、氷水の中で冷えている。……誰かのだから、さわらないでおこう。']);
  },
  async tower(it) {
    audio.ring();
    await say(['CITY FM 80.5 の送信アンテナ。', '赤いランプが、ゆっくり点滅している。', 'この鉄塔から、街じゅうのラジオに音楽が届いているんだ。']);
    await getRecord(it.rec);
  },
});
