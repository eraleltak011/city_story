// =============================================================
//  Actions — Game center
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- game center
  async arcadeGame(it) {
    audio.arp([72, 76, 79, 84, 79, 84, 88], 0.06);
    const c = await say(['「NEON SWEEPER」。画面の中で、ネオンの星がくるくる回っている。', `ランキング1位は「${Arcade.table('shooter')[0][0]}」……${Arcade.table('shooter')[0][1]}点。`], ['あそぶ（100円）', 'やめる']);
    if (c !== 0) return;
    const r = await withPose({ spr: 'hp_arcade' }, () => Arcade.open('shooter'));
    if (r.rank && r.rank <= 3 && !Flags.has('hiScore')) {
      Flags.set('hiScore');
      await say([`[sparkle]ランキング${r.rank}位！ 名前を入れてください……「M・I・D」。`, '筐体の横から、小さなレコードがガコンと出てきた。「ハイスコア記念」らしい。']);
      await getRecord(it.rec);
    } else if (r.score) await say([r.rank === 1 ? '[sparkle]1位を取りかえした！' : r.rank ? `ランキング${r.rank}位。……あと少し。` : 'ゲームオーバー。……もう1回だけ、と思ってしまう。']);
  },
  async claw() {
    audio.click();
    const c = await say(['クレーンゲーム「UFO CATCHER」。アヒルのぬいぐるみとカプセルが山になっている。', 'ボタンを押している間だけ、アームが右へ動く。'], ['やってみる（100円で3回）', 'やめる']);
    if (c !== 0) return;
    const r = await withPose({ spr: 'hp_claw', flip: true }, () => Arcade.open('claw'));   // the machine is on her left
    if (r.won && !hasItem(r.won)) await getItem(r.won);
    else if (r.score) await say([`${r.score}個とれた！ ……でも、もう持っている。家に飾ろう。`]);
    else if (r.score === 0 && Arcade.plays.claw) await say(['……アームがつるっとすべった。']);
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
    const top = Arcade.table('racing')[0];
    const c = await say(['ドライブゲーム「BAYSIDE RUN」。', '画面の中は、夜の湾岸線。ネオンの街を、オレンジの街灯が流れていく。', `いちばん上の名前は「${top[0]}」。${top[1]}メートル。`], ['あそぶ（100円）', 'やめる']);
    if (c !== 0) return;
    const r = await withPose({ spr: 'hp_arcade' }, () => Arcade.open('racing'));
    if (r.rank === 1 && !Flags.has('beatRiz')) { Flags.set('beatRiz'); await say(['[sparkle]「RIZ」の記録をぬいた！', '……背中に、誰かの視線を感じる。']); }
  },
});
