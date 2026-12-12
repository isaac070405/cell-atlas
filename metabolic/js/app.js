// Pathway Diagrams: one page that draws the diagrams in data/diagrams.json and shows a card and sources for the selected part.
import { loadStrings, setLang, getLang, applyStatic, html, text, esc } from './i18n.js?v=d8e9a510';
import { drawDiagram, setPose, setShapes, setCentres, glideTo, followElectron, zoomOf, viewFor } from './diagram.js?v=d8e9a510';

// Structures and cells open in the Cell Atlas, which holds the 3D models and the Mol* viewer
const ATLAS = '../';

// Data requests carry this module's own ?v=<hash>, so a new deploy never reads old JSON from the cache
const V = new URL(import.meta.url).search;
const load = p => fetch(p + V).then(r => { if (!r.ok) throw new Error(`${p}: HTTP ${r.status}`); return r.json(); });
const $ = id => document.getElementById(id);
function bootFailed(err) {
  console.error('Pathway Diagrams data failed to load', err);
  $('vp-diagram').setAttribute('role', 'alert');
  $('vp-diagram').innerHTML = 'Metabolic Pathway Diagram could not load its data. Check your connection and reload the page.<br>代謝途徑圖無法載入資料。請檢查網絡連線後重新載入頁面。';
}
let diagrams, citations;
try {
  const [d, c] = await Promise.all([load('data/diagrams.json'), load('data/citations.json')]);
  diagrams = d; citations = c.citations;
} catch (err) { bootFailed(err); throw err; }
// The complex pictures are optional: without them the chain falls back to coloured boxes
try {
  const [sh, ce, tsh, tce, ssh] = await Promise.all(['data/shapes.json', 'data/centres.json', 'data/thylakoid-shapes.json', 'data/thylakoid-centres.json', 'data/signalling-shapes.json'].map(load));
  setShapes({ ...sh.shapes, ...tsh.shapes, ...ssh.shapes });
  setCentres({ complexes: { ...ce.complexes, ...tce.complexes }, molecules: { ...ce.molecules, ...tce.molecules } });
} catch (err) { console.warn('Complex pictures unavailable', err); }
try { setLang(await loadStrings()); } catch (err) { bootFailed(err); throw err; }

// Theme: follows the system until the person picks one
const THEME = 'hb.theme';
try { const t = localStorage.getItem(THEME); if (t) document.documentElement.dataset.theme = t; } catch {}
$('theme-btn').addEventListener('click', () => {
  const next = getComputedStyle(document.documentElement).colorScheme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(THEME, next); } catch {}
});

// State: ?diagram=<id>&sel=<part id>&zoom=<complex id>. Choosing a part of a complex zooms to that complex.
const state = { id: diagrams.diagrams[0].id, sel: null, zoom: null, tint: false, st: '1' };
const nodeOf = id => diagrams.diagrams.find(d => d.id === state.id)?.nodes.find(n => n.id === id);
function readUrl() {
  const q = new URLSearchParams(location.search);
  if (q.get('diagram') === 'nutrient-absorption') { location.replace('../?view=absorption'); return; }   // the old Digestion diagram is now this page
  const id = q.get('diagram') === 'electron-path' ? 'etc-pathway' : q.get('diagram');   // the electron flow page is now the zoom views of the chain
  if (diagrams.diagrams.some(d => d.id === id)) state.id = id;
  state.sel = q.get('sel');
  state.zoom = q.get('zoom');
  state.tint = (q.get('tint') === '1' && !!nodeOf(state.zoom)?.tint) || !!nodeOf(state.zoom)?.tintOnly;
  if (state.sel && !state.zoom) state.zoom = zoomOf(diagrams.diagrams.find(d => d.id === state.id), state.sel);
  if (state.zoom && !nodeOf(state.zoom)) state.zoom = null;
  state.st = nodeOf(state.zoom)?.states?.some(s => s.id === q.get('st')) ? q.get('st') : '1';
}
function setState(patch) {
  if ('id' in patch && patch.id !== state.id) { patch.zoom = null; if (!('sel' in patch)) patch.sel = null; }
  const was = state.zoom;
  Object.assign(state, patch);
  // picking a part zooms to its complex; picking another complex or carrier moves the zoom there
  if (patch.sel) state.zoom = zoomOf(diagrams.diagrams.find(d => d.id === state.id), patch.sel);
  // the subunit view belongs to one complex; picking a centre or another part returns to the centres
  if (!('tint' in patch) && (state.zoom !== was || (patch.sel && nodeOf(patch.sel)?.parent))) state.tint = false;
  if (!nodeOf(state.zoom)?.tint) state.tint = false;
  if (nodeOf(state.zoom)?.tintOnly) state.tint = true;
  if (!nodeOf(state.zoom)?.states?.some(s => s.id === state.st)) state.st = '1';   // a rotational state belongs to one complex
  const q = new URLSearchParams({ diagram: state.id });
  if (state.sel) q.set('sel', state.sel);
  if (state.zoom) q.set('zoom', state.zoom);
  if (state.tint) q.set('tint', '1');
  if (state.st !== '1') q.set('st', state.st);
  history.replaceState(null, '', `?${q}`);
  render();
}

// Links between diagrams stay in the page; structures and cells open in the Cell Atlas in a new tab
function linkChip(k) {
  const i = k.indexOf(':'), p = k.slice(0, i), id = k.slice(i + 1);
  if (p === 'diag' && diagrams.diagrams.some(d => d.id === id)) return `<a class="chip" href="?diagram=${encodeURIComponent(id)}" data-diagram="${esc(id)}">${esc(k)}</a>`;
  if (p === 'pdb') {   // pdb:5XTD#fes-n3 opens structure 5XTD at tour point fes-n3
    const [pid, tour = ''] = id.split('#');
    return `<a class="chip" href="${ATLAS}?pdb=${encodeURIComponent(pid)}${tour ? `&tour=${encodeURIComponent(tour)}` : ''}" target="_blank" rel="noopener">${esc(k)}</a>`;
  }
  if (p === 'cell') return `<a class="chip" href="${ATLAS}?cell=${encodeURIComponent(id)}" target="_blank" rel="noopener">${esc(k)}</a>`;
  return `<span class="chip" aria-disabled="true">${esc(k)}</span>`;
}

function source(c) {
  if (!c) return '';
  const title = c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.source)}</a>` : esc(c.source);   // a source with no DOI or link is plain text
  return `<li>${title}
    <span class="badge ${c.status}">${esc(text(`status.${c.status}`))}</span><br>
    <span>${html(c.detail)}</span><br>
    <span class="muted">${esc([c.species === 'n/a' ? '' : c.species, c.method].filter(Boolean).join(', '))}</span></li>`;
}

// Where the view box was after the last render, so the next render can glide from there to its own
let shownView = null, follow = null;
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function stopFollow() { if (follow) { const f = follow; follow = null; f(); } }

// Card and sources of one part (or of the whole diagram when none is chosen)
function renderInfo(dg, selId) {
  const n = dg.nodes.find(x => x.id === selId);
  const tn = state.tint && n?.tint ? n : null;   // the subunit view explains itself in the card of its complex
  const nl = n?.links ?? (n?.link ? [n.link] : []);
  const out = nl.length ? `<h4 class="card-sub">${html('card.links')}</h4><div class="chips">${nl.map(linkChip).join('')}</div>` : '';
  const approx = n?.approx ? `<p class="muted" style="font-size:12.5px">${html('diagram.approx')}</p>` : '';
  $('card-body').innerHTML = n ? `<p><strong>${html(n.name)}</strong>${n.sub?.en ? ` <span class="muted">${html(n.sub)}</span>` : ''}</p><p>${html(n.text)}</p>${tn ? `<p>${html(tn.tint.text)}</p>` : ''}${approx}${out}`
    : `<p><strong>${html(dg.name)}</strong></p><p>${html(dg.summary)}</p><p class="muted" style="font-size:12.5px">${html(dg.zoomable ? 'diagram.zoomhint' : 'diagram.pick')}</p>`;
  const ids = n ? [...(n.cite ?? []), ...(tn?.tint.cite ?? [])] : dg.cite ?? [];
  ids.splice(0, ids.length, ...new Set(ids));
  $('sources-body').innerHTML = ids.map(id => source(citations[id])).join('') || `<li class="muted" style="list-style:none;margin-left:-1.4em">${html('status.nodata')}</li>`;
}

function render() {
  stopFollow();
  applyStatic();
  document.querySelectorAll('[data-lang-set]').forEach(b => b.setAttribute('aria-checked', b.dataset.langSet === getLang()));
  setPose(state.st);
  const dg = diagrams.diagrams.find(d => d.id === state.id);
  const group = diagrams.groups.find(g => g.id === dg.group);
  dg.zoomable = dg.nodes.some(n => n.zoom);
  $('vp-title').innerHTML = html(dg.name);
  $('ro-view').innerHTML = html(dg.name);
  $('ro-group').innerHTML = html(group.name);
  document.title = `${text(dg.name)} · ${text('site.title')}`;

  $('dg-menu').innerHTML = diagrams.groups.map(g => `<div class="dg-group"><span>${html(g.name)}</span>${diagrams.diagrams.filter(d => d.group === g.id).map(d => `<button class="chip" data-diagram-open="${esc(d.id)}" aria-pressed="${d.id === state.id}">${html(d.name)}</button>`).join('')}${(g.pages ?? []).map(p => `<a class="chip" href="${esc(p.href)}">${html(p.name)} →</a>`).join('')}</div>`).join('');
  $('vp-diagram').innerHTML = `${drawDiagram(dg, state.sel, state.zoom, state.tint)}<p class="muted cell3d-note">${html(dg.zoomable ? 'diagram.zoomhint' : 'diagram.pick')}</p>`;
  $('dg-note').innerHTML = dg.note ? html(dg.note) : html('diagram.note');
  const svg = $('vp-diagram').querySelector('svg.dg-svg');
  // glide from the previous view to this one when only the zoom changed
  if (svg && shownView && shownView.id === dg.id && (shownView.zoom !== state.zoom || shownView.tint !== state.tint)) {
    svg.setAttribute('viewBox', shownView.view.join(' ')); svg.style.setProperty('--ar', (shownView.view[2] / shownView.view[3]).toFixed(4));
    glideTo(svg, dg, state.zoom, false, state.tint);
  }
  shownView = { id: dg.id, zoom: state.zoom, tint: state.tint, view: viewFor(dg, state.zoom, state.tint) };
  if (svg) svg.querySelectorAll('.dg-node[data-zoomable]').forEach(g => g.classList.toggle('is-zoomed', g.dataset.node === state.zoom));
  const out = $('dg-zoomout'), play = $('dg-play'), hasRoute = !!dg.routes?.[state.zoom];
  if (out) { out.hidden = !state.zoom; out.textContent = text('diagram.zoomout'); }
  const tintBtn = $('dg-tint');
  if (tintBtn) { tintBtn.hidden = !nodeOf(state.zoom)?.tint || !!nodeOf(state.zoom)?.tintOnly; tintBtn.textContent = text(state.tint ? 'diagram.tintoff' : 'diagram.tint'); tintBtn.setAttribute('aria-pressed', state.tint); }
  if (play) { play.hidden = !hasRoute || state.tint; play.textContent = text(reduceMotion() ? 'diagram.next' : 'diagram.play'); }

  const kids = new Map();
  dg.nodes.filter(n => n.parent).forEach(n => kids.set(n.parent, [...(kids.get(n.parent) ?? []), n]));
  const item = (n, child) => `<li${child ? ' class="part-child"' : ''}><button data-id="${esc(n.id)}" aria-pressed="${n.id === state.sel}"><span>${html(n.name)}</span></button></li>`;
  // zoomed in: only the zoomed complex and its own parts; otherwise every top-level part with its children under it
  const shown = state.zoom && dg.nodes.some(n => n.id === state.zoom) ? dg.nodes.filter(n => n.id === state.zoom) : dg.nodes.filter(n => !n.parent);
  $('chart-body').innerHTML = `<ul class="queue parts">${shown.map(n => item(n) + (kids.get(n.id) ?? []).map(k => item(k, true)).join('')).join('')}</ul>`;
  renderInfo(dg, state.sel);
}

// Events
$('dg-menu').addEventListener('click', e => { const b = e.target.closest('button[data-diagram-open]'); if (b) setState({ id: b.dataset.diagramOpen }); });
$('vp-diagram').addEventListener('click', e => { const g = e.target.closest('[data-node]'); if (g) setState({ sel: state.sel === g.dataset.node ? null : g.dataset.node }); });
$('vp-diagram').addEventListener('keydown', e => {
  const g = e.target.closest('[data-node]');
  if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
});
$('vp-diagram').addEventListener('click', e => {
  const sb = e.target.closest('[data-state]');
  if (sb) { stopFollow(); setState({ st: sb.dataset.state }); return; }
  if (e.target.closest('#dg-zoomout')) { stopFollow(); setState({ zoom: null, sel: null, tint: false }); return; }
  if (e.target.closest('#dg-tint')) { stopFollow(); setState({ tint: !state.tint, sel: state.tint ? state.sel : state.zoom }); return; }
  const pb = e.target.closest('#dg-play');
  if (pb) playElectron();
});
addEventListener('keydown', e => { if (e.key === 'Escape' && state.zoom) { stopFollow(); setState(state.tint ? { tint: false } : { zoom: null, sel: null }); } });
function playElectron() {
  const dg = diagrams.diagrams.find(d => d.id === state.id), svg = $('vp-diagram').querySelector('svg.dg-svg'), play = $('dg-play'), status = $('dg-status');
  if (!svg || !state.zoom) return;
  if (follow) {   // in step mode a second press moves to the next centre; otherwise it stops the run
    if (reduceMotion()) { follow.advance(); return; }
    stopFollow(); play.textContent = text('diagram.play'); status.textContent = ''; return;
  }
  const manual = reduceMotion();
  follow = followElectron(svg, dg, state.zoom, {
    manual,
    onStep: st => { const n = dg.nodes.find(x => x.id === st.id); status.textContent = `${st.k ? `${text('diagram.electron')} ${st.k}/${st.total} · ` : ''}${text('diagram.at')}: ${text(n.name)}${st.end ? ` · ${text(st.end)}` : ''}`; renderInfo(dg, st.id); },
    onEnd: () => { follow = null; if ($('dg-play')) $('dg-play').textContent = text(reduceMotion() ? 'diagram.next' : 'diagram.play'); },
  });
  if (!manual) play.textContent = text('diagram.stop');
}
$('chart-body').addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b) setState({ sel: state.sel === b.dataset.id ? null : b.dataset.id }); });
$('card-body').addEventListener('click', e => {
  const a = e.target.closest('a[data-diagram]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  setState({ id: a.dataset.diagram });
});
document.querySelectorAll('[data-lang-set]').forEach(b => b.addEventListener('click', () => { setLang(b.dataset.langSet); render(); }));

readUrl();
history.replaceState(null, '', `?${new URLSearchParams({ diagram: state.id, ...(state.sel ? { sel: state.sel } : {}), ...(state.zoom ? { zoom: state.zoom } : {}), ...(state.tint ? { tint: '1' } : {}) })}`);   // an old ?diagram=electron-path link becomes the chain URL
render();
