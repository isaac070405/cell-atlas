#!/usr/bin/env python3
"""Quinone tunnel and buried charged residues of the membrane arm of complex I (PDB 5XTD), for the subunit view of the Electron transport chain diagram.

Run: python3 metabolic/scripts/build-cI-paths.py path/to/opm      (the folder of build-redox-centres.py, with 5xtd.pdb)
Needs numpy and scipy. Adds `tunnel` and `residues` to complexes.cI.marks of metabolic/data/centres.json (angstrom, [u, v, depth] as the other marks).

Tunnel: the heavy atoms of every protein chain go on a 1 angstrom grid; a cell is open when it lies at least CLEAR angstrom from the nearest atom centre
(a probe of about 1.3 angstrom). The path is the shortest one through open cells from the cell nearest to the hydrogen-bond pair His/Tyr of NDUFS2 (the
quinone head site of build-redox-centres.py) to open space inside the bilayer (|z| < 12 and 7 angstrom or more from any atom). It is a geometric cavity
search of the deposited structure (no quinone is modelled in 5XTD), so it shows where the cavity runs and not the bound pose of a quinone.
Residues: the 13 of CURATED (named in the 2020 paper and carried onto 5XTD by map-nqo-residues.py), at the side-chain tip. Numbers are those of the 5XTD file.
"""
import heapq
import importlib.util
import json
import sys
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree

OPM = Path(sys.argv[1])
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('complexes', ROOT / 'metabolic' / 'scripts' / 'build-complexes.py')
cx = importlib.util.module_from_spec(spec); spec.loader.exec_module(cx)

CLEAR = float(sys.argv[2]) if len(sys.argv) > 2 else 3.0
# residues of the proton paths: those named in Gutierrez-Fernandez et al. 2020 (T. thermophilus, 4HEA) and carried onto 5XTD by sequence alignment
# (scripts/map-nqo-residues.py); the value is the name in the paper. Listed from the matrix side to the intermembrane side by position in the bilayer.
CURATED = {
    'nd1': ['E143', 'E192'],
    'ech': ['E70'],
    'nd2': ['K105', 'K135'],
    'nd4': ['E123', 'K206', 'K237', 'E378'],
    'nd5': ['E145', 'K223', 'H248', 'K392'],
}
TTH = {('nd1', 'E143'): 'Nqo8 E163', ('nd1', 'E192'): 'Nqo8 E213', ('ech', 'E70'): 'Nqo11 E67', ('nd2', 'K105'): 'Nqo14 K186', ('nd2', 'K135'): 'Nqo14 K216',
       ('nd4', 'E123'): 'Nqo13 E123', ('nd4', 'K206'): 'Nqo13 K204', ('nd4', 'K237'): 'Nqo13 K235', ('nd4', 'E378'): 'Nqo13 E377',
       ('nd5', 'E145'): 'Nqo12 E132', ('nd5', 'K223'): 'Nqo12 K216', ('nd5', 'H248'): 'Nqo12 H241', ('nd5', 'K392'): 'Nqo12 K385'}
SUB = {'s': 'nd1', 'i': 'nd2', 'r': 'nd4', 'l': 'nd5', 'j': 'ech', 'k': 'ech', 'm': 'ech'}
TIP = {'LYS': ('NZ',), 'GLU': ('OE1', 'OE2'), 'ASP': ('OD1', 'OD2'), 'HIS': ('NE2', 'ND1')}
ONE = {'LYS': 'K', 'GLU': 'E', 'ASP': 'D', 'HIS': 'H'}


def main():
    model = json.loads((ROOT / 'data' / 'membrane-model.json').read_text(encoding='utf-8'))
    T = model['types']['ci']
    pts = np.array([x for g in T['groups'] for x in g['pts']], float).reshape(-1, 3)
    lines = (OPM / '5xtd.pdb').read_text().splitlines()
    ca = np.array([[float(l[30:38]), float(l[38:46]), float(l[46:54])] for l in lines if l.startswith('ATOM') and l[12:16].strip() == 'CA'])
    assert len(ca) == len(pts)
    shift = ca.mean(0) - pts.mean(0)
    project = cx.side_frame(pts)
    atoms = [(l[21], int(l[22:26]), l[17:20], l[12:16].strip(), np.array([float(l[30:38]), float(l[38:46]), float(l[46:54])]) - shift) for l in lines if l.startswith('ATOM') and l[76:78].strip() != 'H']
    xyz = np.array([a[4] for a in atoms])
    tree = cKDTree(xyz)

    q = {}
    for ch, num, res, name, p in atoms:
        if ch == 'Q' and (num, name) in ((92, 'NE2'), (141, 'OH')):
            q[name] = p
    site = (q['NE2'] + q['OH']) / 2

    # grid around the site, 1 angstrom
    lo, hi = np.floor(site - [50, 50, 15]).astype(int), np.ceil(site + [50, 50, 70]).astype(int)   # the bilayer is above the site in this frame
    axes = [np.arange(lo[i], hi[i] + 1, 1.0) for i in range(3)]
    G = np.stack(np.meshgrid(*axes, indexing='ij'), -1)
    shape = G.shape[:3]
    d, _ = tree.query(G.reshape(-1, 3))
    d = d.reshape(shape)
    openc = d >= CLEAR
    lipid = (d >= 7.0) & (np.abs(G[..., 2]) < 12)
    start = np.unravel_index(np.argmin(np.where(openc, np.linalg.norm(G - site, axis=-1), 1e9)), shape)
    print('start', G[start].round(1), 'from site', round(float(np.linalg.norm(G[start] - site)), 1))
    nbr = [(i, j, k) for i in (-1, 0, 1) for j in (-1, 0, 1) for k in (-1, 0, 1) if (i, j, k) != (0, 0, 0)]
    dist = np.full(shape, np.inf); dist[start] = 0
    prev = {}
    heap = [(0.0, start)]
    goal = None
    while heap:
        c, u = heapq.heappop(heap)
        if c > dist[u]:
            continue
        if lipid[u]:
            goal = u; break
        for o in nbr:
            v = (u[0] + o[0], u[1] + o[1], u[2] + o[2])
            if min(v) < 0 or any(v[i] >= shape[i] for i in range(3)) or not openc[v]:
                continue
            nc = c + float(np.linalg.norm(o)) * (1 + 2.0 / max(d[v] - CLEAR + 1, 1))   # prefer the wider passages
            if nc < dist[v]:
                dist[v] = nc; prev[v] = u; heapq.heappush(heap, (nc, v))
    assert goal is not None, 'no tunnel at this clearance; lower CLEAR'
    path = [goal]
    while path[-1] in prev:
        path.append(prev[path[-1]])
    path = np.array([G[p] for p in path[::-1]])
    clear = np.array([d[tuple(np.round((p - lo)).astype(int))] for p in path])
    print('tunnel cells', len(path), 'length', round(float(np.linalg.norm(np.diff(path, axis=0), axis=1).sum()), 1), 'min clearance', round(float(clear.min()), 2), 'end', path[-1].round(1))
    # smooth with a moving average and keep one point in three
    k = 5
    sm = np.array([path[max(0, i - k):i + k + 1].mean(0) for i in range(len(path))]); sm[0], sm[-1] = path[0], path[-1]
    sm = sm[::3] if len(sm) > 6 else sm
    sm[-1] = path[-1]
    u, dep, z = project(sm)
    tunnel = [[round(float(a), 1), round(float(-c), 1), round(float(b), 1)] for a, b, c in zip(u, dep, z)]

    res_all = []
    for ch, num, name, tipnames in ((a[0], a[1], a[2], TIP.get(a[2])) for a in atoms if a[3] == 'CA' and a[0] in SUB and a[2] in TIP):
        tips = [a[4] for a in atoms if a[0] == ch and a[1] == num and a[3] in tipnames]
        if not tips:
            continue
        tip = np.mean(tips, axis=0)
        n = len(tree.query_ball_point(tip, 8.0))
        if True:
            uu, dd, zz = project(tip)
            res_all.append({'id': f'{ONE[name]}{num}', 'sub': SUB[ch], 'u': round(float(uu[0]), 1), 'v': round(float(-zz[0]), 1), 'd': round(float(dd[0]), 1), 'n': n})
    byid = {(r['sub'], r['id']): r for r in res_all}
    res = []
    for sub, ids in CURATED.items():
        for rid in ids:
            res.append({**byid[(sub, rid)], 'tth': TTH[(sub, rid)]})
    for s in CURATED:
        print(s, [r['id'] for r in res if r['sub'] == s])
    out = json.loads((ROOT / 'metabolic' / 'data' / 'centres.json').read_text(encoding='utf-8'))
    out['complexes']['cI']['marks']['tunnel'] = tunnel
    out['complexes']['cI']['marks']['residues'] = res
    (ROOT / 'metabolic' / 'data' / 'centres.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
