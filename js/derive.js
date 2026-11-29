// Link edges derived from the data files, merged with the hand-written edges in data/links.json.
// Derived rules (each edge is stored one way; the card also shows the reverse as "Linked from"):
//   cell:X  -> org:ID     the cell lists the organelle's compartment in its fractions
//   org:ID  -> pdb:ID     the compartment's structure, or a part's link, names a PDB entry
//   sys:ID  -> anat:ID    the organ shares a model key with the system
//   tis:ID  -> tis:CHILD  the tissue overview is the model whose id equals the category of the others
export function deriveEdges({ catalog, anatomy, tissues, organelles }) {
  const out = new Map();
  const add = (from, to) => { if (!out.has(from)) out.set(from, new Set()); out.get(from).add(to); };

  const modelOfComp = new Map(organelles.models.filter(m => m.compartment).map(m => [m.compartment, m.id]));
  for (const c of catalog.cells) for (const f of c.fractions ?? []) if (modelOfComp.has(f.org)) add(`cell:${c.id}`, `org:${modelOfComp.get(f.org)}`);

  for (const m of organelles.models) {
    const s = catalog.compartments.find(k => k.id === m.compartment)?.structure;
    if (s) add(`org:${m.id}`, `pdb:${s}`);
    for (const p of m.parts ?? []) if (p.link?.startsWith('pdb:')) add(`org:${m.id}`, p.link);
  }

  for (const sys of anatomy.systems) for (const o of anatomy.organs) if (o.keys?.some(k => sys.keys.includes(k))) add(`sys:${sys.id}`, `anat:${o.id}`);

  const ids = new Set(tissues.tissues.map(t => t.id));
  for (const t of tissues.tissues) if (t.id !== t.category && ids.has(t.category)) add(`tis:${t.category}`, `tis:${t.id}`);

  return out;
}

// Union of manual and derived edges. Manual `anat:` keys that name a built-in organ are lower-cased so
// 'anat:Liver' and the derived 'anat:liver' count as one link.
export function mergeEdges(manual, derived, organIds) {
  const canon = k => { if (!k.startsWith('anat:')) return k; const id = k.slice(5).toLowerCase(); return organIds.has(id) ? `anat:${id}` : k; };
  const by = new Map();
  const put = (from, tos) => { if (!by.has(from)) by.set(from, new Set()); tos.forEach(t => by.get(from).add(canon(t))); };
  for (const e of manual) put(canon(e.from), e.to);
  for (const [from, tos] of derived) put(from, tos);
  return [...by].map(([from, to]) => ({ from, to: [...to] }));
}
