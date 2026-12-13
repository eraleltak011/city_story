// =============================================================
//  Actions — Diner
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- DINER
  async jukebox() {
    audio.gakon();
    const ok = await chooseSong(['ジュークボックス。100円玉を入れると、ネオンがふわっと明るくなった。', 'どの曲にしよう？']);
    if (ok) await say(['ガチャン、と盤が入れ替わる音。店内の空気が少し変わった。']);
  },
  async dinerCounter() {
    const c = await say(['「いらっしゃい！ 好きな席にどうぞ」', '「ご注文は？」'], ['クリームソーダ', 'ミルクシェイク', 'バーガーセット', 'ホットコーヒー', 'やめる'], 'ウェイトレス');
    const lines = [
      ['しゅわしゅわのメロンソーダに、まあるいアイス。', 'ストローでつつくと、ネオンみたいな緑色がゆれた。'],
      ['いちごのミルクシェイク。ストローが立つくらい、こってり。', bySky('深夜1時のシェイクは、ちょっとした背徳の味。', '深夜1時のシェイクは、ちょっとした背徳の味。', '昼下がりのシェイクは、ちょっとしたごほうびの味。')],
      ['バンズはふかふか、ポテトはカリカリ。', bySky('深夜のバーガーは、どうしてこんなにおいしいんだろう。', '深夜のバーガーは、どうしてこんなにおいしいんだろう。', '昼のバーガーも、やっぱりおいしい。')],
      ['おかわり自由のコーヒー。', '「眠れない夜は、うちで過ごすのがいちばんよ」'],
    ];
    const item = ['creamsoda', 'shake', 'burger', null][c];
    if (c >= 0 && c < 4) {
      audio.select();
      await withPose(c === 2 ? null : { spr: 'hp_drink' }, async () => {
        await say(lines[c], null, c === 3 ? 'ウェイトレス' : '');
        if (item) await getItem(item);
      });
    }
  },
  async pie() {
    await say(['ショーケースのパイ。', 'アップル、チェリー、パンプキン。「本日最後の1切れ」の札がついている。']);
  },
  async dinerSeat() {
    await say(['カウンター席。', 'サイフォンがこぽこぽ鳴っている。隣の席では、タクシーの運転手がうとうとしていた。']);
  },
  async booth() {
    await say(['赤いビニールのボックス席。', '窓の外を、ときどき車のライトが流れていく。']);
  },
  async staff() {
    await say(['「STAFF ONLY」の扉。', '奥から、皿を洗う音と小さなラジオの声が聞こえる。']);
  },
});
