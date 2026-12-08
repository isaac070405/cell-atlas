#!/usr/bin/env python3
"""Redox centres of the respiratory complexes for the zoom views of the Electron transport chain diagram.

Run: python3 metabolic/scripts/build-redox-centres.py path/to/opm path/to/cif path/to/ligands
  path/to/opm holds <pdbid>.pdb files from https://opm-assets.storage.googleapis.com/pdb/<pdbid>.pdb for 5xtd 1zoy 1be3 1occ
  path/to/cif holds <PDBID>.cif files from https://files.rcsb.org/download/<PDBID>.cif for 1HRC
  path/to/ligands holds <ID>_ideal.sdf files from https://files.rcsb.org/ligands/download/<ID>_ideal.sdf for NAI and SIN
Needs numpy and gemmi.

Cofactor atoms come from the OPM files (the deposited coordinates in the membrane frame), then take the same shift as the C-alpha model in
data/membrane-model.json and the same side-view axes as the pictures from build-complexes.py, so a centre lies on the picture where it sits in the
protein. Output metabolic/data/centres.json, angstrom: every atom is [element, u, v, depth] with u to the right, v down (matrix below the
bilayer centre, v = -z) and depth toward the viewer. Bonds are drawn where two atoms are closer than the sum of their covalent radii plus
0.45 angstrom, with no metal to metal bond. `dist` is the edge to edge distance (closest pair of atoms) between the two centres of a step.
The carriers (NADH, succinate, ubiquinone-1, heme c) are single molecules with their own origin: ubiquinone-1 is the one bound to complex II in
1ZOY and heme c is the one in horse cytochrome c (1HRC); NADH and succinate are the idealised ligand coordinates of RCSB.
"""
import importlib.util
import json
import sys
from pathlib import Path
import numpy as np
import gemmi

OPM, CIF, LIG = (Path(a) for a in sys.argv[1:4])
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('complexes', ROOT / 'metabolic' / 'scripts' / 'build-complexes.py')
cx = importlib.util.module_from_spec(spec); spec.loader.exec_module(cx)

RADIUS = {'C': 0.76, 'N': 0.71, 'O': 0.66, 'S': 1.05, 'P': 1.07, 'FE': 1.32, 'CU': 1.32}
METAL = {'FE', 'CU'}

# node of the diagram -> (type key in membrane-model.json, chains kept in that model, centres)
# a centre is (id, residue name(s), chain, residue number); OPM renames the chains of the hetero groups, so these are the OPM ids
SPEC = {
    'cI': ('ci', None, 'ci', [
        ('fmn', ('FMN',), 'A', 502), ('n3', ('SF4',), 'A', 501), ('n1b', ('FES',), 'M', 803), ('n4', ('SF4',), 'M', 802), ('n5', ('SF4',), 'M', 801),
        ('n6a', ('SF4',), 'B', 301), ('n6b', ('SF4',), 'B', 302), ('n2', ('SF4',), 'C', 301), ('n1a', ('FES',), 'O', 301)]),
    'cII': ('cii', None, 'cii', [
        ('fad', ('FAD',), 'E', 700), ('s1', ('FES',), 'F', 302), ('s2', ('FS4', 'SF4'), 'F', 303), ('s3', ('F3S',), 'F', 304),
        ('hemeb', ('HEM',), 'G', 1305), ('uq', ('UQ1',), 'G', 1201)]),
    'cIII': ('ciii', None, 'ciii', [
        ('bl', ('HEM',), 'N', 380), ('bh', ('HEM',), 'N', 381), ('c1', ('HEC',), 'O', 242), ('rieske', ('FES',), 'E', 197),
        ('bl2', ('HEM',), 'C', 380), ('bh2', ('HEM',), 'C', 381), ('c12', ('HEC',), 'D', 242), ('rieske2', ('FES',), 'P', 197)]),
    'cIV': ('civ', 'ABCDEFGHIJKLM', 'civ', [
        ('cua1', ('CU',), 'B', 228), ('cua2', ('CU',), 'B', 229), ('hema', ('HEA',), 'A', 515), ('hema3', ('HEA',), 'A', 516), ('cub', ('CU',), 'A', 517)]),
}
# steps whose edge to edge distance is stored: key 'from>to'
STEPS = {
    'cI': [('fmn', 'n3'), ('n3', 'n1b'), ('n1b', 'n4'), ('n4', 'n5'), ('n5', 'n6a'), ('n6a', 'n6b'), ('n6b', 'n2'), ('fmn', 'n1a')],
    'cII': [('fad', 's1'), ('s1', 's2'), ('s2', 's3'), ('s3', 'uq'), ('hemeb', 'uq'), ('s3', 'hemeb')],
    'cIII': [('rieske', 'c1'), ('bl', 'bh'), ('bl', 'bl2'), ('bl', 'c1'), ('rieske2', 'c12'), ('bl2', 'bh2')],
    'cIV': [('cua2', 'hema'), ('cua1', 'hema'), ('hema', 'hema3'), ('hema3', 'cub')],
}


def opm_lines(pdb):
    return (OPM / f'{pdb}.pdb').read_text().splitlines()


def opm_ca(pdb, chains=None):
    out = []
    for l in opm_lines(pdb):
        if l.startswith('ATOM') and l[12:16].strip() == 'CA' and (chains is None or l[21] in chains):
            out.append([float(l[30:38]), float(l[38:46]), float(l[46:54])])
    return np.array(out)


def opm_het(pdb, names, chain, num):
    atoms = []
    for l in opm_lines(pdb):
        if l.startswith('HETATM') and l[17:20].strip() in names and l[21] == chain and int(l[22:26]) == num:
            el = (l[76:78].strip() or l[12:16].strip()[:1]).upper()
            atoms.append((el, np.array([float(l[30:38]), float(l[38:46]), float(l[46:54])])))
    assert atoms, (pdb, names, chain, num)
    return atoms


def bonds_of(els, xyz):
    out = []
    for i in range(len(els)):
        for j in range(i + 1, len(els)):
            if els[i] in METAL and els[j] in METAL:
                continue
            if np.linalg.norm(xyz[i] - xyz[j]) < RADIUS.get(els[i], 0.8) + RADIUS.get(els[j], 0.8) + 0.45:
                out.append([i, j])
    return out


def face_on(xyz):
    """Rotate a molecule so its longest axis runs left to right and its plane faces the viewer; returns (u, v, depth) with v down."""
    xyz = xyz - xyz.mean(0)
    w, vec = np.linalg.eigh(np.cov(xyz.T))
    r = xyz @ vec[:, ::-1]                    # axes by decreasing spread
    return np.stack([r[:, 0], r[:, 1], r[:, 2]], 1)


def pack(els, uvd, bonds=None):
    uvd = np.asarray(uvd, float)
    return {'atoms': [[e.capitalize(), round(float(a), 1), round(float(b), 1), round(float(c), 1)] for e, (a, b, c) in zip(els, uvd)],
            'bonds': bonds if bonds is not None else bonds_of(els, uvd)}


def main():
    model = json.loads((ROOT / 'data' / 'membrane-model.json').read_text(encoding='utf-8'))
    out = {'_note': 'Redox centres in the side view of the pictures in metabolic/img (angstrom; atoms are [element, u, v, depth], v down, bilayer centre at 0). Built by metabolic/scripts/build-redox-centres.py.',
           'complexes': {}, 'molecules': {}}
    for node, (tkey, chains, _, centres) in SPEC.items():
        T = model['types'][tkey]
        pdb = T['pdb'].lower()
        pts = np.array([x for g in T['groups'] for x in g['pts']], float).reshape(-1, 3)
        ca = opm_ca(pdb, chains)
        assert len(ca) == len(pts), (node, len(ca), len(pts))
        shift = ca.mean(0) - pts.mean(0)
        err = np.abs(ca - shift - pts).max()
        assert err < 0.55 and not model['checks'][tkey]['flipped'], (node, err)
        project = cx.side_frame(pts)
        entry = {'pdb': T['pdb'], 'half': T['half'], 'centres': {}, 'dist': {}}
        raw = {}
        for cid, names, ch, num in centres:
            atoms = opm_het(pdb, names, ch, num)
            els = [e for e, _ in atoms]
            xyz = np.array([p for _, p in atoms]) - shift
            u, d, z = project(xyz)
            raw[cid] = xyz
            c = pack(els, np.stack([u, -z, d], 1))
            c['res'] = f'{names[0]} {ch}{num}'
            entry['centres'][cid] = c
        for a, b in STEPS[node]:
            A, B = raw[a], raw[b]
            entry['dist'][f'{a}>{b}'] = round(float(np.linalg.norm(A[:, None] - B[None], axis=2).min()), 1)
        if node == 'cI':
            # the quinone site: the conserved histidine and tyrosine of NDUFS2 (chain Q; His 59 and Tyr 108 in mature numbering, 92 and 141 in the file) hold the headgroup by hydrogen bonds
            q = {}
            for l in opm_lines(pdb):
                if l.startswith('ATOM') and l[21] == 'Q' and ((int(l[22:26]), l[12:16].strip()) in ((92, 'NE2'), (141, 'OH'))):
                    q[l[12:16].strip()] = np.array([float(l[30:38]), float(l[38:46]), float(l[46:54])])
            mid = (q['NE2'] + q['OH']) / 2 - shift
            u, d, z = project(mid)
            entry['marks'] = {'qsite': [round(float(u[0]), 1), round(float(-z[0]), 1), round(float(d[0]), 1)]}
        out['complexes'][node] = entry
        print(node, T['pdb'], 'shift', shift.round(1), 'max err', round(float(err), 2), entry['dist'])

    # carriers
    def sdf(code):
        L = (LIG / f'{code}_ideal.sdf').read_text().splitlines()
        na, nb = int(L[3][:3]), int(L[3][3:6])
        atoms = [(L[4 + i].split()[3], [float(x) for x in L[4 + i].split()[:3]]) for i in range(na)]
        bonds = [(int(L[4 + na + k][:3]) - 1, int(L[4 + na + k][3:6]) - 1) for k in range(nb)]
        keep = [i for i, (e, _) in enumerate(atoms) if e != 'H']
        idx = {o: n for n, o in enumerate(keep)}
        els = [atoms[i][0].upper() for i in keep]
        xyz = np.array([atoms[i][1] for i in keep])
        return els, xyz - xyz.mean(0), [[idx[a], idx[b]] for a, b in bonds if a in idx and b in idx]

    for key, code in (('nadh', 'NAI'), ('succinate', 'SIN')):
        els, xyz, b = sdf(code)
        out['molecules'][key] = {**pack(els, face_on(xyz), b), 'src': f'RCSB ideal coordinates of {code}'}
    # ubiquinone-1 as bound to complex II (1ZOY), heme c from horse cytochrome c (1HRC)
    atoms = opm_het('1zoy', ('UQ1',), 'G', 1201)
    els = [e for e, _ in atoms]; xyz = np.array([p for _, p in atoms]); xyz -= xyz.mean(0)
    out['molecules']['quinone'] = {**pack(els, face_on(xyz)), 'src': 'UQ1 in PDB 1ZOY'}
    # the three redox forms of ubiquinone: hydrogens are added on the carbonyl oxygens (the oxygens with one heavy neighbour), 0.96 angstrom along the C-O bond
    q = out['molecules']['quinone']
    A = np.array([a[1:] for a in q['atoms']], float)
    nb = {i: [j for b in q['bonds'] for j in b if i in b and j != i] for i in range(len(A))}
    carbonyl = [i for i, a in enumerate(q['atoms']) if a[0] == 'O' and len(nb[i]) == 1]
    assert len(carbonyl) == 2, carbonyl

    def with_h(n):
        atoms, bonds = [list(a) for a in q['atoms']], [list(b) for b in q['bonds']]
        for i in carbonyl[:n]:
            d = A[i] - A[nb[i][0]]; d /= np.linalg.norm(d)
            atoms.append(['H', *[round(float(x), 1) for x in A[i] + 0.96 * d]]); bonds.append([i, len(atoms) - 1])
        return {'atoms': atoms, 'bonds': bonds, 'src': 'UQ1 in PDB 1ZOY with hydrogens added on the carbonyl oxygens'}
    out['molecules']['semiquinone'] = with_h(1)
    out['molecules']['quinol'] = with_h(2)
    st = gemmi.read_structure(str(CIF / '1HRC.cif')); st.setup_entities()
    heme = [r for ch in st[0] for r in ch if r.name == 'HEC'][0]
    els = [a.element.name.upper() for a in heme]; xyz = np.array([[a.pos.x, a.pos.y, a.pos.z] for a in heme]); xyz -= xyz.mean(0)
    out['molecules']['hemec'] = {**pack(els, face_on(xyz)), 'src': 'HEC in PDB 1HRC'}
    out['molecules']['o2'] = {'atoms': [['O', -0.6, 0, 0], ['O', 0.6, 0, 0]], 'bonds': [[0, 1]], 'src': 'drawn'}
    (ROOT / 'metabolic' / 'data' / 'centres.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print('molecules', {k: len(v['atoms']) for k, v in out['molecules'].items()})


if __name__ == '__main__':
    main()
