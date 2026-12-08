"""Read PDB 3JBT (human Apaf-1 apoptosome with cytochrome c, Zhou 2015) and PDB 4HJE (p53 core domain on the BAX response element, Chen 2013) and write the cell death complex model data.
Run: python3 scripts/build-cell-death-model.py path/to/3JBT.cif path/to/4HJE.cif   (https://files.rcsb.org/download/3JBT.cif and https://files.rcsb.org/download/4HJE.cif)
Writes data/cell-death-model.json: thinned C-alpha positions of Apaf-1 and cytochrome c, of the p53 tetramer, and C4' positions of both DNA strands, in angstrom.
The apoptosome is centred and turned so its seven-fold axis points at the viewer (z); the p53-DNA complex is centred, turned so the DNA axis lies along x and set beside the apoptosome.
The two entries are different crystals and are not a physical complex: the model is an illustration of two steps of one pathway."""
import json, re, sys
from pathlib import Path
import numpy as np

def parse(path):
    text = Path(path).read_text()
    def loop(prefix):
        i = text.index('\nloop_\n' + prefix + '.') + 7
        j = text.index('\n#', i)
        lines = text[i:j].split('\n')
        return [l.strip() for l in lines if l.startswith(prefix + '.')], [l for l in lines if not l.startswith(prefix + '.')]
    _, erows = loop('_entity')
    ent = {}
    for l in erows:
        m = re.match(r"(\d+)\s+polymer\s+\S+\s+(?:'([^']*)'|(\S+))", l)
        if m: ent[m.group(1)] = (m.group(2) or m.group(3)).lower()
    cols, rows = loop('_atom_site')
    ix = {c.split('.')[1]: i for i, c in enumerate(cols)}
    out = []
    for l in rows:
        f = l.split()
        if len(f) < len(cols) or f[ix['pdbx_PDB_model_num']] != '1' or f[ix['label_alt_id']] not in ('.', 'A') or f[ix['group_PDB']] != 'ATOM': continue
        out.append((f[ix['label_entity_id']], f[ix['auth_asym_id']], f[ix['label_atom_id']].strip('"'), np.array([float(f[ix['Cartn_x']]), float(f[ix['Cartn_y']]), float(f[ix['Cartn_z']])])))
    return ent, out

def pick(ent, atoms, name, atom):
    ids = [e for e, d in ent.items() if d.startswith(name)]
    chains = {}
    for e, ch, a, p in atoms:
        if e in ids and a == atom: chains.setdefault(ch, []).append(p)
    return chains

def rotate_to(points_by_chain, axis_vec, target):
    """rotation taking axis_vec onto target (Rodrigues)"""
    a, b = axis_vec / np.linalg.norm(axis_vec), np.asarray(target, float)
    v = np.cross(a, b); c = float(a @ b)
    if np.linalg.norm(v) < 1e-9: return np.eye(3) if c > 0 else np.diag([1, -1, -1])
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)

def thin(a, n):
    a = np.asarray(a)
    return a[np.linspace(0, len(a) - 1, min(n, len(a))).astype(int)]

ent_a, at_a = parse(sys.argv[1])
ent_p, at_p = parse(sys.argv[2])
apaf = pick(ent_a, at_a, 'apoptotic protease-activating factor 1', 'CA')
cytc = pick(ent_a, at_a, 'cytochrome c', 'CA')
# apoptosome: seven-fold axis = direction of least spread of the seven Apaf-1 chain centroids
cen = np.array([np.mean(v, axis=0) for v in apaf.values()])
w, vec = np.linalg.eigh(np.cov((cen - cen.mean(0)).T))
axis = vec[:, 0]
allp = np.vstack([np.array(v) for v in list(apaf.values()) + list(cytc.values())])
mid = allp.mean(axis=0)
R = rotate_to(None, axis, [0, 0, 1])
ap = lambda P: (np.asarray(P) - mid) @ R.T
apaf_pts = np.vstack([ap(v) for v in apaf.values()]); cytc_pts = np.vstack([ap(v) for v in cytc.values()])
radius = float(np.max(np.linalg.norm(np.vstack([apaf_pts, cytc_pts])[:, [0, 1]], axis=1)))
height = float(np.ptp(np.vstack([apaf_pts, cytc_pts])[:, 2]))
# p53 and DNA
p53 = pick(ent_p, at_p, 'cellular tumor antigen p53', 'CA')
dna = {}   # only nucleic acids have a C4' atom
for e, ch, a, p in at_p:
    if a == "C4'": dna.setdefault(ch, []).append(p)
dna_all = np.vstack([np.array(v) for v in dna.values()])
c2 = np.vstack([np.array(v) for v in list(p53.values()) + list(dna.values())]).mean(axis=0)
w2, v2 = np.linalg.eigh(np.cov((dna_all - dna_all.mean(0)).T))
R2 = rotate_to(None, v2[:, -1], [1, 0, 0])   # DNA axis along x
pp = lambda P: (np.asarray(P) - c2) @ R2.T
p53_pts = np.vstack([pp(v) for v in p53.values()]); dna_pts = [pp(v) for v in dna.values()]
ext = float(np.max(np.abs(np.vstack([p53_pts] + dna_pts)[:, [1, 2]])))
half_x = float(np.max(np.abs(np.vstack([p53_pts] + dna_pts)[:, 0])))
shift = np.array([radius + half_x + 40.0, 0.0, 0.0])
r1 = lambda a, n: (thin(a, n)).round(1).tolist()
doc = {'_schema': 'Cell death complex model, angstrom. apaf1 and cytc: thinned C-alpha positions of the seven Apaf-1 and seven cytochrome c chains of PDB 3JBT (Zhou 2015), centred with the seven-fold axis along z. p53: thinned C-alpha positions of the four p53 core domains of PDB 4HJE (Chen 2013). dna1 and dna2: C4 prime positions of the two DNA strands of 4HJE in chain order. p53 and DNA are centred, turned so the DNA axis lies along x and shifted along x to sit beside the apoptosome. The two entries are separate crystals and cryo-EM maps and are not a physical complex. Rebuild with scripts/build-cell-death-model.py.',
       'pdb': {'apoptosome': '3JBT', 'p53': '4HJE'}, 'cite': ['zhou-2015', 'chen-2013'],
       'counts': {'apaf1-chains': len(apaf), 'apaf1-residues': int(sum(len(v) for v in apaf.values())), 'cytc-chains': len(cytc), 'cytc-residues': int(sum(len(v) for v in cytc.values())),
                  'p53-chains': len(p53), 'p53-residues': int(sum(len(v) for v in p53.values())), 'dna-strands': len(dna), 'dna-nucleotides': [len(v) for v in dna.values()]},
       'size': {'apoptosomeDiameter': round(2 * radius, 0), 'apoptosomeHeight': round(height, 0), 'p53DnaLength': round(2 * half_x, 0)},
       'cloud': {'apaf1': r1(apaf_pts, 700), 'cytc': r1(cytc_pts, 140), 'p53': r1(p53_pts + shift, 300), **{f'dna{i + 1}': (np.asarray(v) + shift).round(1).tolist() for i, v in enumerate(dna_pts)}}}
out = Path(__file__).parent.parent / 'data/cell-death-model.json'
out.write_text(json.dumps(doc, separators=(',', ':')) + '\n')
print(doc['counts'], doc['size'])
