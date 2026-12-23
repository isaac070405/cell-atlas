import { readUrl, setState, onChange, getState, levelInfo, NUT_VIEWS } from './state.js';
import { loadStrings, setLang, getLang, applyStatic, html, text, esc } from './i18n.js';
import { buildRuler, renderRuler } from './ruler.js';
import { deriveEdges, mergeEdges } from './derive.js';
import { initCompare, renderCompare, renderChart, columnCells, resolve, valueText, comp } from './compare.js';
import { buildModel, crowded } from './cellmodel.js';
import { showStructure, setDomainMap } from './molview.js';

// An old ?diagram=<id>&sel=<part> link opens the Metabolic Pathway Diagram site (metabolic/)
const oldDiagram = new URLSearchParams(location.search);
if (/^[a-z0-9-]+$/.test(oldDiagram.get('diagram') ?? '')) {
  location.replace(oldDiagram.get('diagram') === 'nutrient-absorption' ? './?view=absorption' : `./metabolic/?diagram=${oldDiagram.get('diagram')}${/^[a-z0-9-]+$/.test(oldDiagram.get('sel') ?? '') ? `&sel=${oldDiagram.get('sel')}` : ''}`);
  await new Promise(() => {});
}

const lazyFiles = {};   // one fetch per lazy data file, shared by the models that read it
const load = p => fetch(p).then(r => { if (!r.ok) throw new Error(`${p}: HTTP ${r.status}`); return r.json(); });
// Data files come from one origin; a failed one leaves nothing to draw, so say so instead of showing a blank page
function bootFailed(err) {
  console.error('Cell Atlas data failed to load', err);
  const el = document.getElementById('vp-empty');
  if (!el) return;
  el.setAttribute('role', 'alert');
  el.innerHTML = 'Cell Atlas could not load its data. Check your connection and reload the page.<br>細胞圖譜無法載入資料。請檢查網絡連線後重新載入頁面。';
}
let data;
try {
  data = await Promise.all([
    load('data/catalog.json'), load('data/citations.json'), load('data/links.json'), load('data/tour-points.json'), load('data/anatomy.json'), load('data/tissues.json'), load('data/organelles.json'), load('data/atoms.json'), load('data/protein-location.json'), load('data/atlas-tables.json'), load('data/ribosome-model.json'), load('data/cell-death-model.json'), load('data/bcl2-compare.json'), load('data/subunits.json'),
  ]);
} catch (err) { bootFailed(err); throw err; }
const [catalog, { citations }, links, tours, anatomy, tissues, organelles, atoms, ploc, atlas, ribosome, cellDeath, bcl2, subunits] = data;
organelles.models.find(m => m.id === 'ribosome').cloud = ribosome;
organelles.models.find(m => m.id === 'cell-death').cloud = cellDeath;
// Genes the Atlas grades below Approved stay in the file with `used: false` and are not shown
ploc.unused = Object.fromEntries(Object.entries(ploc.genes).filter(([, e]) => e.used === false));
ploc.genes = Object.fromEntries(Object.entries(ploc.genes).filter(([, e]) => e.used !== false));
const $ = id => document.getElementById(id);
// Cell types: colour is the --kind-* token, group is the domain-level class
const KINDS = [
  { id: 'animal', hex: '#C62828', group: 'eukaryote' }, { id: 'plant', hex: '#2E7D32', group: 'eukaryote' }, { id: 'fungal', hex: '#795548', group: 'eukaryote' }, { id: 'protist', hex: '#FFB300', group: 'eukaryote' },
  { id: 'bacterial', hex: '#00ACC1', group: 'prokaryote' }, { id: 'archaeal', hex: '#E96035', group: 'prokaryote' }, { id: 'virus', hex: '#8E24AA', group: 'noncellular' },
];
const GROUPS = ['noncellular', 'prokaryote', 'eukaryote'];
const kindLegend = () => `<h3>${html('legend.title')}</h3>` + GROUPS.map(g => `<div class="kl-group"><span>${html('group.' + g)}</span>${KINDS.filter(k => k.group === g).map(k => `<span class="kl-item" style="--k:var(--kind-${k.id})"><span class="sw"></span>${html('kind.' + k.id)}</span>`).join('')}</div>`).join('');
initCompare(catalog, bcl2);

// Theme: follows the system until the person picks one
const THEME = 'hb.theme';
try { const t = localStorage.getItem(THEME); if (t) document.documentElement.dataset.theme = t; } catch {}
$('theme-btn').addEventListener('click', () => {
  const dark = getComputedStyle(document.documentElement).colorScheme === 'dark';
  const next = dark ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(THEME, next); } catch {}
});

// Language
try { setLang(await loadStrings()); } catch (err) { bootFailed(err); throw err; }
// the embedded 3D Anatomy Model follows the language switch (anatomy/zh-hant.js reads it)
const sendLang = () => { const f = $('vp-anatomy'); if (f && f.contentWindow) f.contentWindow.postMessage({ type: 'lang', lang: getLang() }, location.origin); };
document.querySelectorAll('[data-lang-set]').forEach(b => b.addEventListener('click', () => {
  setLang(b.dataset.langSet);
  sendLang();
  render(getState());
}));

buildRuler();
onChange(render);

$('mol-domain').addEventListener('change', e => setDomainMap($('mol'), e.target.checked).catch(err => console.warn('Mol* look failed', err)));
$('tour-bar').addEventListener('click', e => {
  const b = e.target.closest('button[data-tour]');
  if (b) setState({ tour: b.dataset.tour || null });
});

$('vp-queue').addEventListener('click', e => {
  const b = e.target.closest('button[data-kind]');
  if (!b) return;
  if (b.dataset.kind === 'tpart') return setState({ selection: getState().selection === b.dataset.id ? null : b.dataset.id });
  if (b.dataset.kind === 'part') return setState({ anat: getState().anat === b.dataset.id ? null : b.dataset.id });
  setState(b.dataset.kind === 'cell' ? { cell: b.dataset.id, pdb: null } : { pdb: b.dataset.id });
});
$('chart-body').addEventListener('click', e => {
  const b = e.target.closest('button[data-kind="tpart"]');
  if (b) setState({ selection: getState().selection === b.dataset.id ? null : b.dataset.id });
});
const nutViewOf = id => ['absorption', 'signal', 'fate'].includes(id) ? id : /^(villus|carb-lipid|amino-acids|synergy|vitamins|minerals)$/.test(id) ? 'absorption' : /^(hormones|glp1|insulin|leptin)/.test(id) ? 'signal' : 'fate';   // the page reports the exact section once it loads
const NUT_START = { absorption: 'villus', signal: 'hormones', fate: 'body' };   // first part of each section of the page
const NUT_SEC = ['absorption', 'signal', 'fate'];
let nutView = null, nutLoading = false, nutAt = null;   // the Nutrient fate module loads the first time one of its parts opens
$('vp-switch').addEventListener('click', e => {
  const b = e.target.closest('button[data-view]');
  if (b) setState({ view: b.dataset.view, nutPage: null });
});
// the module reports each part it shows, so the switch follows a click inside it
function onNutrientPage({ id, sec }) {
  nutAt = id;
  const view = NUT_SEC[sec] ?? 'absorption';
  if (getState().nutPage !== id || getState().view !== view) setState({ view, nutPage: id });
}
async function showNutrient(id) {
  if (!nutView && !nutLoading) {
    nutLoading = true;
    try {
      const [mod, data] = await Promise.all([import('./nutrient.js'), load('data/nutrient-fate.json')]);
      nutView = mod.mount($('vp-nutrient'), data, onNutrientPage);
    } catch (err) { console.error('Nutrient fate failed to load', err); nutLoading = false; return; }
    nutLoading = false;
  }
  if (nutView) { nutAt = id; nutView.show(id); }
}
$('vp-compare').addEventListener('click', e => {
  const k = e.target.closest('button[data-cmp]');
  if (k) return setState({ cmp: k.dataset.cmp });
  const m = e.target.closest('button[data-muscle]');
  if (m) {
    const s = getState();
    // Keep the muscle column selected when it was the selected cell
    const wasMuscle = catalog.muscleTypes.includes(s.cell);
    return setState({ muscle: m.dataset.muscle, ...(wasMuscle ? { cell: m.dataset.muscle } : {}) });
  }
  const c = e.target.closest('button[data-cell]');
  if (c) return setState({ cell: c.dataset.cell, pdb: null });
});
// Card and compare chips that point inside this site change state instead of reloading
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-pdb], a[data-cell], a[data-anat], a[data-tissue], a[data-org], a[data-sys], a[data-atom], a[data-view-go]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  if (a.dataset.viewGo) return setState({ level: 'cell', view: nutViewOf(a.dataset.viewGo), nutPage: ['absorption', 'signal', 'fate'].includes(a.dataset.viewGo) ? null : a.dataset.viewGo });
  if (a.dataset.anat) return setState({ level: 'organ', anat: a.dataset.anat });
  if (a.dataset.org) return setState({ level: 'organelle', anat: a.dataset.org, selection: null });
  if (a.dataset.atom) return setState({ level: 'atom', anat: a.dataset.atom, selection: null });
  if (a.dataset.sys) return setState({ level: 'system', anat: a.dataset.sys });
  if (a.dataset.tissue) return setState({ level: 'tissue', anat: a.dataset.tissue, selection: a.dataset.sel || null });
  setState(a.dataset.pdb ? { pdb: a.dataset.pdb } : { cell: a.dataset.cell, pdb: null });
});

// 3D cell: Three.js loads the first time a cell is shown
let view = null, viewInit = null, viewFailed = false, shown = null;
const orgColours = () => Object.fromEntries(catalog.compartments.map(c => [c.id, getComputedStyle(document.documentElement).getPropertyValue(c.token).trim()]));
async function sync3d(cell, selection) {
  const vp = $('vp-cell');
  if (viewFailed) return;
  try {
    // One creation shared by every call that arrives while Three.js loads; a second call would append a second canvas.
    view ??= await (viewInit ??= (async () => {
      $('cell3d-note').textContent = text('cell3d.loading');
      const { createCellView } = await import('./cell3d.js');
      const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
      const v = await createCellView($('cell3d'), { membraneColor: css('--org-cytosol') || undefined, selectColor: css('--select') || undefined, onPick: org => setState({ selection: org === getState().selection ? null : org }) });
      v.attachSlice($('xsec-canvas'), { background: css('--paper-raised') || undefined });
      const cutNow = () => v.setClip(+$('cut').value, $('xsec-3d').checked);
      $('cut').addEventListener('input', cutNow);
      $('xsec-3d').addEventListener('change', cutNow);
      $('cell-reset').addEventListener('click', () => { shown = null; $('cut').value = 50; $('xsec-3d').checked = true; sync3d(catalog.cells.find(c => c.id === getState().cell), getState().selection); });
      return v;
    })());
    if (shown !== cell.id) {
      const m = buildModel(cell);
      const warn = crowded(m);
      view.show(m, orgColours());
      $('cut').value = 50;
      view.setClip(50, $('xsec-3d').checked);
      $('xsec-legend').innerHTML = view.legend().map(l => `<li><span class="sw" style="background:${l.color}"></span><span>${html(comp(l.org)?.name ?? l.org)}</span></li>`).join('');
      $('cell3d-note').innerHTML = `${html('cell3d.hint')}${warn.length ? `<br>${html('cell3d.crowded')}` : ''}`;
      shown = cell.id;
    }
    view.select(selection && cell.fractions?.some(f => f.org === selection || comp(f.org)?.members?.includes(selection)) ? selection : null);
  } catch (err) {
    viewFailed = true;
    console.warn('3D cell unavailable', err);
    $('cell3d').hidden = true; $('cell3d-note').innerHTML = html('cell3d.nowebgl');
  }
}

// System and organ levels: the picker sets s.anat; the model shows only that system or organ.
// Tissue level: the picker sets s.anat to a tissue id and s.selection to a part of it; js/tissue3d.js draws it.
const partsFor = level => level === 'system' ? anatomy.systems : level === 'organ' ? anatomy.organs : level === 'tissue' ? tissues.tissues : level === 'organelle' ? organelles.models : level === 'atom' ? atoms.models : [];
let modelReady = false, lastShow = null;
addEventListener('message', e => {
  if (e.origin === location.origin && e.data?.type === 'embed-ready') { modelReady = true; sendLang(); if (lastShow) $('vp-anatomy').contentWindow.postMessage(lastShow, location.origin); }
});
$('vp-anatomy').addEventListener('load', () => { modelReady = false; });
function showInModel(s) {
  const part = partsFor(s.level).find(p => p.id === s.anat);
  // Body level: the whole body with every original panel. System or organ with nothing picked: the whole body, panels hidden.
  const msg = s.level === 'body' ? { type: 'show', systems: null, match: null, mode: 'body' }
    : !part ? { type: 'show', systems: null, match: null, mode: 'system' }
    : s.level === 'system' ? { type: 'show', systems: part.keys, match: null, mode: 'system' }
    : { type: 'show', systems: part.keys, match: part.match, mode: 'organ', frame: part.frame ?? null };
  if (JSON.stringify(msg) === JSON.stringify(lastShow)) return;
  lastShow = msg;
  if (modelReady) $('vp-anatomy').contentWindow.postMessage(msg, location.origin);
}

// Tissue view: schematic models drawn in js/tissue3d.js from textbook-style figures. No measured values.
const tissueOf = s => ['tissue', 'organelle', 'atom'].includes(s.level) ? partsFor(s.level).find(t => t.id === s.anat) ?? null : null;
// Schematic cells (no volume data, e.g. the bacterial cell) use the same viewer, parts list and card as tissues
const schematicOf = (s, cell) => levelInfo(s.level).module === 'A' && s.view !== 'compare' && cell?.schematic ? tissues.cellModels.find(m => m.id === cell.id) : null;
const modelOf = (s, cell) => tissueOf(s) ?? schematicOf(s, cell);
let tview = null, tviewInit = null, tshown = null, tfailed = false;
async function syncTissue(t, sel) {
  if (tfailed) return;
  try {
    tview ??= await (tviewInit ??= import('./tissue3d.js').then(m => m.createTissueView($('tissue3d'), { elements: atoms.elements, onPick: part => setState({ selection: part === getState().selection ? null : part }) })));
    if (t.lazy && !t.cloud) t.cloud = await (lazyFiles[t.lazy] ??= load(t.lazy));   // large coordinate files load when the model is first opened
    const key = `${getState().level}:${t.id}`;
    wireTissueTools();
    if (tshown !== key) { tview.show(t.id, t); tshown = key; $('txsec-cut').value = 50; $('txsec-3d').checked = false; }
    tview.select(t.parts.some(p => p.id === sel) ? sel : null);
    tview.focus(t.parts.some(p => p.id === sel) ? sel : null);
  } catch (err) {
    tfailed = true; console.warn('3D tissue unavailable', err);
    $('tissue3d').hidden = true; $('tissue-note').innerHTML = html('cell3d.nowebgl');
  }
}
// The Jurkat T lymphocyte (id eukaryote-general) is a real segmented cell (js/realcell.js), not a drawn model
let rview = null, rviewInit = null;
async function syncReal(t, sel) {
  try {
    rview ??= await (rviewInit ??= import('./realcell.js').then(m => m.createRealCell($('realcell'), {
      base: t.real,
      label: id => { const p = t.parts.find(x => x.id === id); return p ? p.name[getLang() === 'zh-Hant' ? 'zh-Hant' : 'en'] : id; },
      onPick: part => setState({ selection: part === getState().selection ? null : part }),
    })));
    rview.select(t.parts.some(p => p.id === sel) ? sel : null);
  } catch (err) {
    console.warn('Real cell view unavailable', err);
    $('realcell').hidden = true; $('tissue-note').innerHTML = html('cell3d.nowebgl');
  }
}
// Directional terminology shown beside the model (nervous tissue: afferent and efferent)
function renderDirections(sm) {
  const d = sm?.directions, el = $('tissue-dir');
  el.hidden = !d;
  if (!d) return;
  el.innerHTML = `<h3>${html(d.title)}</h3>${d.items.map(i => `<div class="dir-row"><span class="dir-arrow" aria-hidden="true">${i.arrow}</span><div><strong>${html(i.name)}</strong><br><span class="muted">${html(i.text)}</span></div></div>`).join('')}<p class="muted dir-note">${html(d.note)}</p>`;
}
// Organelle models: Human Protein Atlas gene counts for the locations that match the model
const hpaHost = `https://v${atlas.version}.proteinatlas.org`;
function atlasOrganelle(id) {
  const names = atlas.organelle.map[id];
  if (!names) return '';
  const rows = names.map(n => { const c = atlas.organelle.locations[n];
    return `<dt><a href="${hpaHost}/humanproteome/subcellular/${encodeURIComponent(n.toLowerCase()).replace(/%20/g, '+')}" target="_blank" rel="noopener">${html(ploc.locations[n] ?? { en: n, 'zh-Hant': n })}</a></dt><dd>${c.main} / ${c.additional}</dd>`; }).join('');
  return `<h4 class="card-sub">${html('atlas.org.title')}</h4><dl class="kv">${rows}</dl><p class="muted" style="font-size:12.5px">${html('atlas.org.note').replace('{n}', atlas.organelle.genes.toLocaleString('en'))}</p>`;
}
// Tissue model: highest RNA-specificity genes of a Human Protein Atlas tissue category, 12 open and the rest behind a button
const atlasTables = (t, kind = 'tissue') => atlas.tissue.filter(x => x.cards.some(c => c.kind === kind && c.id === t.id));
const atlasTable = (t, kind = 'tissue') => atlasTables(t, kind)[0];
const atlasTissue = (t, kind = 'tissue') => atlasTables(t, kind).map(atlasOne).join('');
function atlasOne(a) {
  const head = `<thead><tr><th>${html('atlas.tis.gene')}</th><th>${html('card.info.chr')}</th><th>${html('card.info.class')}</th><th>${html('card.info.fn')}</th><th>${html('atlas.tis.cells')}</th></tr></thead>`;
  const row = g => `<tr><th scope="row"><a href="${hpaHost}/search/${encodeURIComponent(g.gene)}" target="_blank" rel="noopener">${esc(g.gene)}</a><br><span class="muted">${esc(g.description)}</span></th>
    <td>${esc(g.chromosome)}: ${esc(g.position)}</td><td>${g.proteinClass.slice(0, 3).map(esc).join(', ')}</td><td>${g.function.map(esc).join(', ') || '–'}</td><td>${g.cells.map(esc).join(', ') || '–'}</td></tr>`;
  const open = a.genes.slice(0, 12), more = a.genes.slice(12);
  const tbl = rows => `<div class="compare-scroll"><table class="atlas-table">${head}<tbody>${rows.map(row).join('')}</tbody></table></div>`;
  return `<h4 class="card-sub">${html('atlas.tis.title').replace('{c}', html('atlas.cat.' + a.category))}</h4>${tbl(open)}
    ${more.length ? `<details><summary>${html('atlas.tis.more').replace('{n}', more.length)}</summary>${tbl(more)}</details>` : ''}
    <p class="muted" style="font-size:12.5px">${html('atlas.tis.note').replace('{n}', a.total).replace('{k}', a.genes.length).replace('{c}', html('atlas.cat.' + a.category))}</p>`;
}
// Organelle and atom models: part card plus sizes and function from the catalog compartment, links to structures
const modelCites = (m, level) => level === 'atom' ? m.cites : (() => { const k = comp(m.compartment); return [...(m.cites ?? []), ...(k?.sizes ?? []).map(z => z.cite), k?.function?.cite].filter(Boolean); })();
function modelCard(m, sel, level) {
  const p = m.parts.find(x => x.id === sel);
  const link = p?.link ? `<div class="chips"><span class="link-site">${html('model.opensite')}</span>${linkChip(p.link)}</div>` : '';
  if (p) return `<p><strong>${html(p.name)}</strong></p><p>${html(p.text)}</p>${link}<p class="muted" style="font-size:12.5px">${html(m.name)}</p>`;
  const k = level === 'organelle' ? comp(m.compartment) : null;
  const sizes = (k?.sizes ?? []).map(z => `<dl class="kv"><dt>${html('card.sizeref')}</dt><dd>${html(z.text)}</dd></dl><p class="muted" style="font-size:12.5px;margin-top:2px">${esc([citations[z.cite]?.species, citations[z.cite]?.cellType, citations[z.cite]?.source].filter(Boolean).join(', '))}</p>`).join('');
  const fn = k?.function && citations[k.function.cite];
  const fnBlock = fn ? `<dl class="kv"><dt>${html('card.function')}</dt><dd>${html(fn.detail)}</dd></dl>` : '';
  return `<p><strong>${html(m.name)}</strong></p><p>${html(m.summary)}</p>${sizes}${fnBlock}${linkBlock(`${level === 'organelle' ? 'org' : 'atom'}:${m.id}`)}<p class="muted" style="font-size:12.5px">${html('model.pick')}</p>${level === 'organelle' ? atlasOrganelle(m.id) : ''}`;
}
// Tissue level: view buttons and cross-section around the tissue viewer
const VIEW_KEYS = ['ant', 'post', 'r', 'l', 'sup', 'inf'], AXIS_KEYS = ['transverse', 'sagittal', 'coronal'];
let tviewWired = false;
function wireTissueTools() {
  if (tviewWired || !tview) return;
  tviewWired = true;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const mark = name => $('tissue-views').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === name));
  $('tissue-views').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) { tview.setView(b.dataset.v, mark); mark(b.dataset.v); } });
  tview.attachSlice($('txsec-canvas'), { background: css('--paper-raised') || undefined });
  const ends = () => { $('txsec-ends').innerHTML = html('tview.ends.' + $('txsec-axis').value); };
  $('txsec-axis').addEventListener('change', () => { tview.setAxis($('txsec-axis').value); ends(); });
  $('txsec-cut').addEventListener('input', () => tview.setSlice(+$('txsec-cut').value));
  $('txsec-3d').addEventListener('change', () => tview.setCut3d($('txsec-3d').checked));
  $('txsec-reset').addEventListener('click', () => { $('txsec-cut').value = 50; $('txsec-3d').checked = false; $('txsec-axis').value = 'transverse'; tview.resetSlice(); ends(); mark(null); });
}
function renderTissueTools(on) {
  $('tissue-views').hidden = !on; $('tissue-xsec').hidden = !on;
  if (!on) return;
  $('tissue-views').innerHTML = VIEW_KEYS.map(k => `<button data-v="${k}" aria-pressed="false">${html('tview.' + k)}</button>`).join('');
  const cur = $('txsec-axis').value || 'transverse';
  $('txsec-axis').innerHTML = AXIS_KEYS.map(k => `<option value="${k}"${k === cur ? ' selected' : ''}>${text('tview.ax.' + k)}</option>`).join('');
  $('txsec-ends').innerHTML = html('tview.ends.' + cur);
}
// Tissue picker: grouped by tissue type, nervous tissue split into neuroglia and neurons
function tissueQueue(s) {
  let cat = null, sub = null, out = '';
  for (const t of tissues.tissues) {
    if (t.category !== cat) { cat = t.category; sub = null; out += `<li class="qh">${html('tissue.cat.' + cat)}</li>`; }
    if ((t.subgroup ?? null) !== sub && t.subgroup) { sub = t.subgroup; out += `<li class="qh qh2">${html('tissue.cat.sub.' + sub)}</li>`; }
    out += `<li><button data-kind="part" data-id="${t.id}" aria-pressed="${t.id === s.anat}"><span>${html(t.name)}</span></button></li>`;
  }
  return out;
}
// Module B subunit list: the polymer entities of the PDB entry, names from UniProt (data/subunits.json)
const subunitList = id => {
  const rows = subunits.structures[id];
  if (!rows?.length) return '';
  const chains = rows.reduce((n, e) => n + e.copies, 0), linked = rows.filter(e => e.uniprot).length;
  const unit = e => `${e.length.toLocaleString('en')} ${e.kind === 'protein' ? 'aa' : 'nt'}`;
  const li = e => {
    const label = e.gene || e.name, sub = e.protein && e.protein !== label ? e.protein : e.gene && e.name !== e.gene ? e.name : '';
    const link = e.uniprot ? `<a class="chip" href="https://www.uniprot.org/uniprotkb/${encodeURIComponent(e.uniprot)}" target="_blank" rel="noopener" title="${esc(e.entry)}">${esc(e.uniprot)}</a>` : `<span class="muted">${html(e.kind === 'protein' ? 'subunits.nouniprot' : 'subunits.rna')}</span>`;
    return `<li><span class="su-name"><strong>${esc(label)}</strong>${sub ? `<br><span class="muted">${esc(sub)}</span>` : ''}</span><span class="su-n">${e.copies > 1 ? `×${e.copies}` : ''}</span><span class="su-len muted">${unit(e)}</span>${link}</li>`;
  };
  return `<p>${html('subunits.summary').replace('{e}', rows.length).replace('{c}', chains).replace('{u}', linked)}</p><ul class="subunits">${rows.map(li).join('')}</ul>`;
};

const tissueParts = (t, sel) => {
  let g = null;
  const li = p => `<li><button data-kind="tpart" data-id="${p.id}" aria-pressed="${p.id === sel}"><span class="sw" style="background:${p.color}"></span><span>${html(p.name)}</span></button></li>`;
  return `<ul class="queue parts">${t.parts.map(p => (p.group && p.group !== g ? (g = p.group, `<li class="qh">${html('tissue.cat.grp.' + g)}</li>`) : '') + li(p)).join('')}</ul>`;
};
function tissueCard(t, sel) {
  const p = t.parts.find(x => x.id === sel);
  return p ? `<p><strong>${html(p.name)}</strong></p><p>${html(p.text)}</p><p class="muted" style="font-size:12.5px">${html(t.name)}</p>`
    : `<p><strong>${html(t.name)}</strong></p><p>${html(t.summary)}</p><p class="muted" style="font-size:12.5px">${html('tissue.pick')}</p>${linkBlock(`${tissues.cellModels.includes(t) ? "cell" : "tis"}:${t.id}`)}${atlasTissue(t)}`;
}

function render(s) {
  applyStatic();
  document.querySelectorAll('[data-lang-set]').forEach(b => b.setAttribute('aria-checked', b.dataset.langSet === getLang()));
  renderRuler(s);

  const lv = levelInfo(s.level);
  const cell = catalog.cells.find(c => c.id === s.cell);
  const pdb = catalog.structures.find(p => p.id === s.pdb);
  const A = lv.module === 'A';
  const C = lv.module === 'C';
  const T = lv.module === 'T';
  const O = lv.module === 'O';
  const M = lv.module === 'M';
  const B = lv.module === 'B';
  const P = T || O || M;  // schematic part models
  const compare = A && s.view === 'compare';
  const nutrient = A && NUT_VIEWS.includes(s.view);   // the Nutrient fate page embedded in the viewport

  // Cell kind sets the colour of the Cell band: animal red, plant green, bacterial purple
  if (cell && lv.id === 'cell') document.documentElement.dataset.kind = cell.kind ?? 'animal'; else delete document.documentElement.dataset.kind;
  $('ro-cell').innerHTML = cell ? html(cell.name) : '–';
  $('ro-scale').textContent = lv.unit;
  $('ro-view').innerHTML = P ? (tissueOf(s) ? html(tissueOf(s).name) : html('hud.nothing')) : C ? (partsFor(s.level).find(p => p.id === s.anat) ? html(partsFor(s.level).find(p => p.id === s.anat).name) : html('hud.anatomy')) : !A && pdb ? `PDB ${esc(pdb.id)}` : compare ? html('view.compare') : cell && A ? html(cell.name) : html('hud.nothing');

  // Viewport: queue or comparison for module A, queue for module B
  $('vp-title').innerHTML = html(nutrient ? `nutrient.title.${s.view}` : compare ? (s.cmp === 'bcl2' ? 'compare.bcl2.title' : 'compare.title') : A ? 'moduleA.title' : C ? 'moduleC.title' : T ? 'moduleT.title' : O ? 'moduleO.title' : M ? 'moduleM.title' : 'moduleB.title');
  $('vp-switch').hidden = !A;
  $('vp-switch').querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', b.dataset.view === (nutrient ? s.view : compare ? 'compare' : 'cells')));
  const points = B && pdb ? tours.structures[pdb.id]?.points ?? [] : [];
  const point = points.find(p => p.id === s.tour);
  const showMol = B && !!pdb;
  $('vp-empty').hidden = compare || nutrient || showMol || C;
  $('onboard-try').hidden = !(A && !s.cell && !compare && !nutrient);
  document.body.classList.toggle('level-c', C);
  const fr = $('vp-anatomy');
  fr.hidden = !C;
  if (C) {
    if (!fr.getAttribute('src')) fr.src = 'anatomy/index.html';
    showInModel(s);
  }
  $('vp-mol').hidden = !showMol;
  const sm = modelOf(s, cell);
  // Tissue level with no tissue picked: hide the three empty panels
  document.body.classList.toggle('bare', (P && !sm) || nutrient);
  $('tissue-note').innerHTML = html(O ? 'organelle.note' : M ? 'atom.note' : sm?.real ? 'realcell.note' : 'tissue.note');
  $('realcell').hidden = !sm?.real;
  $('tissue3d').hidden = !!sm?.real;
  $('tissue-main').classList.toggle('is-real', !!sm?.real);
  $('vp-tissue').hidden = !sm;
  renderDirections(sm);
  renderTissueTools(T && !!sm);
  if (sm?.real) syncReal(sm, s.selection); else if (sm) syncTissue(sm, s.selection);
  $('vp-queue').hidden = compare || nutrient;
  const showLegend = A && !nutrient && !(compare && s.cmp === 'bcl2');   // the cell colours mean nothing in the Bcl-2 table
  $('kind-legend').hidden = !showLegend;
  if (showLegend) $('kind-legend').innerHTML = kindLegend();
  $('vp-compare').hidden = !compare;
  $('vp-nutrient').hidden = !nutrient;
  if (nutrient) {   // a part the module itself reported is already showing
    const want = s.nutPage || NUT_START[s.view];
    if (nutAt !== want || !nutView) showNutrient(want);
  }
  const show3d = A && !compare && !nutrient && !cell?.schematic && !!cell?.fractions?.length;
  $('vp-cell').hidden = !show3d;
  if (show3d) sync3d(cell, s.selection);
  document.querySelector('.schematic').hidden = compare || nutrient || showMol || C || P || !!sm;
  if (showMol) {
    $('tour-bar').innerHTML = [{ id: '', label: { en: text('tour.whole') } }, ...points].map(p =>
      `<li><button data-tour="${esc(p.id)}" aria-pressed="${(p.id || null) === (s.tour || null) || (!p.id && !point)}">${p.id ? html(p.label) : html('tour.whole')}</button></li>`).join('');
    const large = pdb.domainMap !== false;
    $('mol-domain').closest('label').hidden = !large;
    sync3dMol(pdb.id, point, tours.structures[pdb.id]?.domains?.items, large);
  }
  if (compare) {
    $('vp-compare').innerHTML = renderCompare(s);
  } else {
    $('vp-empty').innerHTML = html(A ? 'moduleA.empty' : C ? 'moduleC.empty' : T ? 'moduleT.empty' : O ? 'moduleO.empty' : M ? 'moduleM.empty' : 'moduleB.empty');
    $('vp-queue').innerHTML = T ? tissueQueue(s) : C || P ? partsFor(s.level).map(p => `<li><button data-kind="part" data-id="${p.id}" aria-pressed="${p.id === s.anat}"><span>${html(p.name)}</span></button></li>`).join('') : (A ? catalog.cells : catalog.structures).map((item, i, all) => {
      const kind = A ? 'cell' : 'pdb';
      const on = A ? item.id === s.cell : item.id === s.pdb;
      const head = !A && item.group && item.group !== all[i - 1]?.group ? `<li class="queue-group"><h3>${html('section.' + item.group)}</h3></li>` : '';   // a structure with a group opens a titled section
      return `${head}<li><button data-kind="${kind}" data-id="${item.id}" aria-pressed="${on}"${A ? ` style="--k:var(--kind-${item.kind ?? 'animal'})"` : ''}>
        ${A ? '' : `<span class="id">${item.id}</span>`}<span>${html(item.name)}</span></button></li>`;
    }).join('');
  }

  // Panel 1: volume fractions of the selected cell
  $('chart-title').innerHTML = html(M ? 'panel.chart.m' : sm ? 'panel.chart.t' : A ? 'panel.chart.a' : C ? 'panel.chart.c' : T ? 'panel.chart.t' : 'panel.chart.b');
  const chart = sm ? tissueParts(sm, s.selection) : A && cell ? renderChart(cell) : B && pdb ? subunitList(pdb.id) : '';
  $('chart-body').innerHTML = chart || `<p class="muted">${html(C ? 'panel.chart.empty.c' : T ? 'panel.chart.empty.t' : O ? 'panel.chart.empty.o' : M ? 'panel.chart.empty.m' : !A ? 'panel.chart.empty.b' : compare ? 'chart.select' : 'panel.chart.empty')}</p>`;

  // Panel 2: selected object card
  const item = C || P ? null : A ? cell : pdb;
  const cpart = C ? partsFor(s.level).find(p => p.id === s.anat) : null;
  $('card-body').innerHTML = sm ? (O || M ? modelCard(sm, s.selection, s.level) : tissueCard(sm, s.selection)) : (A && cell && s.selection ? orgCard(cell, s.selection) : '') + (point ? tourCard(point) : '') +
    (item ? card(item, A ? 'cell' : 'pdb') : C && cpart ? `<p><strong>${html(cpart.name)}</strong></p>${linkBlock(`${s.level === 'system' ? 'sys' : 'anat'}:${cpart.id}`)}` : `<p class="muted">${html('panel.card.empty')}</p>`);

  // Panel 3: every source behind a number on screen
  const ids = new Set();
  if (compare && s.cmp === 'bcl2') ids.add(bcl2.cite);
  else if (compare) columnCells(s.muscle).forEach(c => c.data && ids.add(c.data));
  if (A && cell?.data) ids.add(cell.data);
  if (A && !compare && cell?.shapeCite) ids.add(cell.shapeCite);
  if (B && pdb?.cite) [].concat(pdb.cite).forEach(id => ids.add(id));
  if (B && pdb && subunits.structures[pdb.id]?.length) ids.add(subunits.cite);
  if (B && pdb) Object.values(ploc.genes).filter(e => hasStructure(e, pdb.id) || (point && ploc.genes[point.subunit] === e)).forEach(e => ids.add(e.source === 'uniprot' ? ploc.citeUniprot : ploc.cite));
  if (A && !compare && cell?.id === 'hepatocyte') ids.add('bnid-105782');
  if (A && !compare && cell && atlasTable(cell, 'cell')) ids.add(atlas.citeTissue);
  if (O || M) (sm ? modelCites(sm, s.level) : []).forEach(id => ids.add(id));
  if (sm && !s.selection && ((s.level === 'organelle' && atlas.organelle.map[sm.id]) || (T && atlasTable(sm)))) ids.add(T ? atlas.citeTissue : atlas.cite);
  const partCites = sm && !(O || M) ? sm.parts?.find(p => p.id === s.selection)?.cite ?? sm.cite ?? [] : [];
  $('sources-body').innerHTML = partCites.length ? partCites.map(id => source(citations[id])).join('') : sm && !(O || M) ? `<li class="muted" style="list-style:none;margin-left:-1.4em">${html('tissue.source')}</li>${T && !s.selection && atlasTable(sm) ? source(citations[atlas.citeTissue]) : ''}` : ids.size
    ? [...ids].map(id => source(citations[id])).join('')
    : `<li class="muted" style="list-style:none;margin-left:-1.4em">${html('status.nodata')}</li>`;
}

// Links in both directions. Outgoing edges come from the item's own row in links.json;
// incoming edges are every other row that lists this item.
function linkChip(k) {
  const i = k.indexOf(':');
  const p = k.slice(0, i), id = k.slice(i + 1);
  if (p === 'nut') return `<a class="chip" href="?view=${nutViewOf(id)}&nut=${encodeURIComponent(id)}" data-view-go="${esc(id)}">${esc(k)}</a>`;
  if (p === 'pdb') return `<a class="chip" href="?pdb=${encodeURIComponent(id)}" data-pdb="${esc(id)}">${esc(k)}</a>`;
  if (p === 'cell') return `<a class="chip" href="?cell=${encodeURIComponent(id)}" data-cell="${esc(id)}">${esc(k)}</a>`;
  if (p === 'tis') {   // tissue models in the Tissue level; an alias points at one part of a tissue
    const t = tissues.tissues.find(x => x.id === id || x.aliases?.[id]);
    if (t) { const sel = t.id === id ? '' : t.aliases[id]; return `<a class="chip" href="?level=tissue&part=${t.id}${sel ? `&sel=${sel}` : ''}" data-tissue="${t.id}" data-sel="${sel}">${esc(k)}</a>`; }
  }
  if (p === 'org' && organelles.models.some(m => m.id === id)) return `<a class="chip" href="?level=organelle&part=${encodeURIComponent(id)}" data-org="${esc(id)}">${esc(k)}</a>`;
  if (p === 'atom' && atoms.models.some(m => m.id === id)) return `<a class="chip" href="?level=atom&part=${encodeURIComponent(id)}" data-atom="${esc(id)}">${esc(k)}</a>`;
  if (p === 'sys' && anatomy.systems.some(m => m.id === id)) return `<a class="chip" href="?level=system&part=${encodeURIComponent(id)}" data-sys="${esc(id)}">${esc(k)}</a>`;
  if (p === 'anat') {   // organs and systems built into the in-site 3D Anatomy Model open at the Organ level
    const organ = anatomy.organs.find(o => o.id === id.toLowerCase());
    if (organ) return `<a class="chip" href="?level=organ&part=${organ.id}" data-anat="${organ.id}">${esc(k)}</a>`;
  }
  const t = links.targets[p];
  const url = t?.deepLink && t.url ? t.url.replace('{id}', encodeURIComponent(id)) : null;
  return url
    ? `<a class="chip" href="${esc(url)}"${/^https?:/.test(url) ? ' target="_blank" rel="noopener"' : ''}>${esc(k)}</a>`
    : `<span class="chip" aria-disabled="true" title="${esc(text('link.soon'))}">${esc(k)}</span>`;
}
const HIDDEN_LINKS = ['ent', 'spec'];  // Human Biology entries and the Specimen Room are not linked yet
function grouped(keys) {
  const by = new Map();
  for (const k of keys) {
    const p = k.slice(0, k.indexOf(':'));
    if (HIDDEN_LINKS.includes(p)) continue;
    if (!by.has(p)) by.set(p, []);
    by.get(p).push(k);
  }
  return [...by].map(([p, ks]) => `<div class="link-group"><span class="link-site">${esc(links.targets[p]?.label ?? p)}</span>
    <div class="chips">${ks.map(linkChip).join('')}</div></div>`).join('');
}

// Card for a picked compartment: its share of this cell, the source, and a jump to its structure
function orgCard(cell, orgId) {
  const k = comp(orgId), f = k && resolve(cell, orgId);
  if (!k) return '';
  const jump = k.structure ? `<div class="chips"><span class="link-site">${html('card.structure')}</span>${linkChip(`pdb:${k.structure}`)}</div>` : '';
  const sizes = (k.sizes ?? []).map(z => {
    const c = citations[z.cite] ?? {};
    return `<dl class="kv"><dt>${html('card.sizeref')}</dt><dd>${html(z.text)}</dd></dl>
    <p class="muted" style="font-size:12.5px;margin-top:2px">${esc([c.species, c.cellType, c.source].filter(Boolean).join(', '))}</p>`;
  }).join('');
  const fn = k.function && citations[k.function.cite];
  const fnBlock = fn ? `<dl class="kv"><dt>${html('card.function')}</dt><dd>${html(fn.detail)}</dd></dl>
    <p class="muted" style="font-size:12.5px;margin-top:2px">${esc(fn.source)}</p>` : '';
  return `<div class="org-card" style="--c:var(${k.token})">
    <p><strong>${html(k.name)}</strong></p>
    <dl class="kv"><dt>${html('card.volume')}</dt><dd>${f ? esc(valueText(f)) : html('card.noorg')}</dd>
    <dt>${html('card.species')}</dt><dd>${html(cell.species)}</dd></dl>${fnBlock}${sizes}${jump}
    ${cell.data && f ? `<p class="muted" style="font-size:12.5px;margin-top:6px">${esc(citations[cell.data]?.source ?? '')}</p>` : ''}
  </div>`;
}

// Preset view: show the structure in Mol* and select and focus the point, once per change
let molKey = null;
async function sync3dMol(id, point, domains, large) {
  const key = `${id}|${point?.id ?? ''}`;
  if (key === molKey) return;
  molKey = key;
  $('mol-note').innerHTML = html('mol.loading');
  try {
    if (await showStructure($('mol'), id, point, domains, large)) $('mol-note').textContent = '';
  } catch (err) {
    molKey = null;
    console.warn('Mol* unavailable', err);
    $('mol-note').innerHTML = html('mol.failed');
  }
}

// Human Protein Atlas location for one gene, or a count and the commonest locations for a whole structure
// A gene may have more than one structure: `structure` is the main one and `also` lists the others
const hasStructure = (e, id) => e.structure === id || (e.also ?? []).includes(id);
const locName = n => html(ploc.locations[n] ?? { en: n, 'zh-Hant': n });
// Gene page on the Atlas. A versioned host (v23.proteinatlas.org) keeps the link on the release the data came from
const hpaUrl = (g, e) => `https://${ploc.hpaVersion ? `v${ploc.hpaVersion}` : 'www'}.proteinatlas.org/${e.ensembl}-${g}/subcellular`;
// Gene details from the Atlas tissue export: description, chromosome, protein class, function, immunohistochemistry
const levels = o => Object.entries(o).map(([k, v]) => `${esc(k)} (${esc(v)})`).join(', ');
function infoRows(i) {
  if (!i) return '';
  const row = (k, v) => v ? `<dt>${html('card.info.' + k)}</dt><dd>${v}</dd>` : '';
  return row('gene', esc(i.description)) + row('chr', `${esc(i.chromosome)}: ${esc(i.position)}`) + row('class', (i.proteinClass ?? []).map(esc).join(', ')) +
    row('fn', (i.function ?? []).map(esc).join(', ')) + row('tissue', levels(i.tissue ?? {})) + row('cell', levels(i.cellType ?? {}));
}
function locRows(g) {
  const e = ploc.genes[g];
  if (!e) return '';
  return `<dt>${html('card.loc.main')}</dt><dd>${e.main.map(locName).join(', ') || '–'}</dd>
    ${e.additional.length ? `<dt>${html('card.loc.extra')}</dt><dd>${e.additional.map(locName).join(', ')}</dd>` : ''}
    <dt>${html('card.loc.grade')}</dt><dd>${esc(e.reliability)}${e.source === 'uniprot' ? ` (UniProt ${esc(e.accession)})` : ''}</dd>
    ${infoRows(e.info)}
    ${e.source === 'hpa' ? `<dt>${html('card.loc.src')}</dt><dd><a href="${hpaUrl(g, e)}" target="_blank" rel="noopener">${esc(g)}, Human Protein Atlas${ploc.hpaVersion ? ` v${esc(ploc.hpaVersion)}` : ''}</a></dd>` : ''}`;
}
function locCard(rows, note = true) {
  return rows ? `<h4 class="card-sub">${html('card.loc')}</h4><dl class="kv">${rows}</dl>${note ? `<p class="muted" style="font-size:12.5px">${html('card.loc.note')}</p>` : ''}` : '';
}
function structureLoc(id) {
  const gs = Object.values(ploc.genes).filter(e => hasStructure(e, id));
  if (!gs.length) return '';
  if (gs.length === 1) return getState().tour ? '' : locCard(locRows(Object.keys(ploc.genes).find(g => hasStructure(ploc.genes[g], id))));
  const n = {};
  gs.forEach(e => e.main.forEach(m => { n[m] = (n[m] ?? 0) + 1; }));
  const top = Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m, c]) => `${locName(m)} ${c}`).join(', ');
  return locCard(`<dt>${gs.length}</dt><dd>${html('card.loc.summary')}</dd><dt>${html('card.loc.main')}</dt><dd>${top}</dd>`);
}

function tourCard(p) {
  const rows = `<dt>${html('card.tour.subunit')}</dt><dd>${esc(p.subunit ?? p.id)}</dd>
    <dt>${html('card.tour.chain')}</dt><dd>${esc(p.chain)}${p.authChain || p.subunitAuthChain ? ` (auth ${esc(p.authChain ?? p.subunitAuthChain)})` : ''}</dd>
    <dt>${html('card.tour.pos')}</dt><dd>${p.xyz.join(', ')}</dd>`;
  return `<div class="org-card" style="--c:var(--select)">
    <p><strong>${html(p.label)}</strong></p>
    <dl class="kv">${rows}</dl>
    <p class="muted" style="font-size:12.5px">${html('card.tour.basis.' + p.basis)}.${p.support ? ' ' + esc(p.support) : ''}${p.names ? ' ' + html('card.tour.names') : ''}${p.note ? ' ' + esc(p.note) : ''}</p>
    ${locCard(locRows(p.subunit))}
  </div>`;
}

// Outgoing edges from the item's own row, plus every row that lists it
function linkBlock(key) {
  const shown = k => !HIDDEN_LINKS.includes(k.slice(0, k.indexOf(':')));
  const out = (links.edges.find(e => e.from === key)?.to ?? []).filter(shown);
  const inc = links.edges.filter(e => e.to.includes(key) && !out.includes(e.from)).map(e => e.from).filter(shown);
  return out.length || inc.length
    ? `${out.length ? `<h4 class="card-sub">${html('card.links')}</h4>${grouped(out)}` : ''}
       ${inc.length ? `<h4 class="card-sub">${html('card.linkedfrom')}</h4>${grouped(inc)}` : ''}`
    : `<p class="muted" style="margin-top:8px">${html('card.links.none')}</p>`;
}
function card(item, kind) {
  let rows = '';
  if (kind === 'pdb') rows = `<dt>${html('card.method')}</dt><dd>${esc(item.method)}</dd>`;
  else if (item.size) rows = `<dt>${html('card.size')}</dt><dd>${html(item.size)}</dd>`;
  else if (item.sizeUm) rows = `<dt>${html('card.size')}</dt><dd>${item.sizeUm[0]}–${item.sizeUm[1]} µm</dd>`;
  if (kind === 'cell' && item.kind) rows += `<dt>${html('card.kind')}</dt><dd>${html('kind.' + item.kind)}</dd><dt>${html('card.group')}</dt><dd>${html('group.' + (KINDS.find(k => k.id === item.kind)?.group ?? 'eukaryote'))}</dd>`;
  if (kind === 'cell' && item.species) rows += `<dt>${html('card.species')}</dt><dd>${html(item.species)}</dd>`;
  const status = kind === 'cell' && !item.data ? `<p class="muted" style="margin-top:8px">${html('status.nodata')}</p>` : '';
  return `<p><strong>${html(item.name)}</strong></p>
    <dl class="kv"><dt>${html('release')}</dt><dd>${item.release}</dd>${rows}</dl>${status}${kind === 'pdb' ? structureLoc(item.id) : ''}${kind === 'cell' ? atlasTissue(item, 'cell') : ''}${linkBlock(`${kind}:${item.id}`)}`;
}

function source(c) {
  if (!c) return '';
  const title = c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.source)}</a>` : esc(c.source);   // a source with no DOI or link is plain text
  return `<li>${title}
    <span class="badge ${c.status}">${esc(text(`status.${c.status}`))}</span><br>
    <span>${html(c.detail)}</span><br>
    <span class="muted">${esc([c.species === 'n/a' ? '' : c.species, c.method].filter(Boolean).join(', '))}</span></li>`;
}

setState(readUrl());
