// =============================================================
//  Actions — Sento (bath house)
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- sento
  async bath(it) {
    const c = await say(['浴室のガラス戸。湯気でくもって、ペンキ絵の富士山がぼんやり見える。'], ['お風呂に入る', 'やめる']);
    if (c !== 0) return;
    G.mode = 'transition';
    $('#fade').classList.add('on');
    audio.duck(0.3, 0.8);
    await wait(1200);
    $('#fade').classList.remove('on');
    G.mode = 'play';
    // Mr Hori is in the bath if his day has him at the sento now
    const hori = (G.map.cast || []).some((n) => n.id === 'bather');
    const st = await Scene.open('bath', { hori });
    audio.duck(0.9, 1.2);
    Flags.markToday('bathed');
    await withPose({ spr: 'hp_towel' }, () => say(st.warm >= 1 ? ['ふう……肩までつかると、夜の街の音がぜんぶ遠くなった。', '[sleepy]ふあ……気持ちよすぎて、ねむくなっちゃう。'] : ['からすの行水。……でも、さっぱりした。']));
    await getRecord(it.rec);
  },
  async milk() {
    const c = await say(['ガラス扉の冷蔵庫。コーヒー牛乳、フルーツ牛乳、いちご牛乳。'], ['コーヒー牛乳を飲む', 'やめる']);
    if (c !== 0) return;
    audio.gakon();
    await withPose({ spr: 'hp_bottle' }, async () => {
      await say(['腰に手をあてて……ぐびっ、ぐびっ……', Flags.today('bathed') ? '[sparkle]ぷはーっ！ 湯上がりの1本、最高！' : 'ぷはーっ。……お風呂の前だけど、がまんできなかった。']);
      await getItem('coffeemilk');
    });
  },
  async massage(it) {
    const c = await say(['年季の入ったマッサージチェア。「10分 100円」'], ['すわってみる', 'やめる']);
    if (c === 0) { it.view = false; audio.drumFill(); enterChill(it); }
  },
  async lockers() {
    audio.click();
    await say(['木の下駄箱とロッカー。番号の札が、ずらっと並んでいる。']);
    if (!hasItem('lockerkey')) {
      await say(['「15番、カギが壊れちゃってね。記念に持っていきな」'], null, 'おばあちゃん');
      await getItem('lockerkey');
    }
  },
  async scale() {
    audio.click();
    await say(['昔ながらの体重計。針がゆっくりゆれて……', '[blush]……見なかったことにしよう。']);
  },
  async dryer() {
    await say(['ボンネット型のドライヤーと、鏡台。', '「3分 20円」。……髪、まだぬれてないや。']);
  },
});
