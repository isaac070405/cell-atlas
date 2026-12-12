#!/usr/bin/env python3
"""Pictures of the respiratory complexes for the Respiratory chain diagram.

Reads the C-alpha positions in data/membrane-model.json (PDB 5XTD, 1ZOY, 1BE3, 1OCC and 6ZPO, already placed in the membrane frame
of OPM: z = 0 at the bilayer centre, positive z toward the intermembrane space) and writes, for each complex of the diagram:

- metabolic/img/<node>.png, a lit side view of the structure (RGBA, 2 pixels per angstrom). Every C-alpha is a sphere of 6 angstrom; the
  height map of the spheres gives the normals, lit from the upper left and darkened with depth, in the colour of the node in diagrams.json.
- one entry in metabolic/data/shapes.json: the outline path (angstrom, origin at the bilayer centre, y down, fill rule evenodd) used as the
  click and selection area, the extent of the picture and the PDB id.

The side view looks along the shorter lateral axis, so the long lateral axis runs left to right and the L of complex I shows.
The outline is the contour of the C-alpha density projected on that plane (1 angstrom raster, Gaussian of sigma 4.5 angstrom, threshold
0.45 of one atom's peak), simplified and rounded by two Chaikin passes.

Needs numpy and Pillow. Run: python3 metabolic/scripts/build-complexes.py [path/to/opm] [--human-atps=folder/with/8h9s.cif.gz,8h9u.cif.gz,8h9v.cif.gz]
With --human-atps the ATP synthase picture is built from the C-alpha atoms of the human enzyme (PDB 8H9S, Lai et al. 2023) instead of 6ZPO: the bilayer
centre is the middle of the c-ring, +z points from the F1 head to the c-ring (toward the intermembrane space) and the peripheral stalk lies on the right.
With the folder of OPM files (https://opm-assets.storage.googleapis.com/pdb/5xtd.pdb) it also writes metabolic/img/cI-sub.png, complex I tinted by subunit group (core subunits only), and the group centres in shapes.json.
"""
import gzip
import json
import re
import sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
TYPES = {'cI': 'ci', 'cII': 'cii', 'cIII': 'ciii', 'cIV': 'civ', 'cV': 'atps'}
PX, BALL, LIGHT = 2, 6.0, np.array([-0.45, -0.55, 0.70])   # pixels per angstrom, sphere radius (angstrom), unit-ish light toward the viewer
SIGMA, LEVEL, MIN_LOOP = 4.5, 0.45, 60   # angstrom, fraction of one atom's peak; loops smaller than MIN_LOOP square angstrom are dropped
EPS = 0.7                                 # simplification tolerance, angstrom


def blur(a, sigma):
    k = int(np.ceil(3 * sigma))
    g = np.exp(-0.5 * (np.arange(-k, k + 1) / sigma) ** 2)
    g /= g.sum()
    for ax in (0, 1):
        a = np.apply_along_axis(lambda v: np.convolve(v, g, mode='same'), ax, a)
    return a


def chaikin(loop, n=2):
    pts = [(float(i), float(j)) for i, j in loop]
    for _ in range(n):
        out = []
        for k in range(len(pts)):
            (x0, y0), (x1, y1) = pts[k], pts[(k + 1) % len(pts)]
            out += [(0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1), (0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1)]
        pts = out
    return pts


def loops_of(mask):
    """Boundary edges between filled and empty cells, chained into closed loops of grid vertices."""
    H, W = mask.shape
    p = np.pad(mask, 1)
    nxt = {}
    for j in range(H):
        for i in range(W):
            if not mask[j, i]:
                continue
            if not p[j, i + 1]: nxt.setdefault((i, j), []).append((i + 1, j))              # top
            if not p[j + 1, i + 2]: nxt.setdefault((i + 1, j), []).append((i + 1, j + 1))  # right
            if not p[j + 2, i + 1]: nxt.setdefault((i + 1, j + 1), []).append((i, j + 1))  # bottom
            if not p[j + 1, i]: nxt.setdefault((i, j + 1), []).append((i, j))              # left
    loops = []
    while nxt:
        start = next(iter(nxt))
        loop, cur = [start], start
        while True:
            outs = nxt[cur]
            nx = outs.pop()
            if not outs:
                del nxt[cur]
            if nx == start:
                break
            loop.append(nx)
            cur = nx
        loops.append(loop)
    return loops


def dp(pts, eps):
    if len(pts) < 3:
        return pts
    a, b = np.array(pts[0], float), np.array(pts[-1], float)
    ab = b - a
    n = np.hypot(*ab)
    d = [(abs(ab[0] * (q[1] - a[1]) - ab[1] * (q[0] - a[0])) / n if n else float(np.hypot(q[0] - a[0], q[1] - a[1]))) for q in pts[1:-1]]
    k = int(np.argmax(d)) + 1
    if d[k - 1] > eps:
        return dp(pts[:k + 1], eps)[:-1] + dp(pts[k:], eps)
    return [pts[0], pts[-1]]


def simplify_closed(loop, eps):
    a = np.array(loop, float)
    far = int(np.argmax(np.hypot(*(a - a[0]).T)))
    return dp(loop[:far + 1], eps)[:-1] + dp(loop[far:] + [loop[0]], eps)[:-1]


def area(loop):
    a = np.array(loop, float)
    return 0.5 * abs(np.dot(a[:, 0], np.roll(a[:, 1], -1)) - np.dot(a[:, 1], np.roll(a[:, 0], -1)))


def sprite(u, z, depth, color, owner_colors=None, frame=None):
    """Lit height-map picture. u right, z up (angstrom), depth toward the viewer. Returns (image, (umin, zmax)) at PX pixels per angstrom."""
    pad = 8
    fu, fz = frame if frame is not None else (u, z)   # the picture frame can come from the whole protein while only some atoms are drawn
    u0, z1 = np.floor(fu.min()) - pad, np.ceil(fz.max()) + pad
    W, H = int((np.ceil(fu.max()) + pad - u0) * PX), int((z1 - (np.floor(fz.min()) - pad)) * PX)
    h = np.full((H, W), -1e9)
    own = np.zeros((H, W), int)
    R = int(np.ceil(BALL * PX))
    yy, xx = np.mgrid[-R:R + 1, -R:R + 1]
    r2 = (xx ** 2 + yy ** 2) / PX ** 2
    cap = np.where(r2 <= BALL ** 2, np.sqrt(np.maximum(BALL ** 2 - r2, 0)), -1e9)
    for k, (ui, zi, di) in enumerate(zip(u, z, depth)):
        cx, cy = int(round((ui - u0) * PX)), int(round((z1 - zi) * PX))
        y0, y1, x0, x1 = max(cy - R, 0), min(cy + R + 1, H), max(cx - R, 0), min(cx + R + 1, W)
        patch = cap[y0 - cy + R:y1 - cy + R, x0 - cx + R:x1 - cx + R] + di
        win = h[y0:y1, x0:x1]
        better = patch > win
        own[y0:y1, x0:x1][better] = k
        win[better] = patch[better]
    mask = h > -1e8
    lo, hi = h[mask].min(), h[mask].max()
    hh = np.where(mask, h, lo)
    gy, gx = np.gradient(hh * PX)                        # height per pixel step, in pixels
    n = np.stack([-gx, -gy, np.ones_like(gx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    L = LIGHT / np.linalg.norm(LIGHT)
    lam = np.clip(n @ L, 0, 1)
    fog = (hh - lo) / max(hi - lo, 1)                    # 0 far, 1 near
    shade = (0.34 + 0.72 * lam) * (0.72 + 0.28 * fog)
    base = np.array(owner_colors, float)[own] if owner_colors is not None else np.array(color, float)[None, None, :]
    rgb = np.clip(base * shade[..., None], 0, 255)
    # soft edge: blur the mask a little so the outline is not stair-stepped
    a = blur(mask.astype(float), 0.9)
    rgba = np.dstack([rgb, np.clip(a * 255 * 1.15, 0, 255)]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA'), (u0, z1)


def side_frame(xyz, swap=False):
    """Side view of a protein: returns project(points) -> (u, depth, z). u runs along the long lateral axis (left to right), depth along the short one (toward the viewer)."""
    xyz = np.asarray(xyz, float).reshape(-1, 3)
    mean = xyz[:, :2].mean(0)
    w, v = np.linalg.eigh(np.cov((xyz[:, :2] - mean).T))

    def project(p):
        p = np.asarray(p, float).reshape(-1, 3)
        xy = p[:, :2] - mean
        a, b = xy @ v[:, 1], xy @ v[:, 0]
        return (b, -a, p[:, 2]) if swap else (a, b, p[:, 2])   # swap: look along the long lateral axis instead
    return project


def groups_meta(groups):
    return {k: (v[0], v[1]) for k, v in groups.items()}


def shape(pts, color=(128, 128, 128), name=None, subunits=None, swap=False):
    xyz = np.array(pts, float).reshape(-1, 3)
    u, depth, z = side_frame(xyz, swap)(xyz)
    pad = 12
    u0, z0 = np.floor(u.min()) - pad, np.floor(z.min()) - pad
    W, H = int(np.ceil(u.max() - u0)) + pad, int(np.ceil(z.max() - z0)) + pad
    c = np.zeros((H, W))
    np.add.at(c, (np.round(z - z0).astype(int), np.round(u - u0).astype(int)), 1.0)
    m = blur(c, SIGMA) > LEVEL / (2 * np.pi * SIGMA ** 2)
    d = []
    for loop in loops_of(m):
        s = simplify_closed(loop, EPS)
        if area(s) < MIN_LOOP:
            continue
        s = chaikin(s)
        # grid (i, j) -> angstrom (u = i + u0, y = -(j + z0)); the cell centre convention shifts by half a cell
        d.append('M' + 'L'.join(f'{i + u0 - 0.5:.1f} {-(j + z0 - 0.5):.1f}'.replace('.0 ', ' ').replace('.0', '') for i, j in s) + 'Z')
    ys = [(-(z.max())), (-(z.min()))]
    out = {'d': ''.join(d), 'u': [round(float(u.min())), round(float(u.max()))], 'v': [round(float(ys[0])), round(float(ys[1]))]}
    if name:
        img, (iu0, iz1) = sprite(u, z, depth, color)
        img.save(ROOT / 'metabolic' / 'img' / f'{name}.png', optimize=True)
        out['img'] = {'src': f'img/{name}.png', 'x': float(iu0), 'y': float(-iz1), 'w': img.width / PX, 'h': img.height / PX}
        if subunits:
            chains, groups = subunits[:2]
            only = np.array(subunits[2]) if len(subunits) > 2 else np.ones(len(chains), bool)   # which atoms place the labels, for a complex with two copies of each subunit
            core = np.array([c != 'acc' for c in chains])   # the accessory subunits flank the core and hide it from the side, so only the core is drawn
            cols = np.array([groups[g][0] for g in chains])[core]
            simg, _ = sprite(u[core], z[core], depth[core], color, cols, frame=(u, z))
            simg.save(ROOT / 'metabolic' / 'img' / f'{name}-sub.png', optimize=True)
            parts = []
            for gid, (_, label) in groups_meta(groups).items():
                m = np.array([c == gid for c in chains]) & only
                if m.any() and gid != 'acc':
                    parts.append({'id': gid, 'color': '#%02X%02X%02X' % tuple(groups[gid][0]), 'u': round(float(np.median(u[m])), 1), 'v': round(float(-np.median(z[m])), 1)})
            out['sub'] = {'src': f'img/{name}-sub.png', 'parts': parts}
            arm = np.array([g.startswith('nd') or g == 'ech' for g in chains])
            if arm.any():
                out['sub']['arm'] = [round(float(u[arm].min()), 1), round(float(u[arm].max()), 1)]   # length of the membrane arm along u, C-alpha atoms of ND1 to ND5
    return out


# Complex I subunit groups by chain id of PDB 5XTD (chain names of the RCSB entry, same in the OPM file): colours follow the membrane arm figure of the
# antiporter-like subunits (ND5 pink, ND4 blue, ND2 yellow, ND1 orange, the E-channel subunits ND3, ND4L and ND6 green); the hydrophilic arm is split into
# the N module (NDUFV1, NDUFV2, NDUFS1, NDUFV3, in purples) and the Q module (NDUFS2, NDUFS3, NDUFS7, NDUFS8, in browns), one colour per subunit so a centre lies in its own; every other subunit is grey
CI_GROUPS = {
    'nd5': ((217, 95, 168), 'ND5'), 'nd4': ((74, 144, 217), 'ND4'), 'nd2': ((232, 197, 71), 'ND2'), 'nd1': ((232, 148, 74), 'ND1'),
    'ech': ((126, 200, 126), 'ND3 ND4L ND6'), 'acc': ((150, 150, 158), 'accessory'),
    # N module, purples (chain A holds FMN and N3, O holds N1a, M holds N1b, N4 and N5, K has no centre)
    'v1': ((140, 100, 200), 'NDUFV1'), 'v2': ((196, 140, 226), 'NDUFV2'), 's1': ((104, 78, 170), 'NDUFS1'), 'v3': ((180, 168, 232), 'NDUFV3'),
    # Q module, browns (chain B holds N6a and N6b, C holds N2, Q and P have no centre)
    's2': ((190, 150, 96), 'NDUFS2'), 's3': ((226, 196, 140), 'NDUFS3'), 's7': ((160, 112, 58), 'NDUFS7'), 's8': ((214, 170, 110), 'NDUFS8'),
}
CI_CHAIN = {'A': 'v1', 'O': 'v2', 'M': 's1', 'K': 'v3', 'Q': 's2', 'P': 's3', 'C': 's7', 'B': 's8', 'l': 'nd5', 'r': 'nd4', 'i': 'nd2', 's': 'nd1', 'j': 'ech', 'k': 'ech', 'm': 'ech'}


# Complex III (bovine bc1, PDB 1BE3, a dimer: chains A to K and L to V in the OPM file): core 1 and core 2 (the matrix side), cytochrome b, cytochrome c1 and the
# Rieske iron-sulfur protein of both monomers; the small subunits are left out of the subunit picture like the accessory subunits of complex I
CIII_GROUPS = {
    'cytb': ((74, 144, 217), 'cytochrome b'), 'c1': ((205, 80, 80), 'cytochrome c1'), 'isp': ((232, 148, 74), 'Rieske protein'),
    'core1': ((126, 200, 126), 'core 1'), 'core2': ((232, 197, 71), 'core 2'), 'acc': ((150, 150, 158), 'small subunits'),
}
CIII_CHAIN = {'A': 'core1', 'L': 'core1', 'B': 'core2', 'M': 'core2', 'C': 'cytb', 'N': 'cytb', 'D': 'c1', 'O': 'c1', 'E': 'isp', 'P': 'isp'}


def ciii_chains(opm):
    return [CIII_CHAIN.get(l[21], 'acc') for l in (Path(opm) / '1be3.pdb').read_text().splitlines() if l.startswith('ATOM') and l[12:16].strip() == 'CA']


# Complex IV (bovine cytochrome c oxidase, PDB 1OCC; the model keeps chains A to M, one monomer): the three subunits encoded by mitochondrial DNA, COX1 with
# heme a, heme a3 and CuB, COX2 with CuA and COX3; the ten nuclear-encoded subunits are left out of the subunit picture
CIV_GROUPS = {'cox1': ((74, 144, 217), 'COX1'), 'cox2': ((126, 200, 126), 'COX2'), 'cox3': ((232, 197, 71), 'COX3'), 'acc': ((150, 150, 158), 'nuclear-encoded subunits')}
CIV_CHAIN = {'A': 'cox1', 'B': 'cox2', 'C': 'cox3'}


def civ_chains(opm):
    return [CIV_CHAIN.get(l[21], 'acc') for l in (Path(opm) / '1occ.pdb').read_text().splitlines() if l.startswith('ATOM') and l[12:16].strip() == 'CA' and l[21] in 'ABCDEFGHIJKLM']


# Complex II (porcine succinate dehydrogenase, PDB 1ZOY, one monomer): SDHA (flavoprotein, FAD and the succinate site), SDHB (the three iron-sulfur centres),
# SDHC and SDHD (the membrane anchor with heme b and the quinone site)
CII_GROUPS = {'sdha': ((232, 197, 71), 'SDHA'), 'sdhb': ((232, 148, 74), 'SDHB'), 'sdhc': ((74, 144, 217), 'SDHC'), 'sdhd': ((126, 200, 126), 'SDHD')}
CII_CHAIN = {'A': 'sdha', 'B': 'sdhb', 'C': 'sdhc', 'D': 'sdhd'}


def cii_chains(opm):
    return [CII_CHAIN[l[21]] for l in (Path(opm) / '1zoy.pdb').read_text().splitlines() if l.startswith('ATOM') and l[12:16].strip() == 'CA']


def ci_chains(opm):
    out = []
    for l in (Path(opm) / '5xtd.pdb').read_text().splitlines():
        if l.startswith('ATOM') and l[12:16].strip() == 'CA':
            out.append(CI_CHAIN.get(l[21], 'acc'))
    return out


# Human ATP synthase (PDB 8H9S) subunit groups by entity name, with the colours of the chloroplast enzyme in build-thylakoid.py
ATPS_GROUPS = {
    'f1': ((232, 197, 71), 'F1 head'), 'rotor': ((232, 148, 74), 'central stalk'), 'stator': ((74, 144, 217), 'peripheral stalk'), 'a': ((217, 95, 168), 'subunit a'),
    'cring': ((126, 200, 126), 'c-ring'), 'acc': ((150, 150, 158), 'accessory'),
}


def atps_group(desc):
    d = desc.lower()
    if 'subunit alpha' in d or 'subunit beta' in d:
        return 'f1'
    if 'subunit gamma' in d or 'subunit delta' in d or 'subunit epsilon' in d:
        return 'rotor'
    if 'subunit c1' in d:
        return 'cring'
    if d.strip() == 'atp synthase subunit a':
        return 'a'
    if 'subunit b1' in d or 'coupling factor 6' in d or 'subunit d,' in d or 'subunit o,' in d:
        return 'stator'
    return 'acc'   # IF1, e, f, g, A6L, 6.8PL


def human_atps(path):
    """The human ATP synthase (mmCIF) in the membrane frame: C-alpha points, the group of each atom and the view from the matrix.

    The view gives angles in degrees, measured around the c-ring axis from subunit a and increasing clockwise when seen from the matrix: gamma is the direction of
    the part of the central stalk inside the F1 head (C-alpha atoms deeper than 45 angstrom below the bilayer centre), sites are the three beta subunits with
    whether an ADP is bound to them (the beta subunit with no nucleotide is the open one).
    """
    lines = gzip.open(path, 'rt').read().splitlines()
    ent = {}
    for l in lines:
        m = re.match(r"^(\d+)\s+polymer\s+\w+\s+(?:'([^']*)'|\"([^\"]*)\"|(\S+))", l)
        if m:
            ent[m.group(1)] = m.group(2) or m.group(3) or m.group(4)
    cols = [l.split('.')[1].strip() for l in lines if l.startswith('_atom_site.')]
    ix = {c: i for i, c in enumerate(cols)}
    pts, grp, chain, name, adp = [], [], [], [], []
    for l in lines:
        if not l.startswith(('ATOM', 'HETATM')):
            continue
        f = l.split()
        xyz = [float(f[ix['Cartn_x']]), float(f[ix['Cartn_y']]), float(f[ix['Cartn_z']])]
        if l.startswith('ATOM') and f[ix['label_atom_id']] == 'CA':
            pts.append(xyz)
            d = ent[f[ix['label_entity_id']]]
            grp.append(atps_group(d))
            chain.append(f[ix['label_asym_id']])
            name.append(d)
        elif f[ix['label_comp_id']] == 'ADP' and f[ix['label_atom_id']] == 'PA':
            adp.append(xyz)
    p, g, ch, nm, adp = np.array(pts), np.array(grp), np.array(chain), np.array(name), np.array(adp)
    c = p[g == 'cring'].mean(0)
    up = c - p[g == 'f1'].mean(0)
    up /= np.linalg.norm(up)
    e1 = np.cross(up, [1, 0, 0] if abs(up[0]) < 0.9 else [0, 1, 0])
    e1 /= np.linalg.norm(e1)
    e2 = np.cross(up, e1)
    ref = None
    def angle(v):
        w = v - c
        return float(np.degrees(np.arctan2(w @ e2, w @ e1)))
    ref = angle(p[g == 'a'].mean(0))
    rel = lambda v: round((angle(v) - ref + 180) % 360 - 180)
    z = (p - c) @ up
    gam = (nm == 'ATP synthase subunit gamma, mitochondrial') & (z < -45)
    betas = sorted(set(ch[nm == 'ATP synthase subunit beta, mitochondrial']))
    cent = {b: p[ch == b].mean(0) for b in betas}
    bound = {b: False for b in betas}
    for a in adp:
        bound[min(betas, key=lambda b: np.linalg.norm(a - cent[b]))] = True
    view = {'gamma': rel(p[gam].mean(0)), 'sites': sorted(({'at': rel(cent[b]), 'adp': bound[b]} for b in betas), key=lambda t: t['at'])}
    q = (p - c) @ np.stack([e1, e2, up]).T
    q[:, 2] -= (q[g == 'cring', 2].min() + q[g == 'cring', 2].max()) / 2
    sv = q[g == 'stator'][:, :2].mean(0)
    th = -np.arctan2(sv[1], sv[0])
    q[:, :2] = q[:, :2] @ np.array([[np.cos(th), -np.sin(th)], [np.sin(th), np.cos(th)]]).T
    u = side_frame(q)(q)[0]
    if u[g == 'stator'].mean() < u[g == 'f1'].mean():   # the principal axis has no sign: turn the enzyme half a turn so that the stalk is on the right
        q[:, :2] *= -1
    return q, g, view

def main():
    model = json.loads((ROOT / 'data' / 'membrane-model.json').read_text(encoding='utf-8'))
    (ROOT / 'metabolic' / 'img').mkdir(exist_ok=True)
    dg = json.loads((ROOT / 'metabolic' / 'data' / 'diagrams.json').read_text(encoding='utf-8'))['diagrams'][0]
    hexes = {n['id']: n['color'] for n in dg['nodes'] if 'color' in n}
    out = {'_note': 'Side-view silhouettes (angstrom, origin at the bilayer centre, y down) of the C-alpha clouds in data/membrane-model.json. Built by metabolic/scripts/build-complexes.py.', 'shapes': {}}
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    opm = args[0] if args else None
    atps = next((a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--human-atps=')), None)   # folder with 8h9s, 8h9u and 8h9v .cif.gz
    prev = json.loads((ROOT / 'metabolic' / 'data' / 'shapes.json').read_text(encoding='utf-8'))['shapes'] if (ROOT / 'metabolic' / 'data' / 'shapes.json').exists() else {}
    for node, t in TYPES.items():
        T = model['types'][t]
        pts = [x for g in T['groups'] for x in g['pts']]
        col = tuple(int(hexes[node][i:i + 2], 16) for i in (1, 3, 5))
        subs = None
        if node == 'cI' and opm:
            chains = ci_chains(opm)
            assert len(chains) * 3 == len(pts), (len(chains), len(pts))
            subs = (chains, CI_GROUPS)
        if node == 'cIII' and opm:
            chains = ciii_chains(opm)
            assert len(chains) * 3 == len(pts), (len(chains), len(pts))
            subs = (chains, CIII_GROUPS)
        if node == 'cII' and opm:
            chains = cii_chains(opm)
            assert len(chains) * 3 == len(pts), (len(chains), len(pts))
            subs = (chains, CII_GROUPS)
        if node == 'cIV' and opm:
            chains = civ_chains(opm)
            assert len(chains) * 3 == len(pts), (len(chains), len(pts))
            subs = (chains, CIV_GROUPS)
        pdb = T['pdb']
        if node == 'cV' and atps:
            q, g, view = human_atps(Path(atps) / '8h9s.cif.gz')
            pts, subs, pdb = q.ravel().tolist(), (list(g), ATPS_GROUPS), '8H9S'
        s = shape(pts, col, node, subs)
        if node == 'cV' and atps:
            s['fview'] = view
            out['shapes'][node] = s
            for st, code in (('3a', '8h9u'), ('3b', '8h9v')):   # the same enzyme in two later rotational states (Lai et al. 2023)
                q, g, view = human_atps(Path(atps) / f'{code}.cif.gz')
                x = shape(q.ravel().tolist(), col, f'cV{st}', (list(g), ATPS_GROUPS))
                x['fview'], x['pdb'] = view, code.upper()
                out['shapes'][f'cV{st}'] = x
                print(f'cV{st}', code.upper(), 'u', x['u'], 'v', x['v'], view)
        if 'sub' not in s and 'sub' in prev.get(node, {}) and node != 'cV':
            s['sub'] = prev[node]['sub']   # without the OPM folder the complex I subunit picture and its labels are kept
        s['pdb'] = pdb
        out['shapes'][node] = s
        print(node, s['pdb'], 'u', s['u'], 'v', s['v'], 'path chars', len(s['d']))
    (ROOT / 'metabolic' / 'data' / 'shapes.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
