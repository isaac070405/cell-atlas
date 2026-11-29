"""Read the coordinates of PDB 4UG0 (human 80S ribosome, Khatter et al. 2015) and write the schematic ribosome model data.
Run: python3 scripts/build-ribosome-model.py path/to/4UG0.cif   (https://files.rcsb.org/download/4UG0.cif)
Writes data/ribosome-model.json: per subunit the centroid, principal axes and half-extents of its C4' (RNA) and Calpha (protein)
positions, plus a thinned point cloud per component. Coordinates are in angstrom, centred on the whole particle (model 1)."""
import json, re, sys
from pathlib import Path
import numpy as np

text = Path(sys.argv[1]).read_text()
def loop(prefix):
    i = text.index('\nloop_\n' + prefix + '.') + 7
    j = text.index('\n#', i)
    lines = text[i:j].split('\n')
    cols = [l.strip() for l in lines if l.startswith(prefix + '.')]
    return cols, [l for l in lines if not l.startswith(prefix + '.')]
# entity descriptions
ecols, erows = loop('_entity')
ent = {}
for l in erows:
    m = re.match(r"(\d+)\s+polymer\s+\S+\s+(?:'([^']*)'|(\S+))", l)
    if m: ent[m.group(1)] = m.group(2) or m.group(3)
RNA = {'28s ribosomal rna': ('large', 'rrna28'), '5s ribosomal rna': ('large', 'rrna5'), '5.8s ribosomal rna': ('large', 'rrna58'), '18s ribosomal rna': ('small', 'rrna18')}
def subunit(d):
    d = d.lower()
    if '60s ribosomal protein' in d: return 'large'
    if '40s ribosomal protein' in d or d == 'guanine nucleotide-binding protein subunit beta-2-like 1': return 'small'   # the last is RACK1, a 40S protein
kind = {}
for e, d in ent.items():
    if 'trna' in d.lower(): kind[e] = ('trna', 'trna')
    elif d.lower() in RNA: kind[e] = RNA[d.lower()]
    elif subunit(d): kind[e] = (subunit(d), 'protein')
cols, rows = loop('_atom_site')
ix = {c.split('.')[1]: i for i, c in enumerate(cols)}
pts = {}
chains = {}
for l in rows:
    f = l.split()
    if len(f) < len(cols) or f[ix['pdbx_PDB_model_num']] != '1': continue
    atom = f[ix['label_atom_id']].strip('"')
    e = f[ix['label_entity_id']]
    if e not in kind: continue
    s, c = kind[e]
    if (c == 'protein' and atom != 'CA') or (c != 'protein' and atom != "C4'"): continue
    pts.setdefault((s, c), []).append([float(f[ix['Cartn_x']]), float(f[ix['Cartn_y']]), float(f[ix['Cartn_z']])])
allp = np.vstack([np.array(v) for v in pts.values()])
origin = allp.mean(axis=0)
def fit(arrs):
    a = np.vstack(arrs) - origin
    c = a.mean(axis=0)
    w, v = np.linalg.eigh(np.cov((a - c).T))
    order = np.argsort(w)[::-1]
    v = v[:, order]
    proj = (a - c) @ v
    return {'center': c.round(1).tolist(), 'axes': v.T.round(3).tolist(), 'half': ((proj.max(0) - proj.min(0)) / 2).round(1).tolist()}
def thin(a, n):
    a = np.array(a) - origin
    return a[np.linspace(0, len(a) - 1, min(n, len(a))).astype(int)].round(1).tolist()
doc = {'_schema': 'Schematic ribosome model from PDB 4UG0 (Khatter 2015), model 1, angstrom, origin at the centroid of all C4 prime and C-alpha positions. subunits: centroid, principal axes (unit vectors, longest first) and half-extents of the C4 prime and C-alpha points. cloud: thinned points per component (rrna28, rrna58, rrna5 large subunit RNA, rrna18 small subunit RNA, protein, trna; trna and rrna5 are in chain order). Rebuild with scripts/build-ribosome-model.py.',
       'pdb': '4UG0', 'cite': 'khatter-2015', 'origin': origin.round(1).tolist(),
       'counts': {f'{s}-{c}': len(v) for (s, c), v in pts.items()},
       'subunits': {s: fit([np.array(v) for (ss, c), v in pts.items() if ss == s]) for s in ('large', 'small')},
       'cloud': {'large-rrna28': thin(pts[('large', 'rrna28')], 420), 'large-rrna58': thin(pts[('large', 'rrna58')], 60), 'large-rrna5': thin(pts[('large', 'rrna5')], 60),
                 'large-protein': thin(pts[('large', 'protein')], 330), 'small-rrna18': thin(pts[('small', 'rrna18')], 300), 'small-protein': thin(pts[('small', 'protein')], 250),
                 'trna': thin(pts[('trna', 'trna')], 80)}}
out = Path(__file__).parent.parent / 'data/ribosome-model.json'
out.write_text(json.dumps(doc, separators=(',', ':')) + '\n')
print(doc['counts'], doc['subunits'])
