// Pathway diagram view: draws one entry of data/diagrams.json as inline SVG.
// Nodes are buttons (click or Enter/Space picks one); edges are arrows. Colours for parts come from the data, lines use the tokens.
// The Electron transport chain also holds a zoom view per complex: the redox centres are drawn as ball-and-stick molecules at their positions in the
// structure (data/centres.json, built by scripts/build-redox-centres.py), with the edge to edge distance between neighbours and an electron that can be followed.
import { text, html, esc, getLang } from './i18n.js?v=577e0356';

const PAD = 6;
const ZOOM_ASPECT = 1.45;   // width over height of the zoom view
// SVG text for the current language mode: one line, or two lines (English over Chinese) in bilingual mode
function lines(o) {
  if (!o) return [];
  if (getLang() === 'both') return [...new Set([o.en, o['zh-Hant']].filter(Boolean))];   // a name that is the same in both languages shows once
  return [text(o)].filter(Boolean);
}
// Estimated width of a line in the monospace label font; a line wider than its box is squeezed to fit with textLength
const width = (t, size) => [...t].reduce((w, c) => w + (c.charCodeAt(0) > 0x2E80 ? size : size * 0.62), 0);
const tspan = (t, x, y, size, maxW) => `<tspan x="${x}" y="${y}"${maxW && width(t, size) > maxW ? ` textLength="${Math.round(maxW)}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(t)}</tspan>`;
function label(o, x, y, cls, anchor = 'middle', gap = 15) {
  const ls = lines(o);
  return `<text class="${cls}" x="${x}" text-anchor="${anchor}">${ls.map((t, i) => `<tspan x="${x}" y="${y + i * gap}">${esc(t)}</tspan>`).join('')}</text>`;
}

// Pictures of the respiratory complexes (data/shapes.json, built by scripts/build-complexes.py): a lit side view of the structure with its outline as the click area
let SHAPES = {}, CENTRES = null, POSE = '1';
export const setShapes = o => { SHAPES = o ?? {}; };
export const setPose = s => { POSE = s || '1'; };   // the rotational state shown for a complex that has several (n.states)
export const setCentres = o => { CENTRES = o ?? null; };
const art = n => SHAPES[n.states?.find(s => s.id === POSE)?.shape ?? n.shape];
const shape = n => art(n)
  ? `<g transform="translate(${n.ox} ${n.oy})"><image class="dg-art" href="${esc(art(n).img.src)}" x="${art(n).img.x}" y="${art(n).img.y}" width="${art(n).img.w}" height="${art(n).img.h}"/>${art(n).sub ? `<image class="dg-art dg-art-sub" href="${esc(art(n).sub.src)}" x="${art(n).img.x}" y="${art(n).img.y}" width="${art(n).img.w}" height="${art(n).img.h}"/>` : ''}<path class="dg-outline" fill-rule="evenodd" d="${art(n).d}"/></g>`
  : n.kind === 'carrier'
  ? `<ellipse cx="${n.x}" cy="${n.y}" rx="${n.rx}" ry="${n.ry}" fill="${n.color}"/>`
  : `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${n.kind === 'region' ? 16 : 10}" fill="${n.color}"${n.kind === 'region' ? ' fill-opacity="0.16" stroke-opacity="0.7"' : ''}/>`;
const center = n => n.lx != null ? [n.lx, n.ly] : art(n) ? [n.ox + (art(n).u[0] + art(n).u[1]) / 2, n.oy + (art(n).v[0] + art(n).v[1]) / 2] : n.kind === 'carrier' ? [n.x, n.y] : [n.x + n.w / 2, n.y + n.h / 2];

// ---- zoom views -------------------------------------------------------------------------------------------------------------------------------
// Element colours and ball radii (angstrom) of the ball-and-stick molecules
const EL = { C: ['#c9ced6', 0.7], N: ['#5b84f0', 0.74], O: ['#ef5350', 0.72], S: ['#f3d34a', 1.0], H: ['#e6e9ef', 0.62], P: ['#f5a04a', 1.0], Fe: ['#e07a2f', 1.3], Cu: ['#d08a5a', 1.3], Mg: ['#8fd17e', 1.35], Mn: ['#a066d3', 1.35], Ca: ['#6ec86e', 1.45] };
const elDef = e => EL[e] ?? ['#aaa', 0.8];
const gradients = () => Object.entries(EL).map(([e, [c]]) => `<radialGradient id="dg-at-${e}" cx="0.35" cy="0.3" r="0.75"><stop offset="0" stop-color="#fff" stop-opacity="0.85"/><stop offset="0.35" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="1"/></radialGradient>`).join('');

const isZoomable = n => n.zoom || (n.kind === 'carrier' && n.mol);
const complexOf = (dg, id) => { const n = dg.nodes.find(x => x.id === id); return n ? (n.parent ?? (isZoomable(n) ? n.id : null)) : null; };
export const zoomOf = complexOf;

// Atoms and bonds of a node of a zoom view, in the frame of its complex (angstrom, u right, v down)
function nodeMolecule(dg, n, cid) {
  const cx = CENTRES?.complexes?.[cid];
  if (n.kind === 'centre') {
    const atoms = [], bonds = [];
    for (const r of n.refs) {
      const c = cx.centres[r], o = atoms.length;
      c.atoms.forEach(a => atoms.push({ el: a[0], u: a[1], v: a[2], d: a[3] }));
      c.bonds.forEach(([i, j]) => bonds.push([i + o, j + o]));
    }
    return { atoms, bonds };
  }
  const m = CENTRES?.molecules?.[n.mol];
  const at = n.mark ? cx.marks[n.mark] : n.at, rot = ((n.rot ?? 0) * Math.PI) / 180;
  return { atoms: m.atoms.map(a => ({ el: a[0], u: at[0] + a[1] * Math.cos(rot) - a[2] * Math.sin(rot), v: at[1] + a[1] * Math.sin(rot) + a[2] * Math.cos(rot), d: a[3] })), bonds: m.bonds };
}
const meanOf = atoms => [atoms.reduce((s, a) => s + a.u, 0) / atoms.length, atoms.reduce((s, a) => s + a.v, 0) / atoms.length];
const spanOf = atoms => ({ u0: Math.min(...atoms.map(a => a.u)), u1: Math.max(...atoms.map(a => a.u)), v0: Math.min(...atoms.map(a => a.v)), v1: Math.max(...atoms.map(a => a.v)) });

// The view box of the whole diagram, or of the zoom view of one complex or carrier, in the coordinates of the diagram
export function viewFor(dg, zoomId, tint = false) {
  const [W, H] = dg.viewBox, whole = [0, -PAD, W, H + PAD * 2];
  const z = zoomId && dg.nodes.find(n => n.id === zoomId);
  if (!z || !CENTRES) return whole;
  let box;
  if ((tint || z.tintOnly) && z.tint && art(z)) {   // the whole complex, to show its subunits
    const a = art(z), y0 = a.v[0] - 46, y1 = a.v[1] + (a.sub?.arm ? 30 : 12), h = y1 - y0, w = Math.max(a.u[1] - a.u[0] + 50, h * ZOOM_ASPECT);   // room above the arm for two rows of labels
    return [z.ox + (a.u[0] + a.u[1]) / 2 - w / 2, z.oy + y0, w, h].map(x => +x.toFixed(1));
  }
  if (z.kind === 'carrier' && z.forms) {   // the redox forms side by side
    const w = z.forms.length * 22 + 12, h = w / ZOOM_ASPECT;
    return [z.x - w / 2, z.y - h / 2, w, h].map(x => +x.toFixed(1));
  }
  if (z.kind === 'carrier') {
    const r = 11;
    box = { u0: z.x - r, u1: z.x + r, v0: z.y - r * 0.8, v1: z.y + r * 0.8 };
  } else {
    const all = dg.nodes.filter(n => n.parent === z.id).flatMap(n => nodeMolecule(dg, n, z.id).atoms);
    if (!all.length) return viewFor(dg, zoomId, true);
    const s = spanOf(all), h = s.v1 - s.v0 + 34, w = Math.max(s.u1 - s.u0 + 60, h * ZOOM_ASPECT);
    const mu = (s.u0 + s.u1) / 2, mv = (s.v0 + s.v1) / 2;
    return [z.ox + mu - w / 2, z.oy + mv - h / 2, w, h].map(x => +x.toFixed(1));
  }
  const h = box.v1 - box.v0, w = h * ZOOM_ASPECT;
  return [(box.u0 + box.u1) / 2 - w / 2, (box.v0 + box.v1) / 2 - h / 2, w, h].map(x => +x.toFixed(1));
}
export const aspectOf = view => view[2] / view[3];

const ccId = c => `dg-cc-${c.replace('#', '')}`;
const ccGradients = dg => [...new Set(dg.nodes.map(n => n.cc).filter(Boolean))].map(c => `<radialGradient id="${ccId(c)}" cx="0.35" cy="0.3" r="0.75"><stop offset="0" stop-color="#fff" stop-opacity="0.8"/><stop offset="0.4" stop-color="${c}"/><stop offset="1" stop-color="${c}"/></radialGradient>`).join('');
const molSvg = (m, cls = '', cc = null) => {
  const bonds = m.bonds.map(([i, j]) => `<line x1="${m.atoms[i].u.toFixed(2)}" y1="${m.atoms[i].v.toFixed(2)}" x2="${m.atoms[j].u.toFixed(2)}" y2="${m.atoms[j].v.toFixed(2)}"/>`).join('');
  const balls = [...m.atoms].sort((a, b) => a.d - b.d).map(a => `<circle cx="${a.u.toFixed(2)}" cy="${a.v.toFixed(2)}" r="${elDef(a.el)[1]}" fill="url(#${cc && a.el === 'C' ? ccId(cc) : `dg-at-${EL[a.el] ? a.el : 'C'}`})"/>`).join('');
  return `<g class="dg-mol ${cls}"><g class="dg-bonds">${bonds}</g>${balls}</g>`;
};

// Electron path of a zoom view: the order the centres are visited and the edges between them
export function routeSteps(dg, cid) {
  const out = [];
  for (const r of dg.routes?.[cid] ?? []) for (let i = 0; i < r.nodes.length; i++) {
    const id = r.nodes[i];
    out.push({ id, route: r.id, branch: !!r.branch, from: i ? r.nodes[i - 1] : null, key: i ? r.keys?.[`${r.nodes[i - 1]}>${id}`] : null });
  }
  return out;
}

// The steps of the electron animation: the first route repeats once for every electron the complex passes on (2 in complexes I and II, 4 in complex IV)
export function electronSteps(dg, cid) {
  const base = routeSteps(dg, cid), e = dg.electrons?.[cid], n1 = dg.routes?.[cid]?.[0]?.nodes.length ?? 0;
  if (!e || e.n < 2 || !n1) return base.map(x => ({ ...x }));
  const out = [];
  for (let k = 1; k <= e.n; k++) base.slice(0, n1).forEach((x, i) => out.push({ ...x, k, total: e.n, end: k === e.n && i === n1 - 1 ? e.end : null }));
  return out.concat(base.slice(n1).map(x => ({ ...x })));
}

function detailLayer(dg, z, selected, active) {
  const cid = z.id, carrier = z.kind === 'carrier';
  const view = viewFor(dg, cid), fs = +(view[3] / 36).toFixed(2), tx = carrier ? z.x : z.ox, ty = carrier ? z.y : z.oy;
  const kids = carrier ? [] : dg.nodes.filter(n => n.parent === cid);
  const mol = new Map(kids.map(n => [n.id, nodeMolecule(dg, n, cid)]));
  const ctr = id => meanOf(mol.get(id).atoms);
  const cx = CENTRES.complexes?.[cid];
  // the other half of the complex III dimer and other unnamed centres, drawn faint
  const named = new Set(kids.flatMap(n => n.refs ?? []));
  const faint = cx ? Object.entries(cx.centres).filter(([k]) => !named.has(k)).map(([, c]) => molSvg({ atoms: c.atoms.map(a => ({ el: a[0], u: a[1], v: a[2], d: a[3] })), bonds: c.bonds }, 'dg-faint')).join('') : '';
  // membrane band, when the complex sits across it
  const half = cx?.half ?? 14.7;
  const band = carrier ? '' : `<rect class="dg-zband" x="${view[0] - tx}" y="${-half}" width="${view[2]}" height="${half * 2}"/>`;
  let body = '', edges = '';
  const steps = carrier ? [] : routeSteps(dg, cid);
  for (const n of kids) {
    const m = mol.get(n.id), [mu, mv] = meanOf(m.atoms), s = spanOf(m.atoms);
    const side = n.lab ?? 'r', name = lines(n.name), sub = lines(n.sub);
    const lx = side === 'l' ? s.u0 - 2.6 : s.u1 + 2.6, anchor = side === 'l' ? 'end' : 'start';
    const rows = name.length + sub.length, ly = mv - (rows - 1) * fs * 0.62 + fs * 0.35 + (n.ldy ?? 0);
    const txt = `<text class="dg-dname" x="${lx.toFixed(1)}" text-anchor="${anchor}" style="font-size:${fs}px">${name.map((t, i) => `<tspan x="${lx.toFixed(1)}" y="${(ly + i * fs * 1.25).toFixed(1)}">${esc(t)}</tspan>`).join('')}${sub.map((t, i) => `<tspan class="dg-dsub" x="${lx.toFixed(1)}" y="${(ly + (name.length + i) * fs * 1.25).toFixed(1)}" style="font-size:${(fs * 0.78).toFixed(2)}px">${esc(t)}</tspan>`).join('')}</text>`;
    const pad = 1.8, branch = steps.find(x => x.id === n.id)?.branch && !steps.some(x => x.id === n.id && !x.branch);
    body += `<g class="dg-node dg-centre${n.kind === 'ligand' ? ' dg-ligand' : ''}${n.approx ? ' dg-approx' : ''}${branch ? ' dg-sidecentre' : ''}" role="button" tabindex="0" data-node="${esc(n.id)}" data-parent="${esc(cid)}" aria-pressed="${n.id === selected}" aria-label="${esc(name.join(' / '))}">`
      + `<rect class="dg-hit" x="${(s.u0 - pad).toFixed(1)}" y="${(s.v0 - pad).toFixed(1)}" width="${(s.u1 - s.u0 + pad * 2).toFixed(1)}" height="${(s.v1 - s.v0 + pad * 2).toFixed(1)}" rx="${pad}"/>`
      + molSvg(m, '', n.cc) + txt + '</g>';
  }
  // arrows between neighbours along the route, from the edge of one centre to the edge of the next
  const dist = cx?.dist ?? {}, done = new Set();
  for (const st of steps) {
    if (!st.from) continue;
    const key = `${st.from}>${st.id}`;
    if (done.has(key)) continue;
    done.add(key);
    const A = mol.get(st.from).atoms, B = mol.get(st.id).atoms;
    let best = [1e9, A[0], B[0]];
    for (const a of A) for (const b of B) { const d = Math.hypot(a.u - b.u, a.v - b.v); if (d < best[0]) best = [d, a, b]; }
    const [, a, b] = best, L = Math.hypot(b.u - a.u, b.v - a.v) || 1, ux = (b.u - a.u) / L, uy = (b.v - a.v) / L;
    const g0 = elDef(a.el)[1] + 0.5, g1 = elDef(b.el)[1] + 0.8;
    const x0 = a.u + ux * g0, y0 = a.v + uy * g0, x1 = b.u - ux * g1, y1 = b.v - uy * g1, t = st.branch ? 0.66 : 0.5;
    const d3 = dist[st.key];
    // the distance sits beside the arrow on the side that points right (above, for a flat arrow)
    const mx = x0 + (x1 - x0) * t, my = y0 + (y1 - y0) * t;
    let nx = -uy, ny = ux;
    if (nx < -0.05 || (Math.abs(nx) <= 0.3 && ny > 0)) { nx = -nx; ny = -ny; }
    const off = 2.4 + fs * 0.2;
    const lab = d3 != null ? `<text class="dg-dist" x="${(mx + nx * off).toFixed(1)}" y="${(my + ny * off + fs * 0.3).toFixed(1)}" text-anchor="${nx > 0.3 ? 'start' : nx < -0.3 ? 'end' : 'middle'}" style="font-size:${(fs * 0.82).toFixed(2)}px">${d3.toFixed(1)} Å</text>` : '';
    edges += `<g class="dg-step${st.branch ? ' dg-stepside' : ''}${kids.find(k => k.id === st.id)?.approx || kids.find(k => k.id === st.from)?.approx ? ' dg-stepapprox' : ''}" data-from="${esc(st.from)}" data-to="${esc(st.id)}"><polyline class="dg-edge dg-electron" points="${x0.toFixed(1)},${y0.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}" marker-end="url(#dg-arrow-electron-z${cid})"/>${lab}</g>`;
  }
  if (carrier) {
    const forms = z.forms ?? [{ mol: z.mol }], gap = 22, x0 = -((forms.length - 1) * gap) / 2, one = !z.forms;
    let ms = '', arrows = '';
    forms.forEach((f, i) => {
      const m = CENTRES.molecules[f.mol], ox = x0 + i * gap;
      ms += `<g transform="translate(${ox} 0)">${molSvg({ atoms: m.atoms.map(a => ({ el: a[0], u: a[1], v: a[2], d: a[3] })), bonds: m.bonds })}`
        + (one ? '' : `<text class="dg-dname" text-anchor="middle" style="font-size:${(fs * 1.1).toFixed(2)}px"><tspan x="0" y="9">${esc(lines(f.name).join(' / '))}</tspan><tspan class="dg-dsub" x="0" y="${(9 + fs * 1.4).toFixed(1)}" style="font-size:${(fs * 0.95).toFixed(2)}px;opacity:1">${esc(lines(f.sub).join(' / '))}</tspan></text>`) + '</g>';
      if (i) arrows += `<g class="dg-step"><polyline class="dg-edge dg-electron" points="${(ox - gap + 8).toFixed(1)},0 ${(ox - 8).toFixed(1)},0" marker-end="url(#dg-arrow-electron-z${cid})"/><text class="dg-dist" x="${(ox - gap / 2).toFixed(1)}" y="${(-fs * 1.1).toFixed(1)}" text-anchor="middle" style="font-size:${(fs * 0.95).toFixed(2)}px">${esc(lines(z.formStep).join(' / '))}</text></g>`;
    });
    const m0 = CENTRES.molecules[forms[forms.length - 1].mol];
    body = `<g class="dg-node dg-centre" role="button" tabindex="0" data-node="${esc(z.id)}" aria-pressed="${z.id === selected}" aria-label="${esc(lines(z.name).join(' / '))}"><rect class="dg-hit" x="${(x0 - 14).toFixed(1)}" y="-14" width="${(forms.length * gap + 2).toFixed(1)}" height="${(23 + fs * 3).toFixed(1)}" rx="2"/>${ms}${arrows}</g>`
      + (one ? `<text class="dg-dname" x="0" text-anchor="middle" style="font-size:${(fs * 1.25).toFixed(2)}px"><tspan x="0" y="${(-view[3] / 2 + fs * 3).toFixed(1)}">${esc(lines(z.name).join(' / '))}</tspan>${lines(z.sub).length ? `<tspan class="dg-dsub" x="0" y="${(-view[3] / 2 + fs * 4.6).toFixed(1)}" style="font-size:${(fs * 0.9).toFixed(2)}px;opacity:1">${esc(lines(z.sub).join(' / '))}</tspan>` : ''}</text>` : '')
      + `<text class="dg-dsub dg-molsrc" x="0" y="${(view[3] / 2 - fs * 0.9).toFixed(1)}" text-anchor="middle" style="font-size:${(fs * 0.8).toFixed(2)}px">${esc(text('diagram.structure'))}: ${esc(m0.src)}</text>`;
  }
  const mk = `<marker id="dg-arrow-electron-z${cid}" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="${(fs * 1.3).toFixed(2)}" markerHeight="${(fs * 1.3).toFixed(2)}" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" class="dg-head-electron"/></marker>`;
  // orientation: which way the intermembrane space and the matrix lie, and where the bilayer is when it is in view
  const hintX = (view[0] - tx + fs * 0.8).toFixed(1);
  const hints = `<text class="dg-zhint" x="${hintX}" y="${(view[1] - ty + fs * 1.9).toFixed(1)}" style="font-size:${(fs * 0.9).toFixed(2)}px">▲ ${esc(text(dg.zoomHints?.up ?? 'diagram.ims'))}</text><text class="dg-zhint" x="${hintX}" y="${(view[1] + view[3] - ty - fs * 0.9).toFixed(1)}" style="font-size:${(fs * 0.9).toFixed(2)}px">▼ ${esc(text(dg.zoomHints?.down ?? 'diagram.matrix'))}</text>`
    + (carrier || !(view[1] - ty < half && view[1] + view[3] - ty > -half) ? '' : `<text class="dg-zhint" x="${(view[0] + view[2] - tx - fs * 0.8).toFixed(1)}" y="${(half - 1.2).toFixed(1)}" text-anchor="end" style="font-size:${(fs * 0.9).toFixed(2)}px">${esc(text(dg.zoomHints?.membrane ?? 'diagram.membrane'))}</text>`);
  // subunit labels of the tinted view: the membrane subunits above the arm with a tick down to them, the modules on the hydrophilic arm
  let sublabels = '';
  if (z.tint && art(z)?.sub) {
    const tv = viewFor(dg, cid, true), tf = tv[3] / 48, a = art(z), top = a.v[0] - 7, left = [];
    for (const pt of z.tint.parts) {
      const c = art(z).sub.parts.find(q => q.id === pt.id);
      if (!c) continue;
      const lines2 = [lines(pt.label).join(' / '), lines(pt.sub).join(' / ')].filter(Boolean);
      if (pt.at === 'top') {
        const y = top - (pt.row ?? 0) * tf * 2.9;
        sublabels += `<line class="dg-subtick" x1="${c.u}" y1="${(y + tf * 0.6).toFixed(1)}" x2="${c.u}" y2="${(c.v - 4).toFixed(1)}"/><text class="dg-sublab" text-anchor="middle" style="font-size:${tf.toFixed(2)}px;fill:${c.color}">${lines2.map((t, i) => `<tspan x="${c.u}" y="${(y - (lines2.length - 1 - i) * tf * 1.2).toFixed(1)}"${i ? ` class="dg-dsub" style="font-size:${(tf * 0.82).toFixed(2)}px;opacity:1"` : ''}>${esc(t)}</tspan>`).join('')}</text>`;
      } else if (pt.at === 'left') {
        left.push({ pt, c, lines2 });
      } else {
        sublabels += `<text class="dg-sublab" text-anchor="middle" style="font-size:${tf.toFixed(2)}px;fill:#fff">${lines2.map((t, i) => `<tspan x="${c.u}" y="${(c.v - (lines2.length - 1) * tf * 0.6 + i * tf * 1.2 + tf * 0.35).toFixed(1)}"${i ? ` class="dg-dsub" style="font-size:${(tf * 0.82).toFixed(2)}px;opacity:1"` : ''}>${esc(t)}</tspan>`).join('')}</text>`;
      }
    }
    // subunits of the hydrophilic arm: a column left of the arm, in the order of their position so the ticks do not cross, each in its own colour and with the centres it holds
    if (left.length) {
      left.sort((p, q) => p.c.v - q.c.v);
      const gap = tf * 2.6, x = a.u[0] - 16, y0 = a.v[1] - gap * left.length - 4;
      left.forEach(({ c, lines2 }, i) => {
        const y = y0 + i * gap;
        sublabels += `<line class="dg-subtick" x1="${(x + 1.5).toFixed(1)}" y1="${(y - tf * 0.3).toFixed(1)}" x2="${c.u}" y2="${c.v}"/><circle class="dg-subdot" cx="${c.u}" cy="${c.v}" r="1.1" fill="${c.color}"/><text class="dg-sublab" text-anchor="end" style="font-size:${tf.toFixed(2)}px;fill:${c.color}">${lines2.map((t, k) => `<tspan x="${x.toFixed(1)}" y="${(y + k * tf * 1.15).toFixed(1)}"${k ? ` class="dg-dsub" style="font-size:${(tf * 0.82).toFixed(2)}px;opacity:1"` : ''}>${esc(t)}</tspan>`).join('')}</text>`;
      });
    }
    // the redox centres and the quinone site, named where they sit in the structure
    for (const n of kids) {
      if (n.kind !== 'centre' && n.kind !== 'ligand') continue;
      const m = mol.get(n.id), [, mv] = meanOf(m.atoms), sp = spanOf(m.atoms), name = lines(n.name).join(' / ');
      if (!name) continue;
      const lx = n.lab === 'l' ? sp.u0 - 1.8 : sp.u1 + 1.8;
      sublabels += `<text class="dg-clab" x="${lx.toFixed(1)}" y="${(mv + tf * 0.3).toFixed(1)}" text-anchor="${n.lab === 'l' ? 'end' : 'start'}" style="font-size:${(tf * 0.78).toFixed(2)}px">${esc(name)}</text>`;
    }
    // overview of the whole complex after the figure of Gutierrez-Fernandez et al. 2020: the electron path, the quinone tunnel, the proton paths of the membrane arm, the bilayer thickness and the arm length
    const P = id => a.sub.parts.find(q => q.id === id), route = dg.routes?.[cid]?.[0]?.nodes ?? [];
    const ids = [...route.filter(id => mol.has(id) && id !== 'q1'), ...(mol.has('q1') ? ['q1'] : [])];
    if (ids.length > 2 && P('nd1')) {
      const pts = ids.map(id => meanOf(mol.get(id).atoms)), f1 = n => n.toFixed(1);
      // a smooth curve through the centres (Catmull-Rom as cubic Bezier)
      let dpath = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
        dpath += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
      }
      const [qu, qv] = pts[pts.length - 1], nd1 = P('nd1'), ov = tf * 0.78;
      sublabels += `<defs><marker id="dg-ep-${cid}" viewBox="0 0 10 10" refX="7" refY="5" markerUnits="userSpaceOnUse" markerWidth="${(tf * 1.1).toFixed(1)}" markerHeight="${(tf * 1.1).toFixed(1)}" orient="auto"><path d="M0,1 L9,5 L0,9 z" class="dg-ov-e"/></marker><marker id="dg-hp-${cid}" viewBox="0 0 10 10" refX="7" refY="5" markerUnits="userSpaceOnUse" markerWidth="${(tf * 1.1).toFixed(1)}" markerHeight="${(tf * 1.1).toFixed(1)}" orient="auto"><path d="M0,1 L9,5 L0,9 z" class="dg-ov-h"/></marker></defs>`
        + (cx?.marks?.tunnel ? `<path class="dg-qtun" d="M${cx.marks.tunnel.map(t => `${f1(t[0])} ${f1(t[1])}`).join('L')}"/>` : `<path class="dg-qtun" d="M${f1(qu)} ${f1(qv)}L${f1(nd1.u + 6)} ${f1(half + 6)}"/>`)
        + `<path class="dg-epath" d="${dpath}" marker-end="url(#dg-ep-${cid})"/><text class="dg-clab dg-ov-e" x="${f1(pts[1][0] + 5)}" y="${f1(pts[1][1] - 6)}" style="font-size:${ov.toFixed(2)}px">e⁻</text>`
        + `<text class="dg-clab dg-ov-q" text-anchor="end" x="${f1(nd1.u + 2)}" y="${f1(half + 14)}" style="font-size:${ov.toFixed(2)}px">${esc(text('diagram.qtunnel'))}</text>`;
      // proton paths: in from the matrix, across the middle of the subunit, out to the intermembrane space; the E-channel only exits
      // ND4, ND5 and ND2 each have a path of their own; ND1 and the E-channel subunits form one path, which runs from the matrix across the ND1 residues to the ND4L glutamate and out
      for (const group of [['nd5'], ['nd4'], ['nd2'], ['nd1', 'ech']]) {
        const all = cx?.marks?.residues ?? [];
        const rs = group.flatMap(id => all.filter(r => r.sub === id).sort((p, q) => q.v - p.v));   // matrix side first within each subunit
        if (!rs.length) continue;
        const top = -(half + 24), bot = group.length > 1 ? half + 12 : half + 24;
        const way = [[rs[0].u, bot], ...rs.map(r => [r.u, r.v]), [rs[rs.length - 1].u, top]];
        sublabels += `<path class="dg-hpath" d="M${way.map(q => `${f1(q[0])} ${f1(q[1])}`).join('L')}" marker-end="url(#dg-hp-${cid})"/>`
          + `<text class="dg-clab dg-ov-h" x="${f1(way[0][0])}" y="${f1(bot + tf * 1.1)}" text-anchor="middle" style="font-size:${ov.toFixed(2)}px">H⁺</text>`
          + `<text class="dg-clab dg-ov-h" x="${f1(way[way.length - 1][0])}" y="${f1(top - tf * 0.5)}" text-anchor="middle" style="font-size:${ov.toFixed(2)}px">H⁺</text>`;
      }
      // the proton path residues of the membrane subunits named by Gutierrez-Fernandez et al. 2020 (positions of the side-chain tips in 5XTD)
      const rc = Object.fromEntries(a.sub.parts.map(q => [q.id, q.color]));
      // each label takes the first of eight positions around its dot that clears the labels and dots already placed
      const fsz = tf * 0.6, placed = [], dots = (cx?.marks?.residues ?? []).map(r => [r.u, r.v]);
      const hit = (A, B) => A[0] < B[2] && A[2] > B[0] && A[1] < B[3] && A[3] > B[1];
      const spots = [[1.5, -0.4, 'start'], [1.5, 1.1, 'start'], [-1.5, -0.4, 'end'], [-1.5, 1.1, 'end'], [0, -1.8, 'middle'], [0, 3.6, 'middle'], [1.5, -2.6, 'start'], [-1.5, 3.4, 'end']];
      sublabels += (cx?.marks?.residues ?? []).map(r => {
        const w = r.id.length * fsz * 0.62, h = fsz;
        let pick = spots[0];
        for (const sp of spots) {
          const x = r.u + sp[0], y = r.v + sp[1] * fsz / 0.6 * 0.6, x0 = sp[2] === 'start' ? x : sp[2] === 'end' ? x - w : x - w / 2, box = [x0, y - h, x0 + w, y + h * 0.25];
          if (!placed.some(q => hit(q, box)) && !dots.some(d => d[0] > box[0] - 0.6 && d[0] < box[2] + 0.6 && d[1] > box[1] - 0.6 && d[1] < box[3] + 0.6 && !(d[0] === r.u && d[1] === r.v))) { pick = sp; placed.push(box); break; }
        }
        const x = r.u + pick[0], y = r.v + pick[1] * fsz / 0.6 * 0.6;
        return `<circle cx="${f1(r.u)}" cy="${f1(r.v)}" r="0.9" fill="${rc[r.sub] ?? '#888'}" class="dg-res"/><text class="dg-clab dg-reslab" x="${f1(x)}" y="${f1(y)}" text-anchor="${pick[2]}" style="font-size:${fsz.toFixed(2)}px">${esc(r.id)}</text>`;
      }).join('');
      // bilayer thickness at the left, length of the membrane arm below the arm
      const bx = tv[0] - tx + 14, arm = a.sub.arm, by = a.v[1] + 14;   // the length bar runs under the whole complex, with dotted lines down from the ends of the arm
      sublabels += `<g class="dg-dim"><line x1="${f1(bx)}" y1="${f1(-half)}" x2="${f1(bx)}" y2="${f1(half)}" marker-start="url(#dg-dm-${cid})" marker-end="url(#dg-dm-${cid})"/><text class="dg-clab" x="${f1(bx + 4)}" y="${f1(tf * 0.3)}" style="font-size:${ov.toFixed(2)}px">${(half * 2).toFixed(0)} Å</text>`
        + `<defs><marker id="dg-dm-${cid}" viewBox="0 0 10 10" refX="5" refY="5" markerUnits="userSpaceOnUse" markerWidth="${(tf * 0.9).toFixed(1)}" markerHeight="${(tf * 0.9).toFixed(1)}" orient="auto-start-reverse"><path d="M5,0 L5,10 M0,3 L5,0 L10,3" fill="none" class="dg-dimhead"/></marker></defs>`
        + (arm ? `<line class="dg-subtick" x1="${f1(arm[0])}" y1="${f1(half + 16)}" x2="${f1(arm[0])}" y2="${f1(by)}"/><line class="dg-subtick" x1="${f1(arm[1])}" y1="${f1(half + 16)}" x2="${f1(arm[1])}" y2="${f1(by)}"/><line x1="${f1(arm[0])}" y1="${f1(by)}" x2="${f1(arm[1])}" y2="${f1(by)}" marker-start="url(#dg-dm-${cid}h)" marker-end="url(#dg-dm-${cid}h)"/><text class="dg-clab" x="${f1((arm[0] + arm[1]) / 2)}" y="${f1(by - 2)}" text-anchor="middle" style="font-size:${ov.toFixed(2)}px">${(arm[1] - arm[0]).toFixed(0)} Å</text><defs><marker id="dg-dm-${cid}h" viewBox="0 0 10 10" refX="5" refY="5" markerUnits="userSpaceOnUse" markerWidth="${(tf * 0.9).toFixed(1)}" markerHeight="${(tf * 0.9).toFixed(1)}" orient="auto-start-reverse"><path d="M0,0 L0,10 M0,5 L10,5" fill="none" class="dg-dimhead"/></marker></defs>` : '') + '</g>';
    }
    // overview of the bc1 dimer: the two electron routes of the Q cycle, the protons released at Qo and taken up at Qi, and the bilayer thickness
    if (P('cytb') && P('isp') && (dg.routes?.[cid]?.length ?? 0) > 1) {
      const f1 = n => n.toFixed(1), ov = tf * 0.78, mk = (id, cls) => `<marker id="${id}-${cid}" viewBox="0 0 10 10" refX="7" refY="5" markerUnits="userSpaceOnUse" markerWidth="${(tf * 1.1).toFixed(1)}" markerHeight="${(tf * 1.1).toFixed(1)}" orient="auto"><path d="M0,1 L9,5 L0,9 z" class="${cls}"/></marker>`;
      const smooth = pts => pts.reduce((d, p2, i) => {
        if (!i) return `M${f1(p2[0])} ${f1(p2[1])}`;
        const p0 = pts[Math.max(i - 2, 0)], p1 = pts[i - 1], p3 = pts[Math.min(i + 1, pts.length - 1)];
        return d + `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
      }, '');
      sublabels += `<defs>${mk('dg-ep', 'dg-ov-e')}${mk('dg-hp', 'dg-ov-h')}</defs>`;
      for (const r of dg.routes[cid]) {
        const ps = r.nodes.filter(id => mol.has(id)).map(id => meanOf(mol.get(id).atoms));
        if (ps.length < 2) continue;
        sublabels += `<path class="dg-epath" d="${smooth(ps)}" marker-end="url(#dg-ep-${cid})"/>`;
      }
      const qo = meanOf(mol.get('qh2').atoms), qi = meanOf(mol.get('q3').atoms), up = -(half + 30), dn = half + 34;
      sublabels += `<path class="dg-hpath" d="M${f1(qo[0] + 6)} ${f1(qo[1])}L${f1(qo[0] + 6)} ${f1(up)}" marker-end="url(#dg-hp-${cid})"/><text class="dg-clab dg-ov-h" x="${f1(qo[0] + 6)}" y="${f1(up - tf * 0.5)}" text-anchor="middle" style="font-size:${ov.toFixed(2)}px">2 H⁺</text>`
        + `<path class="dg-hpath" d="M${f1(qi[0] + 6)} ${f1(dn)}L${f1(qi[0] + 6)} ${f1(qi[1])}" marker-end="url(#dg-hp-${cid})"/><text class="dg-clab dg-ov-h" x="${f1(qi[0] + 6)}" y="${f1(dn + tf * 1.1)}" text-anchor="middle" style="font-size:${ov.toFixed(2)}px">2 H⁺</text>`
;
      const bx = tv[0] - tx + 14;
      sublabels += `<g class="dg-dim"><line x1="${f1(bx)}" y1="${f1(-half)}" x2="${f1(bx)}" y2="${f1(half)}" marker-start="url(#dg-dm-${cid})" marker-end="url(#dg-dm-${cid})"/><text class="dg-clab" x="${f1(bx + 4)}" y="${f1(tf * 0.3)}" style="font-size:${ov.toFixed(2)}px">${(half * 2).toFixed(0)} Å</text><defs><marker id="dg-dm-${cid}" viewBox="0 0 10 10" refX="5" refY="5" markerUnits="userSpaceOnUse" markerWidth="${(tf * 0.9).toFixed(1)}" markerHeight="${(tf * 0.9).toFixed(1)}" orient="auto-start-reverse"><path d="M5,0 L5,10 M0,3 L5,0 L10,3" fill="none" class="dg-dimhead"/></marker></defs></g>`;
    }
    // overview of cytochrome c oxidase: the electron path to O2, the protons taken up for water and the pumped protons, and the bilayer thickness
    if (P('cox1') && P('cox2') && mol.has('o2') && mol.has('hema')) {
      const f1 = n => n.toFixed(1), ov = tf * 0.78, mkr = (id, cls) => `<marker id="${id}-${cid}" viewBox="0 0 10 10" refX="7" refY="5" markerUnits="userSpaceOnUse" markerWidth="${(tf * 1.1).toFixed(1)}" markerHeight="${(tf * 1.1).toFixed(1)}" orient="auto"><path d="M0,1 L9,5 L0,9 z" class="${cls}"/></marker>`;
      const pts = (dg.routes?.[cid]?.[0]?.nodes ?? []).filter(id => mol.has(id)).map(id => meanOf(mol.get(id).atoms));
      let dpath = '';
      pts.forEach((p2, i) => {
        if (!i) { dpath = `M${f1(p2[0])} ${f1(p2[1])}`; return; }
        const p0 = pts[Math.max(i - 2, 0)], p1 = pts[i - 1], p3 = pts[Math.min(i + 1, pts.length - 1)];
        dpath += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
      });
      const a3 = meanOf(mol.get('hema3').atoms), ha = meanOf(mol.get('hema').atoms), up = -(half + 30), dn = half + 34;
      sublabels += `<defs>${mkr('dg-ep', 'dg-ov-e')}${mkr('dg-hp', 'dg-ov-h')}</defs>`
        + `<path class="dg-epath" d="${dpath}" marker-end="url(#dg-ep-${cid})"/><text class="dg-clab dg-ov-e" x="${f1(pts[1][0] + 4)}" y="${f1(pts[1][1] - 5)}" style="font-size:${ov.toFixed(2)}px">e⁻</text>`
        + (() => {
          // D channel: matrix entrance (Asp91) to the branch point Glu242, from which protons go to the active site for water or on to the intermembrane space (pumped); K channel: Ser255 to Tyr244 and the active site
          const R = (cx?.marks?.residues ?? []), D = R.filter(r => r.ch === 'D').sort((p, q) => q.v - p.v), K = R.filter(r => r.ch === 'K').sort((p, q) => q.v - p.v);
          if (!D.length || !K.length) return '';
          const lab = (x, y, t, anc) => `<text class="dg-clab dg-ov-h" x="${f1(x)}" y="${f1(y)}" text-anchor="${anc}" style="font-size:${ov.toFixed(2)}px">${esc(t)}</text>`;
          const br = D[D.length - 1], ky = K[K.length - 1], asn = D.filter(r => r.id[0] === 'N'), fz = (tf * 0.6).toFixed(2);
          // the three asparagines lie close together and share one label
          const dots = r => `<circle cx="${f1(r.u)}" cy="${f1(r.v)}" r="0.9" fill="#1F7FB0" class="dg-res"/>` + (asn.includes(r) ? '' : `<text class="dg-clab dg-reslab" x="${f1(r.u + (r.ch === 'D' ? 1.5 : -1.5))}" y="${f1(r.v + 1)}" text-anchor="${r.ch === 'D' ? 'start' : 'end'}" style="font-size:${fz}px">${esc(r.id)}</text>`);
          const asnLab = asn.length ? `<text class="dg-clab dg-reslab" x="${f1(Math.max(...asn.map(r => r.u)) + 1.8)}" y="${f1(asn.reduce((t, r) => t + r.v, 0) / asn.length + 1)}" style="font-size:${fz}px">${esc(asn.map(r => r.id).sort((p, q) => +p.slice(1) - +q.slice(1)).join(' '))}</text>` : '';
          const line = (w, mk) => `<path class="dg-hpath" d="M${w.map(q => `${f1(q[0])} ${f1(q[1])}`).join('L')}"${mk ? ` marker-end="url(#dg-hp-${cid})"` : ''}/>`;
          return line([[D[0].u, dn], ...D.map(r => [r.u, r.v])], false)
            + line([[br.u, br.v], [br.u + 18, br.v - 8], [br.u + 18, up]], true) + lab(br.u + 18, up - tf * 0.5, '4 H⁺', 'middle')
            + line([[br.u, br.v], [a3[0] + 2, a3[1] + 2]], true)
            + line([[K[0].u, dn], ...K.map(r => [r.u, r.v]), [a3[0] - 2, a3[1] + 3]], true)
            + lab(D[0].u + 3, dn + tf * 1.1, esc('D'), 'middle') + lab(K[0].u - 3, dn + tf * 1.1, esc('K'), 'middle')
            + lab(a3[0] + 22, a3[1] + 12, '4 H⁺ → H₂O', 'start')
            + [...D, ...K].map(dots).join('') + asnLab;
        })();
              const bx = tv[0] - tx + 14;
      sublabels += `<g class="dg-dim"><line x1="${f1(bx)}" y1="${f1(-half)}" x2="${f1(bx)}" y2="${f1(half)}" marker-start="url(#dg-dm-${cid})" marker-end="url(#dg-dm-${cid})"/><text class="dg-clab" x="${f1(bx + 4)}" y="${f1(tf * 0.3)}" style="font-size:${ov.toFixed(2)}px">${(half * 2).toFixed(0)} Å</text><defs><marker id="dg-dm-${cid}" viewBox="0 0 10 10" refX="5" refY="5" markerUnits="userSpaceOnUse" markerWidth="${(tf * 0.9).toFixed(1)}" markerHeight="${(tf * 0.9).toFixed(1)}" orient="auto-start-reverse"><path d="M5,0 L5,10 M0,3 L5,0 L10,3" fill="none" class="dg-dimhead"/></marker></defs></g>`;
    }
    // overview of complex II: the electron path from succinate to ubiquinone, the side branch to heme b, the two protons taken up with the quinone and the bilayer thickness
    if (P('sdha') && P('sdhb') && mol.has('succ') && mol.has('q2')) {
      const f1 = n => n.toFixed(1), ov = tf * 0.78, mkr = (id, cls) => `<marker id="${id}-${cid}" viewBox="0 0 10 10" refX="7" refY="5" markerUnits="userSpaceOnUse" markerWidth="${(tf * 1.1).toFixed(1)}" markerHeight="${(tf * 1.1).toFixed(1)}" orient="auto"><path d="M0,1 L9,5 L0,9 z" class="${cls}"/></marker>`;
      const smooth = pts => pts.reduce((d, p2, i) => {
        if (!i) return `M${f1(p2[0])} ${f1(p2[1])}`;
        const p0 = pts[Math.max(i - 2, 0)], p1 = pts[i - 1], p3 = pts[Math.min(i + 1, pts.length - 1)];
        return d + `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
      }, '');
      sublabels += `<defs>${mkr('dg-ep', 'dg-ov-e')}${mkr('dg-hp', 'dg-ov-h')}</defs>`;
      for (const r of dg.routes?.[cid] ?? []) {
        const ps = r.nodes.filter(id => mol.has(id)).map(id => meanOf(mol.get(id).atoms));
        if (ps.length > 1) sublabels += `<path class="dg-epath${r.branch ? ' dg-epath-side' : ''}" d="${smooth(ps)}" marker-end="url(#dg-ep-${cid})"/>`;
      }
      const q = meanOf(mol.get('q2').atoms), dn = Math.max(q[1] + 24, half + 34);
      sublabels += `<path class="dg-hpath" d="M${f1(q[0] + 4)} ${f1(dn)}L${f1(q[0] + 4)} ${f1(q[1] + 3)}" marker-end="url(#dg-hp-${cid})"/><text class="dg-clab dg-ov-h" x="${f1(q[0] + 4)}" y="${f1(dn + tf * 1.1)}" text-anchor="middle" style="font-size:${ov.toFixed(2)}px">2 H⁺</text>`;
      const bx = tv[0] - tx + 14;
      sublabels += `<g class="dg-dim"><line x1="${f1(bx)}" y1="${f1(-half)}" x2="${f1(bx)}" y2="${f1(half)}" marker-start="url(#dg-dm-${cid})" marker-end="url(#dg-dm-${cid})"/><text class="dg-clab" x="${f1(bx + 4)}" y="${f1(tf * 0.3)}" style="font-size:${ov.toFixed(2)}px">${(half * 2).toFixed(0)} Å</text><defs><marker id="dg-dm-${cid}" viewBox="0 0 10 10" refX="5" refY="5" markerUnits="userSpaceOnUse" markerWidth="${(tf * 0.9).toFixed(1)}" markerHeight="${(tf * 0.9).toFixed(1)}" orient="auto-start-reverse"><path d="M5,0 L5,10 M0,3 L5,0 L10,3" fill="none" class="dg-dimhead"/></marker></defs></g>`;
    }
    // overview of the ATP synthase: the protons that cross subunit a from the intermembrane space to the matrix, the turn of the rotor, ATP made in the F1 head and the bilayer thickness
    if (P('cring') && P('rotor') && P('f1') && P('a')) {
      const f1 = n => n.toFixed(1), ov = tf * 0.78, mkr = (id, cls) => `<marker id="${id}-${cid}" viewBox="0 0 10 10" refX="7" refY="5" markerUnits="userSpaceOnUse" markerWidth="${(tf * 1.1).toFixed(1)}" markerHeight="${(tf * 1.1).toFixed(1)}" orient="auto"><path d="M0,1 L9,5 L0,9 z" class="${cls}"/></marker>`;
      const pa = P('a'), pc = P('cring'), pr = P('rotor'), pf = P('f1'), half2 = 14.7, up = -(half2 + 10), dn = half2 + 16, xa = pa.u + 7;
      sublabels += `<defs>${mkr('dg-ep', 'dg-ov-e')}${mkr('dg-hp', 'dg-ov-h')}</defs>`
        + `<path class="dg-hpath" d="M${f1(xa)} ${f1(up)}L${f1(xa)} ${f1(-3)}" marker-end="url(#dg-hp-${cid})"/><text class="dg-clab dg-ov-h" x="${f1(xa + 2.5)}" y="${f1(up + tf * 0.6)}" text-anchor="start" style="font-size:${ov.toFixed(2)}px">H⁺</text>`
        + `<path class="dg-hpath" d="M${f1(xa)} ${f1(5)}L${f1(xa)} ${f1(dn)}" marker-end="url(#dg-hp-${cid})"/><text class="dg-clab dg-ov-h" x="${f1(xa + 2.5)}" y="${f1(dn)}" text-anchor="start" style="font-size:${ov.toFixed(2)}px">H⁺</text>`
        + `<path class="dg-epath" d="M${f1(pr.u - 17)} ${f1(pr.v - 16)}A17 5 0 0 0 ${f1(pr.u + 17)} ${f1(pr.v - 16)}" marker-end="url(#dg-ep-${cid})"/><text class="dg-clab dg-ov-e" x="${f1(pr.u + 20)}" y="${f1(pr.v - 16 + tf * 0.3)}" style="font-size:${ov.toFixed(2)}px">${esc(text('diagram.rotation'))}</text>`
        + `<text class="dg-clab" x="${f1(pf.u - 56)}" y="${f1(pf.v + 22)}" text-anchor="end" style="font-size:${ov.toFixed(2)}px">${esc(text('diagram.atpmade'))}</text>`;
      const bx = tv[0] - tx + 14;
      sublabels += `<g class="dg-dim"><line x1="${f1(bx)}" y1="${f1(-half2)}" x2="${f1(bx)}" y2="${f1(half2)}" marker-start="url(#dg-dm-${cid})" marker-end="url(#dg-dm-${cid})"/><text class="dg-clab" x="${f1(bx + 4)}" y="${f1(tf * 0.3)}" style="font-size:${ov.toFixed(2)}px">${(half2 * 2).toFixed(0)} Å</text><defs><marker id="dg-dm-${cid}" viewBox="0 0 10 10" refX="5" refY="5" markerUnits="userSpaceOnUse" markerWidth="${(tf * 0.9).toFixed(1)}" markerHeight="${(tf * 0.9).toFixed(1)}" orient="auto-start-reverse"><path d="M5,0 L5,10 M0,3 L5,0 L10,3" fill="none" class="dg-dimhead"/></marker></defs></g>`;
    }
    // View from the matrix (measured from the C-alpha atoms of the deposited states): the three beta sites, which hold ADP, and the direction of the central stalk
    const fv = art(z).fview;
    if (fv) {
      const R = 44, x0 = a.u[1] + 64, y0 = (a.v[0] + a.v[1]) / 2 + 10, at = (g, r) => [x0 + r * Math.cos(g * Math.PI / 180), y0 + r * Math.sin(g * Math.PI / 180)];
      const f = (n, k = 1) => (n * k).toFixed(2), [gx, gy] = at(fv.gamma, 22), [ax, ay] = at(0, R + 8);
      sublabels += `<g class="dg-fview" aria-hidden="true"><text class="dg-flab" text-anchor="middle" x="${f(x0)}" y="${f(y0 - R - 14)}" style="font-size:${f(tf, 0.9)}px">${esc(text('diagram.fview'))}</text>`
        + `<circle class="dg-fring" cx="${f(x0)}" cy="${f(y0)}" r="${R}"/>`
        + fv.sites.map(s => { const [sx, sy] = at(s.at, 28); return `<circle class="dg-fsite${s.adp ? ' is-adp' : ''}" cx="${f(sx)}" cy="${f(sy)}" r="11"/><text class="dg-flab" text-anchor="middle" x="${f(sx)}" y="${f(sy + tf * 0.3)}" style="font-size:${f(tf, 0.75)}px">${s.adp ? 'ADP' : '–'}</text>`; }).join('')
        + `<line class="dg-frotor" x1="${f(x0)}" y1="${f(y0)}" x2="${f(gx)}" y2="${f(gy)}"/><circle class="dg-fdot" cx="${f(x0)}" cy="${f(y0)}" r="3.5"/>`
        + `<circle class="dg-fa" cx="${f(ax)}" cy="${f(ay)}" r="4"/><text class="dg-flab" x="${f(ax + 7)}" y="${f(ay + tf * 0.3)}" style="font-size:${f(tf, 0.8)}px">a</text>`
        + ['diagram.fnote1', 'diagram.fnote2', 'diagram.fnote3'].map((k, i) => `<text class="dg-flab" text-anchor="middle" x="${f(x0)}" y="${f(y0 + R + 14 + i * tf * 1.15)}" style="font-size:${f(tf, 0.8)}px">${esc(text(k))}</text>`).join('') + '</g>';
    }
    sublabels = `<g class="dg-sublabels">${sublabels}</g>`;
  }
  return { mk, svg: `<g class="dg-detail${active ? ' is-active' : ''}" data-detail="${esc(cid)}" transform="translate(${tx} ${ty})" style="--fs:${fs}px"><defs>${mk}</defs>${band}${faint}${edges}${body}${hints}${sublabels}<circle class="dg-edot" r="${(fs * 0.55).toFixed(2)}" cx="0" cy="0"/></g>` };
}

export function drawDiagram(dg, selected, zoom = null, tint = false) {
  const [W, H] = dg.viewBox;
  const view = viewFor(dg, zoom, tint);
  const bands = dg.bands.map(b => `<rect class="dg-band dg-band-${b.id}" x="0" y="${b.y}" width="${W}" height="${b.h}"/>`).join('');
  // Scale bar for hydrogen ions: a vertical bar down the right edge, darkest in the compartment that holds more H+ (no values, only which side is higher)
  const hg = dg.hGradient, band = id => dg.bands.find(b => b.id === id);
  const hbar = !hg ? '' : (() => {
    const hi = band(hg.high), lo = band(hg.low), bx = W - 14, tx = W - 22, mid = b => (b.y + b.h / 2).toFixed(1);
    const y0 = Math.min(hi.y, lo.y) + 6, y1 = Math.max(hi.y + hi.h, lo.y + lo.h) - 6, up = hi.y < lo.y;
    const cap = (b, k) => `<text class="dg-hcap" transform="translate(${tx} ${mid(b)}) rotate(-90)" text-anchor="middle">${esc(text(k))}</text>`;
    return `<g class="dg-hbar" aria-hidden="true"><defs><linearGradient id="dg-hgrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--stain);stop-opacity:${up ? 0.8 : 0.08}"/><stop offset="1" style="stop-color:var(--stain);stop-opacity:${up ? 0.08 : 0.8}"/></linearGradient></defs><rect x="${bx}" y="${y0}" width="8" height="${y1 - y0}" rx="4" fill="url(#dg-hgrad)"/>${cap(hi, 'diagram.hhigh')}${cap(lo, 'diagram.hlow')}</g>`;
  })();
  const edges = dg.edges.map(e => `<polyline class="dg-edge dg-${e.type}" points="${e.pts.map(p => p.join(',')).join(' ')}" marker-end="url(#dg-arrow-${e.type})"/>`).join('');
  const labels = dg.labels.map(l => label(l.text, l.x, l.y, 'dg-label', l.anchor)).join('');
  const nodes = [...dg.nodes].filter(n => !n.parent).sort((a, b) => (b.kind === 'region') - (a.kind === 'region')).map(n => {
    const [cx, cy] = center(n), on = n.id === selected;
    const name = lines(n.name), sub = lines(n.sub);
    // A region (a whole cell) is a backdrop: its name sits at the corner given by tx, ty and it needs no centre text
    if (n.kind === 'region') return `<g class="dg-node dg-region" role="button" tabindex="0" data-node="${esc(n.id)}" aria-pressed="${on}" aria-label="${esc(name.join(' / '))}">${shape(n)}${label(n.name, n.tx, n.ty, 'dg-region-name', 'start')}</g>`;
    const maxW = n.lw ?? ((n.kind === 'carrier' ? 2 * n.rx : art(n) ? art(n).u[1] - art(n).u[0] : n.w) - 12), rows = name.length + sub.length;
    const ty = cy - (rows - 1) * 7 + 4;
    const nameSvg = `<text class="dg-name" text-anchor="middle"${n.textColor ? ` style="fill:${n.textColor}"` : ''}>${name.map((t, i) => tspan(t, cx, ty + i * 14, 12, maxW)).join('')}</text>`;
    const subSvg = sub.length ? `<text class="dg-sub" text-anchor="middle"${n.textColor ? ` style="fill:${n.textColor}"` : ''}>${sub.map((t, i) => tspan(t, cx, ty + (name.length + i) * 14, 10, maxW)).join('')}</text>` : '';
    return `<g class="dg-node" role="button" tabindex="0" data-node="${esc(n.id)}" aria-pressed="${on}" aria-label="${esc(lines(n.name).join(' / '))}"${isZoomable(n) ? ' data-zoomable="true"' : ''}>${shape(n)}${nameSvg}${subSvg}</g>`;
  }).join('');
  const marker = t => t === 'inhibit' ? `<marker id="dg-arrow-inhibit" viewBox="0 0 10 10" refX="5" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse"><path d="M5,0 L5,10" class="dg-head-inhibit"/></marker>` : `<marker id="dg-arrow-${t}" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" class="dg-head-${t}"/></marker>`;
  // zoom layers: one per complex and carrier that has a picture and centres
  let layers = '';
  if (CENTRES) for (const z of dg.nodes.filter(n => !n.parent && isZoomable(n))) {
    if (z.kind !== 'carrier' && !(CENTRES.complexes?.[z.id] && SHAPES[z.shape])) continue;
    layers += detailLayer(dg, z, selected, z.id === zoom).svg;
  }
  const hasZoom = layers !== '';
  const zn = zoom && dg.nodes.find(n => n.id === zoom), stateBar = zn?.states ? `<span class="dg-states" role="group" aria-label="${esc(text('diagram.states'))}">${zn.states.map(s => `<button class="chip" data-state="${esc(s.id)}" aria-pressed="${s.id === POSE}">${esc(text(s.label))}</button>`).join('')}</span>` : '';
  const kids = dg.nodes.filter(n => n.parent);
  return `${hasZoom ? `<div class="dg-zoombar" id="dg-zoombar"><button class="chip" id="dg-zoomout" hidden></button><button class="chip" id="dg-tint" hidden aria-pressed="false"></button><button class="chip" id="dg-play" hidden></button>${stateBar}<span class="dg-status" id="dg-status" role="status" aria-live="polite"></span></div>` : ''}<svg class="dg-svg${zoom && hasZoom ? ' is-zoom' : ''}${tint && zoom && hasZoom ? ' is-tint' : ''}" data-zoom="${zoom && hasZoom ? esc(zoom) : ''}" viewBox="${view.join(' ')}" style="--ar:${aspectOf(view).toFixed(4)}" role="group" aria-label="${esc(text('diagram.label'))}: ${esc(text(dg.name))}">
    <defs>${[...new Set(dg.edges.map(e => e.type))].map(marker).join('')}${gradients()}${ccGradients(dg)}</defs>${bands}${labels}${edges}${nodes}${layers}</svg>
    <ul class="dg-legend">${(dg.legend ?? []).map(l => `<li><span class="dg-key dg-key-${esc(l.type)}"></span>${html(l.label)}</li>`).join('')}</ul>${kids.length ? '' : ''}`;
}

// Moves the view box of a drawn diagram to the one for `zoomId` (null for the whole diagram), easing from where it is now
let anim = 0;
export function glideTo(svg, dg, zoomId, instant = false, tint = false) {
  const to = viewFor(dg, zoomId, tint), from = (svg.getAttribute('viewBox') || to.join(' ')).split(/\s+/).map(Number);
  svg.dataset.zoom = zoomId ?? '';
  svg.classList.toggle('is-zoom', !!zoomId);
  svg.classList.toggle('is-tint', !!zoomId && tint);
  svg.querySelectorAll('.dg-detail').forEach(g => g.classList.toggle('is-active', g.dataset.detail === zoomId));
  cancelAnimationFrame(anim);
  const set = v => { svg.setAttribute('viewBox', v.map(x => +x.toFixed(2)).join(' ')); svg.style.setProperty('--ar', (v[2] / v[3]).toFixed(4)); };
  if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches || from.every((x, i) => Math.abs(x - to[i]) < 0.01)) return set(to);
  const t0 = performance.now(), D = 650, ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const step = now => {
    const k = Math.min(1, (now - t0) / D), e = ease(k);
    // interpolate the centre and the size, so the view keeps its shape while it zooms
    const cx = (from[0] + from[2] / 2) + ((to[0] + to[2] / 2) - (from[0] + from[2] / 2)) * e, cy = (from[1] + from[3] / 2) + ((to[1] + to[3] / 2) - (from[1] + from[3] / 2)) * e;
    const w = from[2] * Math.pow(to[2] / from[2], e), h = from[3] * Math.pow(to[3] / from[3], e);
    set([cx - w / 2, cy - h / 2, w, h]);
    if (k < 1) anim = requestAnimationFrame(step);
  };
  anim = requestAnimationFrame(step);
}

// Follow the electron: a dot runs along the route of the zoomed complex, centre by centre. Returns a function that stops it.
export function followElectron(svg, dg, cid, { onStep, onEnd, manual = false } = {}) {
  const layer = svg.querySelector(`.dg-detail[data-detail="${cid}"]`);
  if (!layer) return () => {};
  const dot = layer.querySelector('.dg-edot');
  const steps = electronSteps(dg, cid);
  const pos = id => { const g = layer.querySelector(`.dg-centre[data-node="${CSS.escape(id)}"] .dg-hit`); return g ? [+g.getAttribute('x') + g.getAttribute('width') / 2, +g.getAttribute('y') + g.getAttribute('height') / 2] : null; };
  const edge = (a, b) => { const pl = layer.querySelector(`.dg-step[data-from="${CSS.escape(a)}"][data-to="${CSS.escape(b)}"] polyline`); return pl ? pl.getAttribute('points').split(' ').map(p => p.split(',').map(Number)) : null; };
  let i = -1, raf = 0, timer = 0, stopped = false, last = null;
  const clear = () => layer.querySelectorAll('.dg-centre.is-on').forEach(g => g.classList.remove('is-on'));
  const arrive = k => {
    clear();
    const st = steps[k];
    layer.querySelector(`.dg-centre[data-node="${CSS.escape(st.id)}"]`)?.classList.add('is-on');
    onStep?.(st, k, steps.length);
    last = pos(st.id);
    if (!manual) timer = setTimeout(next, st.k > 1 ? 260 : 650);
  };
  function next() {
    if (stopped) return;
    i++;
    if (i >= steps.length) { stop(); onEnd?.(); return; }
    const st = steps[i];
    if (!st.from || !pos(st.from)) { dot.setAttribute('cx', (pos(st.id) ?? [0, 0])[0]); dot.setAttribute('cy', (pos(st.id) ?? [0, 0])[1]); layer.classList.add('is-following'); arrive(i); return; }
    // a new route starts again from its first centre
    const path = edge(st.from, st.id);
    const a = pos(st.from), b = pos(st.id), pts = path ? [a, ...path, b] : [a, b];
    if (manual) { dot.setAttribute('cx', b[0]); dot.setAttribute('cy', b[1]); arrive(i); return; }
    const total = pts.slice(1).reduce((s, p, j) => s + Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1]), 0), D = (450 + total * 14) * (st.k > 1 ? 0.5 : 1), t0 = performance.now();
    const run = now => {
      if (stopped) return;
      const k = Math.min(1, (now - t0) / D);
      let d = k * total;
      for (let j = 1; j < pts.length; j++) {
        const L = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
        if (d <= L || j === pts.length - 1) { const f = L ? Math.min(1, d / L) : 1; dot.setAttribute('cx', pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * f); dot.setAttribute('cy', pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * f); break; }
        d -= L;
      }
      if (k < 1) raf = requestAnimationFrame(run); else arrive(i);
    };
    raf = requestAnimationFrame(run);
  }
  function stop() { stopped = true; cancelAnimationFrame(raf); clearTimeout(timer); layer.classList.remove('is-following'); clear(); }
  layer.classList.add('is-following');
  next();
  return Object.assign(() => { stop(); onEnd?.(); }, { advance: next });
}
