// =============================================================
//  Actions — Home (your flat)
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- home
  async dj() {
    const c = await say(['DJデスク。ターンテーブルが2台、ミキサーのLEDが小さく光っている。', recs.size ? `棚には${recs.size}枚のレコード。窓の向こうに、街の灯り。` : '棚はまだからっぽ。窓の向こうに、街の灯り。'], ['レコードをかける', 'ミックステープをつくる', 'ラジオの曲をかける', '窓の外をながめる', 'やめる']);
    if (c === 3) { await Scene.open('window'); return; }
    if (c === 0) { if (recs.size) await Crate.shelf(); else await say(['まだ自分のレコードがない。', '海沿いのレコード屋で、なにか探してみよう。']); }
    else if (c === 1) {
      if (!recs.size) await say(['テープに入れる曲がない。……まずはレコードから。']);
      else { await say(['ダブルカセットにテープをセットした。', `好きな曲を${Music.MIX_MAX}曲まで選んで、自分だけのテープをつくろう。`]); await Crate.shelf({ tape: true }); }
    } else if (c === 2) await chooseSong(['今夜はどの曲をかけよう？']);
  },
  async smalltt() {
    await say(['古いポータブルプレーヤー。', '針が少しすり減っているけど、この音がいちばん落ち着く。']);
  },
  async shelf() {
    await say(['カセットテープの棚。', '手書きラベルの「MIDNIGHT MIX vol.3」……なつかしい。']);
  },
  async wagon() {
    if (!recs.size) { await say(['レコードワゴン。', '「CITY POP」と書かれた空の仕切り板だけが並んでいる。']); return; }
    const fav = REC_ORDER.filter((id) => Music.fav.has(id));
    await say(['レコードワゴン。', `買ってきたレコードが${recs.size}枚。${fav.length ? `いちばん手前は『${RECORDS[fav[0]].name}』。` : ''}`, '（図鑑は ITEM の「レコード」からも見られる）']);
    await Crate.shelf();
  },
  async bed() {
    // sleeping moves the clock on: the town has moved on too when you wake
    const night = !Clock.daylight;
    const opts = [
      { label: night ? '朝まで眠る' : '夜まで眠る', to: night ? hm('7:30') : hm('19:30') },
      { label: '少しだけ横になる', add: 60 },
      { label: 'やめる' },
    ];
    const c = await say(['ふかふかのベッド。枕元のランプがあたたかい。', `${Clock.dateLabel()}、${Clock.speakTime()}。`], opts.map((o) => o.label));
    const o = opts[c];
    if (!o || (!o.to && !o.add)) return;
    G.mode = 'transition';
    $('#fade').classList.add('on');
    audio.duck(0.25, 0.8);
    await wait(1400);
    const day = Clock.day;
    if (o.to != null) Clock.advanceToTime(o.to); else Clock.set(Clock.min + o.add);
    Weather.set(null);              // the forecast takes over again
    Bus.emit('sleep', { from: day, to: Clock.day });
    await applyWorld({ instant: true, toast: false });
    Save.write();
    audio.duck(0.9, 1.2);
    $('#fade').classList.remove('on');
    await wait(500);
    G.mode = 'play';
    if (Clock.day !== day) Bus.emit('wake', Clock.day);
    const wx = bySky('窓の外は、雨。', '窓の外は、よく晴れている。', '窓の外は、いい天気。', '窓の外は、しとしと雨。');
    await say(o.add ? ['……少しうとうとしていたみたい。', `${Clock.speakTime()}。${wx}`]
      : [`${Clock.dateLabel()}、${Clock.speakTime()}。`, Clock.daylight ? `……よく眠れた。${wx}` : `……ぐっすり眠ってしまった。${wx}`]);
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
    const c = Guide.auto || Flags.has('doorKnown') ? 0 : await say([bySky('玄関のドア。外は小雨みたいだ。', '玄関のドア。今夜は星が見えそうだ。', '玄関のドア。外はいい天気みたいだ。')], ['外に出る', 'やめる']);
    if (c === 0) {
      Flags.set('doorKnown');
      if (!hasItem('keys')) { await say(['……あ、カギ。忘れるところだった。']); await getItem('keys'); }
      goTo('town', MAPS.home.triggers[0].spawn, 0);
    }
  },
});
