// =============================================================
//  Actors: hero poses, particles, street cars, sprite fix-ups
// =============================================================
// ================================================================ hero poses
/** The pose the hero is in right now, if any. */
function heroPose() {
  if (G.pose) return G.pose;
  const m = G.map, h = G.hero;
  if (m.outdoor && G.sky === 'rain' && hasItem('umbrella') && !h.moving && !h.sit && (G.idleT || 0) > 1.2) return { spr: 'hp_umbrella' };
  return null;
}
function drawPose(p) {
  const h = G.hero;
  // a stroking hand and the like: a pose can cycle through frames
  if (p.frames) p.spr = p.frames[Math.floor(G.t * 2.4) % p.frames.length];
  const x = p.x ?? h.x, y = p.y ?? h.y;
  const fx = wsx(x), fy = wsy(y);
  pixelShadow(fx, fy, 12);
  let lift = 0;
  if (p.spr === 'hp_jump') { p.t = (p.t || 0); lift = Math.round(Math.max(0, Math.sin(Math.min(1, p.t / 0.5) * Math.PI)) * 6); }
  drawSprAt(p.spr, fx, fy - lift, !!p.flip);
}

// ================================================================ particles: dust, sparkles
function dustPuff(x, y) { G.dust.push({ x, y, t: 0 }); }
function sparkleBurst(x, y) {
  const hs = G.map.hs;
  for (let i = 0; i < 7; i++) G.twinkles.push({ x: x + rnd(-22, 22) * hs, y: y + rnd(-26, 10) * hs, t: -i * 0.06, life: rnd(0.5, 0.9), s: `fx_spark${(Math.random() * 3) | 0}` });
}
function updateParticles(dt) {
  for (const d of G.dust) d.t += dt;
  G.dust = G.dust.filter((d) => d.t < 0.36);
  for (const s of G.twinkles) s.t += dt;
  G.twinkles = G.twinkles.filter((s) => s.t < s.life);
  if (G.pose && G.pose.spr === 'hp_jump') G.pose.t = (G.pose.t || 0) + dt;
}
function drawDust() {
  for (const d of G.dust) {
    const f = Math.min(2, Math.floor((d.t / 0.36) * 3));
    const s = `fx_dust${f}`, [, , w, h] = SPR_ATLAS[s];
    ctx.globalAlpha = 0.55 * (1 - d.t / 0.36) + 0.2;
    ctx.drawImage(sprCanvas(s, d.x % 2 > 1), wsx(d.x) - (w >> 1), wsy(d.y) - h + 1);
  }
  ctx.globalAlpha = 1;
}
function drawTwinkles() {
  for (const s of G.twinkles) {
    if (s.t < 0) continue;
    const k = s.t / s.life, [, , w, h] = SPR_ATLAS[s.s];
    ctx.globalAlpha = k < 0.3 ? k / 0.3 : (1 - k) / 0.7;
    ctx.drawImage(sprCanvas(s.s), wsx(s.x) - (w >> 1), wsy(s.y) - (h >> 1));
  }
  ctx.globalAlpha = 1;
}

// ================================================================ cars
/** The three street cars of the asset pack (sedan, hatchback, taxi), facing both ways. */
function buildCarTypes(m) {
  const Zm = m.vimg.width / m.w;
  m.carTypes = ['car_sedan', 'car_hatch', 'car_taxi', 'car_kei'].map((n) => {
    const [, , w, h, , ay] = SPR_ATLAS[n];
    const lampY = Math.round(h * 0.6);
    return {
      sprites: [{ right: sprCanvas(n), left: sprCanvas(n, true) }],
      len: w / Zm, foot: ay, w, h,
      headX: 3 / Zm, headY: (ay - lampY) / Zm, tailX: (w - 3) / Zm, tailY: (ay - lampY) / Zm,
    };
  });
}

// ================================================================ boot
/** Fix-ups on atlas sprites that are easier done here than in the builder. */
function patchSprites() {
  // hp_pet comes with a small cat of its own at the right; the game draws the
  // real cat (at its own size) under the hand instead, so carve that one out.
  const pet = sprCanvas('hp_pet'), pg = pet.getContext('2d');
  pg.clearRect(28, 29, 99, 2); // beside the fingertips
  pg.clearRect(27, 31, 99, 2);
  pg.clearRect(21, 33, 99, 99); // the cat's body, right of the knees
  // door hint: the pack's speech bubble with a small door + arrow in it, so it
  // reads as UI rather than as one more door painted on the building
  const src = sprCanvas('em_excl');
  const c = mk(src.width, src.height), g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
  const wi = (6 * c.width + 4) * 4, W = [px[wi], px[wi + 1], px[wi + 2]];
  for (let y = 2; y <= 11; y++) for (let x = 7; x <= 12; x++) {
    const i = (y * c.width + x) * 4;
    px[i] = W[0]; px[i + 1] = W[1]; px[i + 2] = W[2]; px[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  const R = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  R('#3a2418', 4, 3, 5, 8); // frame
  R('#b0703c', 5, 4, 3, 6); // door
  R('#d0925a', 5, 4, 3, 1); // top light
  R('#ffd34a', 7, 7, 1, 1); // knob
  R('#2fb8c8', 10, 7, 4, 1); // arrow: shaft + triangular head
  R('#2fb8c8', 12, 5, 1, 5);
  R('#2fb8c8', 13, 6, 1, 3);
  SPR_CACHE.set('bb_door', c);
}

function initCast(img) {
  sprImg = img;
  patchSprites();
  // music notes from the pack replace the procedural ones
  NOTE_SPRITES.length = 0;
  for (let i = 0; i < 4; i++) NOTE_SPRITES.push(sprCanvas(`fx_note${i}`));
  initBagUi();
  giveItem('phones');
  updateBagBtn();
}
