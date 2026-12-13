// =============================================================
//  Actions — CITY FM studio
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- STUDIO
  async console() {
    const c = await say(['DJコンソール。ON AIRのランプが赤く灯っている。', 'マイクの前の椅子は空っぽ。……DJは休憩中らしい。'], ['次の曲をかける', 'そっとしておく']);
    if (c === 0) {
      const ok = await chooseSong(['フェーダーに指をかける。……どの盤にしよう？'], '');
      if (ok) await say([bySky(`『……CITY FM 80.5、深夜のミッドナイトウォーク。お次は ${audio.title}』`, `『……CITY FM 80.5、深夜のミッドナイトウォーク。お次は ${audio.title}』`, `『……CITY FM 80.5、午後のサンセットドライブ。お次は ${audio.title}』`), '自分の選んだ曲が、街じゅうのラジオから流れている。']);
    }
  },
  async water() {
    audio.click();
    await say(['ウォーターサーバー。', 'ごく、ごく。冷たい水で、少しだけ目がさめた。']);
  },
  async stShelf() {
    await say(['局のライブラリ。', '背表紙に「深夜帯 ／ 雨の日用」と書かれたラベルが並んでいる。']);
  },
  async stDesk() {
    audio.ring();
    const c = await say(['ローテーブルの上に、ラジカセとカセットテープ。', 'リクエストはがきの束に「雨の日のシティポップを！」と書いてある。'], ['はがきを書く', 'やめる']);
    if (c === 0) await requestRecord('card');
  },
  async stSofa() {
    await say(['休憩用のソファ。', 'DJの読みかけの雑誌が置いてある。「特集：真夜中の湾岸ドライブ」']);
  },
  async booth3() {
    await say(['収録ブース。', 'ガラスの向こうでマイクが3本、静かにこちらを向いている。']);
  },
  async apt() {
    const c = await say(['アパートの玄関。'], ['部屋にもどる', 'やめる']);
    if (c === 0) goTo('home', MAPS.town.triggers[0].spawn, 1);
  },
  async busstop(it) {
    const c = await say(['バス停。時刻表の最終便は、とっくに出てしまった。', bySky('屋根の下だけ、雨の音がやわらかい。', 'ベンチに、誰かの忘れた缶コーヒー。', 'のんびりした午後の時刻表。')], ['ベンチにすわる', 'やめる']);
    if (c === 0) enterChill(it);
  },
  async seaview(it) {
    const c = await say(['防波堤の階段。下りると、すぐそこが海だ。', bySky('雨粒が、黒い海に小さな輪を描いている。', '波の音と、遠くの船の灯り。', '水面がきらきら光っている。')], ['腰かけて海をながめる', 'やめる']);
    if (c === 0) enterChill(it);
  },
  async scope(it) {
    audio.click();
    const roof = G.map.id === 'rooftop';
    await withPose({ spr: 'hp_scope' }, () => say(roof
      ? ['100円双眼鏡。レンズの向こうに、湾岸の吊り橋が光っている。', bySky('雨の向こうで、橋のライトがにじんで星みたいだ。', '橋の上を、トラックのライトがゆっくり流れていく。', '昼の橋は、思っていたより白い。'), '……街のどこかで、今もCITY FMが流れているんだろうか。']
      : ['桟橋の双眼鏡。100円を入れると、カシャッと視界がひらけた。', bySky('雨の海に、ブイの赤いランプが点滅している。', '沖の貨物船。甲板の灯りまで見える。', 'カモメが、ブイの上で昼寝している。'), '[sparkle]すごい……夜の港って、こんなにきらきらしてるんだ。']));
    await getRecord(it.rec);
  },
});
