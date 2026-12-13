// =============================================================
//  Actions — Record shop
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- RECORDS
  async recCounter() {
    const c = await say(bySky(
      ['「いらっしゃい。こんな雨の夜に来るなんて、相当な好き者だね」', '「今夜のおすすめは、この辺の盤かな」'],
      ['「いらっしゃい。こんな夜更けに来るなんて、相当な好き者だね」', '「今夜のおすすめは、この辺の盤かな」'],
      ['「いらっしゃい。昼間から掘りに来るなんて、相当な好き者だね」', '「今日のおすすめは、この辺の盤かな」'],
    ), ['おすすめを試聴する', '新入荷の盤を買う', '常連の話を聞く', 'やめる'], '店主');
    if (c === 0) await chooseSong(['「針、落としてみようか？」'], '店主');
    else if (c === 1) {
      if (hasItem('vinyl')) await say(['「それが最後の1枚だったんだ。大事にしてね」'], null, '店主');
      else {
        await say(['「お、それに目をつけるとは。B面がいいんだよ、それ」'], null, '店主');
        audio.gakon();
        await getItem('vinyl');
      }
    } else if (c === 2) await say(['「この街のラジオ局のDJもね、よくここで掘っていくんだ」', '「深夜番組でかかってる曲、半分はうちの盤だよ。……たぶんね」'], null, '店主');
  },
  async recListen() {
    const ok = await chooseSong(['試聴コーナー。ヘッドホンとターンテーブルが並んでいる。', 'どの盤を聴いてみよう？']);
    if (ok) await say([bySky('ヘッドホンをかぶると、雨の音がすっと遠くなった。', 'ヘッドホンをかぶると、店のざわめきがすっと遠くなった。', 'ヘッドホンをかぶると、店のざわめきがすっと遠くなった。')]);
  },
  async recBin() {
    const finds = [
      ['「CITY POP」の仕切り板。', '指でジャケットを1枚ずつ送っていく。……サンセットを描いた見覚えのない1枚が出てきた。'],
      ['「和モノ ／ 80s」の箱。', '帯付きの盤がぎっしり。どれも少しだけ、潮の匂いがする気がする。'],
      ['「BLACK ／ SOUL」の箱。', 'ベースラインの太そうなジャケットばかり。今夜の気分には少し濃いかも。'],
      ['「DISCO」の箱。', 'ミラーボールのジャケットが、照明を受けてきらっと光った。'],
      ['「新入荷」の箱。', 'まだ値札のついていない盤が3枚。……あとで店主に聞いてみよう。'],
      ['「AMBIENT ／ 環境音楽」の箱。', '波の音、雨の音、深夜の高速道路の音。夜の散歩にぴったりだ。'],
    ];
    G.binI = ((G.binI ?? -1) + 1) % finds.length;
    audio.click();
    await withPose({ spr: 'hp_record' }, async () => {
      await say(finds[G.binI]);
      if (G.binI === 0 && !hasItem('album')) await getItem('album');
      else await getRecord(nextBinRecord());
    });
  },
  async recWall() {
    await say(['壁一面に飾られたジャケット。', 'どれも夜の海や、ネオンの街を描いている。', '（この店のディスプレイ、ずっと見ていられる）']);
  },
  async recTapes() {
    await say(['カセットとレコードの棚。', '手書きのPOPに「深夜のドライブに」「雨の日に」と書いてある。']);
  },
});
