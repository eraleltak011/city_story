// =============================================================
//  Residents: people with a life in town.
//  schedule: the first entry that matches wins. Each entry:
//    days    '*' | 'weekday' | 'weekend' | [0..6] (0 = Sunday)
//    from/to "HH:MM" ("27:00" runs past midnight)
//    weather optional 'rain' | 'clear'
//    map, x, y  where they are (display units), spr, clip, talkAt like map npcs
//    route   optional [[x, y], ...]: they walk it back and forth (walk: sprite prefix)
//    doing   what they are up to, in a few words (gossip, the notebook)
//  Talks live with the person (Content.talk); `n.mem` says if you have met
//  before, `n.slot` where they are and why.
// =============================================================
{
// ---------------------------------------------------------------- ミナ
Content.resident({
  id: 'mina', name: 'ミナ', age: 17, job: '高校2年生', spr: 'mn_d0', walk: 'mn',
  personality: '人なつっこくて、思ったことがすぐ顔に出る。宿題はいつもぎりぎり。',
  home: '湾岸の団地', work: '県立高校', haunts: ['laundry', 'gamecenter', 'bay'],
  relations: { yankee: '同じ中学の先輩。ゲーセンでよく会う', kenji: '近所のお兄さん' },
  story: '家の洗濯機が壊れてから、夜はコインランドリーで宿題をしている。CITY FM の深夜番組にリクエストを送るのが夢。',
  schedule: [
    { weather: 'rain', from: '19:00', to: '22:00', map: 'arcade', x: 1120, y: 1192, doing: 'アーケードの軒下で雨宿りしている' },
    { days: [0, 1, 2, 3, 4, 5], from: '20:00', to: '22:30', map: 'laundry', x: 830, y: 1190, doing: 'コインランドリーで宿題をしている' },
    { days: 'weekday', from: '7:30', to: '8:20', map: 'bay', x: 1000, y: 935, route: [[1000, 935], [1900, 935]], doing: '海沿いを登校中' },
    { days: 'weekday', from: '16:00', to: '18:30', map: 'bay', x: 1000, y: 935, route: [[1000, 935], [1900, 935]], doing: '放課後、海沿いを歩いている' },
    { days: 'weekend', from: '13:00', to: '17:00', map: 'bay', x: 1000, y: 935, route: [[1000, 935], [1900, 935]], doing: '休みの日の散歩中' },
  ],
});
Content.talk({
  async mina(n) {
    const s = n.slot || {}, m = n.mem;
    const hello = s.map === 'laundry' ? '「こんばんは！ 洗濯物が乾くの待ってるの。宿題しながら」'
      : s.map === 'arcade' ? '「あ、こんばんは。……傘、忘れちゃって。雨宿り中」'
        : Clock.phase === 'morning' ? '「おはよ！ ……やば、遅刻しそう！」'
          : '「こんにちは！ 放課後はだいたいこの辺を歩いてるよ」';
    if (m.today) {
      await say([s.map === 'laundry' ? '「数学のプリント、あと3問……」' : '「また会ったね！ 今日はよく会うなあ」'], null, n.name);
      return;
    }
    await withPose({ spr: 'hp_run' }, () => say([m.first ? hello : `「あ、${m.regular ? 'いつもの' : 'このあいだの'}お姉さん！」`, ...(m.first ? [] : [hello])], null, n.name));
    if (m.first) await say(['「わたし、ミナ。この近所の高校。……お姉さんも、CITY FM 聴く人？」', '「ヘッドホンしてるから、そうかなって」'], null, n.name);
    else if (Flags.has('requestAired') && !Flags.has('minaHeardRequest')) {
      Flags.set('minaHeardRequest');
      await say(['「ねえ聞いた？ ゆうべの CITY FM、リクエストのコーナーで知らない曲がかかってて」', '「なんか……夜の海みたいな曲。あれ、誰の曲なんだろう」'], null, n.name);
    } else if (m.regular) await say(['「わたしね、いつか深夜番組にリクエスト読まれたいんだ」', '「ラジオネームはもう決めてるの。……ひみつだけど」'], null, n.name);
    else await say(['「ゲームセンターのガチャ、カセットのキーホルダーが出るんだって。かわいいよね」'], null, n.name);
  },
});

// ---------------------------------------------------------------- 堀さん（浴衣のおじさん）
Content.resident({
  id: 'bather', name: 'おじさん', fullName: '堀さん', age: 66, job: '元・外国航路の船乗り', spr: 'yk_d0', walk: 'yk',
  personality: 'のんびりしていて、話が長い。銭湯とコーヒー牛乳には一家言ある。',
  home: '東通りの木造アパート', haunts: ['sento', 'bay', 'east'],
  relations: { taisho: '屋台時代からの常連', obaa: '番台のおばあちゃんとは幼なじみ' },
  story: '若い頃は貨物船で世界中の港をまわった。湾の向こうの灯りを見ると、今でも出航の汽笛を思い出すらしい。',
  schedule: [
    { days: [0, 2, 3, 4, 5, 6], from: '6:00', to: '8:00', map: 'bay', x: 1900, y: 935, route: [[1900, 935], [1000, 935]], doing: '朝の散歩をしている' },
    { days: [1], from: '15:00', to: '17:00', map: 'east', x: 610, y: 1002, doing: '定休日の銭湯の前でがっかりしている' },
    { days: [0, 2, 3, 4, 5, 6], from: '15:00', to: '16:00', map: 'arcade', x: 1620, y: 1215, route: [[1620, 1215], [2040, 1215]], doing: '銭湯へ向かっている' },
    { days: [0, 2, 3, 4, 5, 6], from: '16:00', to: '18:30', map: 'sento', x: 1260, y: 1700, doing: '湯上がりでくつろいでいる' },
    { weather: 'clear', from: '20:00', to: '23:00', map: 'east', x: 610, y: 1002, doing: '夜風にあたっている' },
  ],
});
Content.talk({
  async bather(n) {
    const s = n.slot || {}, m = n.mem;
    if (m.today) { await say(['「おや、また会ったね。今日はよく歩くねえ」'], null, n.name); return; }
    const line = s.map === 'east' && Clock.dow === 1 ? '「なんだ、今日は定休日かあ。……月曜だってこと、毎週忘れるんだよ」'
      : s.map === 'sento' ? '「ふう……湯上がりは、夜風が気持ちいいねえ」'
        : s.map === 'arcade' ? '「これから一番風呂でね。昼風呂のあとの散歩が、いちばんのぜいたくでね」'
          : Clock.phase === 'morning' ? '「おはよう。朝の海は、船が出ていくのがよく見えるんだ」'
            : '「いい夜だねえ。湾の向こうの灯り、あれは全部、船なんだよ」';
    await say([line], null, n.name);
    if (m.first) await say(['「わしは堀。昔は船乗りでね、世界中の港を見てきた」', '「お嬢ちゃん、上がったらコーヒー牛乳だよ。腰に手をあてて、ぐいっとね」'], null, n.name);
    else if (m.regular && !Flags.has('horiStory')) {
      Flags.set('horiStory');
      await say(['「……汽笛ってのはね、港によって音が違うんだ」', '「この湾の汽笛は、ちょっと低い。……帰ってきた、って感じの音さ」'], null, n.name);
    } else await say(['「ラーメン屋の大将とはね、あいつが屋台を引いてた頃からの付き合いさ」'], null, n.name);
  },
});

// ---------------------------------------------------------------- 大将
Content.resident({
  id: 'taisho', name: '大将', age: 58, job: '夜鳴きラーメンの店主', spr: 'tk_ramen',
  personality: '威勢がいい。口は悪いが、雨の日は大盛りにしてくれる。',
  home: '店の2階', work: 'ramen', haunts: ['east'],
  relations: { bather: '屋台の頃からの客', ken: 'ツケのたまったバンドマン' },
  story: '若い頃は港で屋台を引いていた。スープの味は、そのころから一度も変えていない。',
  schedule: [
    { days: [2], from: '10:00', to: '12:00', map: 'east', x: 2060, y: 1012, doing: '定休日、店の前を掃除している' },
    { days: [0, 1, 3, 4, 5, 6], from: '11:00', to: '14:45', map: 'ramen', x: 470, y: 1190, clip: 1150, talkAt: [530, 1532, 1], doing: '昼の部で麺をゆでている' },
    { days: [0, 1, 3, 4, 5, 6], from: '17:30', to: '27:15', map: 'ramen', x: 470, y: 1190, clip: 1150, talkAt: [530, 1532, 1], doing: 'カウンターの奥で麺をゆでている' },
  ],
});

// ---------------------------------------------------------------- ケン（レコード店員）
Content.resident({
  id: 'ken', name: 'ケン', age: 24, job: 'RECORDS の店員／ベーシスト', spr: 'st_records',
  personality: '明るくて、レコードの話になると止まらない。店主を「師匠」と呼んでいる。',
  home: '駅裏のアパート', work: 'records', haunts: ['cafe', 'ramen'],
  relations: { taisho: 'ラーメンのツケがたまっている', master: '店主の幼なじみ。よく話を聞いてもらう' },
  story: 'バンドをやっていたが、今は休止中。店主の背中を見て、いつか自分の店を持ちたいと思っている。',
  schedule: [
    { days: [3], from: '14:00', to: '18:00', map: 'cafe', x: 700, y: 1150, doing: '休みの日、喫茶店でレコード雑誌を読んでいる' },
    { days: [0, 1, 2, 4, 5, 6], from: '11:00', to: '27:00', map: 'records', x: 1350, y: 960, doing: 'RECORDS のカウンターで値付けをしている' },
  ],
});

// ---------------------------------------------------------------- 会社員（田中さん）
Content.resident({
  id: 'salaryman', name: '会社員', fullName: '田中さん', age: 38, job: '港の商社の営業', spr: 'tf_walkman',
  personality: 'まじめで少し疲れている。ウォークマンは学生時代からの相棒。',
  home: 'となり町（終電で帰る）', work: '港の商社', haunts: ['town', 'records'],
  story: '学生時代はジャズ研でサックスを吹いていた。ウォークマンに入っているのは、いつも同じテープ。',
  schedule: [
    { days: 'weekday', from: '7:50', to: '8:30', map: 'town', x: 590, y: 340, doing: 'バス停で出勤のバスを待っている' },
    { days: 'weekday', from: '12:00', to: '13:00', map: 'town', x: 590, y: 340, doing: '昼休みに海をながめている' },
    { days: 'weekday', weather: 'rain', from: '19:00', to: '23:30', map: 'records', x: 570, y: 1380, doing: '雨宿りがてらレコードを見ている' },
    { days: [1, 2, 3, 4, 5, 6], weather: 'clear', from: '22:00', to: '25:00', map: 'town', x: 590, y: 340, doing: '終電を逃して、海を見ている' },
    { days: 'weekend', from: '10:00', to: '12:00', map: 'laundry', x: 1000, y: 1450, doing: 'コインランドリーでシャツを乾かしている' },
  ],
});
}
