// =============================================================
//  Actions — Coin laundry
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- coin laundry
  async washer() {
    await say(['ドラム式の洗濯機。丸い窓の中で、誰かのタオルがぐるぐる回る。']);
    await withPose({ spr: 'hp_yawn' }, () => say(['[sleepy]ふあ……見てると、眠くなってくる。']));
  },
  async dryer2() {
    await say(['乾燥機の表示は「残り 8分」。', 'あたたかい風と、柔軟剤のあまい匂い。']);
  },
  async lbench(it) {
    const c = await say(['木の長いす。乾燥が終わるのを待つ人の特等席。'], ['すわって待つ', 'やめる']);
    if (c === 0) { it.view = false; enterChill(it); }
  },
  async manga() {
    await say(['ボロボロの漫画の棚。', '『夜明けのドライバー』の 7巻だけがない。……いちばんいいところなのに。']);
  },
  async corkboard() {
    await say(['コルクボードの貼り紙。', '「迷い猫さがしています ― 黒白・赤い首輪」「CITY FM 公開録音のお知らせ」「洗濯物の取り忘れにご注意ください」', '（黒白で、赤い首輪……？ どこかで見たような）']);
  },
  async video() {
    await say(['VIDEO RENTAL。「新作 1泊2日」の札。', '棚には、海とネオンのパッケージばかり。「サマー・ナイト・クルーズ」「湾岸ランナー」……', '（ビデオデッキ、うちにあったっけ）']);
  },
  async fountain() {
    audio.click();
    await say(['小さな噴水。底に、硬貨が何枚か沈んでいる。', hasItem('coin') ? 'ゲームセンターのメダルを1枚投げてみた。……ちゃぽん。何をお願いしよう。' : '水音が、夜の公園にやさしく響いている。']);
  },
  async kioskBay() {
    if (hasItem('radio')) { await say(['角のたばこ屋さん。おばあさんが、ラジオに合わせて小さく歌っている。']); return; }
    const c = await say(['角のたばこ屋さん。窓口に、小さなポケットラジオが並んでいる。', '「CITY FM、よく入るよ。ひとついかが？」'], ['買う', 'やめておく'], 'たばこ屋さん');
    if (c === 0) {
      audio.gakon();
      await getItem('radio');
      await withPose({ spr: 'hp_radio' }, () => say(['耳に当ててみると……ザザッ……「こちら CITY FM 80.5」', '[happy]ほんとだ、よく入る！']));
    }
  },
});
