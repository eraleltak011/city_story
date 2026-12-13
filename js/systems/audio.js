// =============================================================
//  Web Audio: 80s city-pop sequencer, rain ambience, SFX, analyser
// =============================================================
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- Songs -------------------------------------------------------
// prog: c = EP voicing (MIDI), b = bass root, l = length in 16th steps
const SONGS = [
  {
    title: 'MIDNIGHT WALK', bpm: 98, swing: 0.1, dens: 0.5, seed: 7,
    prog: [
      { c: [53, 57, 60, 64], b: 41, l: 16 },   // Fmaj7
      { c: [52, 56, 59, 62], b: 40, l: 16 },   // E7
      { c: [55, 60, 64, 69], b: 45, l: 16 },   // Am7
      { c: [53, 58, 62, 65], b: 43, l: 8 },    // Gm7
      { c: [52, 58, 60, 64], b: 36, l: 8 },    // C7
    ],
    drums: {
      k: 'x.....x...x.....',
      s: '....x.......x...',
      h: 'x.x.x.x.x.x.x.x.',
      o: '..............x.',
    },
    bass: 'r..r..o.r.r..f.s',
    ep: 'x.....x...x.....',
  },
  {
    title: 'PLASTIC NEON', bpm: 114, swing: 0, dens: 0.58, seed: 31,
    prog: [
      { c: [53, 57, 60, 64], b: 41, l: 16 },   // Fmaj7
      { c: [53, 55, 59, 62], b: 43, l: 16 },   // G7
      { c: [52, 55, 59, 62], b: 40, l: 16 },   // Em7
      { c: [55, 57, 60, 64], b: 45, l: 16 },   // Am7
    ],
    drums: {
      k: 'x...x...x...x...',
      s: '....x.......x...',
      h: 'x.x.x.x.x.x.x.x.',
      o: '..x...x...x...x.',
      c: '....x.......x..x',
    },
    bass: 'r.o.r.o.r.o.r.os',
    ep: '..x...x...x..x..',
  },
  {
    title: 'SEASIDE 80.5', bpm: 82, swing: 0.16, dens: 0.38, seed: 11, pad: true,
    prog: [
      { c: [53, 57, 60, 64], b: 38, l: 16 },   // Dm9
      { c: [53, 59, 64, 65], b: 43, l: 16 },   // G13
      { c: [52, 55, 59, 62], b: 36, l: 16 },   // Cmaj9
      { c: [55, 61, 64, 67], b: 45, l: 16 },   // A7
    ],
    drums: {
      k: 'x.......x.x.....',
      s: '....x.......x...',
      h: 'x.xxx.x.x.xxx.x.',
    },
    bass: 'r.....r.r..f..o.',
    ep: 'x.......x.....x.',
  },
];

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.idx = 0;
    this.playing = false;
    this.custom = null;
    this.customSrc = null;
    this.onChange = null;
  }

  /**
   * What the prev / next buttons step through: the radio's songs (plus your
   * own file), or a queue — a record's tracks, your mixtape — set with setQueue.
   */
  get list() { return this.queue || SONGS; }
  get songCount() { return this.list.length + (!this.queue && this.custom ? 1 : 0); }
  titleOf(i) { const l = this.list; return i < l.length ? l[i].title : (this.custom ? this.custom.title : ''); }
  get title() { return this.titleOf(this.idx); }
  /** The entry playing now ({ title, rec?, track? }), or null for your own file. */
  get current() { return this.idx < this.list.length ? this.list[this.idx] : null; }
  /** Play a list of songs (record tracks, a mixtape); null goes back to the radio. */
  setQueue(list, i = 0, name = null) {
    this.queue = list && list.length ? list : null;
    this.queueName = this.queue ? name : null;
    this.play(i);
  }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = (this.ctx = new AC());
    const G = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };

    this.master = G(0.9);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.ratio.value = 3; comp.attack.value = 0.008; comp.release.value = 0.2;
    this.master.connect(comp); comp.connect(ctx.destination);

    // music chain: music -> lowpass -> analyser -> volume -> master
    this.music = G(0.72);
    this.mfilt = ctx.createBiquadFilter(); this.mfilt.type = 'lowpass'; this.mfilt.frequency.value = 20000;
    this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 1024; this.analyser.smoothingTimeConstant = 0.6;
    this.analyser.minDecibels = -85; this.analyser.maxDecibels = -12;
    this.mvol = G(1);
    this.music.connect(this.mfilt); this.mfilt.connect(this.analyser); this.analyser.connect(this.mvol);
    // your own levels (the settings): music, the sound of the town, effects, voices
    const V = (k) => this.userGain(k);
    this.uMusic = G(V('music')); this.mvol.connect(this.uMusic); this.uMusic.connect(this.master);
    this.amb = G(V('amb')); this.amb.connect(this.master);
    this.voice = G(0.6 * V('voice')); this.voice.connect(this.master);
    this.fd = new Uint8Array(this.analyser.frequencyBinCount);

    // noise
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;

    // reverb
    this.verb = ctx.createConvolver(); this.verb.buffer = this.impulse(1.5, 3);
    this.verbIn = G(0.55); this.verbIn.connect(this.verb); this.verb.connect(this.music);

    // feedback delay for the lead
    this.dlyIn = G(0.32);
    const dly = ctx.createDelay(1.5); dly.delayTime.value = 0.36;
    const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2600;
    const dfb = G(0.36);
    this.dlyIn.connect(dly); dly.connect(dlp); dlp.connect(dfb); dfb.connect(dly); dlp.connect(this.music);
    this.dly = dly;

    // EP bus with chorus
    this.epBus = G(1);
    this.epBus.connect(this.music);
    const cd = ctx.createDelay(0.05); cd.delayTime.value = 0.014;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.7;
    const lg = G(0.0032); lfo.connect(lg); lg.connect(cd.delayTime); lfo.start();
    const cw = G(0.55); this.epBus.connect(cd); cd.connect(cw); cw.connect(this.music);
    const es = G(0.28); this.epBus.connect(es); es.connect(this.verbIn);

    // sfx
    this.sfx = G(0.6 * V('sfx')); this.sfx.connect(this.master);

    // rain: two noise layers
    const rs = ctx.createBufferSource(); rs.buffer = nb; rs.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 420;
    this.rainLP = ctx.createBiquadFilter(); this.rainLP.type = 'lowpass'; this.rainLP.frequency.value = 900;
    this.rainGain = G(0);
    rs.connect(hp); hp.connect(this.rainLP); this.rainLP.connect(this.rainGain); this.rainGain.connect(this.amb);
    rs.start();
    const rs2 = ctx.createBufferSource(); rs2.buffer = nb; rs2.loop = true; rs2.playbackRate.value = 0.5;
    const lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 260;
    this.rumble = G(0);
    rs2.connect(lp2); lp2.connect(this.rumble); this.rumble.connect(this.amb);
    rs2.start();

    this.timer = null;
  }

  /** A volume setting (0..1, 0.8 by default) as a gain: the default is the level the game was mixed at. */
  userGain(k) { return (typeof Settings !== 'undefined' ? Settings.vol[k] : 0.8) * 1.25; }
  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, set = (node, v) => node && node.gain.setTargetAtTime(v, t, 0.05);
    set(this.uMusic, this.userGain('music'));
    set(this.amb, this.userGain('amb'));
    set(this.sfx, 0.6 * this.userGain('sfx'));
    set(this.voice, 0.6 * this.userGain('voice'));
  }

  impulse(sec, decay) {
    const ctx = this.ctx, n = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
    }
    return b;
  }

  ramp(param, v, dur) {
    const t = this.ctx.currentTime;
    param.cancelScheduledValues(t);
    param.setValueAtTime(param.value, t);
    param.linearRampToValueAtTime(v, t + dur);
  }

  /** Rain ambience on/off (weather switch). */
  rainK() { return this.rainOn === false ? 0 : 1; }
  setRain(on, dur = 0.8) {
    this.rainOn = on;
    if (!this.ctx) return;
    this.ramp(this.rainGain.gain, (this.outdoor ? 0.2 : 0.035) * this.rainK(), dur);
    this.ramp(this.rumble.gain, (this.outdoor ? 0.16 : 0.05) * this.rainK(), dur);
  }
  /** Indoor/outdoor acoustic mix. */
  setOutdoor(out, dur = 0.5) {
    if (!this.ctx) return;
    this.outdoor = out;
    this.ramp(this.rainGain.gain, (out ? 0.2 : 0.035) * this.rainK(), dur);
    this.ramp(this.rumble.gain, (out ? 0.16 : 0.05) * this.rainK(), dur);
    this.ramp(this.rainLP.frequency, out ? 5200 : 700, dur);
    this.ramp(this.mfilt.frequency, out ? 9000 : 20000, dur);
    this.ramp(this.mvol.gain, out ? 0.82 : 1, dur);
  }
  setChill(on) {
    if (!this.ctx) return;
    this.ramp(this.mvol.gain, on ? 1 : (this.outdoor ? 0.82 : 1), 1.2);
    this.ramp(this.mfilt.frequency, on ? 20000 : (this.outdoor ? 9000 : 20000), 1.2);
    this.ramp(this.rainGain.gain, (on ? 0.12 : (this.outdoor ? 0.2 : 0.035)) * this.rainK(), 1.2);
  }
  duck(v, dur) { if (this.ctx) this.ramp(this.master.gain, v, dur); }

  // ---------------------------------------------------- analysis
  sample() {
    if (!this.ctx) return;
    this.analyser.getByteFrequencyData(this.fd);
  }
  bass() {
    if (!this.ctx) return 0;
    const d = this.fd;
    return (d[1] + d[2] + d[3] + d[4]) / (4 * 255);
  }
  bands(n, out) {
    const d = this.fd;
    if (!this.ctx) { out.fill(0); return out; }
    const lo = 1, hi = 300;
    for (let i = 0; i < n; i++) {
      const a = Math.floor(lo * Math.pow(hi / lo, i / n));
      const b = Math.max(a + 1, Math.floor(lo * Math.pow(hi / lo, (i + 1) / n)));
      let m = 0;
      for (let j = a; j < b; j++) m = Math.max(m, d[j]);
      out[i] = m / 255;
    }
    return out;
  }

  // ---------------------------------------------------- transport
  play(i = this.idx) {
    this.init();
    this.stop();
    this.idx = ((i % this.songCount) + this.songCount) % this.songCount;
    this.playing = true;
    const s = this.current;
    if (!s || s.file) {
      // your own file, or a track that comes as a recording
      const el = this.media();
      if (s && el.dataset.src !== s.file) { el.src = s.file; el.dataset.src = s.file; }
      el.currentTime = 0;
      el.play().catch(() => { reportError && reportError(new Error(`cannot play ${s ? s.file : 'file'}`)); });
      this.customSrc = el;
    } else {
      this.prep(s);
      this.song = s;
      this.seqStep = 0;
      this.nextT = this.ctx.currentTime + 0.08;
      this.timer = setInterval(() => this.tick(), 25);
      this.tick();
    }
    this.onChange && this.onChange();
  }
  stop() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.customSrc) { this.customSrc.pause(); this.customSrc = null; }
    this.playing = false;
    this.onChange && this.onChange();
  }
  toggle() { if (this.playing) this.stop(); else this.play(this.idx); }
  next() { this.play(this.idx + 1); }
  prev() { this.play(this.idx - 1); }

  /**
   * Your own audio file. It is streamed through one <audio> element (a long
   * DJ mix would take hundreds of MB decoded), and the previous file is let go.
   */
  media() {
    if (!this.mediaEl) {
      this.mediaEl = new Audio();
      this.mediaEl.loop = true;
      this.mediaEl.preload = 'auto';
      this.ctx.createMediaElementSource(this.mediaEl).connect(this.music);
    }
    return this.mediaEl;
  }
  /** Ready a song for the sequencer (length, two melodies), once. */
  prep(s) {
    if (s.steps) return s;
    s.steps = s.prog.reduce((a, c) => a + c.l, 0);
    s.mel = [this.melody(s, s.seed), this.melody(s, s.seed + 101)];
    return s;
  }
  async loadFile(file) {
    this.init();
    const el = this.media(), url = URL.createObjectURL(file);
    delete el.dataset.src;
    this.stop();
    await new Promise((res, rej) => {
      const ok = () => { off(); res(); }, bad = () => { off(); rej(new Error('cannot play this file')); };
      const off = () => { el.removeEventListener('canplay', ok); el.removeEventListener('error', bad); };
      el.addEventListener('canplay', ok); el.addEventListener('error', bad);
      el.src = url;
      el.load();
    }).catch((e) => { URL.revokeObjectURL(url); throw e; });
    if (this.customUrl) URL.revokeObjectURL(this.customUrl);
    this.customUrl = url;
    this.custom = { title: file.name.replace(/\.[^.]+$/, '').toUpperCase().slice(0, 40) };
    this.queue = null;
    this.play(SONGS.length);
  }

  // ---------------------------------------------------- sequencer
  tick() {
    const s = this.song, ctx = this.ctx;
    const sd = 60 / s.bpm / 4;
    while (this.nextT < ctx.currentTime + 0.14) {
      this.schedule(this.seqStep, this.nextT, sd);
      const sw = this.seqStep % 2 === 0 ? 1 + s.swing : 1 - s.swing;
      this.nextT += sd * sw;
      this.seqStep++;
    }
  }

  schedule(step, t, sd) {
    const s = this.song;
    const pos = step % s.steps;
    const cycle = Math.floor(step / s.steps);
    let acc = 0, ch = s.prog[0], chStart = 0;
    for (const c of s.prog) { if (pos < acc + c.l) { ch = c; chStart = acc; break; } acc += c.l; }
    const s16 = pos % 16;
    const local = pos - chStart;
    const d = s.drums;
    const fill = cycle % 2 === 1 && pos >= s.steps - 16 && s16 >= 12;
    const intro = cycle === 0 && pos < 16;

    if (d.k[s16] === 'x' && !intro) this.kick(t);
    if (fill) this.snare(t, s16 % 2 ? 0.55 : 0.85);
    else if (d.s[s16] === 'x' && !intro) this.snare(t, 1);
    if (d.h[s16] === 'x') this.hat(t, s16 % 4 === 0 ? 0.9 : 0.5, false);
    if (d.o && d.o[s16] === 'x' && !intro) this.hat(t, 0.6, true);
    if (d.c && d.c[s16] === 'x' && !intro) this.clap(t);

    const bc = s.bass[s16];
    if (bc !== '.' && !intro) {
      let n = 1;
      while (n < 4 && s16 + n < 16 && s.bass[s16 + n] === '.' && local + n < ch.l) n++;
      const off = { r: 0, o: 12, f: 7, s: 10 }[bc] || 0;
      this.bassNote(t, ch.b + off, n * sd * 0.8);
    }
    if (s.ep[s16] === 'x') {
      let n = 1;
      while (s16 + n < 16 && s.ep[s16 + n] !== 'x' && local + n < ch.l) n++;
      this.epChord(t, ch.c, n * sd * 0.95);
    }
    if (s.pad && local === 0) this.pad(t, ch.c, ch.l * sd);
    if (cycle % 2 === 1) {
      const nt = s.mel[Math.floor(cycle / 2) % 2][pos];
      if (nt) this.lead(t, nt.m, nt.d * sd);
    }
  }

  melody(s, seed) {
    const rnd = mulberry32(seed);
    const penta = [0, 2, 4, 7, 9];
    const mel = new Array(s.steps);
    let prev = 76, pos = 0;
    for (const c of s.prog) {
      const tones = c.c.map((n) => n % 12);
      for (let k = 0; k < c.l;) {
        const gs = pos + k;
        const strong = gs % 4 === 0;
        if (rnd() < (strong ? s.dens : s.dens * 0.55)) {
          const cands = [];
          let tw = 0;
          for (let m = 69; m <= 86; m++) {
            const pc = m % 12;
            const ct = tones.includes(pc);
            if (!ct && !penta.includes(pc)) continue;
            if (strong && !ct) continue;
            const w = Math.exp(-Math.abs(m - prev) / 2.6) * (ct ? 1.6 : 1);
            cands.push([m, w]); tw += w;
          }
          let x = rnd() * tw, m = cands[0][0];
          for (const [cm, w] of cands) { x -= w; if (x <= 0) { m = cm; break; } }
          const dur = Math.min(c.l - k, [1, 2, 2, 3, 4, 2][Math.floor(rnd() * 6)]);
          mel[gs] = { m, d: dur };
          prev = m;
          k += dur;
        } else k++;
      }
      pos += c.l;
    }
    return mel;
  }

  // ---------------------------------------------------- instruments
  env(g, t, a, peak, dec, sus, rel, end) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t + a + dec);
    g.gain.setValueAtTime(Math.max(sus, 0.0001), end);
    g.gain.exponentialRampToValueAtTime(0.0001, end + rel);
  }
  noise(t, dur) {
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    n.start(t, Math.random() * 1.5);
    n.stop(t + dur);
    return n;
  }

  kick(t) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.13);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.95, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    o.connect(g); g.connect(this.music);
    o.start(t); o.stop(t + 0.4);
  }
  snare(t, v) {
    const c = this.ctx;
    const n = this.noise(t, 0.3);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.7;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.42 * v, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    n.connect(bp); bp.connect(g); g.connect(this.music); g.connect(this.verbIn);
    const o = c.createOscillator(), og = c.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.3 * v, t + 0.003);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(og); og.connect(this.music);
    o.start(t); o.stop(t + 0.12);
  }
  clap(t) {
    const c = this.ctx;
    const n = this.noise(t, 0.25);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = 1.2;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    for (let i = 0; i < 3; i++) {
      g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.011 + 0.002);
      g.gain.exponentialRampToValueAtTime(0.02, t + i * 0.011 + 0.01);
    }
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    n.connect(bp); bp.connect(g); g.connect(this.music); g.connect(this.verbIn);
  }
  hat(t, v, open) {
    const c = this.ctx;
    const n = this.noise(t, open ? 0.3 : 0.08);
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7600;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.11 * v, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (open ? 0.24 : 0.045));
    n.connect(hp); hp.connect(g); g.connect(this.music);
  }
  bassNote(t, m, dur) {
    const c = this.ctx, f = mtof(m);
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
    const sub = c.createOscillator(); sub.type = 'sine'; sub.frequency.value = f;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 7;
    lp.frequency.setValueAtTime(1700, t);
    lp.frequency.exponentialRampToValueAtTime(260, t + 0.16);
    const g = c.createGain();
    this.env(g, t, 0.005, 0.32, 0.12, 0.2, 0.06, t + dur);
    const sg = c.createGain(); sg.gain.value = 0.7;
    o.connect(lp); lp.connect(g); sub.connect(sg); sg.connect(g); g.connect(this.music);
    o.start(t); sub.start(t); o.stop(t + dur + 0.1); sub.stop(t + dur + 0.1);
  }
  ep(t, m, dur, v) {
    const c = this.ctx, f = mtof(m);
    const car = c.createOscillator(); car.frequency.value = f;
    const mod = c.createOscillator(); mod.frequency.value = f;
    const mg = c.createGain();
    mg.gain.setValueAtTime(f * 2.4, t);
    mg.gain.exponentialRampToValueAtTime(f * 0.22, t + 0.7);
    mod.connect(mg); mg.connect(car.frequency);
    const tine = c.createOscillator(); tine.frequency.value = f * 7;
    const tg = c.createGain();
    tg.gain.setValueAtTime(f * 1.4, t);
    tg.gain.exponentialRampToValueAtTime(1, t + 0.07);
    tine.connect(tg); tg.connect(car.frequency);
    const g = c.createGain();
    this.env(g, t, 0.006, 0.11 * v, 0.6, 0.045 * v, 0.35, t + dur);
    car.connect(g); g.connect(this.epBus);
    const end = t + dur + 0.4;
    for (const o of [car, mod, tine]) { o.start(t); o.stop(end); }
  }
  epChord(t, notes, dur) {
    notes.forEach((m, i) => this.ep(t + i * 0.007, m, dur, 0.85 + Math.random() * 0.15));
  }
  pad(t, notes, dur) {
    const c = this.ctx;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.5);
    g.gain.setValueAtTime(0.05, t + dur - 0.05);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6);
    lp.connect(g); g.connect(this.music); g.connect(this.verbIn);
    for (const m of notes) {
      for (const dt of [-8, 8]) {
        const o = c.createOscillator(); o.type = 'sawtooth';
        o.frequency.value = mtof(m + 12); o.detune.value = dt;
        o.connect(lp); o.start(t); o.stop(t + dur + 0.7);
      }
    }
  }
  lead(t, m, dur) {
    const c = this.ctx, f = mtof(m);
    const o1 = c.createOscillator(); o1.type = 'square'; o1.frequency.value = f;
    const o2 = c.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = f; o2.detune.value = 9;
    const vib = c.createOscillator(); vib.frequency.value = 5.4;
    const vg = c.createGain();
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(f * 0.007, t + 0.25);
    vib.connect(vg); vg.connect(o1.frequency); vg.connect(o2.frequency);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 1;
    const g = c.createGain();
    this.env(g, t, 0.02, 0.075, 0.12, 0.055, 0.14, t + dur);
    o1.connect(lp); o2.connect(lp); lp.connect(g);
    g.connect(this.music); g.connect(this.dlyIn); g.connect(this.verbIn);
    const end = t + dur + 0.2;
    for (const o of [o1, o2, vib]) { o.start(t); o.stop(end); }
  }

  // ---------------------------------------------------- SFX
  tone(type, f, t, dur, v, f2, out) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out || this.sfx);
    o.start(t); o.stop(t + dur + 0.02);
    return g;
  }
  blip(pitch = 1) {
    if (!this.ctx) return;
    this.tone('square', (760 + Math.random() * 90) * pitch, this.ctx.currentTime, 0.035, 0.045, 0, this.voice);
  }
  select() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('square', 660, t, 0.06, 0.06);
    this.tone('square', 990, t + 0.06, 0.09, 0.06);
  }
  cancel() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('square', 600, t, 0.06, 0.05);
    this.tone('square', 400, t + 0.06, 0.08, 0.05);
  }
  click() { if (this.ctx) this.tone('square', 1400, this.ctx.currentTime, 0.02, 0.03); }
  door() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const n = this.noise(t, 0.4);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    n.connect(lp); lp.connect(g); g.connect(this.sfx);
    this.tone('sine', 110, t + 0.02, 0.18, 0.4, 60);
    this.tone('triangle', 1900, t + 0.25, 0.12, 0.05);
  }
  gakon() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + 0.15;
    this.tone('sine', 120, t, 0.25, 0.6, 45);
    const n = this.noise(t, 0.35);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 1.5;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    n.connect(bp); bp.connect(g); g.connect(this.sfx);
    this.tone('triangle', 2100, t + 0.2, 0.15, 0.05);
    this.tone('triangle', 2500, t + 0.28, 0.12, 0.04);
  }
  ring() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 12; i++) {
        const tt = t + k * 0.9 + i * 0.05;
        this.tone('sine', 440, tt, 0.04, 0.05);
        this.tone('sine', 480, tt, 0.04, 0.05);
      }
    }
  }
  /** A footstep; k: how fast you are going (1 = a walk), a run lands a little harder. */
  step(outdoor, k = 1) {
    if (!this.ctx) return;
    const loud = Math.max(0.7, Math.min(1.3, 0.85 + 0.15 * k));
    const c = this.ctx, t = c.currentTime;
    const n = this.noise(t, 0.08);
    const f = c.createBiquadFilter();
    f.type = outdoor ? 'bandpass' : 'lowpass';
    f.frequency.value = outdoor ? 2600 + Math.random() * 800 : 700;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime((outdoor ? 0.08 : 0.11) * loud, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (outdoor ? 0.07 : 0.04));
    n.connect(f); f.connect(g); g.connect(this.sfx);
  }
  whoosh(delay, panFrom, panTo, vol) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const len = delay * 2;
    const n = c.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(500, t);
    bp.frequency.linearRampToValueAtTime(1500, t + delay);
    bp.frequency.linearRampToValueAtTime(450, t + len);
    const p = c.createStereoPanner ? c.createStereoPanner() : null;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + delay);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    n.connect(bp); bp.connect(g);
    if (p) {
      p.pan.setValueAtTime(panFrom, t);
      p.pan.linearRampToValueAtTime(panTo, t + len);
      g.connect(p); p.connect(this.sfx);
    } else g.connect(this.sfx);
    n.start(t); n.stop(t + len + 0.05);
  }
  arp(notes, gap = 0.11) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.02;
    notes.forEach((m, i) => this.ep(t + i * gap, m, 0.6, 1));
  }
  drumFill() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.02, sd = 0.11;
    'k.s.k.kss.sssk.'.split('').forEach((ch, i) => {
      if (ch === 'k') this.kick(t + i * sd);
      if (ch === 's') this.snare(t + i * sd, 0.7 + i * 0.02);
    });
  }
}
