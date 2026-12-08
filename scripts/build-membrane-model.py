"""Build data/membrane-model.json: membrane proteins placed in three bilayer patches (plasma membrane, mitochondrial envelope, nuclear envelope).
Run: python3 scripts/build-membrane-model.py path/to/opm path/to/cif   (needs numpy, gemmi and shapely)
  path/to/opm holds <pdbid>.pdb files from https://opm-assets.storage.googleapis.com/pdb/<pdbid>.pdb for 3sn6 4pyp 3wgv 7sl8 7ck6 3emn 5xtd 1zoy 1be3 1occ 1okc 6zpo
  path/to/cif holds <PDBID>.cif files from https://files.rcsb.org/download/<PDBID>.cif for 7R5K and 4DXR
Each protein is the deposited Calpha positions (OPM frame: membrane normal along z, bilayer centred on z = 0, positive z = extracellular / cytosolic / intermembrane side).
The script checks the side of the membrane of chosen reference residues and flips a protein by a 180 degree turn about y when it faces the wrong way, then packs copies into each patch
so that no two protein outlines (convex hulls of all Calpha, plus a gap) overlap. Units: angstrom. Output carries integer coordinates.
Seven-fold and eight-fold symmetry is not expanded here: the nuclear pore keeps one of its eight spokes and the viewer applies the eight rotations of PDB 7R5K."""
import json, math, random, sys
from pathlib import Path
import numpy as np
import gemmi
from shapely.geometry import MultiPoint, Polygon, box, Point
from shapely import affinity

OPM, CIF = Path(sys.argv[1]), Path(sys.argv[2])
OUT = Path(__file__).resolve().parent.parent / 'data' / 'membrane-model.json'
rnd = random.Random(20260)

def opm_ca(pdb):
    atoms, half = [], None
    for l in (OPM / f'{pdb.lower()}.pdb').read_text().splitlines():
        if half is None and 'REMARK' in l[:6] and '1/2 of bilayer thickness' in l: half = float(l.split(':')[1])
        if l.startswith('ATOM') and l[12:16].strip() == 'CA':
            atoms.append(dict(ch=l[21], n=int(l[22:26]), p=np.array([float(l[30:38]), float(l[38:46]), float(l[46:54])])))
    return atoms, half

def mean_z(atoms, sel):
    z = [a['p'][2] for a in atoms if sel(a)]
    return float(np.mean(z)) if z else None

checks = {}

def oriented(name, pdb, groups, up=None, down=None, tm_sel=None, fix=None):
    """Return a protein type: Calpha groups centred on the membrane centre, flipped when the reference residues sit on the wrong side."""
    atoms, half = opm_ca(pdb)
    if fix: atoms = fix(atoms)
    keep = [a for a in atoms if any(g['sel'](a) for g in groups)]
    zu = mean_z(keep, up) if up else None
    zd = mean_z(keep, down) if down else None
    flip = (zu is not None and zu < 0) or (zd is not None and zd > 0)
    if zu is not None and zd is not None and (zu < 0) != (zd > 0): print(f'WARNING {name}: up and down references disagree ({zu:.0f}, {zd:.0f})')
    checks[name] = dict(pdb=pdb.upper(), half=half, up=None if zu is None else round(zu), down=None if zd is None else round(zd), flipped=bool(flip))
    for a in keep:
        if flip: a['p'] = np.array([-a['p'][0], a['p'][1], -a['p'][2]])
    P = np.array([a['p'] for a in keep])
    tm = np.array([a['p'] for a in keep if (tm_sel(a) if tm_sel else abs(a['p'][2]) < half)])
    c = tm[:, :2].mean(0)
    shift = np.array([c[0], c[1], 0.0])
    return finish(name, pdb, keep, groups, shift, half, tm - shift)

def finish(name, pdb, keep, groups, shift, half, tm):
    out_groups = []
    for g in groups:
        pts = np.array([a['p'] - shift for a in keep if g['sel'](a)])
        if len(pts) == 0: continue
        out_groups.append(dict(part=g['part'], color=g['color'], r=g.get('r', 2.6), pts=np.rint(pts).astype(int).ravel().tolist()))
    allp = np.vstack([np.array(g['pts']).reshape(-1, 3) for g in out_groups])
    inside = tm[np.abs(tm[:, 2]) < half + 1][:, :2]
    hole = MultiPoint(inside).convex_hull.buffer(5, 4).simplify(1.5)
    sil = MultiPoint(allp[:, :2]).convex_hull
    return dict(pdb=pdb.upper(), half=half, fp=np.rint(np.array(hole.exterior.coords)[:-1]).astype(int).tolist(), zmin=int(allp[:, 2].min()), zmax=int(allp[:, 2].max()), groups=out_groups, _hole=hole, _sil=sil, _name=name)

TYPES = {}
# ---- plasma membrane (OPM: positive z extracellular, negative z cytosolic)
TYPES['b2ar'] = oriented('b2ar', '3sn6', [
    dict(part='b2ar', color='#C62828', sel=lambda a: a['ch'] == 'R' and a['n'] < 1000),   # drop the T4 lysozyme fusion (residues 1002-1161)
    dict(part='gs', color='#2E7D9A', sel=lambda a: a['ch'] == 'A'),
    dict(part='gs', color='#6FA3C7', sel=lambda a: a['ch'] == 'B'),
    dict(part='gs', color='#A9C9E0', sel=lambda a: a['ch'] == 'G')],
    down=lambda a: a['ch'] in 'ABG', tm_sel=lambda a: a['ch'] == 'R' and a['n'] < 1000 and abs(a['p'][2]) < 16)
TYPES['glut1'] = oriented('glut1', '4pyp', [dict(part='glut1', color='#2E7D32', sel=lambda a: True)], down=lambda a: 207 <= a['n'] <= 238)
TYPES['sglt1'] = oriented('sglt1', '7sl8', [dict(part='sglt1', color='#00897B', sel=lambda a: a['ch'] == 'A')],   # chain B is a nanobody, left out
   
    up=lambda a: a['ch'] == 'A' and a['n'] == 248)   # N-glycosylation site Asn248 faces the lumen of the gut
TYPES['nka'] = oriented('nka', '3wgv', [dict(part='nka', color='#6A1B9A', sel=lambda a: a['ch'] == 'A'), dict(part='nka', color='#AB47BC', sel=lambda a: a['ch'] == 'B'), dict(part='nka', color='#D7A8E4', sel=lambda a: a['ch'] == 'G')],
    up=lambda a: a['ch'] == 'B' and a['n'] >= 100, down=lambda a: a['ch'] == 'A' and 370 <= a['n'] <= 720)
# ---- mitochondrial inner membrane (positive z intermembrane space, negative z matrix)
TYPES['ci'] = oriented('ci', '5xtd', [dict(part='ci', color='#4E6FB8', sel=lambda a: True, r=2.4)], down=lambda a: a['ch'] in 'AOF', tm_sel=lambda a: abs(a['p'][2]) < 16)
TYPES['cii'] = oriented('cii', '1zoy', [dict(part='cii', color='#43A047', sel=lambda a: True)], down=lambda a: a['ch'] == 'A')
TYPES['ciii'] = oriented('ciii', '1be3', [dict(part='ciii', color='#E08A2E', sel=lambda a: True, r=2.4)], up=lambda a: a['ch'] in 'EQ' , down=lambda a: a['ch'] in 'ABLM')
TYPES['civ'] = oriented('civ', '1occ', [dict(part='civ', color='#C0398B', sel=lambda a: a['ch'] in 'ABCDEFGHIJKLM', r=2.4)], up=lambda a: a['ch'] == 'B', down=lambda a: a['ch'] in 'EF')
TYPES['atps'] = oriented('atps', '6zpo', [dict(part='atps', color='#6D4C9F', sel=lambda a: True, r=2.4)], down=lambda a: a['ch'] in 'ABCDEF')
TYPES['aac'] = oriented('aac', '1okc', [dict(part='aac', color='#00838F', sel=lambda a: True)])
checks['aac']['note'] = 'OPM frame kept: the cavity of PDB 1OKC opens towards +z (bound carboxyatractyloside spans z -6 to +10 in this frame), the intermembrane space side'
# ---- mitochondrial outer membrane
TYPES['vdac'] = oriented('vdac', '3emn', [dict(part='vdac', color='#4DB6AC', sel=lambda a: True)])
checks['vdac']['note'] = 'OPM frame kept: the barrel is nearly symmetric, so the two faces are not told apart here'

def tom_type():
    """Human TOM core complex (7CK6): the OPM membrane of this entry is a curved cap, so the bilayer centre is the mean height of the two Tom40 barrels. Tom22 residue 66 (cytosolic) must sit above residue 118 (intermembrane space)."""
    atoms, half = opm_ca('7ck6')
    t40 = [a for a in atoms if a['ch'] in 'AB']
    zc = float(np.mean([a['p'][2] for a in t40]))
    z66 = np.mean([a['p'][2] for a in atoms if a['ch'] in 'CD' and a['n'] <= 72]) - zc
    z118 = np.mean([a['p'][2] for a in atoms if a['ch'] in 'CD' and a['n'] >= 112]) - zc
    flip = z66 < z118
    for a in atoms:
        a['p'] = a['p'] - np.array([0, 0, zc])
        if flip: a['p'] = np.array([-a['p'][0], a['p'][1], -a['p'][2]])
    checks['tom'] = dict(pdb='7CK6', half=half, up=round(float(z118 if flip else z66)), down=round(float(z66 if flip else z118)), flipped=bool(flip), note='Tom22 residues 66-72 (cytosol) above 112-118 (intermembrane space)')
    groups = [dict(part='tom', color='#3F51B5', sel=lambda a: a['ch'] in 'AB'), dict(part='tom', color='#7986CB', sel=lambda a: a['ch'] in 'CDEFGHIJ')]
    keep = [a for a in atoms if any(g['sel'](a) for g in groups)]
    tm = np.array([a['p'] for a in keep if a['ch'] in 'AB'])
    c = tm[:, :2].mean(0); shift = np.array([c[0], c[1], 0.0])
    return finish('tom', '7ck6', keep, groups, shift, 11.5, tm - shift)
TYPES['tom'] = tom_type()

# ---- packing: no two outlines (all Calpha hull) closer than the gap, all inside the patch margin
def place(t, x, y, rot, geom='_sil'):
    g = affinity.rotate(TYPES[t][geom], rot, origin=(0, 0))
    return affinity.translate(g, x, y)

class Patch:
    def __init__(self, pid, x, size, disc=None):
        self.id, self.x, self.size, self.disc, self.inst, self.shapes = pid, x, size, disc, [], []
        self.area = Point(0, 0).buffer(disc, 48) if disc else box(-size[0] / 2, -size[1] / 2, size[0] / 2, size[1] / 2)
        self.inner = self.area.buffer(-24)
    def add(self, t, b, x, y, rot, gap=14):
        s = place(t, x, y, rot).buffer(gap / 2)
        if not self.inner.contains(s) or any(s.intersects(o) for o in self.shapes): return False
        self.shapes.append(s); self.inst.append(dict(t=t, b=b, x=int(round(x)), y=int(round(y)), rot=int(round(rot)))); return True
    def must(self, *a, **k):
        if not self.add(*a, **k): raise SystemExit(f'cannot place {a} in {self.id}')
    def fill(self, t, b, n, tries=4000, gap=14, rots=None, region=None):
        got = 0
        for _ in range(tries):
            if got >= n: break
            (x0, y0, x1, y1) = region or self.area.bounds
            x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
            rot = rnd.choice(rots) if rots else rnd.uniform(0, 360)
            got += self.add(t, b, x, y, rot, gap)
        if got < n: print(f'  {self.id}: placed {got}/{n} {t}')
        return got

# plasma membrane patch 640 x 560, bilayer 0
pm = Patch('pm', -1650, (640, 560))
pm.must('b2ar', 0, -150, 110, 20); pm.must('b2ar', 0, 170, -140, 200)
pm.fill('nka', 0, 2); pm.fill('glut1', 0, 3); pm.fill('sglt1', 0, 2); pm.fill('glut1', 0, 1); pm.fill('b2ar', 0, 1)
# mitochondrial envelope patch 1000 x 760: inner membrane (b 0) at z 0, outer membrane (b 1) 132 above
mi = Patch('mito', -450, (1000, 760))
mi_in = Patch('mito', -450, (1000, 760)); mi_out = Patch('mito-out', -450, (1000, 760))
mi_in.must('ci', 0, -150, 130, 0); mi_in.must('ciii', 0, 130, 130, 0, gap=8); mi_in.must('civ', 0, 270, 130, 20, gap=8)
mi_in.fill('atps', 0, 2); mi_in.fill('cii', 0, 2); mi_in.fill('aac', 0, 5); mi_in.fill('ciii', 0, 1)
mi_out.fill('tom', 1, 2, gap=24); mi_out.fill('vdac', 1, 9)
mi.inst = mi_in.inst + mi_out.inst
# nuclear envelope disc R 1200: protein-free annulus around the pore is left for the nuclear pore complex and its fused membrane
patches = [pm, mi]

# ---- nuclear pore complex (7R5K): one spoke kept, eight-fold rotation applied by the viewer
def npc():
    st = gemmi.cif.read(str(CIF / '7R5K.cif')).sole_block()
    cols = ['group_PDB', 'label_atom_id', 'label_entity_id', 'auth_asym_id', 'Cartn_x', 'Cartn_y', 'Cartn_z']
    tbl = st.find('_atom_site.', cols)
    ops = st.find('_pdbx_struct_oper_list.', ['id', 'matrix[1][1]', 'matrix[1][2]', 'vector[1]', 'matrix[2][1]', 'matrix[2][2]', 'vector[2]'])
    ang = []
    for r in ops:
        ang.append(math.degrees(math.atan2(float(r[4]), float(r[1]))))   # rotation about z from the first column of the matrix
    assert len(ang) == 8
    cx, cy = 970.55993652, 970.55993652   # eight-fold axis, from operator 3 (90 degrees, translation 1941.12)
    chains = {}
    ent_of = {}
    for r in tbl:
        if r[0] != 'ATOM' or r[1] != 'CA': continue
        ch = r[3]; ent_of[ch] = int(r[2])
        chains.setdefault(ch, []).append((float(r[4]) - cx, float(r[5]) - cy, float(r[6])))
    zc = 985.0
    anchors, fg = {2, 8}, {10, 11, 12, 23}
    bands = {k: [] for k in ('cr', 'ir', 'nr', 'anchor', 'fg')}
    for ch, pts in chains.items():
        a = np.array(pts)[::8]; a[:, 2] -= zc
        e = ent_of[ch]; zm = a[:, 2].mean()
        band = 'anchor' if e in anchors else 'fg' if e in fg else 'cr' if zm > 75 else 'nr' if zm < -75 else 'ir'
        bands[band].append(a)
    colors = dict(cr='#2E5E8C', ir='#C39A2E', nr='#7A4A8C', anchor='#C0392B', fg='#E8D08A')
    out = []
    for k, v in bands.items():
        pts = np.vstack(v)
        out.append(dict(part='npc-' + k, color=colors[k], r=9, pts=np.rint(pts).astype(int).ravel().tolist()))
    allp = np.vstack([np.array(g['pts']).reshape(-1, 3) for g in out])
    rad = np.hypot(allp[:, 0], allp[:, 1])
    ndc = np.vstack(bands['anchor'])
    return dict(ops=ang, groups=out, rmax=int(rad.max()), zmin=int(allp[:, 2].min()), zmax=int(allp[:, 2].max()), counts={k: int(sum(len(x) for x in v)) for k, v in bands.items()}, pdb='7R5K')
NPC = npc()

# ---- SUN2-KASH1 (4DXR): trimer from the deposited assembly, 3-fold axis along z, KASH peptides towards the outer nuclear membrane
def linc():
    st = gemmi.read_structure(str(CIF / '4DXR.cif')); st.setup_entities()
    m = gemmi.make_assembly(st.assemblies[0], st[0], gemmi.HowToNameCopiedChain.AddNumber)
    sun, kash = [], []
    for ch in m:
        pts = np.array([[a.pos.x, a.pos.y, a.pos.z] for r in ch for a in r if a.name == 'CA'])
        nums = [r.seqid.num for r in ch for a in r if a.name == 'CA']
        (kash if nums[0] > 8000 else sun).append((pts, nums))
    assert len(sun) == 3 and len(kash) == 3, (len(sun), len(kash))
    cen = np.array([p.mean(0) for p, _ in sun]); axis = np.cross(cen[1] - cen[0], cen[2] - cen[0]); axis /= np.linalg.norm(axis)
    allp = np.vstack([p for p, _ in sun + kash]); c0 = allp.mean(0)
    kn = np.mean([p[0] for p, _ in kash], axis=0)
    if (kn - c0) @ axis < 0: axis = -axis
    z = axis; xx = np.cross(z, [0.3, 0.5, 0.8]); xx /= np.linalg.norm(xx); yy = np.cross(z, xx)
    R = np.array([xx, yy, z])
    to = lambda p: (p - c0) @ R.T
    sunp = np.vstack([to(p) for p, _ in sun]); kp = np.vstack([to(p) for p, _ in kash])
    n_term = np.array([to(p)[0] for p, _ in sun])      # SUN2 residue 522 of each chain, where the coiled coil leaves the SUN domain
    k_first = np.array([to(p)[0] for p, _ in kash])    # KASH1 residue 8773 of each chain, the end that continues to the outer-membrane helix
    top = k_first[:, 2].max(); shift = np.array([sunp[:, :2].mean(0)[0], sunp[:, :2].mean(0)[1], top])
    sunp -= shift; kp -= shift; n_term -= shift; k_first -= shift
    return dict(pdb='4DXR', sun=np.rint(sunp).astype(int).ravel().tolist(), kash=np.rint(kp).astype(int).ravel().tolist(), nterm=np.rint(n_term).astype(int).tolist(), kfirst=np.rint(k_first).astype(int).tolist(), zmin=int(sunp[:, 2].min()))
LINC = linc()
checks['sun2-kash1'] = dict(pdb='4DXR', note='KASH1 residue 8773 sits above SUN2 residue 522 along the trimer axis', kash_z=round(float(np.mean([p[2] for p in LINC['kfirst']]))), sun_nterm_z=round(float(np.mean([p[2] for p in LINC['nterm']]))))

# ---- nuclear envelope geometry (NPC frame: z = 0 at the pore waist, +z cytoplasm)
NE = dict(rmax=1100, h=14, head=8, zON=124, zIN=-124, wall=430, bend=70, size=[2200, 2200])
ne = Patch('ne', 1450, NE['size'], disc=NE['rmax'])
ne_hole = Point(0, 0).buffer(NE['wall'] + NE['bend'] + 150)
ne_sun = []
for k in range(8):
    a = 2 * math.pi * (k + 0.5) / 8; r = 930 + 80 * (k % 2)
    ne_sun.append(dict(x=int(r * math.cos(a)), y=int(r * math.sin(a)), rot=int(math.degrees(a))))

# ---- write
cleaned = {}
for k, t in TYPES.items():
    cleaned[k] = {kk: vv for kk, vv in t.items() if not kk.startswith('_')}
data = dict(
    _note='Membrane protein models built by scripts/build-membrane-model.py. Types hold Calpha positions (angstrom, integers) of each protein centred on its bilayer (z = 0 at the bilayer centre, positive z = extracellular, cytosolic or intermembrane side); patches list the copies placed in each bilayer.',
    types=cleaned,
    patches=[dict(id=p.id if p is not mi else 'mito', x=p.x, size=p.size, inst=p.inst) for p in (pm, mi)],
    npc=NPC, linc=LINC, ne=dict(NE, x=ne.x, sun=ne_sun),
    checks=checks)
OUT.write_text(json.dumps(data, separators=(',', ':')))
print('written', OUT, OUT.stat().st_size // 1024, 'kB')
for k, v in checks.items(): print(f'  {k:10s}', v)
for p in (pm, mi): print(p.id, len(p.inst), 'proteins', {t: sum(1 for i in p.inst if i["t"] == t) for t in sorted({i["t"] for i in p.inst})})
print('npc', NPC['counts'], 'rmax', NPC['rmax'], 'z', NPC['zmin'], NPC['zmax'])
for k, t in TYPES.items(): print(f'  {k:6s} z {t["zmin"]:5d} {t["zmax"]:5d}  hole area {t["_hole"].area/100:5.0f} nm2')
