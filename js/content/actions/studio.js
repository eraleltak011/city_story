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
    const c = Guide.auto || Visits.has('home') ? 0 : await say(['アパートの玄関。'], ['部屋にもどる', 'やめる']);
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
    const c = await say([roof ? '100円双眼鏡。レンズの向こうに、湾岸の吊り橋が光っている。' : '桟橋の双眼鏡。「100円で3分」。'], ['のぞく（100円）', 'やめる']);
    if (c !== 0) return;
    if (!Music.pay(100)) { await say(['……小銭がない。']); return; }
    audio.gakon();
    const st = await withPose({ spr: 'hp_scope' }, () => Scene.open('binoculars', { roof }));
    if (st.found.size >= 3) await say(['[sparkle]すごい……この街、こんなにきらきらしてたんだ。']);
    await getRecord(it.rec);
  },
});
