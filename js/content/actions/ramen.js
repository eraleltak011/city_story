// =============================================================
//  Actions — Ramen shop
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- ramen shop
  async ramenTv() {
    await say(['棚の上のブラウン管テレビ。深夜の天気予報が、音を消したまま流れている。', bySky('「明日も 雨 ― 降水確率 80%」', '「明日は 晴れ ― 夜は星がよく見えるでしょう」', '「午後から くもり」')]);
  },
  async ramenRadio() {
    audio.click();
    await withPose({ spr: 'hp_radio' }, () => say(['カウンターの古いラジオ。耳を近づけると、小さく CITY FM が流れていた。', '[happy]……大将も、聴いてるんだ。']));
  },
  async ramenTable() {
    await say(['テーブル席。しょうゆさしと、割りばしと、つまようじ。', '壁の時計の針が、カチ、カチ、と進む音がする。']);
  },
  async ramenEat(it) {
    const c = await say(['カウンター席。目の前で、大将が麺の湯を切っている。'], ['ラーメンを注文する', 'やめる']);
    if (c !== 0) return;
    audio.select();
    await withPose({ spr: 'hp_ramen' }, async () => {
      await say(['「へい、おまち！」', 'ずるずる……。深夜のラーメンは、どうしてこんなにしみるんだろう。'], null, '大将');
      await getItem('ramen');
    });
    await getRecord(it.rec);
  },
  async kioskEast() {
    await say(['駅前の売店。スポーツ新聞と、色とりどりのお菓子。', '「湾岸花火大会、今年は中止」の見出し。……ちょっと残念。']);
  },
});
