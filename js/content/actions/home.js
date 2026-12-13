// =============================================================
//  Actions — Home (your flat)
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- home
  async dj() {
    await chooseSong(['DJデスク。ターンテーブルが2台、ミキサーのLEDが小さく光っている。', '今夜はどの盤をかけよう？']);
  },
  async smalltt() {
    await say(['古いポータブルプレーヤー。', '針が少しすり減っているけど、この音がいちばん落ち着く。']);
  },
  async shelf() {
    await say(['カセットテープの棚。', '手書きラベルの「MIDNIGHT MIX vol.3」……なつかしい。']);
  },
  async wagon() {
    await say(['レコードワゴン。', '「CITY POP」と書かれたジャケットがぎっしり詰まっている。']);
  },
  async bed() {
    const c = await say(['ふかふかのベッド。枕元のランプがあたたかい。', bySky('……でも今夜は、まだ眠れそうにない。', '……でも今夜は、まだ眠れそうにない。', '……昼寝には、ちょうどいい時間かも。')], ['少しだけ横になる', 'やめる']);
    if (c === 0) {
      G.mode = 'transition';
      $('#fade').classList.add('on');
      audio.duck(0.25, 0.8);
      await wait(1400);
      audio.duck(0.9, 1.2);
      $('#fade').classList.remove('on');
      await wait(500);
      G.mode = 'play';
      await say(bySky(['……雨の音で目が覚めた。', '時計の針は、まだ深夜1時半。'], ['……しんとした静けさで目が覚めた。', '時計の針は、まだ深夜1時半。'], ['……少しうとうとしていたみたい。', '窓から、午後の光がさしこんでいる。']));
    }
  },
  async tv() {
    if (G.tvOn) {
      const c = await say(bySky(
        ['深夜のテレビ。砂嵐まじりの天気予報が流れている。', '『今夜の湾岸エリアは、朝まで小雨が続くでしょう』'],
        ['深夜のテレビ。砂嵐まじりの天気予報が流れている。', '『今夜の湾岸エリアは、雲ひとつない星空が広がるでしょう』'],
        ['昼のテレビ。のんびりした天気予報が流れている。', '『湾岸エリアは一日中、さわやかな晴れ模様です』'],
      ), ['テレビを消す', 'そのままにする']);
      if (c === 0) { G.tvOn = false; audio.click(); }
    } else {
      const c = await say(['テレビは消えている。'], ['つける', 'やめる']);
      if (c === 0) { G.tvOn = true; audio.click(); }
    }
  },
  async synth() {
    audio.arp([60, 64, 67, 71, 74, 79, 83, 86], 0.09);
    burstNotes(6, G.hero.x + 20 * G.map.hs, G.hero.y - 40 * G.map.hs);
    await say(['ヴィンテージのアナログシンセ。', '♪ ポロロン…… 鍵盤に指をすべらせると、夜の空気が少しだけ明るくなった。']);
  },
  async rhythm() {
    audio.drumFill();
    await say(['リズムマシン。', 'ドッ、タッ、ドドッ、タッ。80年代のスネアは、なぜこんなにも気持ちいいんだろう。']);
  },
  async plant() {
    await say(['観葉植物のパキラ。名前は「ボサノバ」。', 'ちょっと元気がない。明日は水をあげよう。']);
  },
  async door() {
    const c = await say([bySky('玄関のドア。外は小雨みたいだ。', '玄関のドア。今夜は星が見えそうだ。', '玄関のドア。外はいい天気みたいだ。')], ['外に出る', 'やめる']);
    if (c === 0) {
      if (!hasItem('keys')) { await say(['……あ、カギ。忘れるところだった。']); await getItem('keys'); }
      goTo('town', MAPS.home.triggers[0].spawn, 0);
    }
  },
});
