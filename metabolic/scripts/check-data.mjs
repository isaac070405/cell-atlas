// Data gate. Run: node scripts/check-data.mjs
// 1. Every cited source exists in data/citations.json and none is pending.
// 2. Node ids are unique, groups exist, link keys use a known prefix and diag: links name a diagram.
// 3. Zoom views: parts name real centres in centres.json, routes name parts of their complex and measured distances. Edge points stay inside the viewBox, and every interface string used by the page exists in en and zh-Hant.
import { readFileSync, existsSync } from 'node:fs';
const read = p => JSON.parse(readFileSync(new URL(`../data/${p}`, import.meta.url)));
const { diagrams, groups } = read('diagrams.json'), { citations } = read('citations.json'), { strings } = read('i18n.json'), { shapes: shapes0 } = read('shapes.json'), centres0 = read('centres.json'), { shapes: shapes1 } = read('thylakoid-shapes.json'), centres1 = read('thylakoid-centres.json'), { shapes: shapes2 } = read('signalling-shapes.json');
const shapes = { ...shapes0, ...shapes1, ...shapes2 }, centres = { complexes: { ...centres0.complexes, ...centres1.complexes }, molecules: { ...centres0.molecules, ...centres1.molecules } };
let fail = 0;
const bad = m => { fail++; console.log('FAIL', m); };

const pending = Object.entries(citations).filter(([, c]) => c.status !== 'verified' && c.status !== 'abstract-only');
pending.forEach(([id]) => bad(`citation ${id} is pending`));
console.log(`citations: ${Object.keys(citations).length}, pending: ${pending.length}`);
for (const [id, c] of Object.entries(citations)) for (const k of ['source', 'detail', 'species', 'method', 'year']) if (!c[k]) bad(`citation ${id}: no ${k}`);

const PREFIXES = ['pdb', 'cell', 'diag'];
const ids = new Set(diagrams.map(d => d.id));
if (ids.size !== diagrams.length) bad('duplicate diagram id');
const bi = (o, where) => { for (const l of ['en', 'zh-Hant']) if (typeof o?.[l] !== 'string') bad(`${where}: missing ${l}`); };
const used = new Set();
for (const d of diagrams) {
  if (!groups.some(g => g.id === d.group)) bad(`${d.id}: group ${d.group} missing`);
  bi(d.name, `${d.id} name`); bi(d.summary, `${d.id} summary`);
  const nid = d.nodes.map(n => n.id);
  if (new Set(nid).size !== nid.length) bad(`${d.id}: duplicate node id`);
  for (const c of [...(d.cite ?? []), ...d.nodes.flatMap(n => n.cite ?? [])]) { used.add(c); if (!citations[c]) bad(`${d.id}: cite ${c} missing`); }
  for (const n of d.nodes) {
    bi(n.name, `${d.id} ${n.id} name`); bi(n.text, `${d.id} ${n.id} text`);
    if (!n.cite?.length) bad(`${d.id} ${n.id}: no citation`);
    for (const l of n.links ?? (n.link ? [n.link] : [])) {
      const [p, rest] = [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1)];
      if (!PREFIXES.includes(p)) bad(`${d.id} ${n.id}: link ${l}`);
      if (p === 'diag' && !ids.has(rest)) bad(`${d.id} ${n.id}: link ${l} names no diagram`);
    }
  }
  for (const n of d.nodes.filter(n => n.shape)) {
    const sh = shapes[n.shape];
    if (!sh) { bad(`${d.id} ${n.id}: shape ${n.shape} is not in shapes.json`); continue; }
    if (!existsSync(new URL(`../${sh.img.src}`, import.meta.url))) bad(`${d.id} ${n.id}: picture ${sh.img.src} is missing`);
    const [x0, x1, y0, y1] = [n.ox + sh.u[0], n.ox + sh.u[1], n.oy + sh.v[0], n.oy + sh.v[1]];
    if (x0 < 0 || y0 < 0 || x1 > d.viewBox[0] || y1 > d.viewBox[1]) bad(`${d.id} ${n.id}: picture leaves the viewBox`);
  }
  // zoom views: every part of a complex names real centres or a molecule, and every route step has a measured distance when it joins two centres
  const byId = Object.fromEntries(d.nodes.map(n => [n.id, n]));
  for (const n of d.nodes.filter(n => n.parent)) {
    const par = byId[n.parent], cx = centres.complexes[n.parent];
    if (!par?.zoom || !cx) { bad(`${d.id} ${n.id}: parent ${n.parent} is not a zoomable complex`); continue; }
    if (n.kind === 'centre') for (const r of n.refs ?? []) if (!cx.centres[r]) bad(`${d.id} ${n.id}: centre ${r} is not in centres.json for ${n.parent}`);
    if (n.kind === 'ligand') { if (!centres.molecules[n.mol]) bad(`${d.id} ${n.id}: molecule ${n.mol} is not in centres.json`); if (!(n.at || cx.marks?.[n.mark])) bad(`${d.id} ${n.id}: no position`); }
    if (!['centre', 'ligand'].includes(n.kind)) bad(`${d.id} ${n.id}: kind ${n.kind} under a complex`);
  }
  for (const n of d.nodes.filter(n => n.zoom)) if (!n.shape || !centres.complexes[n.id] || (!d.routes?.[n.id] && !n.tintOnly)) bad(`${d.id} ${n.id}: zoom needs a shape, centres and a route`);
  for (const n of d.nodes.filter(n => n.states)) for (const st of n.states) { const sh = shapes[st.shape]; if (!sh?.img || !sh.sub || sh.fview?.sites?.length !== 3 || typeof sh.fview.gamma !== 'number') bad(`${d.id} ${n.id}: state ${st.id} needs a picture, a subunit picture and a matrix view`); }
  for (const n of d.nodes.filter(n => n.tint)) { const sub = shapes[n.shape]?.sub; if (!sub) bad(`${d.id} ${n.id}: tint needs a subunit picture`); else { if (!existsSync(new URL(`../${sub.src}`, import.meta.url))) bad(`${d.id} ${n.id}: picture ${sub.src} is missing`); for (const t of n.tint.parts) if (!sub.parts.some(q => q.id === t.id)) bad(`${d.id} ${n.id}: tint part ${t.id} is not in the picture`); } }
  for (const n of d.nodes.filter(n => n.kind === 'carrier' && n.mol)) for (const m of [n.mol, ...(n.forms ?? []).map(f => f.mol)]) if (!centres.molecules[m]) bad(`${d.id} ${n.id}: molecule ${m} is not in centres.json`);
  for (const [cid, e] of Object.entries(d.electrons ?? {})) { if (!d.routes?.[cid] || !(e.n >= 1)) bad(`${d.id} electrons ${cid}: needs a route and a count`); bi(e.end, `${d.id} electrons ${cid} end`); }
  for (const [cid, routes] of Object.entries(d.routes ?? {})) for (const r of routes) {
    for (const id of r.nodes) if (byId[id]?.parent !== cid) bad(`${d.id} route ${cid}/${r.id}: ${id} is not a part of ${cid}`);
    for (const [k, dk] of Object.entries(r.keys ?? {})) { if (!(dk in (centres.complexes[cid]?.dist ?? {}))) bad(`${d.id} route ${cid}/${r.id}: no distance ${dk}`); const [a, b] = k.split('>'); if (!r.nodes.includes(a) || !r.nodes.includes(b)) bad(`${d.id} route ${cid}/${r.id}: step ${k} is not on the route`); }
  }
  for (const e of d.edges) for (const [x, y] of e.pts) if (x < 0 || y < 0 || x > d.viewBox[0] || y > d.viewBox[1]) bad(`${d.id}: edge point ${x},${y} outside the viewBox`);
  for (const l of d.labels) bi(l.text, `${d.id} label`);
  for (const l of d.legend ?? []) bi(l.label, `${d.id} legend`);
}
for (const id of Object.keys(citations)) if (!used.has(id)) bad(`citation ${id} is not used by any diagram`);
for (const [k, v] of Object.entries(strings)) bi(v, `string ${k}`);
import { spawnSync } from 'node:child_process';
const stamps = spawnSync(process.execPath, [new URL('./stamp-assets.mjs', import.meta.url).pathname, '--check'], { encoding: 'utf8' });
if (stamps.status) bad(stamps.stdout.trim());
console.log(`diagrams: ${diagrams.length}, groups: ${groups.length}`);
console.log(fail ? `${fail} problem(s)` : 'all checks pass');
process.exit(fail ? 1 : 0);
