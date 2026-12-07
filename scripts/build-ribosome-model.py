"""Read the coordinates of PDB 8QOI (human 80S ribosome, 1.9 A cryo-EM, Holvec et al. 2024) and write the schematic ribosome model data.
Run: python3 scripts/build-ribosome-model.py path/to/8QOI.cif path/to/4UG0.cif path/to/8G60.cif path/to/8G61.cif path/to/6Z6M.cif
     (https://files.rcsb.org/download/8QOI.cif, 4UG0.cif, 8G60.cif, 8G61.cif and 6Z6M.cif)
8QOI holds no tRNA or mRNA, so the E-site tRNA of 4UG0 (Khatter et al. 2015) and the A-site tRNA, P-site tRNA and mRNA of 8G60 (Holm et al. 2023, codon recognition state) are moved into the 8QOI frame by fitting the rRNA C4' atoms of each particle.
Only entities whose PDB source organism is Homo sapiens are used, except the mRNA, which is a synthetic construct. Three translation factors are placed the same way, each from the structure that holds it: eEF1A (8G60, codon recognition state), eIF5A (8G61) and eEF2 (6Z6M, human 80S with EBP1 and SERBP1), as C-alpha positions.
Writes data/ribosome-model.json: per subunit the centroid, principal axes and half-extents of its C4' (RNA) and Calpha (protein) positions,
a thinned point cloud per component, and every ion and chemically modified nucleotide of 8QOI. Coordinates are in angstrom, centred on the whole 8QOI particle."""
import json, re, sys
from pathlib import Path
import numpy as np

RNA = ('28s', '5s', '5.8s', '18s')
OME = {'A2M', 'OMG', 'OMC', 'OMU', 'UY1'}        # 2'-O-methylated nucleotides (UY1 is 2'-O-methylpseudouridine)
PSI = {'PSU', 'UY1', 'B8N'}                      # pseudouridines (B8N is m1acp3-pseudouridine)
BASE = {'5MC', '1MA', '6MZ', 'MA6', '4AC', 'UR3', 'M7G', 'B8N'}   # base modifications: m5C, m1A, m6A, m6,6A, ac4C, m3U, m7G, m1acp3-psi
IONS = {'MG': 'mg', 'K': 'k', 'ZN': 'zn'}


def load(path):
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
    return ent, {c.split('.')[1]: i for i, c in enumerate(cols)}, rows, len(cols)


def classify(d):
    """(subunit, component) of a polymer entity description, or None"""
    if d == 'a-site trna': return ('trna', 'trnaA')                 # 8G60 chain At
    if d == 'p-site trna': return ('trna', 'trnaP')                 # 8G60 chain Pt
    if d == 'mrna': return ('mrna', 'mrna')                         # 8G60 chain mR, synthetic
    if 'trna' in d: return ('trna', 'trna')
    for r, key in (('28s', ('large', 'rrna28')), ('5.8s', ('large', 'rrna58')), ('5s', ('large', 'rrna5')), ('18s', ('small', 'rrna18'))):
        if d.startswith(r + ' ') and 'rna' in d: return key
    if '60s ribosomal protein' in d or d.startswith('large ribosomal subunit protein'): return ('large', 'protein')
    # RACK1 is a 40S protein; FUBI-eS30 and ubiquitin-eS31 are 40S fusions
    if '40s ribosomal protein' in d or d.startswith('small ribosomal subunit protein') or d.startswith('receptor of activated protein c kinase') or 'fubi-ribosomal protein es30' in d: return ('small', 'protein')


_cache = {}


def points(path):
    if path not in _cache: _cache[path] = _points(path)
    return _cache[path]


def _points(path):
    """C4' and Calpha positions per (subunit, component); modified nucleotides and ions of the file"""
    ent, ix, rows, n = load(path)
    kind = {e: classify(d) for e, d in ent.items() if classify(d)}
    pts, mods, ions = {}, {'ome': [], 'psi': [], 'base': []}, {k: [] for k in IONS.values()}
    seen = set()
    for l in rows:
        f = l.split()
        if len(f) < n or f[ix['pdbx_PDB_model_num']] != '1': continue
        xyz = [float(f[ix['Cartn_x']]), float(f[ix['Cartn_y']]), float(f[ix['Cartn_z']])]
        atom, comp = f[ix['label_atom_id']].strip('"'), f[ix['label_comp_id']]
        if f[ix['group_PDB']] == 'HETATM' and atom in IONS and f[ix['type_symbol']] == atom:
            ions[IONS[atom]].append(xyz); continue
        e = f[ix['label_entity_id']]
        if e not in kind or f[ix['label_alt_id']] not in ('.', 'A'): continue
        s, c = kind[e]
        if (c == 'protein' and atom != 'CA') or (c != 'protein' and atom != "C4'"): continue
        pts.setdefault((s, c), []).append(xyz)
        if c.startswith('rrna'):
            key = (e, f[ix['label_seq_id']])
            if key in seen: continue
            seen.add(key)
            for name, group in (('ome', OME), ('psi', PSI), ('base', BASE)):
                if comp in group: mods[name].append((s, xyz))
    return pts, mods, ions


def kabsch(a, b):
    """rotation R and shift t with R a + t closest to b (row vectors)"""
    ca, cb = a.mean(0), b.mean(0)
    u, _, vt = np.linalg.svd((a - ca).T @ (b - cb))
    d = np.sign(np.linalg.det(u @ vt))
    r = (u @ np.diag([1, 1, d]) @ vt).T
    return r, cb - r @ ca


def icp(src, dst, rounds=60):
    """fit src onto dst by iterated nearest neighbours from the 4 principal-axis alignments; returns (R, t, rms) of the best start"""
    def axes(a):
        w, v = np.linalg.eigh(np.cov((a - a.mean(0)).T))
        return v[:, np.argsort(w)[::-1]]
    va, vb = axes(src), axes(dst)
    best = None
    for sx, sy in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        flip = np.diag([sx, sy, sx * sy])
        r = vb @ flip @ va.T                       # proper rotation (det +1) taking the axes of src onto those of dst
        t = dst.mean(0) - r @ src.mean(0)
        cur = src @ r.T + t
        for _ in range(rounds):
            nn = np.concatenate([np.argmin(((cur[k:k + 500, None, :] - dst[None]) ** 2).sum(2), axis=1) for k in range(0, len(cur), 500)])
            dr, dt = kabsch(cur, dst[nn])
            cur = cur @ dr.T + dt
            r, t = dr @ r, dr @ t + dt
        rms = np.sqrt(np.mean(np.min(((cur[:, None, :] - dst[None]) ** 2).sum(2), axis=1)))
        if best is None or rms < best[2]: best = (r, t, rms)
    return best


def factor(path, desc, pts8, keys=(('large', 'rrna28'), ('small', 'rrna18'))):
    """C-alpha positions of the polymer entity called desc in the file, moved into the 8QOI frame by fitting that file's rRNA"""
    ent, ix, rows, n = load(path)
    e = [k for k, d in ent.items() if d == desc]
    assert len(e) == 1, (path, desc, e)
    ca = []
    for l in rows:
        f = l.split()
        if len(f) < n or f[ix['pdbx_PDB_model_num']] != '1' or f[ix['label_entity_id']] != e[0]: continue
        if f[ix['label_atom_id']].strip('"') == 'CA' and f[ix['label_alt_id']] in ('.', 'A'): ca.append([float(f[ix['Cartn_x']]), float(f[ix['Cartn_y']]), float(f[ix['Cartn_z']])])
    src, _, _ = points(path)
    r, t, rms = icp(rrna(src, keys=keys), rrna(pts8, keys=keys))
    print(f'{desc} ({Path(path).stem}): {len(ca)} C-alpha, fit rms {rms:.1f} A')
    return np.array(ca) @ r.T + t, rms


def thin(a, n, origin):
    a = np.array(a) - origin
    return a[np.linspace(0, len(a) - 1, min(n, len(a))).astype(int)].round(1).tolist()


pts, mods, ions = points(sys.argv[1])
old, _, _ = points(sys.argv[2])
allp = np.vstack([np.array(v) for v in pts.values()])
origin = allp.mean(axis=0)

# E-site tRNA of 4UG0 into the 8QOI frame, fitted on 2,400 rRNA C4' atoms of each particle
def rrna(p, n=2400, keys=(('large', 'rrna28'), ('small', 'rrna18'))):
    a = np.vstack([np.array(p[k]) for k in keys])
    return a[np.linspace(0, len(a) - 1, n).astype(int)]
r, t, rms = icp(rrna(old), rrna(pts))
trna = np.array(old[('trna', 'trna')]) @ r.T + t
print(f'E-site tRNA fit: rms {rms:.1f} A over the thinned rRNA')
dec, _, _ = points(sys.argv[3])
r2, t2, rms2 = icp(rrna(dec), rrna(pts))
print(f'A/P tRNA and mRNA fit: rms {rms2:.1f} A over the thinned rRNA')
moved = {k: np.array(dec[('trna' if k.startswith('trna') else 'mrna', k)]) @ r2.T + t2 for k in ('trnaA', 'trnaP', 'mrna')}

FACTORS = {'eif5a': (4, 'eif5a1', 120), 'eef1a': (3, 'eef1a', 300), 'eef2': (5, 'elongation factor 2', 400, (('large', 'rrna28'),))}   # 6Z6M has the 40S rotated against the 60S (11.7 A on both, 3.1 A on each alone), so eEF2 follows the 60S
fac, facrms = {}, {}
for k, (arg, desc, n, *keys) in FACTORS.items():
    fac[k], facrms[k] = factor(sys.argv[arg], desc, pts, *keys)

def fit(arrs):
    a = np.vstack(arrs) - origin
    c = a.mean(axis=0)
    w, v = np.linalg.eigh(np.cov((a - c).T))
    v = v[:, np.argsort(w)[::-1]]
    proj = (a - c) @ v
    return {'center': c.round(1).tolist(), 'axes': v.T.round(3).tolist(), 'half': ((proj.max(0) - proj.min(0)) / 2).round(1).tolist()}

def mod_cloud(name):
    return {s: (np.array([p for ss, p in mods[name] if ss == s]) - origin).round(1).tolist() for s in ('large', 'small')}

doc = {'_schema': 'Schematic ribosome model from PDB 8QOI (Holvec 2024), model 1, angstrom, origin at the centroid of all C4 prime and C-alpha positions. subunits: centroid, principal axes (unit vectors, longest first) and half-extents of the C4 prime and C-alpha points. cloud: thinned points per component (rrna28, rrna58, rrna5 large subunit RNA, rrna18 small subunit RNA, protein, trna; trna and rrna5 are in chain order; trna is the E-site tRNA of 4UG0, trnaA and trnaP the A-site and P-site tRNAs and mrna the mRNA of 8G60, each fitted into this frame, in chain order; eif5a, eef1a and eef2 are translation factors from 8G61, 8G60 and 6Z6M as C-alpha positions in sequence order). ions: every Mg, K and Zn ion. mods: C4 prime position of every 2-prime-O-methylated nucleotide (ome), pseudouridine (psi) and base-modified nucleotide (base), per subunit. Rebuild with scripts/build-ribosome-model.py.',
       'pdb': '8QOI', 'cite': 'holvec-2024', 'citeTrna': 'khatter-2015', 'citeDecoding': 'holm-2023', 'citeFactors': {'eif5a': 'holm-2023', 'eef1a': 'holm-2023', 'eef2': 'wells-2020'}, 'factorFit': {k: round(float(v), 1) for k, v in facrms.items()}, 'origin': origin.round(1).tolist(),
       'counts': {**{f'{s}-{c}': len(v) for (s, c), v in pts.items()}, **{f'ion-{k}': len(v) for k, v in ions.items()},
                  **{f'mod-{k}-{s}': sum(1 for ss, _ in v if ss == s) for k, v in mods.items() for s in ('large', 'small')}},
       'subunits': {s: fit([np.array(v) for (ss, c), v in pts.items() if ss == s]) for s in ('large', 'small')},
       'cloud': {'large-rrna28': thin(pts[('large', 'rrna28')], 420, origin), 'large-rrna58': thin(pts[('large', 'rrna58')], 60, origin), 'large-rrna5': thin(pts[('large', 'rrna5')], 60, origin),
                 'large-protein': thin(pts[('large', 'protein')], 330, origin), 'small-rrna18': thin(pts[('small', 'rrna18')], 300, origin), 'small-protein': thin(pts[('small', 'protein')], 250, origin),
                 'trna': thin(trna, 80, origin), 'trnaA': thin(moved['trnaA'], 80, origin), 'trnaP': thin(moved['trnaP'], 80, origin), 'mrna': thin(moved['mrna'], 80, origin),
                 **{k: thin(fac[k], FACTORS[k][2], origin) for k in FACTORS}},
       'ions': {k: (np.array(v) - origin).round(1).tolist() for k, v in ions.items()},
       'mods': {k: mod_cloud(k) for k in mods}}
out = Path(__file__).parent.parent / 'data/ribosome-model.json'
out.write_text(json.dumps(doc, separators=(',', ':')) + '\n')
print(doc['counts'], doc['subunits'])
