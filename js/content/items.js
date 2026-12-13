// =============================================================
//  Items and record sleeves
// =============================================================
Object.assign(ITEMS, {
  phones: { name: 'いつものヘッドホン', desc: 'これがないと、夜の街は少しだけ広すぎる。' },
  keys: { name: '部屋のカギ', desc: 'キーホルダーは、昔もらったラジオ局のノベルティ。' },
  album: { name: 'サンセットのLP', desc: 'ジャケットに描かれた夕焼けの海。見覚えのない1枚。' },
  vinyl: { name: '新入荷の7インチ', desc: '店主イチオシ。B面のほうがいい曲らしい。' },
  walkman: { name: 'ジャンクのウォークマン', desc: '100円。たたくと、ちゃんと動く。' },
  ticket: { name: 'ライブのチケット', desc: '「湾岸ホール 深夜公演」。会社員の人にもらった。' },
  photo: { name: '夜の街の写真', desc: 'マユが撮ったインスタント写真。ネオンがにじんでいる。' },
  umbrella: { name: 'ビニール傘', desc: 'おじいさんにもらった。雨の日に、ひらいてみよう。' },
  treats: { name: 'ねこのおやつ', desc: 'ダイナーのウェイトレスにもらった。ねこにあげられる。' },
  creamsoda: { name: 'クリームソーダ', desc: 'しゅわしゅわの緑に、まあるいアイス。' },
  shake: { name: 'ミルクシェイク', desc: 'いちごの甘い香り。ストローが重たい。' },
  burger: { name: 'バーガーセット', desc: 'バンズは毎朝焼いているらしい。' },
  icedcoffee: { name: 'アイスコーヒー', desc: 'マスターの水出し。氷がからんと鳴る。' },
  cassette: { name: 'デモテープ', desc: 'リスナーから局に届いた1本。ダビングしてもらった。' },
  pass: { name: 'ゲストパス', desc: 'CITY FM 80.5 の入館証。これで迷子あつかいされない。' },
  mic: { name: 'ノベルティのマイク', desc: '局のノベルティ。手のひらサイズ。' },
  hotcake: { name: 'ホットケーキ', desc: 'マスターの厚焼き。バターがじゅわっととけていく。' },
  napolitan: { name: 'ナポリタン', desc: '喫茶店の鉄板ナポリタン。ケチャップの甘い香り。' },
  cornsoup: { name: 'コーンスープ缶', desc: '最後の1粒が、どうしても出てこない。' },
  radio: { name: 'ポケットラジオ', desc: '売店で買った。CITY FM 80.5 にぴったり合わせてある。' },
  tote: { name: 'トートバッグ', desc: 'コンビニのくじで当たった。夕焼けのイラストつき。' },
  coin: { name: 'ゲームセンターのメダル', desc: '両替機から出てきた1枚。ポケットの中でちゃりんと鳴る。' },
  duck: { name: 'アヒルのぬいぐるみ', desc: 'クレーンゲームの景品。3回目でつかめた。' },
  capsule: { name: 'ガチャのカプセル', desc: '中身は小さなカセットテープのキーホルダー。' },
  coffeemilk: { name: 'コーヒー牛乳', desc: '湯上がりの1本。腰に手をあてて飲むのが作法。' },
  basin: { name: '黄色い洗面器', desc: '番台のおばあちゃんが「持っていき」とくれた。カコーンといい音がする。' },
  lockerkey: { name: 'ロッカーのカギ', desc: '銭湯の古いロッカーキー。「もう使ってないから記念に」とのこと。' },
  ramen: { name: '夜鳴きラーメン', desc: '深夜のしょうゆラーメン。おなかの中で、まだあたたかい。' },
  walkie: { name: 'トランシーバー', desc: '無線の人にもらった。ザザッ……ときどき、知らない誰かの声がする。' },
  startape: { name: 'ケンジのミックステープ', desc: 'ラベルに星のマーク。「夜の散歩用 ― B面がおすすめ」' },
});

ITEM_ORDER.push('phones', 'keys', 'album', 'vinyl', 'walkman', 'ticket', 'photo', 'umbrella', 'treats', 'creamsoda', 'shake', 'burger', 'icedcoffee', 'hotcake', 'napolitan', 'cassette', 'pass', 'mic', 'radio', 'walkie', 'startape', 'cornsoup', 'tote', 'coin', 'duck', 'capsule', 'coffeemilk', 'basin', 'lockerkey', 'ramen');

Object.assign(ITEM_ICON, { hotcake: 'it_hotcake', napolitan: 'it_napolitan', cornsoup: 'it_cornsoup', radio: 'it_radio', tote: 'it_tote', coin: 'it_coin', duck: 'it_duck', capsule: 'it_capsule', coffeemilk: 'it_coffeemilk', basin: 'it_basin', lockerkey: 'it_lockerkey', ramen: 'it_ramen', walkie: 'it_walkie', startape: 'it_startape', phones: 'it_phones', keys: 'it_keys', album: 'it_album', vinyl: 'it_vinyl', walkman: 'it_walkman', ticket: 'it_ticket', photo: 'it_photo', umbrella: 'it_umbrella', treats: 'it_treats', creamsoda: 'it_creamsoda', shake: 'it_shake', burger: 'it_burger', icedcoffee: 'it_icedcoffee', cassette: 'it_cassette', pass: 'it_pass', mic: 'it_mic' });

// ---- record collection: sleeves picked up around town (separate tab of the bag)
Object.assign(RECORDS, {
  rec_sunset: { name: 'SUNSET DRIVE', desc: '夕焼けの海岸線。A面1曲目から、もう窓を開けたくなる。' },
  rec_highway: { name: 'MIDNIGHT HIGHWAY', desc: '湾岸線のオレンジの街灯が、ジャケットいっぱいに流れていく。' },
  rec_pool: { name: 'POOLSIDE', desc: 'プールサイドのデッキチェア。夏の終わりの音がする。' },
  rec_tower2: { name: 'CITY LIGHTS', desc: '夜のタワーと高層ビル。ベースラインがやたらと太い。' },
  rec_coast: { name: 'COASTLINE', desc: '白い灯台と、青すぎる空。帯に「ドライブのおともに」。' },
  rec_tropical: { name: 'TROPICAL NIGHT', desc: 'ヤシの木のシルエット。B面はほとんどインスト。' },
  rec_lady: { name: 'NEON LADY', desc: 'ネオン街に立つ女の人。歌声がガラスみたいに澄んでいる。' },
  rec_rain: { name: 'RAINY CITY', desc: '雨ににじむ信号。今夜みたいな夜のための1枚。' },
  rec_pier: { name: 'PIER 80', desc: '桟橋と、遠くのコンテナ船。サックスがずっと鳴っている。' },
  rec_deck: { name: 'CASSETTE DECK', desc: 'ジャケットがそのままカセットデッキ。……レコードなのに。' },
  rec_game: { name: 'HIGH SCORE NIGHTS', desc: 'ゲームセンターのハイスコア記念。ピコピコ音のシティポップ。' },
  rec_sento: { name: 'YUKEMURI CITY', desc: '番台のおばあちゃんの、若い頃の愛聴盤らしい。' },
  rec_tower: { name: 'ANTENNA LOVE', desc: 'CITY FMの屋上で見つけた、局の古いノベルティ盤。' },
  rec_ramen: { name: 'MIDNIGHT NOODLE', desc: '大将いわく「うちの店のテーマ曲」。湯気の向こうのファンク。' },
  rec_bay: { name: 'BAYSIDE PIER', desc: '双眼鏡でのぞいた、湾岸の夜景そのままのジャケット。' },
});
REC_ORDER.push(...Object.keys(RECORDS));
