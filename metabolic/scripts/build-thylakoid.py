#!/usr/bin/env python3
"""Pictures and redox centres of the photosynthetic electron transport chain for the Photosynthesis: the light reactions diagram.

Run: python3 metabolic/scripts/build-thylakoid.py path/to/opm path/to/cif
  path/to/opm holds <pdbid>.pdb files from https://opm-assets.storage.googleapis.com/pdb/<pdbid>.pdb for 5xnm 6rqf 5l8r 6fkf
  path/to/cif holds <PDBID>.cif files from https://files.rcsb.org/download/<PDBID>.cif for 5XNM 6RQF 5L8R 6FKF 1GAQ 1AG6
Needs numpy, Pillow and gemmi.

The structures are the ones named in Johnson (2025) Nat Rev Mol Cell Biol 26:667-690: photosystem II 5XNM (pea PSII-LHCII), cytochrome b6f 6RQF (spinach),
photosystem I 5L8R (pea PSI-LHCI) and the chloroplast ATP synthase 6FKF (spinach). Atoms are in the membrane frame of OPM (z = 0 at the bilayer
centre) turned so that the lumen is up (positive z), then shifted to the centre of the transmembrane C-alpha atoms. Pictures and outlines are made
with the code of build-complexes.py, the cofactors as in build-redox-centres.py: every atom is [element, u, v, depth] in the side view, v down.
Chlorophylls and pheophytins are cut to the chlorin ring with its side groups, quinones to the ring and its first side chain atoms, so that the phytol and isoprenoid tails do not hide
the ring; edge to edge distances are between the atoms that are drawn.
Writes metabolic/data/thylakoid-shapes.json, metabolic/data/thylakoid-centres.json and metabolic/img/<node>.png.
"""
import importlib.util
import json
import re
import sys
from pathlib import Path
import numpy as np
import gemmi

OPM, CIF = (Path(a) for a in sys.argv[1:3])
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('complexes', ROOT / 'metabolic' / 'scripts' / 'build-complexes.py')
cx = importlib.util.module_from_spec(spec); spec.loader.exec_module(cx)

RADIUS = {'C': 0.76, 'N': 0.71, 'O': 0.66, 'S': 1.05, 'P': 1.07, 'FE': 1.32, 'CU': 1.32, 'MG': 1.41, 'MN': 1.39, 'CA': 1.74}
METAL = {'FE', 'CU', 'MN', 'CA', 'MG'}
SIDE = {'TYR': ('CB', 'CG', 'CD1', 'CD2', 'CE1', 'CE2', 'CZ', 'OH')}


def lines(pdb):
    return (OPM / f'{pdb}.pdb').read_text().splitlines()


def parse(pdb):
    """C-alpha atoms (chain, number, position), hetero groups by (name, chain, number) and the side chains asked for."""
    ca, het, atoms = [], {}, {}
    half = None
    for l in lines(pdb):
        if half is None and l.startswith('REMARK') and '1/2 of bilayer thickness' in l:
            half = float(l.split(':')[1])
        if l.startswith('ATOM'):
            p = np.array([float(l[30:38]), float(l[38:46]), float(l[46:54])])
            if l[12:16].strip() == 'CA':
                ca.append((l[21], int(l[22:26]), p))
            atoms[(l[21], int(l[22:26]), l[12:16].strip())] = (l[17:20], p)
        elif l.startswith('HETATM') and l[17:20].strip() != 'DUM':
            el = (l[76:78].strip() or l[12:16].strip()[:1]).upper()
            het.setdefault((l[17:20].strip(), l[21], int(l[22:26])), []).append((l[12:16].strip(), el, np.array([float(l[30:38]), float(l[38:46]), float(l[46:54])])))
    return ca, het, atoms, half


class Frame:
    """Membrane frame with the lumen up, centred on the transmembrane C-alpha atoms, and the side view of the pictures."""

    def __init__(self, ca, half, lumen_z, chains=None, swap=False):
        self.swap = swap
        self.flip = lumen_z < 0
        pts = np.array([p for c, n, p in ca if chains is None or c in chains])
        self.pts = self._turn(pts)
        tm = self.pts[np.abs(self.pts[:, 2]) < half]
        self.shift = np.array([tm[:, 0].mean(), tm[:, 1].mean(), 0.0])
        self.pts = self.pts - self.shift
        self.project = cx.side_frame(self.pts, swap)
        self.half = half

    def _turn(self, p):
        p = np.asarray(p, float)
        return np.stack([-p[:, 0], p[:, 1], -p[:, 2]], 1) if self.flip else p

    def uvd(self, p):
        u, d, z = self.project(self._turn(p) - self.shift)
        return np.stack([u, -z, d], 1)


def head(name, atoms):
    """Keep the head group: the chlorin ring with its side groups for chlorophylls and pheophytins (the phytol atoms are named C1 to C20), and the ring with its first
    side chain atoms (within 6.5 angstrom of the oxygens) for quinones."""
    if name in ('CLA', 'CL0', 'PHO'):
        return [(a, e, p) for a, e, p in atoms if not re.fullmatch(r'C\d+', a)]
    if name in ('PL9', 'PQN'):
        c = np.mean([p for a, e, p in atoms if e == 'O'], 0)
        return [(a, e, p) for a, e, p in atoms if np.linalg.norm(p - c) <= 6.5]
    return atoms


RING = {'MG', 'CHA', 'CHB', 'CHC', 'CHD', 'NA', 'NB', 'NC', 'ND'} | {f'C{i}{x}' for i in '1234' for x in 'ABCD'}
QRING = {'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'O1', 'O2'}


def core(name, atoms):
    """The atoms that count for an edge to edge distance: the conjugated ring of chlorophylls, pheophytins and quinones, every atom for the others."""
    if name in ('CLA', 'CL0', 'PHO'):
        return [(a, e, p) for a, e, p in atoms if a in RING]
    if name in ('PL9', 'PQN'):
        return [(a, e, p) for a, e, p in atoms if a in QRING]
    return atoms


def bonds_of(els, xyz):
    out = []
    for i in range(len(els)):
        for j in range(i + 1, len(els)):
            if els[i] in METAL and els[j] in METAL and not (els[i] in ('FE', 'MN', 'CA', 'CU') and False):
                continue
            if np.linalg.norm(xyz[i] - xyz[j]) < RADIUS.get(els[i], 0.8) + RADIUS.get(els[j], 0.8) + 0.45:
                out.append([i, j])
    return out


def pack(els, uvd, xyz):
    return {'atoms': [[e.capitalize(), round(float(a), 1), round(float(b), 1), round(float(c), 1)] for e, (a, b, c) in zip(els, uvd)], 'bonds': bonds_of(els, xyz)}


def centre(fr, het, atoms, sel, label=None):
    """A redox centre from a hetero group (name, chain, number) or the side chain of a residue ('TYR', chain, number)."""
    name, ch, num = sel
    if name in SIDE:
        got = [(a, atoms[(ch, num, a)][1]) for a in SIDE[name] if (ch, num, a) in atoms]
        assert got and atoms[(ch, num, 'CA')][0] == name, sel
        at = [(a, a[0], p) for a, p in got]
    else:
        at = head(name, het[sel])
    els = [e for _, e, _ in at]
    xyz = np.array([p for *_, p in at])
    c = pack(els, fr.uvd(xyz), fr._turn(xyz) - fr.shift)
    c['res'] = f'{name} {ch}{num}'
    c['_xyz'] = fr._turn(xyz) - fr.shift
    c['_core'] = np.array([p for *_, p in core(name, at)]) - (fr.shift if not fr.flip else fr.shift)
    if fr.flip:
        c['_core'] = fr._turn(np.array([p for *_, p in core(name, at)])) - fr.shift
    return c


def mind(a, b):
    return float(np.linalg.norm(a[:, None] - b[None], axis=2).min())


def mg(het, key):
    return [p for a, e, p in het[key] if e == 'MG'][0]


# ---------------------------------------------------------------------------------------------------------------------------------------------
def photosystem_ii(out):
    ca, het, atoms, half = parse('5xnm')
    fr = Frame(ca, half, lumen_z=float(np.mean([p[2] for a, e, p in het[('OEX', 'A', 401)]])))
    sel = {'oec': ('OEX', 'A', 401), 'yz': ('TYR', 'A', 161), 'pd1': ('CLA', 'A', 405), 'pd2': ('CLA', 'D', 402), 'chld1': ('CLA', 'A', 406), 'chld2': ('CLA', 'A', 407),
           'pheod1': ('PHO', 'A', 408), 'pheod2': ('PHO', 'A', 409), 'qa': ('PL9', 'D', 405), 'fe': ('FE2', 'A', 402), 'qb': ('PL9', 'A', 414), 'hemeb559': ('HEM', 'F', 101)}
    return finish(out, 'ps2', '5XNM', fr, het, atoms, sel, ca)


def cytochrome_b6f(out):
    ca, het, atoms, half = parse('6rqf')
    fr = Frame(ca, half, lumen_z=float(np.mean([p[2] for a, e, p in het[('HEC', 'K', 301)]])))   # cytochrome f sits in the lumen
    # one half of the dimer is followed (cytochrome b6 chain I with cytochrome f chain K), the other is drawn faint. The head domain of the Rieske protein of the
    # other half (chain D) lies over this half, as the head domains do in a dimer. Heme bp is the b heme nearer the lumen, bn the one nearer the stroma, cn the c heme
    # next to bn, and Qn the quinone ring 2.9 angstrom from heme cn.
    sel = {'bp': ('HEM', 'I', 301), 'bn': ('HEM', 'I', 302), 'cn': ('HEC', 'I', 303), 'hemef': ('HEC', 'K', 301), 'rieske': ('FES', 'D', 201), 'qn': ('PL9', 'A', 306),
           'chl': ('CLA', 'I', 304), 'bp_2': ('HEM', 'A', 301), 'bn_2': ('HEM', 'A', 302), 'cn_2': ('HEC', 'A', 303), 'hemef_2': ('HEC', 'C', 301), 'rieske_2': ('FES', 'L', 201)}
    return finish(out, 'b6f', '6RQF', fr, het, atoms, sel, ca)


def photosystem_i(out):
    ca, het, atoms, half = parse('5l8r')
    fr = Frame(ca, half, lumen_z=-float(np.mean([p[2] for a, e, p in het[('SF4', 'C', 101)]])), swap=True)   # FA and FB are on the stromal side; the view runs along the long axis so that the two cofactor branches stand side by side
    sel = {'p700a': ('CLA', 'B', 803), 'p700b': ('CL0', 'A', 801), 'chla': ('CLA', 'A', 854), 'chlb': ('CLA', 'A', 803), 'chl0a': ('CLA', 'A', 802), 'chl0b': ('CLA', 'B', 804),
           'phy1a': ('PQN', 'A', 844), 'phy1b': ('PQN', 'B', 841), 'fx': ('SF4', 'A', 843), 'fa': ('SF4', 'C', 101), 'fb': ('SF4', 'C', 102)}
    return finish(out, 'ps1', '5L8R', fr, het, atoms, sel, ca)


def atp_synthase(out):
    ca, het, atoms, half = parse('6fkf')
    # F1 is on the stromal side
    f1 = np.mean([p[2] for c, n, p in ca if c in 'ABCDEF'])
    fr = Frame(ca, half, lumen_z=-float(f1))
    return finish(out, 'atps', '6FKF', fr, het, atoms, {}, ca)


STEPS = {
    'ps2': [('oec', 'yz'), ('yz', 'pd1'), ('pd1', 'pd2'), ('pd1', 'chld1'), ('chld1', 'pheod1'), ('pheod1', 'qa'), ('qa', 'fe'), ('fe', 'qb'), ('qa', 'qb'), ('pd2', 'chld2'), ('chld2', 'pheod2'), ('yz', 'oec')],
    'b6f': [('rieske', 'hemef'), ('bp', 'bn'), ('bn', 'cn'), ('cn', 'qn'), ('bp', 'qn')],
    'ps1': [('p700a+p700b', 'chla'), ('chla', 'chl0a'), ('chl0a', 'phy1a'), ('phy1a', 'fx'), ('p700a+p700b', 'chlb'), ('chlb', 'chl0b'), ('chl0b', 'phy1b'), ('phy1b', 'fx'),
            ('fx', 'fa'), ('fa', 'fb'), ('p700a', 'p700b')],
}


def edge(entry, ids):
    xyz = np.vstack([entry['centres'][i].get('_core', entry['centres'][i]['_xyz']) for i in ids.split('+')])
    return xyz


# Subunit groups for the tinted pictures, by chain id of the OPM files (the chain names of the RCSB entries). Colours follow the style of the complex I picture.
PS2_GROUPS = {
    'core': ((111, 195, 163), 'reaction centre'), 'cp47': ((74, 144, 217), 'CP47'), 'cp43': ((217, 95, 168), 'CP43'), 'lhcii': ((232, 197, 71), 'LHCII'),
    'minor': ((232, 148, 74), 'CP24 CP26 CP29'), 'oee': ((156, 120, 205), 'oxygen-evolving'),
}
PS2_CHAIN = {**{c: 'core' for c in 'ADEFHIJKLMTWXZadefhijklmtwxz'}, 'B': 'cp47', 'b': 'cp47', 'C': 'cp43', 'c': 'cp43', **{c: 'lhcii' for c in '123567GNYgny'},
             **{c: 'minor' for c in '48RSrs'}, **{c: 'oee' for c in 'OUou'}}
ATP_GROUPS = {
    'f1': ((232, 197, 71), 'F1 head'), 'rotor': ((232, 148, 74), 'central stalk'), 'stator': ((74, 144, 217), 'peripheral stalk'), 'a': ((217, 95, 168), 'subunit a'), 'cring': ((126, 200, 126), 'c-ring'),
}
ATP_CHAIN = {**{c: 'f1' for c in 'ABCDEF'}, 'g': 'rotor', 'e': 'rotor', 'd': 'stator', 'p': 'stator', 'b': 'stator', 'a': 'a', **{c: 'cring' for c in 'SNOPQRMTGHLKJI'}}


def finish(out, node, pdb, fr, het, atoms, sel, ca):
    entry = {'pdb': pdb, 'half': fr.half, 'centres': {}, 'dist': {}}
    if sel:
        for cid, s in sel.items():
            entry['centres'][cid] = centre(fr, het, atoms, s)
    for a, b in STEPS.get(node, []):
        entry['dist'][f'{a}>{b}'] = round(mind(edge(entry, a), edge(entry, b)), 1)
    out['complexes'][node] = entry
    out['_frames'][node] = fr
    out['_chains'][node] = [c for c, n, p in ca]
    print(node, pdb, entry['dist'])
    return entry


def face_on(xyz):
    """Rotate a molecule so its longest axis runs left to right and its plane faces the viewer; returns (u, v, depth) with v down."""
    xyz = xyz - xyz.mean(0)
    w, vec = np.linalg.eigh(np.cov(xyz.T))
    return xyz @ vec[:, ::-1]


def mol(els, xyz):
    uvd = face_on(np.asarray(xyz, float))
    return {'atoms': [[e.capitalize(), round(float(a), 1), round(float(b), 1), round(float(c), 1)] for e, (a, b, c) in zip(els, uvd)], 'bonds': bonds_of(els, uvd)}


def metal_site(pdb, chain, metal_names, cut):
    """A metal centre with the side chains of the residues that bind it (heavy atoms from CB on), from an RCSB entry that is not in the membrane."""
    st = gemmi.read_structure(str(CIF / f'{pdb}.cif'))
    ch = st[0][chain]
    cluster = [a for r in ch if r.het_flag == 'H' and r.name in metal_names for a in r]
    ns = gemmi.NeighborSearch(st[0], st.cell, 6).populate()
    keep = {}
    for a in cluster:
        for m in ns.find_atoms(a.pos, '\0', radius=cut):
            cra = m.to_cra(st[0])
            if cra.chain.name == chain and cra.residue.het_flag == 'A':
                keep[(cra.residue.seqid.num, cra.residue.name)] = cra.residue
    els, xyz = [a.element.name.upper() for a in cluster], [[a.pos.x, a.pos.y, a.pos.z] for a in cluster]
    for r in keep.values():
        for a in r:
            if a.name not in ('N', 'C', 'O', 'CA'):
                els.append(a.element.name.upper()); xyz.append([a.pos.x, a.pos.y, a.pos.z])
    return mol(els, xyz), sorted(f'{n}{r}' for r, n in keep)


def molecules(out):
    ca, het, atoms, half = parse('5xnm')
    q = het[('PL9', 'A', 414)]
    qh = [(a, e, p) for a, e, p in q if re.fullmatch(r'C[1-6]|O[12]', a) or np.linalg.norm(p - np.mean([x for n, el, x in q if el == 'O'], 0)) <= 6.5]
    els = [e for _, e, _ in qh]; xyz = np.array([p for *_, p in qh])
    out['molecules']['pq'] = {**mol(els, xyz), 'src': 'plastoquinone-9 head group, PL9 in PDB 5XNM'}
    # plastoquinol: hydrogens 0.96 angstrom along the C-O bond on the two carbonyl oxygens
    pq = out['molecules']['pq']
    A = np.array([a[1:] for a in pq['atoms']], float)
    atoms2, bonds2 = [list(a) for a in pq['atoms']], [list(b) for b in pq['bonds']]
    for i, a in enumerate(pq['atoms']):
        if a[0] == 'O':
            nb = [j for b in pq['bonds'] for j in b if i in b and j != i]
            if len(nb) == 1:
                d = A[i] - A[nb[0]]; d /= np.linalg.norm(d)
                atoms2.append(['H', *[round(float(x), 1) for x in A[i] + 0.96 * d]]); bonds2.append([i, len(atoms2) - 1])
    out['molecules']['pqh2'] = {'atoms': atoms2, 'bonds': bonds2, 'src': 'PL9 in PDB 5XNM with hydrogens added on the carbonyl oxygens'}
    out['molecules']['water'] = {'atoms': [['O', 0, 0, 0], ['H', 0.8, 0.6, 0], ['H', -0.8, 0.6, 0]], 'bonds': [[0, 1], [0, 2]], 'src': 'drawn'}
    m, lig = metal_site('1AG6', 'A', {'CU'}, 2.9)
    out['molecules']['plastocyanin'] = {**m, 'src': f'Cu site of spinach plastocyanin, PDB 1AG6 ({", ".join(lig)})'}
    m, lig = metal_site('1GAQ', 'B', {'FES'}, 2.7)
    out['molecules']['ferredoxin'] = {**m, 'src': f'[2Fe-2S] of ferredoxin I, PDB 1GAQ ({", ".join(lig)})'}


def main():
    out = {'complexes': {}, 'molecules': {}, '_frames': {}, '_chains': {}}
    photosystem_ii(out); cytochrome_b6f(out); photosystem_i(out); atp_synthase(out); molecules(out)
    print({k: (len(v['atoms']), v['src']) for k, v in out['molecules'].items()})
    dg = [d for d in json.loads((ROOT / 'metabolic' / 'data' / 'diagrams.json').read_text(encoding='utf-8'))['diagrams'] if d['id'] == 'photosynthesis-light'][0]
    hexes = {n['id']: n['color'] for n in dg['nodes'] if 'color' in n}
    (ROOT / 'metabolic' / 'img').mkdir(exist_ok=True)
    shapes = {}
    for node, fr in out['_frames'].items():
        col = tuple(int(hexes[node][i:i + 2], 16) for i in (1, 3, 5))
        subs = None
        if node == 'ps2':
            ch = out['_chains'][node]
            subs = ([PS2_CHAIN.get(c, 'core') for c in ch], PS2_GROUPS, [c in 'ABCDEFHIJKLMOQRSTUWXYZ1234GN' for c in ch])   # the first copy of each subunit places the labels
        if node == 'atps':
            subs = ([ATP_CHAIN.get(c, 'f1') for c in out['_chains'][node]], ATP_GROUPS)
        shapes[node] = cx.shape(fr.pts.ravel().tolist(), col, node, subs, fr.swap)
        shapes[node]['pdb'] = out['complexes'][node]['pdb']
        print(node, 'u', shapes[node]['u'], 'v', shapes[node]['v'])
    for c in out['complexes'].values():
        for v in c['centres'].values():
            v.pop('_xyz', None); v.pop('_core', None)
    note = 'Built by metabolic/scripts/build-thylakoid.py.'
    (ROOT / 'metabolic' / 'data' / 'thylakoid-shapes.json').write_text(json.dumps({'_note': 'Side-view pictures and outlines of the photosynthetic complexes. ' + note, 'shapes': shapes}, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    (ROOT / 'metabolic' / 'data' / 'thylakoid-centres.json').write_text(json.dumps({'_note': 'Redox centres of the photosynthetic complexes in the side view of the pictures (angstrom; atoms are [element, u, v, depth]). ' + note, 'complexes': out['complexes'], 'molecules': out['molecules']}, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
