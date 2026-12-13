// =============================================================
//  Actions — Town street
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- town
  async records() { await enterShop('records', [bySky('RECORDS ― 深夜3時まで営業中。', 'RECORDS ― 深夜3時まで営業中。', 'RECORDS ― 営業中。'), 'ガラス越しに、レコードを掘る人影が見える。']); },
  async cafe() { await enterShop('cafe', [bySky('CAFE ― 深夜2時まで営業中。', 'CAFE ― 深夜2時まで営業中。', 'CAFE ― 営業中。'), bySky('コーヒーの香りと、窓ガラスをつたう雨粒。', 'コーヒーの香りと、かすかなジャズ。', '昼下がりの、コーヒーのいい香り。')]); },
  async diner() { await enterShop('diner', ['赤白のオーニング。「24 HOURS」の札がかかっている。', '夜通しあいている小さなダイナーだ。']); },
  async board() {
    await say(['黒板メニュー。', '「本日のおすすめ：ナポリタン ／ クリームソーダ ／ 夜ふかしプリン」']);
  },
  async vending() {
    const c = await say(['自販機がぼんやり光っている。'], ['あったか〜い缶コーヒー', 'メロンソーダ', 'やめる']);
    if (c === 0 || c === 1) {
      audio.gakon();
      await wait(450);
      await say([`ガコン！\n${c === 0 ? 'あったか〜い缶コーヒー' : 'メロンソーダ'}を手に入れた。`, c === 0 ? '両手で包むと、指先がじんわりあたたかい。' : 'しゅわしゅわ。夜のネオンみたいな色だ。']);
    }
  },
  async phone() {
    audio.ring();
    const c = await say(['赤い公衆電話。', '「CITY FM 80.5 リクエストダイヤル」のステッカーが貼ってある。'], ['自分のレコードからリクエスト', '番組の曲をリクエスト', 'やめる']);
    if (c === 0) await requestRecord('phone');
    else if (c === 1) {
      const ok = await chooseSong(['……プルルル、ガチャ。', '「はい、CITY FM 80.5！ 今夜のリクエストは？」'], 'DJ');
      if (ok) await say([`「リクエストありがとう！ それでは聴いてください、${audio.title}！」`], null, 'DJ');
    }
  },
  async fm() { await enterShop('studio', ['CITY FM 80.5 ― ON AIR', 'ガラス越しに、深夜番組のDJブースが見える。', '入口のドアが少しだけ開いている……']); },
  async bench(it) {
    if (!G.map.outdoor || G.map.id === 'sento') {
      const c = await say(['湯上がりの長いす。木の座面がひんやりして気持ちいい。'], ['ひと休みする', 'やめる']);
      if (c === 0) { it.view = false; enterChill(it); }
      return;
    }
    const c = await say([bySky('海沿いのベンチ。濡れていない側を見つけた。', '海沿いのベンチ。夜風が気持ちいい。', '海沿いのベンチ。日なたがぽかぽかしている。')], ['すわって海をながめる', 'やめる']);
    if (c === 0) enterChill(it);
  },
  // ---- townsfolk, staff, cats (js/cast.js)
  async npc(it) { await talkNpc(it); },
});
