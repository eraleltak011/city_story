// =============================================================
//  CITY FM 80.5: shows, town news, listeners' letters.
//  Content.program  a show by time of day (chat: what the DJ says at the half hour)
//  Content.news     a dated notice ({ day } a game day, { dow } weekdays)
//  Content.radio    a moment: when(min) says when it can air, once by default
//  Days: 0 = Fri 3 July 1987. July 7 (Tanabata) is day 4; July 25 is day 22.
// =============================================================
{
Content.program({ id: 'morning', name: 'モーニング・ハーバー', dj: '朝倉ミドリ', from: '5:00', to: '10:00',
  chat: ['おはようございます、モーニング・ハーバー。港の朝はもう動きだしています。', '通勤、通学のみなさん、いってらっしゃい。', 'コーヒーのおかわりは、お済みですか？'] });
Content.program({ id: 'noon', name: 'ランチタイム・ラウンジ', dj: '高梨ショウ', from: '10:00', to: '16:00',
  chat: ['お昼のラウンジへようこそ。午後もゆるくいきましょう。', '窓際の席で聴いているあなたに、次の曲を。', 'お昼ごはん、なに食べました？ ぼくはナポリタンでした。'] });
Content.program({ id: 'sunset', name: 'サンセット・ドライブ', dj: '春日マリ', from: '16:00', to: '20:00',
  chat: ['夕方の湾岸線、混んでますか？ 窓を少し開けてどうぞ。', 'サンセット・ドライブ。空の色が一日でいちばんきれいな時間です。', '帰り道のあなたへ。今日もおつかれさま。'] });
Content.program({ id: 'citylights', name: 'シティ・ライツ', dj: '夜野ジン', from: '20:00', to: '24:00',
  chat: ['街の灯りがそろいました。シティ・ライツ、夜野ジンです。', 'ネオンの下を歩くあなたに。', '夜はまだ、はじまったばかり。'] });
Content.program({ id: 'midnight', name: 'ミッドナイト・ウォーク', dj: '夜野ジン', from: '0:00', to: '5:00',
  chat: ['ミッドナイト・ウォーク。眠れない人も、眠りたくない人も。', 'リクエストはがき、ぜんぶ読んでます。……ほんとですよ。', '湾の向こうで、船の灯りがゆれています。'] });

// ---- town news
const N = (o) => Content.news(o);
N({ dow: [1], text: '東通りの銭湯「ゆ」は、月曜定休。アーケードのそばの湯は開いていますよ。' });
N({ dow: [2], text: '夜鳴きラーメンの大将から。火曜は仕込みと掃除の日だそうです。' });
N({ dow: [3], text: 'RECORDS さんは水曜定休。店員のケンくんは、たぶん喫茶店にいます。' });
N({ day: 3, text: '商店街に、七夕の笹飾りが出はじめました。短冊は喫茶店とコインランドリーに置いてあるそうです。' });
N({ day: 4, text: '今日は七夕。夜は雲が切れるといいんですが。願いごと、書きました？' });
N({ day: 20, text: '今度の土曜は、湾岸花火大会。場所取りは、防波堤の階段がおすすめです。' });
N({ day: 22, text: '今夜は湾岸花火大会。屋上からも、よく見えるはずですよ。' });

// ---- listeners' letters: each airs once, when its moment comes
const at = (min) => ({ day: Math.floor(min / 1440), h: Math.floor((min % 1440) / 60) });
Content.radio({ id: 'letter_laundry', prio: 1.5,
  when: (min) => { const t = at(min); return t.day >= 1 && t.h >= 21 && People.known('mina'); },
  text: () => 'おたより。ラジオネーム「洗濯機こわれた」さん。「毎晩コインランドリーで宿題しながら聴いています。いつか読まれたいです」……読みましたよ！ 宿題、がんばって。' });
Content.radio({ id: 'letter_walkman', prio: 1.5,
  when: (min) => { const t = at(min); return t.day >= 2 && (t.h >= 22 || t.h < 1) && Clock.dowOf(t.day) >= 1 && Clock.dowOf(t.day) <= 5; },
  text: () => 'ラジオネーム「ウォークマン38歳」さん。「終電を逃した夜は、海を見ながらこの番組を聴いています」……海、きれいでしょう。でも、風邪ひかないでくださいね。' });
Content.radio({ id: 'letter_sailor', prio: 1.5,
  when: (min) => { const t = at(min); return t.day >= 3 && t.h >= 5 && t.h < 9; },
  text: () => 'ラジオネーム「元・二等航海士」さん。「この湾の汽笛は、世界でいちばん低い音がします」……今朝も鳴っていますね。' });
Content.radio({ id: 'letter_cat', prio: 1.5,
  when: (min) => { const t = at(min); return t.day >= 2 && t.h >= 12 && t.h < 16; },
  text: () => 'ラジオネーム「三毛猫の飼い主ではない」さん。「近所の三毛猫が、レコード屋の前でいつも寝ています。たぶんシティポップが好き」……わかります。' });
Content.radio({ id: 'letter_rain', prio: 1.2,
  when: (min) => { const t = at(min); return t.day >= 1 && Weather.at(t.day, Clock.phaseAt(min % 1440)) === 'rain' && t.h >= 19; },
  text: () => '雨の夜のリクエストが続いています。「雨の日のシティポップを！」……了解です。今夜はそういう夜にしましょう。' });
}
