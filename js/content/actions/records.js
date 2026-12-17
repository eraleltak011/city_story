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
    ), ['箱を掘る', '新入荷の7インチ', '音楽の話をする', 'やめる'], '店主');
    if (c === 0) {
      // said once; after that, straight to the bins
      const hi = '「どうぞ、好きなだけ掘ってって。試聴もできるよ」';
      if (!Seen.has(hi)) await say([hi], null, '店主');
      await Crate.dig('records');
    } else if (c === 1) {
      if (hasItem('vinyl')) await say(['「それが最後の1枚だったんだ。大事にしてね」'], null, '店主');
      else {
        await say(['「お、それに目をつけるとは。B面がいいんだよ、それ」', '「……いいよ、それはおまけ。最初のお客さんへのサービスってことで」'], null, '店主');
        audio.gakon();
        await getItem('vinyl');
      }
    } else if (c === 2) await musicTalk();
  },
  async recListen() {
    const ok = await chooseSong(['試聴コーナー。ヘッドホンとターンテーブルが並んでいる。', 'どの盤を聴いてみよう？']);
    if (ok) await say([bySky('ヘッドホンをかぶると、雨の音がすっと遠くなった。', 'ヘッドホンをかぶると、店のざわめきがすっと遠くなった。', 'ヘッドホンをかぶると、店のざわめきがすっと遠くなった。')]);
  },
  async recBin() {
    // the bins: the digging screen, starting from the box you are standing at
    audio.click();
    if (!hasItem('album')) {
      await withPose({ spr: 'hp_record' }, async () => {
        await say(['「CITY POP」の仕切り板。', '指でジャケットを1枚ずつ送っていく。……サンセットを描いた見覚えのない1枚が出てきた。']);
        await say(['「あ、それ値札ついてないね。昔のディスプレイ用だ。持ってっていいよ」'], null, '店主');
        await getItem('album');
      });
    }
    await Crate.dig('records');
  },
  async recWall() {
    await say(['壁一面に飾られたジャケット。', 'どれも夜の海や、ネオンの街を描いている。', '（この店のディスプレイ、ずっと見ていられる）']);
  },
  async recTapes() {
    await say(['カセットとレコードの棚。', '手書きのPOPに「深夜のドライブに」「雨の日に」と書いてある。']);
  },
});

/** The owner talks music: what you have, what you might like next, who's who. */
async function musicTalk() {
  const t = Music.taste(), n = t.own.length;
  const lines = [];
  if (!n) lines.push('「まだ1枚も持ってないの？ ……いいね、これから全部が新しい」', '「最初の1枚は、ジャケットで選ぶといいよ。たいてい当たる」');
  else {
    lines.push(`「${n}枚か。${n < 5 ? 'いい滑り出しだ' : n < 12 ? 'だいぶ棚らしくなってきたね' : 'もう立派なディガーだよ'}」`);
    if (t.top) lines.push(`「${genreName(t.top)}が多いね。${{ citypop: '夜の国道が好きな人の棚だ', soul: '声で選ぶタイプだね', funk: 'ベースで選ぶタイプだね', jazz: '渋いねえ', boogie: '踊れるのが好きなんだ', disco: 'ミラーボールの下が似合いそうだ', hiphop: '新しいもの好きだね', ambient: '夜の散歩向きの耳だ' }[t.top]}」`);
    // a nudge toward something in the bins you don't have, by an artist you like
    const stock = shopStock('records').filter((id) => !hasRec(id));
    const likeArtist = stock.find((id) => t.own.some((o) => RECORDS[o].artist === RECORDS[id].artist));
    const likeGenre = stock.find((id) => RECORDS[id].genre === t.top);
    const pick = likeArtist || likeGenre;
    if (pick) {
      const r = RECORDS[pick];
      lines.push(`「そうだ、${ARTISTS[r.artist].name}の『${r.name}』、${genreName(r.genre)}の箱に入ってるよ」`, `「${ARTISTS[r.artist].story}」`);
    } else lines.push('「この街のラジオ局のDJもね、よくここで掘っていくんだ」', '「深夜番組でかかってる曲、半分はうちの盤だよ。……たぶんね」');
  }
  if (hasRec('rec_nami')) lines.push('「……その如月ナミの盤、どこで？ 100円箱？ うそだろ」', '「その人、1枚出したきりいなくなったんだ。ラジオでかかったら、事件だよ」');
  await say(lines, null, '店主');
}
