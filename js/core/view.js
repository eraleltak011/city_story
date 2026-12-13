// =============================================================
//  Screen sizing and scale
// =============================================================
// ================================================================ sizing
function resize() {
  const r = frame.getBoundingClientRect();
  CSSW = r.width; CSSH = r.height;
  DPR = Math.min(window.devicePixelRatio || 1, 3);
  const DW = Math.round(CSSW * DPR), DH = Math.round(CSSH * DPR);
  canvas.width = DW; canvas.height = DH;
  SC = Math.max(1, Math.round(DW / VIRTUAL_W));
  W = Math.ceil(DW / SC); H = Math.ceil(DH / SC);
  vc.width = W; vc.height = H;
  VPC = DPR / SC;
  K = 1;
  LW = W + 2; LH = H + 2;
  lc.width = LW; lc.height = LH; gc.width = LW; gc.height = LH;
  rc.width = W; rc.height = H;
  const hb = $('#hud').getBoundingClientRect();
  hudPad = Math.max(0, hb.bottom - r.top + 4) * VPC;
  buildVignette();
  initRain();
  if (G.map) applyScale();
  placeGhostPad();
}

function applyScale() {
  const m = G.map;
  m.hs = m.heroH / 52;          // source px per hero art px (= per virtual px)
  Z = m.vimg.width / m.w;       // virtual px per source px
}

function buildVignette() {
  vignette = mk(W, H);
  const g = vignette.getContext('2d');
  const gr = g.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.35, W / 2, H * 0.48, Math.hypot(W, H) * 0.6);
  gr.addColorStop(0, 'rgba(4,2,14,0)');
  gr.addColorStop(1, 'rgba(4,2,14,.55)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
