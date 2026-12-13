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
  // the camera setting stands back from the close view; on sharp (2x, 3x) screens
  // the scale needn't be a whole number, so the step can be exactly what was asked
  viewZoom = Settings.zoom(G.map ? G.map.outdoor : true);
  const sc = DW / (VIRTUAL_W * viewZoom);
  SC = viewZoom !== 1 && DPR >= 2 ? Math.max(1, sc) : Math.max(1, Math.round(sc));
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

let viewZoom = 1;
/** After a map change: refit if this kind of place wants another camera distance. */
function fitView() {
  if (Settings.zoom(G.map.outdoor) !== viewZoom) resize();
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
