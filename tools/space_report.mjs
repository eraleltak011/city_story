// Prints the space report of every map: narrow passages, unreachable floor and spots.
//   node tools/space_report.mjs [mapId ...] [--limit 24] [--json]
import { loadWorld } from '../tests/harness.mjs';

const args = process.argv.slice(2);
const li = args.indexOf('--limit');
const limit = li >= 0 ? Number(args[li + 1]) : undefined;
const json = args.includes('--json');
const ids = args.filter((a, i) => !a.startsWith('--') && (li < 0 || i !== li + 1));
const W = loadWorld();
const MAPS = W.g('MAPS'), spaceReport = W.g('spaceReport');
const out = {};
for (const m of Object.values(MAPS)) {
  if (ids.length && !ids.includes(m.id)) continue;
  const r = spaceReport(m, { limit });
  // how much floor the feet can reach, and how much of it is comfortable
  const sp = r.sp;
  let reach = 0, w24 = 0, w40 = 0;
  for (let i = 0; i < sp.gw * sp.gh; i++) if (sp.reach[i]) { reach++; if (sp.width[i] >= 24) w24++; if (sp.width[i] >= 40) w40++; }
  r.metrics = { reach, w24: Math.round((w24 / reach) * 100), w40: Math.round((w40 / reach) * 100), tight: r.narrow.filter((n) => n.width < 16).length };
  delete r.sp;
  out[m.id] = r;
}
if (args.includes('--metrics')) {
  console.log('map         reachable  >=24px  >=40px  <16px passages');
  for (const [id, r] of Object.entries(out)) console.log(`${id.padEnd(12)}${String(r.metrics.reach).padStart(9)}${(r.metrics.w24 + '%').padStart(8)}${(r.metrics.w40 + '%').padStart(8)}${String(r.metrics.tight).padStart(8)}`);
} else if (json) console.log(JSON.stringify(out, null, 1));
else {
  for (const [id, r] of Object.entries(out)) {
    console.log(`\n## ${id}`);
    for (const n of r.narrow) console.log(`  narrow ${String(n.width).padStart(3)}px ${n.dir.padEnd(10)} [${n.rect.join(', ')}]`);
    if (r.nooks.length) console.log(`  (${r.nooks.length} nooks: dead ends narrower than ${limit || 24}px, e.g. between stools)`);
    for (const p of r.pockets) console.log(`  unreachable floor  ${p.area} cells [${p.rect.join(', ')}]`);
    for (const s of r.spots) console.log(`  unreachable spot  ${s.id}${s.obj ? `#${s.obj}` : ''} at (${s.at.join(', ')})`);
    if (!r.narrow.length && !r.pockets.length && !r.spots.length) console.log('  ok');
  }
}
