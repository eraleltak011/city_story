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
  SC = pickScale(DW, DPR, viewZoom);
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
/**
 * Device px per virtual px. The close view is a whole number (crisp, as it
 * always was). Wider views on sharp screens (2x, 3x) use the exact fraction:
 * a pixel being 3 or 4 device px wide can't be seen there. On a 1x screen
 * that difference would show, so it stays a whole number: the nearest that
 * isn't much wider than asked (the step between whole numbers is big there,
 * so a wider setting may look the same as the close one).
 */
function pickScale(DW, DPR, zoom) {
  const near = Math.max(1, Math.round(DW / VIRTUAL_W));
  if (zoom === 1) return near;
  const sc = DW / (VIRTUAL_W * zoom);
  if (DPR >= 2) return Math.max(1, sc);
  const want = VIRTUAL_W * zoom;
  let best = near;
  for (let s = near; s >= 1; s--) if (DW / s <= want * 1.15) best = s;
  return best;
}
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
