// =============================================================
//  Story: 如月ナミ — the singer nobody remembers.
//  1. the 100円 box at RECORDS has her only record (arrives day 1)
//  2. you request it on CITY FM (phone or postcard): it airs in the late show
//  3. the next day the cafe master tells you who she was
//  4. the radio announces a live date; that Saturday night she sings
//     at the JAZZ LIVE HOUSE on the east street (every Saturday after)
//  Flags: aired:rec_nami (min), namiLiveDay (day), namiLiveSeen, namiSigned
// =============================================================
{
const liveDay = () => Flags.get('namiLiveDay');
const isLiveNight = (min = Clock.min) => {
  const d = liveDay(), day = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60);
  if (d == null || day < d) return false;
  return Clock.dowOf(day) === 6 && h >= 20;      // Saturdays from 20:00
};

// 2b. the night it airs, the phones ring
Content.radio({ id: 'nami_calls', prio: 5,
  when: () => since('aired:rec_nami') >= 20 && since('aired:rec_nami') < 4 * 60,   // the half hour after it airs
  text: () => 'さっきのリクエスト、如月ナミ『WAVE LETTER』。……局の電話が鳴りやみません。「知ってる」「なつかしい」「誰？」。どなたか、ご存じの方は番組まで。' });

// 3. the cafe master knew her
Content.topic({ id: 'nami_master', who: 'master',
  when: () => since('aired:rec_nami') >= 6 * 60,
  async run() {
    await say(['「……ゆうべのラジオ、聴いたかい」', '「如月ナミ。……なつかしい名前だよ」'], null, 'マスター');
    await say(['「あの子はね、6年前までこの店の奥で、ピアノを弾きながら歌ってたんだ」', '「レコードを1枚だけ作って……売れなくてね。それきり歌わなくなった」', '「今も港の近くに住んでるよ。たまにここへコーヒーを飲みに来る」'], null, 'マスター');
    await say(['「ゆうべの放送のあと、あの子から電話があったんだ。「誰がリクエストしたの」って」', '「……ジャズハウスのマスターに話してみるよ。もう一度、歌ってくれないかって」'], null, 'マスター');
    const d = nextDow(6, Clock.day + 1);
    Flags.set('namiLiveDay', d);
    await say([`（${Clock.dateLabel(d)}の夜。東通りのジャズハウス……）`]);
  } });

// 4a. the radio spreads the word
Content.radio({ id: 'nami_announce', prio: 6,
  when: (min) => liveDay() != null && Math.floor(min / 1440) < liveDay() && Math.floor((min % 1440) / 60) >= 9,
  text: () => `ビッグニュースです。リクエストで話題の如月ナミさんが、${Clock.dateLabel(liveDay())}の夜、東通りの JAZZ LIVE HOUSE で歌います。6年ぶりのステージ。……ぼくも行きます。` });
Content.radio({ id: 'nami_tonight', prio: 6,
  when: (min) => liveDay() === Math.floor(min / 1440) && Math.floor((min % 1440) / 60) >= 12,
  text: () => '今夜です。如月ナミ、JAZZ LIVE HOUSE。夜8時から。……雨でも晴れでも。' });

// the record's sleeve remembers
RECORDS.rec_nami.note = () => (Flags.has('namiSigned') ? 'ジャケットの裏に、細いペンのサイン。「波の手紙を、ありがとう。― ナミ」' : '');

// people talk about it
Content.topic({ id: 'nami_ken', who: 'ken',
  when: () => Flags.has('namiLiveDay') && !Flags.has('namiLiveSeen'),
  async run(n) { await say(['「聞きました？ 如月ナミのライブ！ 師匠、そわそわしてて仕事にならないんですよ」', '「……100円箱に入れたの、師匠なんですけどね」'], null, n.name); } });
Content.topic({ id: 'nami_mina_live', who: 'mina',
  when: () => Flags.has('namiLiveSeen'),
  async run(n) { await say(['「ねえ、ナミさんのライブ行ったんでしょ？ いいなあ！」', '「わたしも次の土曜、行ってみようかな。……高校生って入れるのかな」'], null, n.name); } });

// 4b. the live house
Content.actions({
  async jazz() {
    audio.drumFill();
    const d = liveDay();
    if (isLiveNight()) { await namiLive(); return; }
    const poster = d == null ? '「本日のセッション ― ミッドナイト・トリオ」'
      : Clock.day < d ? `「${Clock.dateLabel(d)} 20:00〜　如月ナミ　― 6年ぶりのステージ ―」`
        : '「毎週土曜 20:00〜　如月ナミ」';
    await say(['JAZZ LIVE HOUSE。地下へ下りる階段から、ウッドベースの音がもれてくる。', poster,
      hasItem('ticket') && d == null ? 'もらったチケットは「湾岸ホール」のだった。……ここじゃないみたい。' : '']
      .filter(Boolean));
  },
});
async function namiLive() {
  const first = !Flags.has('namiLiveSeen');
  const c = await say(['JAZZ LIVE HOUSE。階段の下から、拍手が聞こえる。', first ? '黒板に「今夜 ― 如月ナミ」。チョークの字が少し震えている。' : '黒板に「毎週土曜 ― 如月ナミ」。'], ['地下へ下りる', 'やめる']);
  if (c !== 0) return;
  G.mode = 'transition';
  $('#fade').classList.add('on');
  audio.duck(0.3, 0.8);
  await wait(1200);
  audio.setQueue(recSongs('rec_nami'), 1, 'LIVE');
  audio.duck(0.9, 1.5);
  $('#fade').classList.remove('on');
  G.mode = 'play';
  await say(first
    ? ['小さなステージに、ピアノが1台。', 'グレーのワンピースの人が、すこし照れたように座る。', '「……6年ぶりなので、手がふるえています」', '最初の和音が鳴った瞬間、客席の空気が変わった。', '『夜の海は電話みたい』。レコードより、ずっとやわらかい声。', 'カウンターの奥で、喫茶店のマスターと RECORDS の店主が並んで聴いている。']
    : ['今夜も満席。', 'ピアノの前の如月ナミが、客席に小さく手をふる。', '『夜の海は電話みたい』。何度聴いても、最初の和音で胸がぎゅっとなる。']);
  if (first) {
    Flags.set('namiLiveSeen');
    await say(['終演後。カウンターで水を飲んでいると、となりに誰かが座った。', '「……あのリクエスト、あなたでしょう。マスターが教えてくれた」', '「100円箱だったんだって？ ふふ。そのくらいがちょうどいいの」', '「波の手紙は、届くまでに時間がかかるのよ。6年かかったけど、ちゃんと届いた」'], null, '如月ナミ');
    if (hasRec('rec_nami') && !Flags.has('namiSigned')) {
      const s = await say(['「そのレコード、持ってる？ ……サイン、してもいいかな」'], ['お願いします', 'そのままで'], '如月ナミ');
      if (s === 0) { Flags.set('namiSigned'); audio.arp([72, 76, 79, 84], 0.09); await say(['ジャケットの裏に、細いペンでサインをもらった。', '「波の手紙を、ありがとう。― ナミ」']); }
    }
    await say(['「これからは土曜の夜、ここで歌うことにした。……また来てね」'], null, '如月ナミ');
    Save.write();
  }
}
}
