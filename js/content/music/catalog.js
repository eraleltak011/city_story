// =============================================================
//  The music in town: artists, labels and records.
//  Add a record with Content.record (see js/core/registry.js for fields).
//  A track without `file` plays a song rolled from its genre and title;
//  give `file: 'audio/xxx.mp3'` to play a real recording instead.
//  how: 'shop'  in a shop's bins (shop: map id, price, arrives: game day, junk: the 100円 box)
//       'found' / 'gift'  handed out by an action (getRecord) somewhere in town
// =============================================================
{
const A = (id, name, kana, from, story) => Content.artist({ id, name, kana, from, story });
A('sugiura', '杉浦ユウ', 'すぎうら ゆう', '湾岸の団地育ち', '昼は楽器店の店員、夜は曲を書いていた。海沿いの国道を歌った曲ばかり。');
A('marine', 'MARINE BLUE', 'マリン・ブルー', '港町のバンド', 'ホテルのラウンジで演奏していた5人組。ベースの音がやたら太い。');
A('yakan', '夜間飛行', 'やかんひこう', 'スタジオミュージシャンの集まり', '深夜のスタジオで、仕事の後にだけ集まって録った。');
A('komatsu', '小松エリ', 'こまつ えり', 'ゴスペル隊出身', 'ハスキーな声で、雨の歌を歌わせたら右に出る人はいない。');
A('pier', 'THE PIER BROTHERS', 'ピア・ブラザーズ', '倉庫街', '本物の兄弟ではない。全員、元港湾作業員。');
A('corsair', 'DISCO CORSAIR', 'ディスコ・コルセア', 'ベイエリアのクラブ', 'ミラーボールの下でしか演奏しない、という噂。');
A('kai', 'DJ KAI ＆ 湾岸クルー', 'ディージェイ・カイ', '高架下', 'ラジカセ2台とサンプラー1台で、この街の音を切り貼りする。');
A('hatano', '波多野ケイ', 'はたの けい', '海辺のアトリエ', '波の音と、深夜の高速道路の音を録りつづける環境音楽家。');
A('nami', '如月ナミ', 'きさらぎ なみ', '不明', '1981年に自主制作の1枚だけを残して、消えたシンガー。');
A('shimazaki', '島崎ゆき', 'しまざき ゆき', '東通り', '若い頃、銭湯の2階のホールで歌っていた。');
A('yatai', '屋台ブラザーズ', 'やたいブラザーズ', '東通り', '大将の昔のバンド仲間。湯気の向こうのファンク。');
A('picopico', 'ピコピコ倶楽部', 'ピコピコくらぶ', 'ゲームセンター', 'ゲーム基板の音源チップで演奏する。');
A('cityfm', 'CITY FM ハウスバンド', 'シティエフエム', 'CITY FM 80.5', 'ジングルを録るために集められた局のバンド。');

const L = (id, name, city) => Content.label({ id, name, city });
L('harbor', 'HARBOR LIGHTS RECORDS', 'この街');
L('piers', 'PIER SOUNDS', '倉庫街');
L('owl', 'NIGHT OWL DISC', '東京');
L('bayside', 'BAYSIDE', 'この街');
L('self', '自主制作', '―');
L('fm', 'CITY FM ノベルティ', 'CITY FM 80.5');
L('coinop', 'COIN-OP MUSIC', 'ゲームセンター');

const R = (o) => Content.record({ how: 'shop', shop: 'records', ...o, tracks: o.tracks.map((t) => (typeof t === 'string' ? { title: t } : t)) });

// ---- sleeves from the asset packs
R({ id: 'rec_sunset', name: 'SUNSET DRIVE', artist: 'sugiura', year: 1984, genre: 'citypop', label: 'harbor', price: 2800, always: true, jacket: 'rec_sunset',
  desc: '夕焼けの海岸線。A面1曲目から、もう窓を開けたくなる。', tracks: ['SUNSET DRIVE', '国道134', 'WINDOW SEAT'] });
R({ id: 'rec_highway', name: 'MIDNIGHT HIGHWAY', artist: 'yakan', year: 1985, genre: 'boogie', label: 'owl', price: 2400, jacket: 'rec_highway',
  desc: '湾岸線のオレンジの街灯が、ジャケットいっぱいに流れていく。', tracks: ['MIDNIGHT HIGHWAY', 'ORANGE LAMPS', 'EXIT 7'] });
R({ id: 'rec_pool', name: 'POOLSIDE', artist: 'marine', year: 1983, genre: 'citypop', label: 'harbor', price: 2200, jacket: 'rec_pool',
  desc: 'プールサイドのデッキチェア。夏の終わりの音がする。', tracks: ['POOLSIDE', 'LAST SUMMER', 'DECKCHAIR'] });
R({ id: 'rec_tower2', name: 'CITY LIGHTS', artist: 'pier', year: 1982, genre: 'funk', label: 'piers', price: 2600, jacket: 'rec_tower2',
  desc: '夜のタワーと高層ビル。ベースラインがやたらと太い。', tracks: ['CITY LIGHTS', 'HIGH RISE', 'ELEVATOR FUNK'] });
R({ id: 'rec_coast', name: 'COASTLINE', artist: 'sugiura', year: 1982, genre: 'citypop', label: 'harbor', price: 1800, jacket: 'rec_coast',
  desc: '白い灯台と、青すぎる空。帯に「ドライブのおともに」。', tracks: ['COASTLINE', '白い灯台', 'BLUE BLUE'] });
R({ id: 'rec_tropical', name: 'TROPICAL NIGHT', artist: 'marine', year: 1986, genre: 'boogie', label: 'bayside', price: 2000, jacket: 'rec_tropical',
  desc: 'ヤシの木のシルエット。B面はほとんどインスト。', tracks: ['TROPICAL NIGHT', 'PALM SHADOW', 'B-SIDE PARADISE'] });
R({ id: 'rec_lady', name: 'NEON LADY', artist: 'komatsu', year: 1986, genre: 'soul', label: 'owl', price: 2600, jacket: 'rec_lady',
  desc: 'ネオン街に立つ女の人。歌声がガラスみたいに澄んでいる。', tracks: ['NEON LADY', 'GLASS HEART', '午前2時のバス'] });
R({ id: 'rec_rain', name: 'RAINY CITY', artist: 'komatsu', year: 1984, genre: 'soul', label: 'owl', price: 2200, always: true, jacket: 'rec_rain',
  desc: '雨ににじむ信号。今夜みたいな夜のための1枚。', tracks: ['RAINY CITY', '傘はいらない', 'SIGNAL'] });
R({ id: 'rec_pier', name: 'PIER 80', artist: 'yakan', year: 1980, genre: 'jazz', label: 'piers', price: 3200, jacket: 'rec_pier',
  desc: '桟橋と、遠くのコンテナ船。サックスがずっと鳴っている。', tracks: ['PIER 80', 'CONTAINER BLUES', 'FOGHORN'] });
R({ id: 'rec_deck', name: 'CASSETTE DECK', artist: 'kai', year: 1987, genre: 'hiphop', label: 'bayside', price: 1500, jacket: 'rec_deck',
  desc: 'ジャケットがそのままカセットデッキ。……レコードなのに。', tracks: ['CASSETTE DECK', 'PAUSE BUTTON', 'DUB TAPE'] });
R({ id: 'rec_game', how: 'found', name: 'HIGH SCORE NIGHTS', artist: 'picopico', year: 1986, genre: 'boogie', label: 'coinop', jacket: 'rec_game',
  desc: 'ゲームセンターのハイスコア記念。ピコピコ音のシティポップ。', tracks: ['HIGH SCORE NIGHTS', 'CONTINUE?', 'NAME ENTRY'] });
R({ id: 'rec_sento', how: 'gift', name: 'YUKEMURI CITY', artist: 'shimazaki', year: 1976, genre: 'soul', label: 'owl', jacket: 'rec_sento',
  desc: '番台のおばあちゃんの、若い頃の愛聴盤らしい。', tracks: ['YUKEMURI CITY', '番台ブルース', '湯あがり'] });
R({ id: 'rec_tower', how: 'found', name: 'ANTENNA LOVE', artist: 'cityfm', year: 1985, genre: 'citypop', label: 'fm', jacket: 'rec_tower',
  desc: 'CITY FMの屋上で見つけた、局の古いノベルティ盤。', tracks: ['ANTENNA LOVE', '80.5 JINGLE', 'SIGN OFF'] });
R({ id: 'rec_ramen', how: 'gift', name: 'MIDNIGHT NOODLE', artist: 'yatai', year: 1979, genre: 'funk', label: 'self', jacket: 'rec_ramen',
  desc: '大将いわく「うちの店のテーマ曲」。湯気の向こうのファンク。', tracks: ['MIDNIGHT NOODLE', 'カタメ・コイメ', 'のれん'] });
R({ id: 'rec_bay', how: 'found', name: 'BAYSIDE PIER', artist: 'hatano', year: 1985, genre: 'ambient', label: 'bayside', jacket: 'rec_bay',
  desc: '双眼鏡でのぞいた、湾岸の夜景そのままのジャケット。', tracks: ['BAYSIDE PIER', '吊り橋', '汽笛'] });

// ---- records with painted sleeves (no art yet: see docs/ASSET_REQUESTS.md)
R({ id: 'rec_mirror', name: 'MIRROR BALL CRUISE', artist: 'corsair', year: 1979, genre: 'disco', label: 'bayside', price: 2400,
  jacket: { bg: ['#ff5fa2', '#2a0a3a'], motif: 'disc', ink: '#fff2a8' },
  desc: 'ミラーボール柄のジャケット。12インチで、どの曲も8分ある。', tracks: ['MIRROR BALL CRUISE', 'DANCE UNTIL DAWN', 'CORSAIR THEME'] });
R({ id: 'rec_starlight', name: 'STARLIGHT EXPRESS', artist: 'corsair', year: 1981, genre: 'disco', label: 'bayside', price: 2000,
  jacket: { bg: ['#1a1060', '#ff7a3a'], motif: 'stars' },
  desc: '流れ星と、湾岸を走る夜行列車。サビでストリングスが駆けあがる。', tracks: ['STARLIGHT EXPRESS', 'NIGHT TRAIN', 'CABOOSE'] });
R({ id: 'rec_warehouse', name: 'WAREHOUSE PARTY', artist: 'pier', year: 1984, genre: 'funk', label: 'piers', price: 2200,
  jacket: { bg: ['#3a3020', '#0a0a10'], motif: 'grid', ink: '#ffcf4a' },
  desc: '倉庫街の真夜中のパーティー。手拍子まで全部、本物の観客。', tracks: ['WAREHOUSE PARTY', 'FORKLIFT', 'SHIFT CHANGE'] });
R({ id: 'rec_lounge', name: 'HOTEL LOUNGE', artist: 'marine', year: 1981, genre: 'jazz', label: 'harbor', price: 1800,
  jacket: { bg: ['#2a1a10', '#7a4a26'], motif: 'moon', ink: '#f4ead8' },
  desc: 'ホテルの最上階のラウンジで、閉店後に録ったライブ盤。グラスの音入り。', tracks: ['LAST ORDER', 'ROOM 1204', 'LOBBY AT 3AM'] });
R({ id: 'rec_bluehour', name: 'BLUE HOUR', artist: 'komatsu', year: 1987, genre: 'soul', label: 'owl', price: 2800, arrives: 4,
  jacket: { bg: ['#2a4ab0', '#0a1030'], motif: 'city', ink: '#9fe8ff' },
  desc: '日が沈んだあとの、街が青くなる15分。出たばかりの新譜。', tracks: ['BLUE HOUR', 'TWILIGHT TAXI', 'まだ帰らない'] });
R({ id: 'rec_overpass', name: 'UNDER THE OVERPASS', artist: 'kai', year: 1987, genre: 'hiphop', label: 'bayside', price: 1600, arrives: 6,
  jacket: { bg: ['#4a4a52', '#16161c'], motif: 'road', ink: '#ff9a3a' },
  desc: '高架下で録った、この街初のヒップホップ盤。ラジカセの音がそのまま入っている。', tracks: ['UNDER THE OVERPASS', '湾岸クルー参上', 'RADIO EDIT'] });
R({ id: 'rec_seaglass', name: 'SEA GLASS', artist: 'hatano', year: 1983, genre: 'ambient', label: 'self', price: 1400,
  jacket: { bg: ['#9fe8d8', '#2a6a7a'], motif: 'waves', ink: '#ffffff' },
  desc: '波打ちぎわで拾ったガラスのかけら。ほとんど波の音だけのレコード。', tracks: ['SEA GLASS', '引き潮', 'LOW TIDE MORNING'] });
R({ id: 'rec_rainroom', name: '雨の部屋', artist: 'hatano', year: 1986, genre: 'ambient', label: 'self', price: 1400, arrives: 9,
  jacket: { bg: ['#3a4a6a', '#101828'], motif: 'rain', ink: '#c8d8ff' },
  desc: 'アトリエの窓に当たる雨を、ひと晩じゅう録った。眠れない夜に。', tracks: ['雨の部屋', '午前4時', '窓ガラス'] });
R({ id: 'rec_kokudo', name: '国道ラブソング', artist: 'sugiura', year: 1986, genre: 'citypop', label: 'harbor', price: 2400, arrives: 2,
  jacket: { bg: ['#ffb070', '#6a2a7a'], motif: 'sun' },
  desc: '杉浦ユウの最新作。帯の「夏が来るたびに」という文字が、ちょっとはずかしい。', tracks: ['国道ラブソング', 'SURF RADIO', '夏が来るたびに'] });
R({ id: 'rec_jetlag', name: 'JET LAG', artist: 'yakan', year: 1983, genre: 'jazz', label: 'owl', price: 2600,
  jacket: { bg: ['#101830', '#3a2a6a'], motif: 'stars', ink: '#ffe9a8' },
  desc: '夜間飛行のファースト。空港の滑走路の灯りが、ずっと続いていく。', tracks: ['JET LAG', 'RUNWAY 34', 'TRANSIT'] });
R({ id: 'rec_palmboogie', name: 'PALM BOOGIE', artist: 'marine', year: 1985, genre: 'boogie', label: 'bayside', price: 2000,
  jacket: { bg: ['#ff7aa8', '#3a1a5a'], motif: 'palms', ink: '#1a0a2a' },
  desc: 'ヤシの木とシンセベース。MARINE BLUE がいちばん踊れた頃。', tracks: ['PALM BOOGIE', 'SYNTH BASS LOVE', 'SHAKE SHAKE'] });
R({ id: 'rec_gospel', name: 'SUNDAY MORNING', artist: 'komatsu', year: 1980, genre: 'soul', label: 'owl', price: 500, junk: true,
  jacket: { bg: ['#f4ead8', '#c89a5a'], motif: 'sun', ink: '#7a4a26' },
  desc: 'ジャケットの角がすり切れている。中身は、日曜の朝みたいにやさしい。', tracks: ['SUNDAY MORNING', 'HALLELUJAH BUS', 'AMEN, AMEN'] });

// ---- the one nobody knows (see js/content/stories/nami.js)
R({ id: 'rec_nami', name: 'WAVE LETTER', artist: 'nami', year: 1981, genre: 'citypop', label: 'self', price: 300, junk: true, arrives: 1,
  jacket: { bg: ['#c8e0f0', '#5a6a9a'], motif: 'waves', ink: '#1a2a5a' },
  desc: '100円箱の底にあった自主制作盤。手書きのラベルに「波の手紙」。',
  story: '1981年、500枚だけ作られた。如月ナミはこの1枚を出したあと、どこかへ行ってしまったらしい。',
  tracks: [{ title: 'WAVE LETTER', genre: 'ambient' }, '夜の海は電話みたい', { title: 'P.S.', genre: 'ambient' }] });
}
