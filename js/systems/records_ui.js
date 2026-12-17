// =============================================================
//  Record screens
//  Crate.dig(shop)  flip through a shop's bins: preview, buy
//  Crate.shelf(opt) your records and the encyclopedia: play, favourite,
//                   put tracks on the mixtape (at the home DJ desk)
//  One DOM panel, phone portrait first: big sleeve, swipe or ◀ ▶ to flip.
// =============================================================
const Crate = {
  el: null, mode: 'dig', shop: 'records', bin: 'all', list: [], i: 0, tape: false,
  before: null,       // what was playing before a preview, to go back to
  resolve: null,

  init() {
    const el = (this.el = document.createElement('div'));
    el.id = 'crate'; el.className = 'ui'; el.hidden = true;
    el.innerHTML = `
      <header><b class="where"></b><span class="yen"></span></header>
      <nav class="bins"></nav>
      <div class="stage">
        <button class="flip prev" aria-label="前の盤">◀</button>
        <div class="stack"><div class="jk b2"></div><div class="jk b1"></div><i class="disc"></i><div class="jk sleeve" role="button" aria-label="ジャケットを大きく見る"></div><i class="tag"></i></div>
        <button class="flip next" aria-label="次の盤">▶</button>
        <span class="count"></span>
      </div>
      <div class="meta"><h3 class="title"></h3><p class="by"></p><p class="desc"></p><ol class="tracks"></ol></div>
      <div class="acts"></div>
      <p class="tapeline"></p>
      <button class="close">とじる</button>
      <div class="zoom" hidden><div class="jk big"></div><p class="zt"></p><p class="zh">タップでもどる ・ 左右にスワイプで次の盤</p></div>`;
    document.getElementById('frame').appendChild(el);
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.querySelector('.close').addEventListener('click', (e) => { e.stopPropagation(); this.close(); });
    el.querySelector('.prev').addEventListener('click', (e) => { e.stopPropagation(); this.flip(-1); });
    el.querySelector('.next').addEventListener('click', (e) => { e.stopPropagation(); this.flip(1); });
    // swipe the sleeve to flip, tap it to look at it big
    const swipe = (node, tap) => {
      let sx = null, sy = 0;
      node.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
      node.addEventListener('pointerup', (e) => {
        if (sx == null) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        sx = null;
        if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) this.flip(dx < 0 ? 1 : -1);
        else if (Math.abs(dx) < 10 && Math.abs(dy) < 10) tap();
      });
      node.addEventListener('pointercancel', () => { sx = null; });
    };
    swipe(el.querySelector('.stack'), () => this.zoom(true));
    swipe(el.querySelector('.zoom'), () => this.zoom(false));
  },

  key(c, e) {
    if (c === 'ArrowLeft' || c === 'KeyA') { this.flip(-1); e.preventDefault(); }
    if (c === 'ArrowRight' || c === 'KeyD') { this.flip(1); e.preventDefault(); }
    const zoomed = !this.el.querySelector('.zoom').hidden;
    if (c === 'Space' || c === 'KeyZ') { this.zoom(!zoomed); e.preventDefault(); return true; }
    if ((c === 'Escape' || c === 'KeyX') && zoomed) { this.zoom(false); e.preventDefault(); return true; }
    return false;
  },
  /** The sleeve on its own, as large as the screen allows. */
  zoom(on) {
    const z = this.el.querySelector('.zoom'), id = this.list[this.i];
    if (on && !id) return;
    z.hidden = !on;
    if (on) { this.paintZoom(); audio.click(); }
  },
  paintZoom() {
    const z = this.el.querySelector('.zoom'), id = this.list[this.i];
    if (z.hidden || !id) return;
    const known = this.known(id), r = RECORDS[id];
    showSleeve(z.querySelector('.big'), id, { dark: !known });
    z.querySelector('.zt').textContent = known ? `${r.name} ― ${ARTISTS[r.artist].name}（${r.year}）` : '？？？';
  },
  /** Dig through a shop's bins. Resolves when the panel is closed. */
  dig(shop = 'records') { return this.open({ mode: 'dig', shop, bin: 'all', tape: false, pickLabel: null }); },
  /** Your shelf. opt.tape: you can put tracks on the mixtape here. */
  shelf(opt = {}) { return this.open({ mode: 'shelf', bin: recs.size ? 'mine' : 'all', tape: !!opt.tape, pickLabel: null }); },
  /** Choose one of your tracks (a radio request). Resolves { rec, t } or null. */
  async pick(label) {
    this.picked = null;
    await this.open({ mode: 'shelf', bin: 'mine', tape: false, pickLabel: label });
    const p = this.picked; this.picked = null; this.pickLabel = null;
    return p;
  },

  open(o) {
    if (!this.el) this.init();
    Object.assign(this, o, { i: 0 });
    this.before = null;
    Music.sync();
    G.mode = 'overlay'; G.overlay = this; G.path = null; G.marker = null; endJoy();
    this.el.hidden = false;
    this.el.classList.toggle('shelf', this.mode === 'shelf');
    this.paintBins();
    this.load();
    audio.select();
    return new Promise((res) => { this.resolve = res; });
  },
  close() {
    if (this.el.hidden) return;
    this.el.hidden = true;
    this.el.querySelector('.zoom').hidden = true;
    // a preview that you didn't buy stops; the radio comes back
    if (this.before) { const b = this.before; this.before = null; if (b.playing) audio.setQueue(b.queue, b.idx, b.name); else audio.stop(); }
    if (G.mode === 'overlay') G.mode = 'play';
    G.overlay = null;
    audio.cancel();
    Save.soon();
    const r = this.resolve; this.resolve = null;
    if (r) r();
  },

  // ---------------------------------------------------------- bins
  bins() {
    if (this.mode === 'dig') {
      const stock = shopStock(this.shop);
      const b = [['all', '全部'], ['new', '新入荷']];
      for (const g of GENRE_ORDER) if (stock.some((id) => !RECORDS[id].junk && RECORDS[id].genre === g)) b.push([g, genreName(g)]);
      b.push(['junk', '100円箱']);
      return b;
    }
    const b = [['mine', '持っている'], ['fav', '★'], ['all', '図鑑']];
    for (const g of GENRE_ORDER) b.push([g, genreName(g)]);
    return b;
  },
  filter() {
    const bin = this.bin;
    if (this.mode === 'dig') {
      const stock = shopStock(this.shop);
      if (bin === 'junk') return stock.filter((id) => RECORDS[id].junk);
      const main = stock.filter((id) => !RECORDS[id].junk);
      if (bin === 'new') return main.filter((id) => isNewArrival(id));
      if (bin === 'all') return main;
      return main.filter((id) => RECORDS[id].genre === bin);
    }
    if (bin === 'mine') return REC_ORDER.filter(hasRec);
    if (bin === 'fav') return REC_ORDER.filter((id) => hasRec(id) && Music.fav.has(id));
    if (bin === 'all') return REC_ORDER.slice();
    return REC_ORDER.filter((id) => RECORDS[id].genre === bin);
  },
  paintBins() {
    const nav = this.el.querySelector('.bins');
    nav.innerHTML = '';
    for (const [id, label] of this.bins()) {
      const b = document.createElement('button');
      b.textContent = label;
      b.classList.toggle('on', id === this.bin);
      if (id === 'new' && !shopStock(this.shop).some((r) => isNewArrival(r))) b.classList.add('dim');
      b.addEventListener('click', (e) => { e.stopPropagation(); audio.click(); this.bin = id; this.i = 0; this.paintBins(); this.load(); });
      nav.appendChild(b);
    }
    this.el.querySelector('.where').textContent = this.mode === 'dig' ? `${MAPS[this.shop] ? mapTitle(MAPS[this.shop]).split(' ―')[0] : 'RECORDS'} ― ディグ` : this.pickLabel ? `${this.pickLabel}：曲の 📮 を押す` : this.tape ? 'レコード棚 ― テープをつくる' : 'レコード棚';
  },
  load() { this.list = this.filter(); this.i = Math.min(this.i, Math.max(0, this.list.length - 1)); this.paint(); },
  flip(d) {
    if (this.list.length < 2) return;
    this.i = (this.i + d + this.list.length) % this.list.length;
    audio.click();
    const s = this.el.querySelector('.sleeve');
    s.classList.remove('in-l', 'in-r'); void s.offsetWidth; s.classList.add(d > 0 ? 'in-r' : 'in-l');
    this.paint();
  },

  // ---------------------------------------------------------- one record
  known(id) { return this.mode === 'dig' || hasRec(id); },
  paint() {
    const el = this.el, id = this.list[this.i], r = id && RECORDS[id];
    el.querySelector('.yen').textContent = `¥${Music.yen.toLocaleString()}`;
    el.querySelector('.count').textContent = this.list.length ? `${this.i + 1} / ${this.list.length}` : '';
    const sleeve = el.querySelector('.sleeve');
    const tag = el.querySelector('.tag');
    // the sleeves behind, for a bit of depth (small copies are enough there)
    for (const [cls, k] of [['.b1', 1], ['.b2', 2]]) {
      const c = el.querySelector(cls), nid = this.list[(this.i + k) % Math.max(1, this.list.length)];
      c.style.visibility = this.list.length > k ? 'visible' : 'hidden';
      if (nid && this.list.length > k) showSleeve(c, nid, { small: true, dark: !this.known(nid) });
    }
    // fetch the neighbours now, so flipping never waits for a picture
    const n = this.list.length;
    if (n) HiRes.warm('rec', [1, -1, 2].map((d) => jacketSprite(this.list[(this.i + d + n) % n])).filter(Boolean));
    const acts = el.querySelector('.acts');
    acts.innerHTML = '';
    const tl = el.querySelector('.tracks');
    tl.innerHTML = '';
    if (!r) {
      showSleeve(sleeve, null);
      el.querySelector('.disc').className = 'disc';
      el.querySelector('.title').textContent = this.mode === 'dig' ? 'この箱は空っぽ' : 'まだ1枚もない';
      el.querySelector('.by').textContent = '';
      el.querySelector('.desc').textContent = this.mode === 'dig' ? '別の仕切りを見てみよう。新入荷は、日によって入ってくる。' : '街のレコード屋で掘ってみよう。';
      tag.textContent = '';
      this.paintTape();
      return;
    }
    const known = this.known(id), a = ARTISTS[r.artist], lb = LABELS[r.label];
    showSleeve(sleeve, id, { dark: !known });
    // the record slides out of its sleeve while it plays
    const spinning = audio.playing && audio.current && audio.current.rec === id;
    el.querySelector('.disc').className = `disc${known ? ' out' : ''}${spinning ? ' spin' : ''}`;
    this.paintZoom();
    tag.textContent = hasRec(id) ? (this.mode === 'dig' ? '持ってる' : Music.fav.has(id) ? '★' : '') : this.mode === 'dig' && isNewArrival(id) ? 'NEW' : '';
    tag.className = `tag${tag.textContent ? ' on' : ''}`;
    el.querySelector('.title').textContent = known ? r.name : '？？？';
    el.querySelector('.by').textContent = known ? `${a.name} ・ ${r.year} ・ ${genreName(r.genre)} ・ ${lb.name}` : `${genreName(r.genre)} ・ まだ出会っていない盤`;
    const note = hasRec(id) && r.note ? r.note() : '';
    el.querySelector('.desc').textContent = known ? (hasRec(id) && r.story ? `${r.desc}　${r.story}${note ? `　${note}` : ''}` : r.desc) : r.how === 'shop' ? 'どこかのお店の箱に入っているかも。' : '街のどこかで、出会えるかもしれない。';
    if (known) {
      r.tracks.forEach((t, ti) => {
        const li = document.createElement('li');
        const playingIt = audio.playing && audio.current && audio.current.rec === id && audio.current.track === ti;
        li.innerHTML = `<span>${playingIt ? '♪ ' : ''}${t.title}</span>`;
        li.classList.toggle('now', playingIt);
        if (hasRec(id) || ti === 0) li.addEventListener('click', (e) => { e.stopPropagation(); this.play(id, ti); });
        else li.classList.add('locked');
        if (this.pickLabel && hasRec(id)) {
          const b = document.createElement('button');
          b.textContent = '📮'; b.title = this.pickLabel; b.className = 'pick';
          b.addEventListener('click', (e) => { e.stopPropagation(); this.picked = { rec: id, t: ti }; audio.select(); this.close(); });
          li.appendChild(b);
        }
        if (this.tape && hasRec(id)) {
          const onTape = Music.mix.some((m) => m.rec === id && m.t === ti);
          const b = document.createElement('button');
          b.textContent = onTape ? '−' : '＋';
          b.title = onTape ? 'テープから外す' : 'テープに入れる';
          b.addEventListener('click', (e) => { e.stopPropagation(); this.tapeToggle(id, ti); });
          li.appendChild(b);
        }
        tl.appendChild(li);
      });
    }
    const btn = (label, fn, cls = '') => { const b = document.createElement('button'); b.textContent = label; b.className = cls; b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); acts.appendChild(b); return b; };
    if (this.mode === 'dig') {
      btn('♪ 試聴', () => this.play(id, 0, true));
      if (hasRec(id)) btn('持っている', () => {}, 'off');
      else {
        const b = btn(`買う ¥${r.price.toLocaleString()}`, () => this.buy(id), 'buy');
        if (Music.yen < r.price) b.classList.add('poor');
      }
    } else if (hasRec(id)) {
      btn('▶ かける', () => this.play(id, 0));
      btn(Music.fav.has(id) ? '★ お気に入り' : '☆ お気に入り', () => { Music.toggleFav(id); audio.click(); this.paint(); }, Music.fav.has(id) ? 'on' : '');
    }
    this.paintTape();
  },
  paintTape() {
    const p = this.el.querySelector('.tapeline');
    p.innerHTML = '';
    if (!this.tape) return;
    p.append(`カセット：${Music.mix.length} / ${Music.MIX_MAX} 曲`);
    if (Music.mix.length) {
      const pl = document.createElement('button'); pl.textContent = '▶ テープ';
      pl.addEventListener('click', (e) => { e.stopPropagation(); playMixtape(); this.paint(); });
      const cl = document.createElement('button'); cl.textContent = '消す';
      cl.addEventListener('click', (e) => { e.stopPropagation(); Music.mix = []; Save.soon(); audio.cancel(); this.paint(); });
      p.append(pl, cl);
    }
  },
  tapeToggle(id, ti) {
    const k = Music.mix.findIndex((m) => m.rec === id && m.t === ti);
    if (k >= 0) { Music.mix.splice(k, 1); audio.cancel(); }
    else if (Music.mix.length >= Music.MIX_MAX) { toast('テープがいっぱい'); return; }
    else { Music.mix.push({ rec: id, t: ti }); audio.blip(1.2); }
    Save.soon();
    this.paint();
  },
  play(id, ti, preview = false) {
    if (preview && !this.before) this.before = { queue: audio.queue, idx: audio.idx, name: audio.queueName, playing: audio.playing };
    if (!preview) this.before = null;
    audio.setQueue(recSongs(id), ti, RECORDS[id].name);
    if (hasRec(id)) Music.heardIt(id);
    toast(`♪ ${preview ? '試聴中' : 'NOW PLAYING'}\n${RECORDS[id].tracks[ti].title}`, 1600);
    Bus.emit('listen', { rec: id, track: ti, preview });
    this.paint();
  },
  buy(id) {
    const r = RECORDS[id];
    if (!Music.pay(r.price)) { audio.cancel(); toast('お金が足りない……\n（毎日、少しずつおこづかいが入る）', 2200); return; }
    recs.add(id);
    updateBagBtn();
    audio.arp([67, 71, 74, 79, 83], 0.08);
    sparkleBurst(G.hero.x, G.hero.y - 30 * G.map.hs);
    toast(`「${r.name}」を買った！\n${ARTISTS[r.artist].name}`, 2000);
    // keep playing it if you were previewing it
    if (audio.current && audio.current.rec === id) { this.before = null; Music.heardIt(id); }
    Bus.emit('buyRecord', id);
    Save.soon();
    this.paint();
  },
};
function playMixtape() {
  if (!Music.mix.length) return false;
  const list = Music.mix.map((m) => trackSong(m.rec, m.t));
  audio.setQueue(list, 0, 'MIXTAPE');
  toast(`♪ MIXTAPE\n${list[0].title}`, 1600);
  return true;
}
/** The marquee line: track ― artist for records, the station for the radio. */
function nowPlayingLine() {
  const c = audio.current;
  if (c && c.rec) return `${c.title} ／ ${ARTISTS[RECORDS[c.rec].artist].name}  ･･･  ${audio.queueName === 'MIXTAPE' ? 'MIXTAPE' : RECORDS[c.rec].name}  ･･･  `;
  return `${audio.title}  ･･･  CITY FM 80.5  ･･･  `;
}
