// Stage 2 and 3 gate. Run: node scripts/check-data.mjs
// 1. Every fraction cites a registered source; counts "pending" citations (stage 2 pass = 0).
// 2. Every link edge uses a known site prefix.
// 3. Model volumes match the data table within 2 percentage points (stage 3 pass).
import { readFileSync } from 'node:fs';
import { buildModel, renderedShare, crowded, target } from '../js/cellmodel.js';

const read = p => JSON.parse(readFileSync(new URL(`../data/${p}`, import.meta.url)));
const cat = read('catalog.json'), { citations } = read('citations.json'), links = read('links.json');
let fail = 0;
const bad = m => { fail++; console.log('FAIL', m); };

const pending = Object.entries(citations).filter(([, c]) => c.status !== 'verified' && c.status !== 'abstract-only');
console.log(`citations: ${Object.keys(citations).length}, pending: ${pending.length}`);
pending.forEach(([id]) => bad(`citation ${id} is pending`));

for (const c of cat.cells.filter(c => !c.schematic || c.fractions)) {
  if (c.data && !citations[c.data]) bad(`${c.id}: data cite ${c.data} missing`);
  if (!c.fractions?.length) bad(`${c.id}: no fractions`);
  if (c.shapeCite && !citations[c.shapeCite]) bad(`${c.id}: shape cite ${c.shapeCite} missing`);
  const sum = (c.fractions ?? []).filter(f => !f.negligible && !f.text).reduce((s, f) => s + target(f), 0);
  if (sum > 100.5) bad(`${c.id}: fractions sum to ${sum.toFixed(1)}%`);
}
for (const s of cat.structures) for (const k of [].concat(s.cite)) if (!citations[k]) bad(`${s.id}: cite ${k} missing`);
for (const e of links.edges) for (const k of [e.from, ...e.to]) if (!links.targets[k.split(':')[0]]) bad(`link key ${k}`);
{ const ids = { atom: read('atoms.json').models, org: read('organelles.json').models };
  for (const e of links.edges) for (const k of [e.from, ...e.to]) { const [p, id] = k.split(/:(.*)/); if (ids[p] && !ids[p].some(m => m.id === id)) bad(`link ${k}: no model`); } }

// Organelle and atom models: citations resolve, parts unique, bond indices valid, bond length matches the covalent-radius sum
const tis = read('tissues.json');
for (const t of tis.tissues) {
  if (!t.category) bad(`tissue ${t.id}: no category`);
  if (new Set(t.parts.map(p => p.id)).size !== t.parts.length) bad(`tissue ${t.id}: duplicate part id`);
  for (const p of t.parts) for (const c of p.cite ?? []) if (!citations[c]) bad(`tissue ${t.id} ${p.id}: cite ${c} missing`);
  for (const [k, v] of Object.entries(t.aliases ?? {})) if (!t.parts.some(p => p.id === v)) bad(`tissue ${t.id}: alias ${k} -> ${v} not a part`);
}
for (const e of links.edges) for (const k of [e.from, ...e.to]) if (k.startsWith('tis:') && !tis.tissues.some(t => t.id === k.slice(4) || t.aliases?.[k.slice(4)])) bad(`link ${k}: no tissue model`);

const tp = read('tour-points.json').structures;
// Domain ranges: known citation, ordered ranges, hex colours, no overlap within a chain
for (const [id, st] of Object.entries(tp)) {
  if (!st.domains) continue;
  for (const k of [].concat(st.domains.cite)) if (!citations[k]) bad(`${id}: domains cite ${k} missing`);
  const it = st.domains.items;
  for (const d of it) {
    const chs = d.chains ?? [d.chain];
    if (!(d.first <= d.last) || !/^#[0-9A-Fa-f]{6}$/.test(d.color) || !chs.length || chs.some(c => !c)) bad(`${id}: domain ${d.id} range, colour or chain`);
    for (const o of it) if (o !== d && (o.chains ?? [o.chain]).some(c => chs.includes(c)) && d.first <= o.last && o.first <= d.last) bad(`${id}: domains ${d.id} and ${o.id} overlap`);
  }
}
for (const e of links.edges) for (const k of [e.from, ...e.to]) if (k.startsWith('diag:') && !/^[a-z0-9-]+$/.test(k.slice(5))) bad(`link ${k}: bad diagram id`);
{ const nf = read('nutrient-fate.json');   // Nutrient fate: every part has a tab, a title and references that exist
  if (nf.REFS.length !== nf.REFDOI.length) bad(`nutrient-fate: ${nf.REFS.length} references but ${nf.REFDOI.length} DOIs`);
  const ids = new Set(nf.D.map(d => d.id));
  if (ids.size !== nf.D.length) bad('nutrient-fate: duplicate part id');
  for (const d of nf.D) for (const n of d.refs ?? []) if (!(n >= 1 && n <= nf.REFS.length)) bad(`nutrient-fate ${d.id}: reference ${n} missing`);
  for (const s of nf.SECTIONS) for (const g of s.groups) for (const id of g.ids) if (!ids.has(id)) bad(`nutrient-fate: tab ${id} has no part`);
}
const orgs0 = read('organelles.json');
const i18n = read('i18n.json');
for (const s of cat.structures) if (s.group && !i18n.strings[`section.${s.group}`]) bad(`${s.id}: no section.${s.group} string`);

// Subunit lists (data/subunits.json): one entry per catalog structure, accessions well formed and unique per entity name
{ const su = read('subunits.json');
  if (!citations[su.cite]) bad(`subunits: cite ${su.cite} missing`);
  for (const s of cat.structures) {
    const rows = su.structures[s.id];
    if (!rows?.length) { bad(`subunits: ${s.id} has no entities`); continue; }
    for (const e of rows) {
      if (!e.name || !e.length || !e.copies) bad(`subunits ${s.id}: entity ${e.name} lacks name, length or copies`);
      if (e.uniprot && !/^[A-Z][0-9][A-Z0-9]{3}[0-9]$|^[A-NR-Z][0-9]([A-Z][A-Z0-9]{2}[0-9]){1,2}$/.test(e.uniprot)) bad(`subunits ${s.id}: accession ${e.uniprot}`);
      if (e.uniprot && !e.entry) bad(`subunits ${s.id}: ${e.uniprot} has no UniProt entry name`);
    }
  }
  for (const k of ['summary', 'nouniprot', 'rna']) if (!i18n.strings[`subunits.${k}`]) bad(`no subunits.${k} string`);
  console.log(`subunits: ${Object.keys(su.structures).length} structures, ${Object.values(su.structures).reduce((n, r) => n + r.length, 0)} entities`);
}
const loc = read('protein-location.json');
if (!citations[loc.cite]) bad(`protein-location: cite ${loc.cite} missing`);
for (const [g, e] of Object.entries(loc.genes)) if (!citations[loc.citeUniprot]) bad(`protein-location: cite ${loc.citeUniprot} missing`);
for (const [g, e] of Object.entries(loc.genes)) if (!['Enhanced', 'Supported', 'Approved', 'Uncertain', 'Experimental', 'Annotated'].includes(e.reliability) || !e.main.length && !e.additional.length) bad(`protein-location ${g}: reliability or location`);
if (loc.hpaVersion !== null && !/^\d{2}$/.test(String(loc.hpaVersion))) bad(`protein-location: hpaVersion ${loc.hpaVersion} is not a two-digit Atlas version`);
if (loc.hpaVersion === null) console.warn('protein-location: hpaVersion unset, gene links use www.proteinatlas.org');
const atl = read('atlas-tables.json');
for (const id of [atl.cite, atl.citeTissue]) if (!citations[id]) bad(`atlas-tables: cite ${id} missing`);
for (const [id, names] of Object.entries(atl.organelle.map)) {
  if (!orgs0.models.some(m => m.id === id)) bad(`atlas-tables: organelle ${id} missing`);
  for (const n of names) if (!atl.organelle.locations[n]) bad(`atlas-tables: location ${n} missing`);
}
for (const t of atl.tissue) for (const c of t.cards) if (!(c.kind === 'cell' ? cat.cells : tis.tissues).some(m => m.id === c.id)) bad(`atlas-tables: ${c.kind} ${c.id} missing`);
const rbm = read('ribosome-model.json');
for (const id of [rbm.cite, rbm.citeTrna]) if (!citations[id]) bad(`ribosome-model: cite ${id} missing`);
if (!orgs0.models.some(m => m.id === 'ribosome')) bad('ribosome-model: no ribosome model in organelles.json');
const rbmSets = { ...Object.fromEntries(Object.entries(rbm.cloud).map(([k, v]) => [`cloud ${k}`, v])), ...Object.fromEntries(Object.entries(rbm.ions).map(([k, v]) => [`ions ${k}`, v])),
  ...Object.fromEntries(Object.entries(rbm.mods).flatMap(([k, o]) => Object.entries(o).map(([u, v]) => [`mods ${k} ${u}`, v]))) };
for (const [k, pts] of Object.entries(rbmSets)) if (!pts.length || pts.some(p => p.length !== 3 || p.some(v => !Number.isFinite(v)))) bad(`ribosome-model: ${k} has bad points`);
for (const m of orgs0.models) for (const id of [...(m.cites ?? []), ...m.parts.flatMap(p => p.cite ?? [])]) if (!citations[id]) bad(`organelle model ${m.id}: cite ${id} missing`);
console.log(`protein locations: ${Object.values(loc.genes).filter(e => e.used !== false).length} used, ${Object.values(loc.genes).filter(e => e.used === false).length} kept unused`);
const cdm = read('cell-death-model.json');
for (const id of cdm.cite) if (!citations[id]) bad(`cell-death-model: cite ${id} missing`);
if (!orgs0.models.some(m => m.id === 'cell-death')) bad('cell-death-model: no cell-death model in organelles.json');
for (const [k, pts] of Object.entries(cdm.cloud)) if (!pts.length || pts.some(p => p.length !== 3 || p.some(v => !Number.isFinite(v)))) bad(`cell-death-model: cloud ${k} has bad points`);
const mm = read('membrane-model.json'), mmModels = orgs0.models.filter(m => m.patch);
if (mmModels.map(m => m.patch).sort().join() !== 'mito,ne,pm') bad('membrane-model: need one model each for pm, mito and ne in organelles.json');
else {
  const finite = pts => pts.length % 3 === 0 && pts.every(Number.isFinite);
  const partIds = new Set(mmModels.flatMap(m => m.parts.map(p => p.id)));
  for (const m of mmModels) if (m.lazy !== 'data/membrane-model.json') bad(`membrane-model: ${m.id} lazy file`);
  for (const [t, ty] of Object.entries(mm.types)) {
    if (!ty.fp?.length) bad(`membrane-model: type ${t} has no footprint`);
    for (const g of ty.groups) {
      if (!partIds.has(g.part)) bad(`membrane-model: type ${t} part ${g.part} not in organelles.json`);
      if (!g.pts.length || !finite(g.pts)) bad(`membrane-model: type ${t} group ${g.part} has bad points`);
    }
  }
  for (const pa of mm.patches) for (const i of pa.inst) if (!mm.types[i.t]) bad(`membrane-model: patch ${pa.id} uses unknown type ${i.t}`);
  for (const g of mm.npc.groups) if (!partIds.has(g.part) || !g.pts.length || !finite(g.pts)) bad(`membrane-model: npc group ${g.part} bad`);
  for (const k of ['sun', 'kash']) if (!finite(mm.linc[k])) bad(`membrane-model: linc ${k} has bad points`);
  console.log(`membrane model: ${Object.keys(mm.types).length} protein types, ${mm.patches.reduce((n, p) => n + p.inst.length, 0)} copies`);
}
const fam = read('bcl2-compare.json');
if (!citations[fam.cite]) bad(`bcl2-compare: cite ${fam.cite} missing`);
for (const m of fam.members) {
  if (m.structure && !cat.structures.some(s => s.id === m.structure)) bad(`bcl2-compare ${m.id}: structure ${m.structure} not in catalog`);
  if (m.peptideOnly > m.entries) bad(`bcl2-compare ${m.id}: peptideOnly above entries`);
  if (m.xray + m.nmr + m.cryoem !== m.entries) bad(`bcl2-compare ${m.id}: methods ${m.xray + m.nmr + m.cryoem} vs entries ${m.entries}`);
  if (m.firstRelease > m.lastRelease) bad(`bcl2-compare ${m.id}: release years`);
}
console.log(`bcl2 compare members: ${fam.members.length}`);
console.log(`tissue models: ${tis.tissues.length}`);
const orgs = read('organelles.json'), atoms = read('atoms.json');
for (const m of orgs.models) {
  if (m.compartment && !cat.compartments.some(c => c.id === m.compartment)) bad(`organelle ${m.id}: compartment ${m.compartment} missing`);
  if (new Set(m.parts.map(p => p.id)).size !== m.parts.length) bad(`organelle ${m.id}: duplicate part id`);
}
for (const m of atoms.models) {
  for (const c of m.cites) if (!citations[c]) bad(`atom ${m.id}: cite ${c} missing`);
  const ids = new Set(m.parts.map(p => p.id));
  m.atoms.forEach(a => { if (!ids.has(a.part ?? a.el) || !atoms.elements[a.el]) bad(`atom ${m.id}: ${a.part ?? a.el} has no part or element`); });
  for (const [i, j] of m.bonds) {
    const a = m.atoms[i], b = m.atoms[j];
    if (!a || !b) { bad(`atom ${m.id}: bond ${i}-${j}`); continue; }
    if (m.geometry === 'computed') continue;   // computed conformers are not radius sums
    const len = Math.hypot(...a.xyz.map((v, k) => v - b.xyz[k])), want = atoms.elements[a.el].covalent + atoms.elements[b.el].covalent;
    if (Math.abs(len - want) > 0.01) bad(`atom ${m.id}: bond ${a.el}-${b.el} ${len.toFixed(3)} vs ${want.toFixed(3)}`);
  }
}
console.log(`organelle models: ${orgs.models.length}, atom models: ${atoms.models.length}`);

console.log('\nstage 3: model volume vs data (percentage points)');
for (const cell of cat.cells.filter(c => !c.schematic)) {  // schematic cells draw their own model
  const m = buildModel(cell);
  const share = renderedShare(m);
  const cr = crowded(m);
  console.log(`${cell.id}  remainder ${m.remainder}%${cr.length ? `  crowded: ${cr.join(', ')}` : ''}`);
  for (const f of cell.fractions.filter(f => !f.negligible && m.declared[f.org] != null)) {
    const want = target(f), got = m.declared[f.org], diff = Math.abs(want - got);
    const lo = Array.isArray(f.value) ? f.value[0] : want, hi = Array.isArray(f.value) ? f.value[1] : want;
    console.log(`  ${f.org.padEnd(16)} data ${String(want).padStart(5)}  model ${got.toFixed(2).padStart(6)}  drawn ${String(share[f.org] ?? 0).padStart(6)}  ${diff <= 2 && got >= lo - 2 && got <= hi + 2 ? 'ok' : 'FAIL'}`);
    if (diff > 2) bad(`${cell.id} ${f.org}: ${got.toFixed(2)} vs ${want}`);
  }
}
console.log(fail ? `\n${fail} failure(s)` : '\nall checks pass');
process.exit(fail ? 1 : 0);
