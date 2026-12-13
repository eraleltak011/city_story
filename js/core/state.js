// =============================================================
//  Shared state: canvases, the game state object G, small helpers
// =============================================================

const $ = (s) => document.querySelector(s);
const frame = $('#frame');
const canvas = $('#c');
const screenCtx = canvas.getContext('2d', { alpha: false });
// Everything is drawn on a small virtual canvas (~240 px wide, one hero art
// pixel = one virtual pixel) and blown up by an integer factor at the very end.
const vc = mk(1, 1);
const ctx = vc.getContext('2d');
const audio = new AudioEngine();
const DEBUG = new URLSearchParams(location.search).has('debug');
// PC = a real mouse/trackpad is the primary pointer (touch laptops still get both)
const IS_PC = matchMedia('(hover: hover) and (pointer: fine)').matches;
if (IS_PC) document.body.classList.add('pc');

// ---------------------------------------------------------------- state
let DPR = 1, W = 0, H = 0, K = 1, Z = 1, camL = 0, camT = 0;
let CSSW = 0, CSSH = 0, hudPad = 0;
let SC = 1, VPC = 1;              // device px per virtual px, virtual px per CSS px
const VIRTUAL_W = 240;
let LW = 0, LH = 0;
const lc = mk(1, 1), lx = lc.getContext('2d');
const rc = mk(1, 1), rcx = rc.getContext('2d');   // frame snapshot for puddle reflections
const gc = mk(1, 1), gx = gc.getContext('2d');
let vignette = null;
let heroSheet = null;

const G = {
  mode: 'loading', t: 0, map: null,
  hero: { x: 0, y: 0, face: 0, frame: 0, anim: 0, moving: false, sit: false },
  cam: { x: 0, y: 0 },
  path: null, pendingAct: null, marker: null, stuck: 0,
  near: null, bubbleT: 0, armed: true,
  joy: null, keys: {},
  chill: null, chillT: 0,
  tvOn: true, bass: 0, reel: 0,
  cars: [], carT: 2.5,
  rain: [], ripples: [], sparkles: [], splashes: [], notes: [], glass: [],
  noteT: 0,
  sky: 'rain',
  pose: null, idleT: 0, dust: [], twinkles: [],
  errors: [], errStreak: 0, acting: false,
};
try { const v = localStorage.getItem('cityfm.sky'); if (['rain', 'clear', 'day'].includes(v)) G.sky = v; } catch (e) { /* private mode */ }

