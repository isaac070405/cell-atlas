// Six-part 60S / 40S colour scheme for PDB 4UG0 in the Mol* viewer, read from the --ribo-* tokens in css/tokens.css.
// The vendored Mol* bundle exposes only window.molstar.lib.{structure,plugin,...}, so this builds the parts as
// tagged selection + cartoon nodes, the same way molview.js builds the domain map.
const TAG = 'ribo-theme';
const tokenColor = (name, fallback) => parseInt((getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback).replace('#', ''), 16);

// 4UG0 author chains: L5 28S, L8 5.8S, L7 5S, S2 18S. Any other chain starting with S or s is a 40S protein, the rest of the polymer chains are 60S proteins.
const RNA_CHAINS = { r28S: 'L5', r5_8S: 'L8', r5S: 'L7', r18S: 'S2' };

function chainIds(structure) {
  const ids = new Set(), { auth_asym_id } = structure.model.atomicHierarchy.chains;
  for (let i = 0; i < auth_asym_id.rowCount; i++) ids.add(auth_asym_id.value(i));
  return [...ids];
}

const chainScript = ids => ({
  language: 'mol-script',
  expression: `(sel.atom.atom-groups :residue-test ${ids.length > 1 ? `(or ${ids.map(c => `(= atom.auth_asym_id ${c})`).join(' ')})` : `(= atom.auth_asym_id ${ids[0]})`})`,
});

// Calls run one at a time, so a theme change during a running pass cannot leave two sets of parts.
let queue = Promise.resolve();
export function applyRibosome4UG0Theme(plugin, structureRef, surface = false) {
  const run = queue.then(() => paint(plugin, structureRef, surface));
  queue = run.catch(() => {});
  return run;
}

async function paint(plugin, structureRef, surface) {
  const { StateTransforms } = window.molstar.lib.plugin;
  const structure = structureRef.cell.obj?.data;
  if (!structure) return;
  const colors = {
    r28S: tokenColor('--ribo-60s-28s', '#B0563A'), r5_8S: tokenColor('--ribo-60s-5-8s', '#C39A2E'), r5S: tokenColor('--ribo-60s-5s', '#D4824A'),
    prot60S: tokenColor('--ribo-60s-prot', '#C99E8C'), r18S: tokenColor('--ribo-40s-18s', '#3B4F9C'), prot40S: tokenColor('--ribo-40s-prot', '#8C97C4'),
  };
  const all = chainIds(structure), rna = Object.values(RNA_CHAINS);
  const is40 = c => /^[Ss]/.test(c) && c !== RNA_CHAINS.r18S;
  const parts = [
    ['60S 28S rRNA', [RNA_CHAINS.r28S], colors.r28S, 1],
    ['60S 5.8S rRNA', [RNA_CHAINS.r5_8S], colors.r5_8S, 1],
    ['60S 5S rRNA', [RNA_CHAINS.r5S], colors.r5S, 1],
    ['60S proteins', all.filter(c => !rna.includes(c) && !is40(c)), colors.prot60S, 0.65],
    ['40S 18S rRNA', [RNA_CHAINS.r18S], colors.r18S, 1],
    ['40S proteins', all.filter(is40), colors.prot40S, 0.65],
  ].filter(p => p[1].length && p[1].every(c => all.includes(c)));

  plugin.canvas3d?.setProps({ renderer: { backgroundColor: tokenColor('--paper', '#ECE9DF') } });

  // Drop the default cartoon and any earlier pass of this theme, then add the six parts.
  const old = plugin.state.data.selectQ(q => q.root.subtree().filter(c => c.transform.tags?.includes(TAG)));
  const clear = plugin.state.data.build();
  old.forEach(c => clear.delete(c.transform.ref));
  await clear.commit();
  await plugin.managers.structure.component.removeRepresentations?.(
    plugin.managers.structure.hierarchy.current.structures[0]?.components.filter(c => !c.cell.transform.tags?.includes(TAG) && !c.cell.transform.tags?.includes('domain-map')) ?? []);

  const b = plugin.state.data.build();
  for (const [label, ids, color, alpha] of parts) {
    b.to(structureRef.cell.transform.ref)
      .apply(StateTransforms.Model.StructureSelectionFromScript, { script: chainScript(ids), label }, { tags: [TAG] })
      .apply(StateTransforms.Representation.StructureRepresentation3D, {
        type: surface ? { name: 'gaussian-surface', params: { alpha } } : { name: 'cartoon', params: { alpha } },
        colorTheme: { name: 'uniform', params: { value: color } },
        sizeTheme: surface ? { name: 'physical', params: {} } : { name: 'uniform', params: {} },
      });
  }
  await b.commit();
}
