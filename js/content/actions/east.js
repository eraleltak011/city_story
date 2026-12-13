// =============================================================
//  Actions — Harbor lights (east street)
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- harbor lights (east)
  async sentoClosed() {
    await say(['銭湯「ゆ」。のれんは出ているのに、引き戸に札がかかっている。', '「本日定休日」', '……東のゲームセンターのとなりにも、銭湯があったはず。']);
  },
  async ramen() {
    await enterShop('ramen', [bySky('赤ちょうちんのラーメン屋。雨の中、湯気がもくもく上がっている。', '赤ちょうちんのラーメン屋。しょうゆの香りが夜風にのってくる。', 'ラーメン屋。昼の部は、仕込みの合間にやっているらしい。')]);
  },
});
