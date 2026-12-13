// =============================================================
//  Conversations with the people of the town
// =============================================================
/** Conversations with the cast. `n` is the cast member. */
// Keys are the `id` (or `talk`) of an npc in a map file; `n` is that person.
Content.talk({
  async mike(n) {
    const hs = G.map.hs;
    const pose = { spr: 'hp_pet0', frames: PET, x: n.cx - 24 * hs, y: n.cy + 1 * hs, npc: n };
    await withPose(pose, async () => {
      await say([bySky('アパートの軒下で、ミケが雨宿りしている。', 'アパートの前で、ミケが毛づくろいしている。', '日なたで、ミケがのびをしている。'), '（しゃがんで、そっと手をのばす）']);
      await say(['にゃあ。'], null, 'ミケ');
      if (hasItem('treats') && !Flags.today('fedMike')) {
        Flags.markToday('fedMike');
        await say(['ねこのおやつを少しだけあげた。', '……夢中で食べている。かわいい。']);
      } else await say(['のどをゴロゴロ鳴らしている。']);
    });
    n.emote = { s: 'em_heart', t: 0, life: 2.2 };
  },
  async tora(n) {
    const hs = G.map.hs;
    // the tabby turns to face the hero and gets a pat on the head
    n.dir = -1; n.moving = false;
    const pose = { spr: 'hp_pet0', frames: PET, x: n.cx - 27 * hs, y: n.cy + 1 * hs, npc: n };
    await withPose(pose, async () => {
      await say(['茶トラのノラねこ。この通りのパトロール中らしい。', hasItem('treats') ? 'おやつの匂いに気づいて、すり寄ってきた！' : '……なでさせてくれた。ちょっとだけ。']);
    });
    n.emote = { s: 'em_heart', t: 0, life: 2.2 };
  },
  async moka(n) {
    await say(['看板猫のモカ。ふかふかのクッションの上で、まるくなって眠っている。', 'すー、すー……']);
    if (hasItem('treats')) await say(['おやつの袋をカサッと鳴らすと、片目だけあいた。', '……また眠ってしまった。']);
  },
  async mayu(n) {
    await withPose({ spr: 'hp_wave' }, () => say([bySky('「雨、やむまでここで雨宿り。……あ、こんばんは」', '「こんばんは！ 夜の散歩？」', '「こんにちは！ いい天気だね」')], null, n.name));
    if (!hasItem('photo')) {
      await say(['「見て、RECORDSで見つけたの。シティポップの名盤！」', '「……そうだ、さっき撮った写真、よかったらあげる」'], null, n.name);
      await getItem('photo');
    } else await say(['「CITY FM、毎晩聴いてるんだ。深夜のリクエスト、いつか読まれたいな」'], null, n.name);
  },
  async salaryman(n) {
    const s = n.slot || {};
    const hello = s.map === 'records' ? '「……雨の夜のレコード屋は、落ち着くね」'
      : s.map === 'laundry' ? '「週末はね、ここでワイシャツを乾かすのが習慣なんだ。5枚ぶん」'
        : Clock.phase === 'morning' ? '「おはよう。……このバス、いつも3分遅れるんだよ」'
          : Clock.daylight ? '「昼休みに海を見るのが日課でね」' : '「終電、逃しちゃってね。海でも見て帰ろうかと」';
    if (n.mem.today) { await say(['「やあ、また会ったね」'], null, n.name); return; }
    await withPose({ spr: 'hp_wave' }, () => say([hello], null, n.name));
    if (!hasItem('ticket')) {
      await say(['「このウォークマン、学生時代からずっと使ってるんだ」', '「そうだ、今夜のライブ、行けなくなっちゃって。よかったら」'], null, n.name);
      await getItem('ticket');
    } else await say(['「テープが伸びても、それはそれで味があるんだよ」'], null, n.name);
  },
  async skater(n) {
    await withPose({ spr: 'hp_wave' }, () => say(['「見てて！ ……あ、失敗」', '「夜は危ないから、スケボーは昼だけって母さんに言われてるんだ」'], null, n.name));
  },
  async biker(n) {
    await say(bySky(['「……雨の湾岸線は、ライトがにじんできれいなんだ」', '「この車？ 兄貴のだ。……乗せてやらねえぞ」'], ['「……いい夜だな」', '「ラジオ？ CITY FMしか聴かねえよ」'], ['「……昼間は眠いんだ」']), null, n.name);
  },
  async grandpa(n) {
    await withPose({ spr: 'hp_wave' }, () => say([bySky('「こんな雨の夜は、ここのコーヒーに限る」', '「ほっほっ、夜の散歩かね」', '「ほっほっ、いい天気じゃのう」')], null, n.name));
    if (!hasItem('umbrella')) {
      await say(['「傘、持っておらんのかい？ ほれ、これを持っていきなさい」', '「わしにはこのステッキ傘があるからの」'], null, n.name);
      await getItem('umbrella');
    } else await say(['「わしも若い頃は、この海沿いを朝まで歩いたもんじゃ」'], null, n.name);
  },
  async ken(n) {
    const s = n.slot || {}, m = n.mem;
    if (s.map === 'cafe') {
      await say([m.first ? '「あれ、RECORDS で見かける人だ。……水曜は店が休みなんで、ここでサボってます」' : '「お、どうも。水曜はだいたいここにいます」', '「師匠？ 師匠は休みの日は釣りですよ。湾のどこかで糸たれてます」'], null, n.name);
      return;
    }
    if (m.today) { await say(['「ゆっくり見てってください。掘れば掘るほど出てきますから」'], null, n.name); return; }
    await say([Clock.daylight ? '「いらっしゃいませ！ 昼の新入荷、出してますよ」' : '「いらっしゃいませ！ 今夜もいい盤、入ってますよ」', '「レジ横の新入荷は、店主のイチオシです」'], null, n.name);
    if (m.regular) await say(['「……実は俺、バンドやってたんです。ベース。今は休止中ですけど」', '「師匠みたいに、いつか自分の店を持つのが夢で」'], null, n.name);
  },
  async baito(n) {
    await say(['「ピッ……あ、すみません、値付け中で」'], null, n.name);
    if (!hasItem('walkman')) {
      const c = await say(['「そうだ、ジャンク箱にウォークマンが出てますよ。100円でどうです？」'], ['買う（100円）', 'やめておく'], n.name);
      if (c === 0) { audio.gakon(); await getItem('walkman'); }
    } else await say(['「そのウォークマン、たたくと直るタイプです」'], null, n.name);
  },
  async waitress(n) {
    await say(['「コーヒーのおかわり、いる？」'], null, 'ウェイトレス');
    if (!hasItem('treats')) {
      await say(['「そうだ、裏のノラちゃん用のおやつ、余ってるの。あげる！」'], null, 'ウェイトレス');
      await getItem('treats');
    } else await say(['「アパートのとこのミケちゃん、元気だった？」'], null, 'ウェイトレス');
  },
  async chef(n) {
    await say(['「うちのバーガーは、バンズを毎朝焼いてるんだ」', '「深夜にバーガー？ ……いいね、わかってるねえ」'], null, n.name);
  },
  async dj(n) {
    await say(['「やあ、迷子かい？ ……ここまで来るリスナーは初めてだ」', '「次の曲、君が選んでくれてもいいよ。コンソールはあっちだ」'], null, n.name);
    if (!hasItem('mic')) { await say(['「記念に、これあげるよ。局のノベルティ」'], null, n.name); await getItem('mic'); }
  },
  async director(n) {
    await say(['「本番中は静かにね。……今は曲中だから大丈夫」'], null, n.name);
    if (!hasItem('pass')) { await say(['「ゲストパス、渡しとくね。これがあれば迷子あつかいされないから」'], null, n.name); await getItem('pass'); }
    else await say(['「深夜番組はね、リスナーとの距離が近いのがいいんだ」'], null, n.name);
  },
  async ad(n) {
    if (!hasItem('cassette')) {
      await say(['「このデモテープ、リスナーさんから届いたんだ。雨の音が入ってて、いいんだよ」', '「ダビングしたから、1本持っていきなよ」'], null, n.name);
      await getItem('cassette');
    } else await say(['「ラジカセで聴くと、もっといいよ」'], null, n.name);
  },
  // ---- asset pack v3 / v4 cast
  async kenji(n) {
    await withPose({ spr: 'hp_talk' }, () => say([bySky('「お、また会ったな。こんな雨の夜に散歩とか、物好きだよな。……俺もだけど」', '「よう。今夜は星が出てるな。歩くにはちょうどいい」', '「昼の海もいいよな。夜とはぜんぜん違う顔してる」')], null, n.name));
    if (!hasItem('startape')) {
      await say(['「そうだ、これ。夜の散歩用に編集したテープ」', '「B面の3曲目、海沿いで聴くとやばいから」'], null, n.name);
      await getItem('startape');
      await say(['[blush]……えへへ、ありがと。大事に聴くね。']);
    } else {
      const c = await say(['「東のほうのラーメン屋、まだ開いてるぜ。その先のゲーセンもな」'], ['いっしょに歩く？', 'またね'], n.name);
      if (c === 0) await say(['「いや、俺はもうちょい海見てるわ。……気をつけてな」'], null, n.name);
    }
  },
  async taisho(n) {
    await say([bySky('「らっしゃい！ 雨の日のラーメンは格別だよ」', '「らっしゃい！ 今夜もスープの出来は上々だ」', '「昼は仕込みでね。夜にまたおいで」')], null, n.name);
    if (hasItem('ramen')) await say(['「どうだった、うちの一杯は。……また来なよ」'], null, n.name);
    else await say(['「カウンターにすわんな。屋台のころからの味だ、すぐ作るよ」'], null, n.name);
  },
  async yankee(n) {
    if (Flags.has('beatRiz') && !Flags.has('rizTalk')) {
      Flags.set('rizTalk');
      await say(['「……おい。BAYSIDE RUN の1位、おまえか」', '「……3か月かかった記録だぞ。…………」', '「……カーブの前で、いったん外の車線に逃げるんだよ。知ってたか？」', '「……次は負けねえ」'], null, n.name);
      return;
    }
    await say(['「……なんだよ。今、自己ベスト更新中なんだ」'], null, n.name);
    await say(['「……左のレバー、ちょっとクセあるから。押しこみぎみで回すといいぜ」', '（意外と、やさしい）'], null, n.name);
  },
  async clerk(n) {
    await say(['「いらっしゃいませー。24時間、年中無休でーす」'], null, n.name);
    if (!hasItem('tote')) {
      await say(['「あ、いまキャンペーン中で。くじ、1回どうぞ」', '……ガラガラ。「あ、当たりです！ トートバッグ！」'], null, n.name);
      await getItem('tote');
    } else await say(['「夜中の肉まん、売れるんですよねえ」'], null, n.name);
  },
  async obaa(n) {
    const c = await say([bySky('「いらっしゃい。雨の夜は、あったまっていきな」', '「いらっしゃい。星のきれいな夜は、お湯もおいしいよ」', '「いらっしゃい。昼風呂はぜいたくだねえ」')], ['お風呂のこと', '洗面器を借りる', 'むかし話を聞く', 'やめる'], n.name);
    if (c === 0) await say(['「奥の浴室だよ。富士山のペンキ絵、見ていきな」', '「上がったら、冷蔵庫のコーヒー牛乳。これがうちの名物さね」'], null, n.name);
    else if (c === 1) {
      if (hasItem('basin')) await say(['「それはもうあんたのだよ。大事にしな」'], null, n.name);
      else {
        await say(['「ほれ、持っていき。古いのだけど、いい音がするよ」'], null, n.name);
        audio.click();
        await getItem('basin');
        await withPose({ spr: 'hp_basin' }, () => say(['両手でかかえると、ふちがつるっと冷たい。……カコーン。']));
      }
    } else if (c === 2) await say(['「この湯はね、あたしの若いころからここにあるんだ」', '「あのころは、銭湯帰りにラジオを聴きながら歩くのがはやっててね。CITY FMも、そのころからさ」'], null, n.name);
  },
  async radio(n) {
    await say(['「……こちらCITY FM屋上、受信感度良好。……あ、どうも」', '「このアンテナ、局の中継用でね。夜中はよく遠くの電波が入るんだ」'], null, n.name);
    if (!hasItem('walkie')) {
      await say(['「予備のトランシーバー、持ってく？ 街のどこかで誰かとつながるかもよ」'], null, n.name);
      await getItem('walkie');
    } else await say(['「ザザッ……今夜は湾岸の船の無線がよく聞こえる」'], null, n.name);
  },
  async kuro(n) {
    const hs = G.map.hs;
    n.flip = false;
    const pose = { spr: 'hp_pet0', frames: PET, x: n.cx - 24 * hs, y: n.cy + 1 * hs, npc: n };
    if (n.petSpr) n.spr = n.petSpr;   // eyes shut, tail up
    await withPose(pose, async () => {
      await say(['屋上の主、黒白ねこのクロ。赤い首輪の鈴が、ちりんと鳴った。', hasItem('treats') ? 'おやつの匂いに、しっぽがぴんと立った！' : '……ごろごろ。のどを鳴らしている。']);
    });
    n.spr = 'ck_sit';
    n.emote = { s: 'em_heart', t: 0, life: 2.2 };
  },
});
