// =============================================================
//  The town map, and a guide to wherever you pick on it
//
//  Town: the streets in order (west to east, by their edges) and every
//        place off them, found from the maps themselves: a room's way
//        out says which street it is on and where its door is.
//  Guide: one destination at a time; an arrow to the next door or
//        street end, and (if you like) the hero walks there on its own.
//  TownMap: the panel (MAP button / Q key).
// =============================================================
const PLACE_NAMES = {
  home: '自分の部屋', records: 'レコード屋', cafe: '喫茶店', diner: 'ダイナー', studio: 'CITY FM スタジオ', rooftop: 'スタジオの屋上',
  gamecenter: 'ゲームセンター', sento: '銭湯', ramen: '夜鳴きラーメン', laundry: 'コインランドリー',
};
const STREET_NAMES = { bay: '海辺の桟橋', town: 'シーサイド通り', east: 'ハーバー通り', arcade: 'ネオン横丁' };
/** The thing on the street you check to go in (where the door isn't simply walked into). */
const ENTRY_IT = { home: 'apt', records: 'records', cafe: 'cafe', diner: 'diner', studio: 'fm', gamecenter: 'gamecenter', sento: 'sento', ramen: 'ramen', laundry: 'laundry' };
/** Places reached through another place. */
const PLACE_VIA = { rooftop: { in: 'studio', it: 'roofStairs' } };
const EXIT_IT = ['exit', 'door', 'roofDoor'];
/** What it takes to get in, besides opening hours. */
const ENTRY_NEEDS = { rooftop: { item: 'pass', why: 'ゲストパスがないと上がれない（関係者以外立入禁止）' } };

const Town = {
  _streets: null, _places: null,
  streets() {
    if (this._streets) return this._streets;
    const outs = Object.values(MAPS).filter((m) => m.outdoor && m.edges && (m.edges.left || m.edges.right));
    let m = outs.find((s) => !s.edges.left || !MAPS[s.edges.left]) || outs[0];
    const order = [];
    while (m && !order.includes(m.id)) { order.push(m.id); m = MAPS[m.edges.right]; }
    return (this._streets = order);
  },
  isStreet(id) { return this.streets().includes(id); },
  name(id) { return PLACE_NAMES[id] || STREET_NAMES[id] || (MAPS[id].title || id).split(' ― ')[0]; },
  /** { id, street, x, y } for every room off the streets, in street order then west to east. */
  places() {
    if (this._places) return this._places;
    const out = [];
    for (const m of Object.values(MAPS)) {
      if (this.isStreet(m.id)) continue;
      const t = (m.triggers || []).find((tr) => this.isStreet(tr.to));
      if (t) out.push({ id: m.id, street: t.to, x: t.spawn.x, y: t.spawn.y });
    }
    for (const [id, v] of Object.entries(PLACE_VIA)) {
      const host = out.find((p) => p.id === v.in);
      if (host && MAPS[id]) out.push({ id, street: host.street, x: host.x + 1, y: host.y, via: v });
    }
    const si = (s) => this.streets().indexOf(s);
    out.sort((a, b) => si(a.street) - si(b.street) || a.x - b.x);
    return (this._places = out);
  },
  place(id) { return this.places().find((p) => p.id === id); },
  /** Can you go in right now? { ok } or { ok: false, kind: 'closed' | 'locked', why }. */
  access(id, min = Clock.min) {
    const P = this.place(id), m = MAPS[id];
    if (!P || !m) return { ok: false, kind: 'unknown', why: '場所がわからない' };
    if (P.via) { const host = this.access(P.via.in, min); if (!host.ok) return host; }
    if (!Hours.isOpen(m, min)) return { ok: false, kind: 'closed', why: `準備中（営業時間 ${Hours.label(m)}）` };
    const need = ENTRY_NEEDS[id];
    if (need && !hasItem(need.item)) return { ok: false, kind: 'locked', why: need.why };
    return { ok: true };
  },
  /** Which street you are on, or the street outside the room you are in. */
  streetOf(id) {
    if (this.isStreet(id)) return id;
    const p = this.place(id);
    return p ? p.street : null;
  },
};

const Guide = {
  dest: null,      // a place id
  auto: false,     // walking there by itself
  tries: 0,        // fresh starts after an interruption, on this map
  set(id) {
    this.dest = id; this.auto = false; this.tries = 0;
    this.paint();
    if (G.map && G.map.id === id) { this.arrive(); return; }
    // say up front if it can't be entered now; the guide still leads to its door
    const a = Town.access(id);
    if (!a.ok) toast(`${Town.name(id)}：${a.why}\n入口の前まで案内します`, 2600);
  },
  clear() { this.dest = null; this.auto = false; this.paint(); },
  /** Any walking of your own takes the wheel back (the destination stays). */
  manual() { if (this.auto) { this.auto = false; this.paint(); } },
  /** Stop walking by itself, saying why. */
  halt(msg) { this.auto = false; this.paint(); if (msg) toast(msg, 2400); },
  arrive() {
    const id = this.dest;
    this.dest = null; this.auto = false;
    this.paint();
    if (id) toast(`${Town.name(id)} に着いた`, 1600);
  },
  /**
   * The next place to head for on this map: { x, y, it?, edge?, blocked? }, or null.
   * blocked: the way in is shut (hours, a pass): go to the door, don't try it.
   */
  hop() {
    const m = G.map, dest = this.dest;
    if (!dest || !m) return null;
    const P = Town.place(dest);
    if (!P) return null;
    const door = (it, x, y, target) => {
      const a = Town.access(target);
      return a.ok ? { x, y, it } : { x, y, blocked: a };
    };
    // through another place first (the roof: up the studio's stairs)
    if (P.via && m.id === P.via.in) {
      const it = m.interact.find((i) => i.id === P.via.it);
      return it ? door(it, it.spot.x, it.spot.y, dest) : null;
    }
    const target = P.via ? P.via.in : dest;
    if (!Town.isStreet(m.id)) {
      // in a room: out through its door
      const it = m.interact.find((i) => EXIT_IT.includes(i.id));
      if (it) return { x: it.spot.x, y: it.spot.y, it };
      const t = (m.triggers || [])[0];
      return t ? { x: t.rect.x + t.rect.w / 2, y: t.rect.y + t.rect.h / 2 } : null;
    }
    const tp = Town.place(target), streets = Town.streets();
    if (tp.street === m.id) {
      const it = m.interact.find((i) => i.id === ENTRY_IT[target]);
      if (it) return door(it, it.spot.x, it.spot.y, target);
      const t = (m.triggers || []).find((tr) => tr.to === target);
      return door(null, t ? t.rect.x + t.rect.w / 2 : tp.x, t ? t.rect.y + t.rect.h / 2 : tp.y, target);
    }
    const right = streets.indexOf(tp.street) > streets.indexOf(m.id);
    return { x: right ? m.w - 6 * S : 6 * S, y: G.hero.y, edge: right ? 'right' : 'left' };
  },
  /** Walk to the next hop by yourself; on arriving at each new map, on to the next. */
  go() {
    if (!this.dest || G.mode !== 'play') return;
    const hp = this.hop();
    if (!hp) return;
    this.auto = true;
    this.paint();
    if (hp.blocked) {
      // already at the shut door: say so now
      if (this.near(hp)) { this.explain(hp); return; }
      walkTo(hp.x, hp.y, null, true);
    } else if (hp.it) approach(hp.it);
    else walkTo(hp.x, hp.y, null, true);
    if (!G.path && !G.pendingAct) this.halt('案内を止めました（道がふさがっているみたい）');
  },
  near(hp) { return Math.hypot(hp.x - G.hero.x, hp.y - G.hero.y) < 40 * G.map.hs; },
  explain(hp) { this.halt(`${Town.name(this.dest)}：${hp.blocked.why}`); },
  onMap() {
    if (!this.dest) return;
    this.tries = 0;
    if (G.map.id === this.dest) { this.arrive(); return; }
    this.paint();
    if (this.auto) setTimeout(() => { if (this.auto && G.mode === 'play') this.go(); }, 160);
  },
  /**
   * Walking by itself but standing still: it got to a shut door (say why),
   * or something cut in (a talk, the weather repainting the town, a passer-by
   * in the way): start again from where it stands, twice, then hand back.
   */
  watch() {
    if (!this.auto || G.mode !== 'play' || G.path || G.acting) { this.idle = 0; return; }
    if ((this.idle = (this.idle || 0) + 1) < 20) return;
    this.idle = 0;
    const hp = this.hop();
    if (hp && hp.blocked && this.near(hp)) { this.explain(hp); return; }
    if (this.tries++ < 2) { this.go(); return; }
    this.halt('案内を止めました（道がふさがっているみたい）');
  },

  // ---- on screen: a chip under the HUD and an arrow to the next hop
  chip: null, arrow: null,
  init() {
    const c = (this.chip = document.createElement('div'));
    c.id = 'guide'; c.className = 'ui'; c.hidden = true;
    c.innerHTML = '<span class="to"></span><button class="walk" aria-label="案内にしたがって歩く">歩く</button><button class="x" aria-label="案内をやめる">×</button>';
    frame.appendChild(c);
    c.addEventListener('pointerdown', (e) => e.stopPropagation());
    c.querySelector('.walk').addEventListener('click', (e) => { e.stopPropagation(); audio.click(); if (this.auto) { G.path = null; G.marker = null; G.pendingAct = null; this.manual(); } else this.go(); });
    c.querySelector('.x').addEventListener('click', (e) => { e.stopPropagation(); audio.cancel(); G.path = null; G.marker = null; G.pendingAct = null; this.clear(); });
    c.querySelector('.to').addEventListener('click', (e) => { e.stopPropagation(); TownMap.open(); });
    const a = (this.arrow = document.createElement('div'));
    a.id = 'guideArrow'; a.hidden = true;
    frame.appendChild(a);
  },
  paint() {
    if (!this.chip) return;
    this.chip.hidden = !this.dest;
    document.body.classList.toggle('guiding', !!this.dest);
    if (!this.dest) { this.arrow.hidden = true; return; }
    this.chip.querySelector('.to').textContent = `▶ ${Town.name(this.dest)}`;
    const w = this.chip.querySelector('.walk');
    w.textContent = this.auto ? '止まる' : '歩く';
    w.classList.toggle('on', this.auto);
  },
  /** Every frame: put the arrow over the next hop, or at the screen edge pointing to it. */
  frame() {
    if (!this.chip) { this.init(); this.paint(); }
    const a = this.arrow;
    this.watch();
    const hp = G.mode === 'play' || G.mode === 'transition' ? this.hop() : null;
    // none, or you are standing right at it (the action button says what to do)
    if (!hp || (!hp.edge && Math.hypot(hp.x - G.hero.x, hp.y - G.hero.y) < 40 * G.map.hs)) { a.hidden = true; return; }
    a.hidden = false;
    const sx = (hp.x * Z - camL) / VPC, sy = (hp.y * Z - camT) / VPC;
    const top = 96, bot = CSSH - 40, l = 22, r = CSSW - 22;
    const inside = sx > l && sx < r && sy > top && sy < bot && !hp.edge;
    a.classList.toggle('edge', !inside);
    if (inside) {
      a.style.transform = `translate(${Math.round(sx)}px,${Math.round(sy - 70)}px)`;
    } else {
      // from the hero towards the hop, stopped at the screen's edge
      const hx = (G.hero.x * Z - camL) / VPC, hy = (G.hero.y * Z - camT) / VPC - 30;
      const ang = Math.atan2(sy - hy, sx - hx);
      const k = Math.min(Math.abs((Math.cos(ang) > 0 ? r - hx : hx - l) / (Math.cos(ang) || 1e-6)), Math.abs((Math.sin(ang) > 0 ? bot - hy : hy - top) / (Math.sin(ang) || 1e-6)));
      a.style.transform = `translate(${Math.round(hx + Math.cos(ang) * k)}px,${Math.round(hy + Math.sin(ang) * k)}px) rotate(${ang}rad)`;
    }
  },
};
Bus.on('mapEnter', () => Guide.onMap());
Save.part('guide', { save: () => Guide.dest, load: (d) => { Guide.dest = typeof d === 'string' && MAPS[d] ? d : null; Guide.auto = false; } });

const TownMap = {
  el: null,
  init() {
    const el = (this.el = document.createElement('div'));
    el.id = 'townmap'; el.className = 'ui'; el.hidden = true;
    el.innerHTML = `
      <header><b>まちの地図</b><span class="when"></span></header>
      <div class="strip"></div>
      <div class="list"></div>
      <p class="hint">行きたい場所をタップすると案内します。<b>歩く</b>で自動で向かいます（スティックやタップでいつでも中断）。</p>
      <button class="close">とじる</button>`;
    frame.appendChild(el);
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.querySelector('.close').addEventListener('click', (e) => { e.stopPropagation(); audio.cancel(); this.close(); });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-go]');
      if (!b) return;
      e.stopPropagation();
      const id = b.dataset.go;
      if (G.map.id === id) { audio.cancel(); toast('いまここにいる', 1100); return; }
      audio.select();
      Guide.set(id);
      this.close();
      if (b.dataset.walk) Guide.go();
    });
  },
  open() {
    if (!this.el) this.init();
    if (G.mode !== 'play') return;
    G.mode = 'overlay'; G.overlay = this; G.path = null; G.marker = null; endJoy();
    this.paint();
    this.el.hidden = false;
    const cur = this.el.querySelector('.here');
    if (cur) cur.scrollIntoView({ block: 'center' });
  },
  close() {
    if (!this.el || this.el.hidden) return;
    this.el.hidden = true;
    if (G.mode === 'overlay') G.mode = 'play';
    G.overlay = null;
  },
  key(c, e) { return false; },
  paint() {
    const el = this.el, here = G.map.id, street = Town.streetOf(here);
    el.querySelector('.when').textContent = `${Clock.dateLabel()} ${Clock.timeLabel()}`;
    const streets = Town.streets(), places = Town.places();
    // the streets joined end to end, with their doors and you
    el.querySelector('.strip').innerHTML = streets.map((sid) => {
      const m = MAPS[sid];
      const doors = places.filter((p) => p.street === sid && !p.via).map((p) => {
        const cls = [p.id === Guide.dest ? 'dest' : '', Visits.has(p.id) ? 'seen' : '', Town.access(p.id).ok ? '' : 'shut'].join(' ');
        return `<i class="door ${cls}" style="left:${((p.x / m.w) * 100).toFixed(1)}%"></i>`;
      }).join('');
      const me = sid === street ? `<i class="me" style="left:${(((sid === here ? G.hero.x : Town.place(here).x) / m.w) * 100).toFixed(1)}%"></i>` : '';
      return `<div class="seg${sid === street ? ' cur' : ''}"><span>${Town.name(sid)}</span><div class="road">${doors}${me}</div></div>`;
    }).join('<b class="join">⇆</b>');
    // the places, street by street
    el.querySelector('.list').innerHTML = streets.map((sid) => {
      const rows = places.filter((p) => p.street === sid).map((p) => {
        const m = MAPS[p.id], acc = Town.access(p.id), hrs = Hours.label(m) || (p.id === 'home' ? '' : '24時間');
        const seen = Visits.has(p.id);
        const label = acc.ok ? '営業中' : acc.kind === 'closed' ? '準備中' : '入れない';
        const st = p.id === here ? '<em class="now">いまここ</em>' : `<em class="${acc.ok ? 'open' : 'shut'}">${label}</em>`;
        // why you can't go in, in place of the hours (a pass, not a time, is what is missing)
        const sub = acc.ok || acc.kind === 'closed' ? hrs : acc.why;
        return `<li class="${p.id === here ? 'here' : ''}${p.id === Guide.dest ? ' dest' : ''}${acc.ok ? '' : ' shut'}">
          <button class="pl" data-go="${p.id}"><b>${p.via ? '└ ' : ''}${Town.name(p.id)}</b>${seen ? '' : '<i class="new">未訪問</i>'}<small>${sub}</small></button>
          ${st}<button class="w" data-go="${p.id}" data-walk="1" aria-label="${Town.name(p.id)}へ歩く">歩く</button></li>`;
      }).join('');
      return `<section class="${sid === street ? 'cur' : ''}"><h3>${Town.name(sid)}${sid === here ? ' <em class="now">いまここ</em>' : ''}</h3><ul>${rows}</ul></section>`;
    }).join('');
  },
};
