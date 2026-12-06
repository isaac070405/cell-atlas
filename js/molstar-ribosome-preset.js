/**
 * Reads CSS design tokens from css/tokens.css and applies the 6-part
 * 60S / 40S subunit color scheme onto PDB 4UG0 inside a Mol* PluginUIContext.
 */

// 1. Read CSS token and convert #RRGGBB -> Mol* 0xRRGGBB integer
function readTokenColor(varName, fallbackHex) {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
  const hex = (raw || fallbackHex).replace('#', '');
  return parseInt(hex, 16);
}

// 2. Build the 6-part chain-group queries using MolScript expressions
function buildRibosome4UG0Spec() {
  const { MolScriptBuilder: MS } = molstar.lib.molScript;

  const palette = {
    r28S:    readTokenColor('--ribo-60s-28s',  '#B0563A'),
    r5_8S:   readTokenColor('--ribo-60s-5-8s', '#C39A2E'),
    r5S:     readTokenColor('--ribo-60s-5s',   '#D4824A'),
    prot60S: readTokenColor('--ribo-60s-prot', '#C99E8C'),
    r18S:    readTokenColor('--ribo-40s-18s',  '#3B4F9C'),
    prot40S: readTokenColor('--ribo-40s-prot', '#8C97C4'),
    paper:   readTokenColor('--paper',         '#ECE9DF'),
  };

  // Helper: match chains by auth_asym_id list or prefix
  const chainsExact = (ids) =>
    MS.struct.generator.atomGroups({
      'chain-test': MS.core.set.has([
        MS.set(...ids),
        MS.struct.atomProperty.macromolecular.auth_asym_id(),
      ]),
    });

  // 40S proteins: auth_asym_id starts with 'S' or 's', excluding 'S2' (18S rRNA)
  const query40SProteins = MS.struct.generator.atomGroups({
    'chain-test': MS.core.logic.and([
      MS.core.logic.or([
        MS.core.str.startsWith([MS.struct.atomProperty.macromolecular.auth_asym_id(), 'S']),
        MS.core.str.startsWith([MS.struct.atomProperty.macromolecular.auth_asym_id(), 's']),
      ]),
      MS.core.logic.not([
        MS.core.rel.eq([MS.struct.atomProperty.macromolecular.auth_asym_id(), 'S2']),
      ]),
    ]),
  });

  // 60S proteins: all polymer chains NOT in 40S and NOT 28S/5.8S/5S rRNAs
  const query60SProteins = MS.struct.generator.atomGroups({
    'chain-test': MS.core.logic.and([
      MS.core.logic.not([
        MS.core.set.has([
          MS.set('L5', 'L7', 'L8', 'S2'),
          MS.struct.atomProperty.macromolecular.auth_asym_id(),
        ]),
      ]),
      MS.core.logic.not([
        MS.core.str.startsWith([MS.struct.atomProperty.macromolecular.auth_asym_id(), 'S']),
      ]),
      MS.core.logic.not([
        MS.core.str.startsWith([MS.struct.atomProperty.macromolecular.auth_asym_id(), 's']),
      ]),
    ]),
  });

  return {
    paper: palette.paper,
    layers: [
      { label: '60S · 28S rRNA',    color: palette.r28S,    query: chainsExact(['L5']), isRNA: true },
      { label: '60S · 5.8S rRNA',   color: palette.r5_8S,   query: chainsExact(['L8']), isRNA: true },
      { label: '60S · 5S rRNA',     color: palette.r5S,     query: chainsExact(['L7']), isRNA: true },
      { label: '60S · 49 Proteins', color: palette.prot60S, query: query60SProteins,    isRNA: false },
      { label: '40S · 18S rRNA',    color: palette.r18S,    query: chainsExact(['S2']), isRNA: true },
      { label: '40S · 33 Proteins', color: palette.prot40S, query: query40SProteins,    isRNA: false },
    ],
  };
}

// 3. Apply the theme to a loaded 4UG0 structure in Mol*
export async function applyRibosome4UG0Theme(plugin, structureRef) {
  const { StructureSelection, QueryContext } = molstar.lib.molModel.structure;
  const { setStructureOverpaint } = molstar.lib.molPluginState.helpers.structureOverpaint;
  const { setStructureTransparency } = molstar.lib.molPluginState.helpers.structureTransparency;
  const { Script } = molstar.lib.molScript;

  const spec = buildRibosome4UG0Spec();
  const structure = structureRef.cell.obj.data;

  // Sync Mol* canvas background with --paper (light or dark theme)
  plugin.canvas3d?.setProps({
    renderer: { backgroundColor: spec.paper },
  });

  // Paint each of the 6 subparts onto the polymer components
  const components = plugin.managers.structure.hierarchy.current.structures[0]?.components ?? [];

  for (const layer of spec.layers) {
    const lociGetter = async (s) => {
      const sel = Script.getStructureSelection(layer.query, s);
      return StructureSelection.toLociWithSourceUnits(sel);
    };

    await setStructureOverpaint(plugin, components, layer.color, lociGetter);

    // Optional: slightly fade ribosomal proteins (35% transparency) so rRNA cores pop
    if (!layer.isRNA) {
      await setStructureTransparency(plugin, components, 0.35, lociGetter);
    }
  }
}
