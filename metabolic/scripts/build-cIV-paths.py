#!/usr/bin/env python3
"""Residues of the proton channels of cytochrome c oxidase (bovine, PDB 1OCC) for the subunit view of the Electron transport chain diagram.

Run: python3 metabolic/scripts/build-cIV-paths.py path/to/opm      (the folder of build-redox-centres.py, with 1occ.pdb)
Adds `residues` to complexes.cIV.marks of metabolic/data/centres.json (angstrom, u right, v down as the other marks; side-chain tip of each residue).
The residues are those of subunit I (COX1, chain A) in the usual bovine numbering of the D channel (Asp91 at the matrix entrance, Asn80, Asn98, Asn163 and
Glu242 at the branch point) and the K channel (Ser255, Lys319, Thr316 and Tyr244 next to heme a3). The script checks that each number is the expected amino
acid in 1OCC and fails otherwise.
"""
import importlib.util
import json
import sys
from pathlib import Path
import numpy as np

OPM = Path(sys.argv[1])
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('complexes', ROOT / 'metabolic' / 'scripts' / 'build-complexes.py')
cx = importlib.util.module_from_spec(spec); spec.loader.exec_module(cx)

CHANNELS = {'D': [(91, 'ASP'), (80, 'ASN'), (98, 'ASN'), (163, 'ASN'), (242, 'GLU')], 'K': [(255, 'SER'), (319, 'LYS'), (316, 'THR'), (244, 'TYR')]}
ONE = {'ASP': 'D', 'ASN': 'N', 'GLU': 'E', 'SER': 'S', 'LYS': 'K', 'THR': 'T', 'TYR': 'Y'}
TIP = {'ASP': ('OD1', 'OD2'), 'ASN': ('OD1', 'ND2'), 'GLU': ('OE1', 'OE2'), 'SER': ('OG',), 'LYS': ('NZ',), 'THR': ('OG1',), 'TYR': ('OH',)}


def main():
    model = json.loads((ROOT / 'data' / 'membrane-model.json').read_text(encoding='utf-8'))
    T = model['types']['civ']
    pts = np.array([x for g in T['groups'] for x in g['pts']], float).reshape(-1, 3)
    lines = (OPM / '1occ.pdb').read_text().splitlines()
    ca = np.array([[float(l[30:38]), float(l[38:46]), float(l[46:54])] for l in lines if l.startswith('ATOM') and l[12:16].strip() == 'CA' and l[21] in 'ABCDEFGHIJKLM'])
    assert len(ca) == len(pts)
    shift = ca.mean(0) - pts.mean(0)
    project = cx.side_frame(pts)
    out = []
    for ch, lst in CHANNELS.items():
        for num, name in lst:
            at = {l[12:16].strip(): np.array([float(l[30:38]), float(l[38:46]), float(l[46:54])]) - shift for l in lines if l.startswith('ATOM') and l[21] == 'A' and int(l[22:26]) == num and l[17:20] == name}
            assert at, (num, name)
            tip = np.mean([at[k] for k in TIP[name] if k in at], axis=0)
            u, d, z = project(tip)
            out.append({'id': f'{ONE[name]}{num}', 'ch': ch, 'u': round(float(u[0]), 1), 'v': round(float(-z[0]), 1), 'd': round(float(d[0]), 1)})
    data = json.loads((ROOT / 'metabolic' / 'data' / 'centres.json').read_text(encoding='utf-8'))
    data['complexes']['cIV'].setdefault('marks', {})['residues'] = out
    (ROOT / 'metabolic' / 'data' / 'centres.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print([(r['id'], r['u'], r['v']) for r in out])


if __name__ == '__main__':
    main()
