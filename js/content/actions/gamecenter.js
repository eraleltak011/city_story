// =============================================================
//  Actions — Game center
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- game center
  async arcadeGame(it) {
    audio.arp([72, 76, 79, 84, 79, 84, 88], 0.06);
    await withPose({ spr: 'hp_arcade' }, async () => {
      await say(['100円を入れて、スタートボタン。', 'ピコピコ……ドドドド……！']);
      if (!Flags.has('hiScore')) {
        Flags.set('hiScore');
        audio.arp([84, 88, 91, 96], 0.09);
        await say(['[sparkle]やった、ハイスコア！ 名前を入れてください……「M・I・D」。']);
      } else await say(['……ゲームオーバー。さっきの記録は、まだ1位のまま。']);
    });
    await getRecord(it.rec);
  },
  async claw() {
    audio.click();
    const c = await say(['クレーンゲーム。アヒルのぬいぐるみが山になっている。'], ['やってみる', 'やめる']);
    if (c !== 0) return;
    const pose = { spr: 'hp_claw', flip: true };   // the machine is on her left
    if (hasItem('duck')) { await withPose(pose, () => say(['……アームがつるっとすべった。今日の運はもう使いきったみたい。'])); return; }
    await withPose(pose, () => say(['ウィーン……ガシッ。……ぽろっ。', 'もう1回。……ぽろっ。', 'もう1回！ ……ガコン！']));
    await getItem('duck');
  },
  async exchange() {
    audio.gakon();
    await say(['両替機。「両替」の文字が、黄色く光っている。']);
    if (!hasItem('coin')) await getItem('coin');
    else await say(['じゃらじゃら。……メダル、もう十分あるかも。']);
  },
  async prize() {
    await say(['景品カウンター。ぬいぐるみとおもちゃのショーケース。', '「メダル500枚でラジカセと交換」……道のりは長い。']);
  },
  async racing() {
    audio.drumFill();
    await say(['ドライブゲームの筐体。', '画面の中は、夜の湾岸線。ネオンの街を、オレンジの街灯が流れていく。']);
  },
});
