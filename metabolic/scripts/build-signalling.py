#!/usr/bin/env python3
"""Pictures of the proteins of the signalling diagrams (adrenergic receptor signalling, insulin receptor signalling).

Each picture is a lit side view of a deposited structure in the style of the electron transport chain: every C-alpha is a sphere of 6 angstrom, the height
map gives the normals, and the contour of the C-alpha density is the click area. Parts of one picture (receptor, G protein subunits, insulin) get their own
colour. Writes metabolic/img/<id>.png and metabolic/data/signalling-shapes.json (same format as shapes.json: outline path in angstrom with y down, extent,
picture, PDB id). Re-uses the drawing functions of build-complexes.py.

Inputs (all downloaded, see SOURCES below):
- OPM files (membrane frame, z = 0 at the bilayer centre, +z toward the extracellular side) for membrane and membrane-associated proteins:
  https://opm-assets.storage.googleapis.com/pdb/<id>.pdb
- mmCIF files from https://files.rcsb.org/download/<ID>.cif.gz for proteins that are not in OPM. These have no membrane frame, so they are turned onto
  their principal axes (long axis left to right, second axis up) and then rotated by `rot` degrees about the vertical.

Needs numpy, Pillow and gemmi. Run: python3 metabolic/scripts/build-signalling.py <folder with the .pdb (OPM) and .cif.gz files>
"""
import importlib.util
import json
import re
import sys
from pathlib import Path
import numpy as np
import gemmi
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('bc', Path(__file__).with_name('build-complexes.py'))
bc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bc)

# Colours: the receptor takes the colour of its pathway (alpha2 purple, beta orange), G proteins keep one colour per subunit across the diagram
GA, GB, GG = (232, 197, 71), (74, 144, 217), (126, 200, 126)      # G alpha, G beta, G gamma
INS = (240, 214, 90)                                                # insulin
GREY = (150, 152, 160)

# id: source file, kind ('opm' or 'free'), parts as (chains, colour, group id) and the rotation about the vertical in degrees
SPECS = {
    'b2ar': dict(src='3sn6.pdb', kind='opm', pdb='3SN6', parts=[('R', (168, 72, 26), 'receptor'), ('A', GA, 'galpha'), ('B', GB, 'gbeta'), ('G', GG, 'ggamma')]),
    'a2ar': dict(src='7ej0.pdb', kind='opm', pdb='7EJ0', parts=[('R', (122, 77, 176), 'receptor'), ('A', GA, 'galpha'), ('B', GB, 'gbeta'), ('G', GG, 'ggamma')]),
    'ac9': dict(src='6r3q.pdb', kind='opm', pdb='6R3Q', flipu=True, parts=[('A', (90, 140, 110), 'ac'), ('B', GA, 'galpha')]),
    'gqplc': dict(src='3ohm.pdb', kind='opm', pdb='3OHM', parts=[('B', (47, 111, 111), 'plc'), ('A', GA, 'galpha')]),
    'grk2': dict(src='1omw.pdb', kind='opm', pdb='1OMW', parts=[('A', (140, 142, 150), 'grk2'), ('B', GB, 'gbeta'), ('G', GG, 'ggamma')]),
    'glut4': dict(src='7wsm.pdb', kind='opm', pdb='7WSM', parts=[('A', (40, 130, 130), 'glut4')]),
    'pka': dict(src='1ATP.cif.gz', kind='free', pdb='1ATP', parts=[('E', (168, 72, 26), 'cat')], rot=0),
    'barr': dict(src='4JQI.cif.gz', kind='free', pdb='4JQI', parts=[('A', (140, 142, 150), 'barr')], rot=0),
    'ir': dict(src='6PXV.cif.gz', kind='ir', pdb='6PXV', parts=[('A', (46, 111, 160), 'ir1'), ('C', (90, 150, 205), 'ir2'), ('DEFG', INS, 'insulin')]),
    'irk': dict(src='1IR3.cif.gz', kind='free', pdb='1IR3', parts=[('A', (46, 111, 160), 'kinase')], rot=0),
    'irs1': dict(src='1IRS.cif.gz', kind='free', pdb='1IRS', parts=[('A', (160, 110, 60), 'irs1')], rot=0),
    'pi3k': dict(src='4OVV.cif.gz', kind='free', pdb='4OVV', parts=[('A', (168, 72, 26), 'p110'), ('B', (232, 148, 74), 'p85')], rot=0),
    # protein synthesis
    'pol2': dict(src='5FLM.cif.gz', kind='free', pdb='5FLM', parts=[('ABCDEFGHIJKL', (92, 58, 140), 'pol2'), ('NT', (59, 79, 156), 'dna'), ('P', (232, 148, 74), 'rna')], rot=0),
    'eif4e': dict(src='1EJ1.cif.gz', kind='free', pdb='1EJ1', parts=[('A', (92, 58, 140), 'eif4e')], rot=0),
    'h48s': dict(src='6ZMW.cif.gz', kind='free', pdb='6ZMW', parts=[('desc:^(18S rRNA|40S|ubiquitin-40S|receptor of activated)', (232, 197, 71), 'ssu'), ('desc:eukaryotic (translation )?initiation factor|eukaryotic initiation', (130, 90, 190), 'eif'), ('desc:^mRNA', (232, 120, 60), 'mrna'), ('desc:met-trna', (190, 50, 50), 'trna')], rot=0),
    'h80s': dict(src='4UG0.cif.gz', kind='free', pdb='4UG0', parts=[('desc:^(28S|5S|5.8S|60S|ubiquitin-60S)', (74, 144, 217), 'lsu'), ('desc:^(18S|40S|ubiquitin-40S|guanine)', (232, 197, 71), 'ssu'), ('desc:trna', (190, 50, 50), 'trna')], rot=0),
    'trna': dict(src='1EHZ.cif.gz', kind='free', pdb='1EHZ', parts=[('A', (190, 50, 50), 'trna')], rot=0),
    'erf1': dict(src='1DT9.cif.gz', kind='free', pdb='1DT9', parts=[('A', (92, 58, 140), 'erf1')], rot=0),
    # apoptosis
    'dd': dict(src='3EZQ.cif.gz', kind='free', pdb='3EZQ', parts=[('ACEGIKMO', (120, 150, 215), 'fas'), ('BDFHJLNP', (59, 79, 156), 'fadd')], rot=0),
    'casp8': dict(src='1QTN.cif.gz', kind='free', pdb='1QTN', parts=[('A', (59, 79, 156), 'p18'), ('B', (120, 150, 215), 'p11')], rot=0),
    'bid': dict(src='2BID.cif.gz', kind='free', pdb='2BID', parts=[('A', (168, 72, 26), 'bid')], rot=0),
    'bclxl': dict(src='1MAZ.cif.gz', kind='free', pdb='1MAZ', parts=[('A', (47, 107, 79), 'bclxl')], rot=0),
    'bax': dict(src='1F16.cif.gz', kind='free', pdb='1F16', parts=[('A', (160, 42, 42), 'bax')], rot=0),
    'bak': dict(src='2IMS.cif.gz', kind='free', pdb='2IMS', parts=[('A', (190, 80, 80), 'bak')], rot=0),
    'cytc': dict(src='1HRC.cif.gz', kind='free', pdb='1HRC', parts=[('A', (160, 42, 42), 'cytc')], rot=0),
    'apop': dict(src='3JBT.cif.gz', kind='free', pdb='3JBT', parts=[('ACEGIKM', (168, 72, 26), 'apaf'), ('BDFHJLN', (160, 42, 42), 'cytc')], rot=0),
    'casp3': dict(src='3GJQ.cif.gz', kind='free', pdb='3GJQ', parts=[('AC', (92, 58, 140), 'p17'), ('BD', (150, 120, 200), 'p12')], rot=0),
    'akt': dict(src='3O96.cif.gz', kind='free', pdb='3O96', parts=[('A:1-120', (120, 190, 150), 'pH'), ('A:121-500', (47, 107, 79), 'akt')], rot=0),
}


def load(sp, folder):
    """C-alpha positions (n, 3), group ids and colours for one picture, with z the vertical."""
    s = gemmi.read_structure(str(Path(folder) / sp['src']))
    s.setup_entities()
    desc = {}   # chain name -> entity description, for parts chosen as 'desc:<regex>'
    if any(c.startswith('desc:') for c, _, _ in sp['parts']):
        d = gemmi.cif.read(str(Path(folder) / sp['src'])).sole_block()
        names = {e[0]: e[1].strip("'\" ") for e in d.find('_entity.', ['id', 'pdbx_description'])}
        sub = {sc: e.name for e in s.entities for sc in e.subchains}
        for ch in s[0]:
            p = ch.get_polymer()
            if len(p):
                eid = next((e.name for e in s.entities if p.subchain_id() in e.subchains), None)
                desc[ch.name] = names.get(eid, '')
    pts, grp, col = [], [], []
    for chains, colour, gid in sp['parts']:
        rx = None
        if chains.startswith('desc:'):
            rx = re.compile(chains[5:], re.I); chains = ','.join(c for c, t in desc.items() if rx.search(t))
        lo, hi = (None, None)
        if ':' in chains:   # 'A:1-120' takes residues 1 to 120 of chain A
            chains, rng = chains.split(':')
            lo, hi = map(int, rng.split('-'))
        for ch in s[0]:
            if (ch.name in chains.split(',') if rx else ch.name in chains) and ch.name != '':
                for r in ch:
                    if r.name in ('DUM',) or r.het_flag == 'H' or (lo is not None and not lo <= r.seqid.num <= hi):
                        continue
                    a = r.find_atom('CA', '*') or r.find_atom("C4'", '*')   # C-alpha, or C4' for nucleic acids
                    if a:
                        pts.append([a.pos.x, a.pos.y, a.pos.z]); grp.append(gid); col.append(colour)
    return np.array(pts), np.array(grp), np.array(col, float)


def turn(p, deg):
    t = np.radians(deg)
    q = p.copy()
    q[:, 0] = p[:, 0] * np.cos(t) - p[:, 1] * np.sin(t)
    q[:, 1] = p[:, 0] * np.sin(t) + p[:, 1] * np.cos(t)
    return q


def orient(sp, p, grp):
    kind = sp['kind']
    if kind == 'opm':
        q = p - np.array([0, 0, 0])
    elif kind == 'ir':
        # the insulin receptor ectodomain: the end of the last domain (C-terminal residues of both protomers) lies on the membrane side, so it is the bottom
        q = p - p.mean(0)
        w, v = np.linalg.eigh(np.cov(q.T))
        # up is the direction from the C-terminal ends to the centre; the C-terminal ends are the last 12 residues of each receptor chain
        ends = []
        i = 0
        for g in ('ir1', 'ir2'):
            idx = np.where(grp == g)[0]
            ends.append(p[idx[-12:]].mean(0))
        e = np.mean(ends, 0)
        up = p.mean(0) - e
        up /= np.linalg.norm(up)
        a = np.cross(up, [1, 0, 0] if abs(up[0]) < 0.9 else [0, 1, 0]); a /= np.linalg.norm(a)
        b = np.cross(up, a)
        r = np.stack([a, b, up])
        q = (p - e) @ r.T
    else:
        q = p - p.mean(0)
        w, v = np.linalg.eigh(np.cov(q.T))   # ascending: v[:, 2] is the long axis
        q = q @ v[:, [2, 0, 1]]              # x long axis, y shortest axis (depth), z second axis (up)
        q = turn(q, 0)
    q = turn(q, sp.get('rot', 0))
    if sp.get('flipz'):
        q[:, 2] *= -1
    return q


def build(name, sp, folder):
    p, grp, col = load(sp, folder)
    q = orient(sp, p, grp)
    if sp['kind'] == 'opm':
        # +z is extracellular: the G protein parts must lie on the cytoplasmic (negative) side
        gz = q[np.isin(grp, ['galpha', 'gbeta', 'ggamma', 'ac', 'plc', 'grk2'])][:, 2].mean() if np.isin(grp, ['galpha', 'gbeta', 'ggamma', 'ac', 'plc', 'grk2']).any() else None
        print(f'{name}: mean z of the cytoplasmic partners {gz:.1f}' if gz is not None else f'{name}: membrane protein')
    # the view looks along the shorter lateral axis (long axis left to right), as for the respiratory complexes
    u, depth, z = bc.side_frame(q)(q)
    if sp.get('flipu'):   # seen from the other side: turn half a turn about the vertical
        u, depth = -u, -depth
        q = q * np.array([-1, -1, 1])
    s = bc.shape(q.ravel().tolist(), (128, 128, 128), None)
    img, (u0, z1) = bc.sprite(u, z, depth, (128, 128, 128), col)
    img.save(ROOT / 'metabolic' / 'img' / f'{name}.png', optimize=True)
    s['img'] = {'src': f'img/{name}.png', 'x': float(u0), 'y': float(-z1), 'w': img.width / bc.PX, 'h': img.height / bc.PX}
    s['pdb'] = sp['pdb']
    s['n'] = int(len(q))
    s['parts'] = {g: int((grp == g).sum()) for g in dict.fromkeys(grp)}
    print(name, sp['pdb'], 'u', s['u'], 'v', s['v'], 'atoms', s['n'], s['parts'])
    return s


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    folder = args[0]
    only = [a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--only=')]
    out_path = ROOT / 'metabolic' / 'data' / 'signalling-shapes.json'
    out = json.loads(out_path.read_text(encoding='utf-8')) if out_path.exists() else {'_note': 'Side-view silhouettes (angstrom, y down) of the C-alpha clouds of the signalling proteins. Built by metabolic/scripts/build-signalling.py.', 'shapes': {}}
    for name, sp in SPECS.items():
        if only and name not in only:
            continue
        out['shapes'][name] = build(name, sp, folder)
    out_path.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
