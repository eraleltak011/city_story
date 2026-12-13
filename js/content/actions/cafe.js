// =============================================================
//  Actions — Cafe
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- CAFE
  async master() {
    if (await Topics.play('master')) return;
    const c = await say([bySky('「いらっしゃい。雨、まだ降ってるかい」', '「いらっしゃい。今夜は星がきれいだろう」', '「いらっしゃい。いい天気だね」')], ['いつものブレンド', 'アイスコーヒー', 'クリームソーダ', 'ナポリタン', 'ホットケーキ', 'やめる'], 'マスター');
    const lines = [
      [bySky('「いつものブレンドね。雨の日はこれに限るよ」', '「いつものブレンドね。夜ふかしにはこれだよ」', '「いつものブレンドね。午後はこれに限るよ」'), 'あたたかい。体の芯まで、ゆっくりしみわたる……'],
      ['「水出しのアイスコーヒー。ひと晩かけて落としてるんだ」', '氷がからん、と鳴った。'],
      ['「深夜のクリームソーダ、いいねえ」', 'グラスの中で、小さな泡がのぼっていく。'],
      ['「ちょっと待ってな」', 'ケチャップの甘い香り。喫茶店のナポリタンは、なぜこんなにおいしいんだろう。'],
      ['「うちのは厚焼きだよ。焦がさないのがコツでね」', 'バターがじゅわっととけて、メープルが端からこぼれていく。'],
    ];
    const item = [null, 'icedcoffee', 'creamsoda', 'napolitan', 'hotcake'][c];
    if (c >= 0 && c < 5) {
      audio.select();
      await withPose(c < 3 ? { spr: 'hp_drink' } : null, async () => {
        await say(lines[c], null, c === 0 || c >= 3 ? 'マスター' : '');
        if (item) await getItem(item);
      });
    }
  },
  async cafeTT() {
    await chooseSong(['店のターンテーブル。マスターが「好きなのかけていいよ」と目で合図した。'], '');
  },
  async piano() {
    audio.arp([57, 60, 64, 67, 69, 72, 76], 0.14);
    burstNotes(5, G.hero.x, G.hero.y - 60 * G.map.hs);
    await say(['古いアップライトピアノ。', 'ポーン……。少しだけ調律のずれた音が、店の空気にとけていった。']);
  },
  async menuBoard() {
    await say(['黒板メニュー。', '「本日のおすすめ：ナポリタン ／ クリームソーダ ／ 夜ふかしプリン」']);
  },
  async sofa() {
    await say(['ふかふかのソファ席。', 'テーブルランプのあかりの下で、誰かが文庫本を読みかけのまま置いていった。']);
  },
});
