# コンテンツの追加ガイド

エンジン（`js/core`・`js/systems`）を触らずに、`js/content` にファイルを足すだけで街を広げられるようにしてあります。
このガイドは「何を、どのファイルに、どう書くか」をまとめたものです。

## 構成

```
js/core/      エンジン：描画・入力・当たり判定・マップ移動・会話ウィンドウ・起動
js/systems/   しくみ：時計と天気、セーブ、住人の生活、音楽、ラジオ、ストーリー、ゲーセン、近景シーン
js/content/   中身：マップ、調べたときの反応、人、アイテム、レコード、番組、物語、ミニゲーム、シーン
tests/        Node のテスト（npm test）とブラウザのスモークテスト
tools/        マップの当たり判定エディタ（build_px.html）など
```

- スクリプトはビルドなしの classic script です。全ファイルが 1 つのグローバルスコープを共有するので、**コンテンツファイルは `{ … }` で囲み**、ファイル内の `const` が他のファイルとぶつからないようにします。
- 読み込み順：`index.html` がエンジンを読み、`js/content/manifest.js` の `CONTENT_FILES` を上から順に読み、最後に `Content.finalize()` が単位変換と既定値の補完をします。
- **新しいファイルは `CONTENT_FILES` に 1 行足す**だけで読み込まれます（テストも同じ一覧を使います）。
- リリースのたびに `manifest.js` の `BUILD` と `index.html` の `?v=` をそろえて上げてください（スマホの古いキャッシュ対策。テストで一致を確認しています）。

## 座標と単位

- マップ上の座標は**表示単位**で書きます（ツールの当たり判定エディタに出る値）。`finalize()` が絵のピクセル（×`S`）に直します。
- 店内（interior）は 1752×2336、通り（strip）は 2720×1530 の絵です。`content/kit.js` の `R()`（矩形）、`P()`（点）、`interior()`、`OPEN()`（営業時間）を使うと短く書けます。

## マップを足す

`js/content/maps/<id>.js`

```js
{
Content.map(interior({
  id: 'livehouse', title: 'JAZZ LIVE HOUSE',
  src: 'assets/map_livehouse.jpeg', img: 'assets/map_livehouse_px.png', fgImg: 'assets/fg_livehouse.png',
  hours: OPEN([['19:00', '26:00']], [1]),          // 19時〜翌2時、月曜定休
  closedText: () => ['シャッターが下りている。'],
  walk: [[380, 670, 1300, 1592]],                  // 歩ける範囲（表示単位）
  blocks: [[585, 790, 725, 1370]].map(R),          // 通れない所
  interact: [
    { id: 'stage', icon: '♪', hit: [600, 500, 1100, 800], zone: [700, 800, 1000, 860], spot: [850, 830], face: 1 },
    { id: 'exit', icon: '!', hit: [545, 1600, 1115, 1900], zone: [700, 1500, 960, 1575], spot: [830, 1555], face: 0 },
  ],
  // 出口：この帯に入ると east の (1410, 1000) に出る
  triggers: [{ rect: R([730, 1578, 930, 1592]), to: 'east', spawn: P(1410, 1000), face: 0 }],
}));
}
```

- 外のマップから入口を作るには、外のマップの調べられる物に `door: '<id>'` を付け、アクションで `enterShop('<id>', [...])` を呼びます。到達可能性テストは `door` をたどって全マップに行けるかを確かめます。
- 4 本の通りは左右の端でつながっています（`edges`）。**縦方向や裏通りを足す**ときも、同じ `triggers`／`door` で既存の通りから入口を作れば、セーブ・住人のスケジュール・テストがそのまま動きます。
- 当たり判定はゲーム内の SPACE EDITOR（`?` を長押し）で作って JSON で書き出します。ドット素材と前景アトラスは `tools/build_px.html` で作ります。
- 家具は `objs`（当たり判定・前景・調べる範囲・立ち位置をまとめた物）で書けます。通路幅の基準と書き方は [MAP_DESIGN.md](MAP_DESIGN.md) を見てください。
- 調べる物の `spots: [[x, y, 向き], …]` で立ち位置を複数にできます（タップすると、いちばん近く歩いて行ける所へ行きます）。

## 調べたときの反応（アクション）

`js/content/actions/<場所>.js` に、調べられる物の `id` をキーにして書きます。

```js
Content.actions({
  async stage(it) {
    const c = await say(['小さなステージ。'], ['見る', 'やめる']);
    if (c === 0) await Scene.open('stage');
  },
});
```

使える道具：`say(pages, choices, name)`、`getItem(id)`、`getRecord(id)`、`withPose({ spr }, fn)`、`chooseSong()`、`Crate.dig()`／`Crate.shelf()`、`Arcade.open(id)`、`Scene.open(id)`、`Flags`（`set`/`has`/`get`/`markToday`/`today`）、`Clock`、`Weather`、`Music.pay(yen)`。

## 人

### 決まった場所にいる人

マップの `npcs` に書き、会話を `Content.talk({ id(n) { … } })` で足します（`content/people/talk.js`）。`sky: 'r'|'c'|'d'` で雨・晴れの夜・昼のどれにいるかを選べます。

### 暮らしている人（住人）

`content/people/residents.js`

```js
Content.resident({
  id: 'mina', name: 'ミナ', age: 17, job: '高校2年生', spr: 'mn_d0', walk: 'mn',
  personality: '…', home: '…', work: '…', haunts: ['laundry'], relations: { yankee: '…' }, story: '…',
  schedule: [
    { weather: 'rain', from: '19:00', to: '22:00', map: 'arcade', x: 1120, y: 1192, doing: '雨宿り' },
    { days: 'weekday', from: '16:00', to: '18:30', map: 'bay', x: 1000, y: 935, route: [[1000, 935], [1900, 935]] },
  ],
});
```

- 上から順に最初に当てはまる行が使われます。`days` は `'*'`・`'weekday'`・`'weekend'`・`[0..6]`（0=日）。`to` は `'27:00'` のように 24 時をこえて書けます（前日の続きとして扱います）。
- いる場所は**時計だけから決まる**ので、画面外の人を動かす処理はありません。時間が来ると、いま見ているマップではドアから歩いて入ってきたり、出ていったりします。
- 会話では `n.mem`（`first` 初対面・`today` 今日もう話した・`regular` 3 日以上会った）と `n.slot`（いまの予定）が使えます。
- テストが、全予定の場所が歩ける床か、歩くルートや絵があるかを確かめます。

## アイテム

`content/items.js` の `ITEMS`、`ITEM_ORDER`、`ITEM_ICON`（スプライト名）に足します。

## レコードと音楽

`content/music/catalog.js`

```js
Content.artist({ id: 'nami', name: '如月ナミ', kana: '…', from: '…', story: '…' });
Content.label({ id: 'self', name: '自主制作', city: '―' });
Content.record({ id: 'rec_nami', name: 'WAVE LETTER', artist: 'nami', year: 1981, genre: 'citypop', label: 'self',
  how: 'shop', shop: 'records', price: 300, junk: true, arrives: 1,
  jacket: { bg: ['#c8e0f0', '#5a6a9a'], motif: 'waves' },     // または スプライト名 'rec_sunset'
  desc: '…', story: '…',
  tracks: ['WAVE LETTER', { title: 'P.S.', genre: 'ambient' }, { title: 'LIVE', file: 'audio/nami_live.mp3' }] });
```

- `genre` は `citypop` `soul` `funk` `jazz` `boogie` `disco` `hiphop` `ambient`。曲は**ジャンルと曲名から毎回同じ曲が組み立てられ**ます。`file` を書いた曲は、その音声ファイル（mp3/ogg/m4a）を再生します。
- `how`：`'shop'`（お店の箱。`arrives` はゲーム内の日＝0 が 7/3、`junk` は 100 円箱、`always` は毎週必ずある）、`'found'`／`'gift'`（どこかのアクションで `getRecord('id')` を呼ぶ。テストが呼び出し元の有無を確かめます）。
- ジャケットの絵がない間は、色とモチーフ（`sun` `moon` `palms` `city` `waves` `grid` `disc` `rain` `stars` `road`）で描きます。絵ができたらスプライト名に差し替えるだけです。

## ラジオ

`content/radio/station.js`

```js
Content.program({ id: 'midnight', name: 'ミッドナイト・ウォーク', dj: '夜野ジン', from: '0:00', to: '5:00', chat: ['…'] });
Content.news({ day: 4, text: '今日は七夕。' });                  // dow: [1] なら毎週月曜
Content.radio({ id: 'letter_x', prio: 1.5, when: (min) => …, text: () => '…' });   // 1 回だけ流れる
```

ラジオは 30 分ごとに、優先度の高いものから 1 つ話します（天気予報は 6・12・18・23 時）。リクエストは深夜番組で流れ、`Flags` の `aired:<レコードid>` に時刻が残ります。

## 物語（トピック）

`content/stories/<名前>.js`

```js
Content.topic({ id: 'nami_master', who: 'master',       // 人の id、またはアクション側で Topics.play('master')
  when: () => since('aired:rec_nami') >= 6 * 60,        // 放送の 6 時間後から
  async run(n) { await say(['…'], null, 'マスター'); Flags.set('namiLiveDay', nextDow(6, Clock.day + 1)); } });
```

- 条件がそろったトピックは、その人のいつもの会話の**代わりに 1 回だけ**流れます。
- `since(flag)` は時刻を入れたフラグからの経過分（未設定なら比較がすべて false）。`nextDow(曜日)` で「次の土曜」などが取れます。
- `tests/story.test.mjs` のように、時計を動かして連鎖全体をテストできます。

## ゲーセンのミニゲーム

`content/games/*.js` に `Content.game({ id, name, cost, how, rivals, start, update, draw })`。画面は 180×240、`update` が `false` を返すと終わり、`st.score` が得点。ランキングは自動で保存されます。

## 近景シーン（双眼鏡・お風呂・窓）

`content/scenes/*.js` に `Content.scene({ id, start, update, draw, pan, tap, buttons })`。画面は 240×320。`st.cap` に入れた文が下の帯に出ます。

## テスト

```bash
npm test
```

- マップ：絵・ドアと出現位置・全マップへの到達・境目の往復・調べられる物と会話の存在・スプライト。
- 時計・天気・営業時間・セーブ（旧データの移行と壊れたデータ）・住人の予定と記憶・レコードと曲・在庫・ラジオ・物語の連鎖・ミニゲームとシーン。
- 空間：全入口からの到達、経路の各区間、実際の移動処理での歩き、行き先の変更、人の立ち位置と巡回路、人がいても行けるか、座って立つ、境目、セーブ後の位置、通路幅、すれ違い（`tests/space.test.mjs`, `tests/people.test.mjs`）。
- ブラウザ：`index.html?smoke`（`?smoke=town,records` で一部だけ）で、全マップ × 天気で入る・全部を調べる・タップで歩いて行く・連打・スティック・ドア・天気とドアの同時操作を確かめ、結果が `window.SMOKE` に入ります。localStorage は終わると元に戻します。
