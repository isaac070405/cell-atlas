#!/usr/bin/env python3
"""Build data/realcell/jurkat.{json,bin}: a cutaway of one Jurkat T cell from OpenOrganelle jrc_jurkat-1
(FIB-SEM organelle segmentations, Heinrich et al. 2021, CC BY 4.0).

Usage: python3 scripts/build-real-cell.py        (needs numpy, scipy, scikit-image, fast-simplification; downloads about 1 GB or less)

Steps: (1) 64 nm volumes, seeded watershed to cut one cell out of its neighbours; (2) 32 nm organelle masks inside that cell;
(3) ribosome centroids from the 16 nm mask; (4) cut through the Golgi, marching cubes, simplify, quantise.
The cell boundary (watershed) and the cut plane are choices made here; the organelle outlines come from the segmentation.
"""
import gzip, itertools, json, struct, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
import fast_simplification as fs
from scipy import ndimage as ndi
from skimage.measure import marching_cubes
from skimage.segmentation import watershed

DS = 'jrc_jurkat-1'
B = 'https://janelia-cosem-datasets.s3.amazonaws.com'
OUT = Path(__file__).resolve().parent.parent / 'data' / 'realcell'


def get(url):
    for _ in range(4):
        try:
            return urllib.request.urlopen(url, timeout=120).read()
        except urllib.error.HTTPError as e:
            if e.code == 404:          # n5 leaves out empty blocks
                return None
        except OSError:
            pass
    raise RuntimeError(url)


def volume(name, s, lo=None, hi=None, each=None):
    """Read an n5 label volume (z, y, x), optionally only the box lo..hi. With each(block, origin), stream blocks instead."""
    base = f'{B}/{DS}/{DS}.n5/labels/{name}/s{s}'
    a = json.loads(get(base + '/attributes.json'))
    dim, bs = a['dimensions'], a['blockSize']          # x, y, z
    dt = np.dtype('>' + {'uint8': 'u1', 'uint16': 'u2', 'uint32': 'u4', 'uint64': 'u8'}[a['dataType']])
    lo = lo or [0, 0, 0]
    hi = [min(h, d) for h, d in zip(hi or dim[::-1], dim[::-1])]
    shape = [h - l for h, l in zip(hi, lo)]
    out = None if each else np.zeros(shape, dt.newbyteorder('='))

    def one(ix):
        raw = get(f'{base}/{ix[0]}/{ix[1]}/{ix[2]}')
        if raw is None:
            return
        mode, nd = struct.unpack('>HH', raw[:4])
        shp = struct.unpack('>%dI' % nd, raw[4:4 + 4 * nd])
        d = np.frombuffer(gzip.decompress(raw[4 + 4 * nd + (4 if mode == 1 else 0):]), dt).reshape(shp[::-1])
        o = [ix[2] * bs[2], ix[1] * bs[1], ix[0] * bs[0]]
        src = tuple(slice(max(lo[i], o[i]) - o[i], max(0, min(hi[i], o[i] + d.shape[i]) - o[i])) for i in range(3))
        at = [max(lo[i], o[i]) - lo[i] for i in range(3)]
        if each:
            each(d[src], at)
        else:
            out[tuple(slice(p, p + n) for p, n in zip(at, d[src].shape))] = d[src]

    ranges = [range(lo[2 - i] // bs[i], (hi[2 - i] - 1) // bs[i] + 1) for i in range(3)]
    with ThreadPoolExecutor(8) as pool:
        list(pool.map(one, itertools.product(*ranges)))
    return out


# 1. one cell, at 64 nm
pm = volume('pm_seg', 4) > 0
ecs = volume('ecs_seg', 4) > 0
nuclei = volume('nucleus_seg', 4)
# the nucleus of a cell that lies wholly inside the imaged block
nid = np.bincount(nuclei[240:290, :, 460:510].ravel())[1:].argmax() + 1
nucleus4 = nuclei == nid
barrier = ndi.gaussian_filter(pm.astype(np.float32), 1) * 1000 + ndi.distance_transform_edt(nuclei == 0).astype(np.float32)
cell4 = watershed(barrier, markers=nuclei.astype(np.int32), mask=(~ecs) | (nuclei > 0)) == nid
cell4 = ndi.binary_opening(cell4, iterations=6) | nucleus4
lab, _ = ndi.label(cell4)
cell4 = lab == np.bincount(lab[nucleus4])[1:].argmax() + 1
cell4 = ndi.binary_fill_holes(ndi.binary_closing(cell4, iterations=2))
box = ndi.find_objects(cell4.astype(int))[0]
lo4, hi4 = [s.start for s in box], [s.stop for s in box]
del pm, ecs, nuclei

# 2. organelle masks of that cell, at 32 nm
lo3, hi3 = [v * 2 for v in lo4], [v * 2 for v in hi4]
cache = {}
def L(name):
    if name not in cache:
        cache[name] = volume(name, 3, lo3, hi3) > 0
    return cache[name]
c = cell4[box]

# 3. ribosome centroids, from the 16 nm mask (coordinates relative to the box)
found, ids = [], []
def block(d, at):
    i = np.flatnonzero(d)
    if len(i):
        u, inv, n = np.unique(d.ravel()[i], return_inverse=True, return_counts=True)
        xyz = np.stack(np.unravel_index(i, d.shape), 1) + at
        found.append(np.stack([np.bincount(inv, xyz[:, k]) / n for k in range(3)], 1))
        ids.append(u)
volume('ribo_seg', 2, [v * 4 for v in lo4], [v * 4 for v in hi4], block)
_, first = np.unique(np.concatenate(ids), return_index=True)
ribosomes = np.concatenate(found)[first]

# 4. cut, mesh, write
cell=ndi.gaussian_filter(np.repeat(np.repeat(np.repeat(c,2,0),2,1),2,2).astype(np.float32),2)>0.5
shape=L('er_seg').shape; cell=cell[:shape[0],:shape[1],:shape[2]]
vox=np.array([27.52,32,32])/1000  # µm, z y x
g=L('golgi_seg')&cell; cy=int(np.median(np.nonzero(g)[1]))
ny=np.nonzero(L('nucleus_seg')&cell)[1]
cut=int((cy+np.median(ny))/2)
keep_low=np.median(np.nonzero(g)[1])<=cut
if not keep_low: cut=shape[1]-1-cut
F=(lambda a:a) if keep_low else (lambda a:a[:,::-1,:])
cell=F(cell)
g=F(L('golgi_seg'))&cell
cut=max(cut,int(np.percentile(np.nonzero(g)[1],60)))
print('cut',cut,shape,keep_low)
def clip(a,extra=0):
    a=a.copy(); a[:,cut+extra:,:]=False; return a
def org(n,extra=0): return clip(F(L(n))&cell,extra)
er=ndi.binary_erosion(cell,iterations=7)
parts={ # name: (mask, sigma, triangle budget)
 'pm':(clip(cell&~er),1.0,90000),
 'nucleus':(clip(F(L('nucleus_seg'))&cell),1.2,60000),
 'ne':(org('ne_seg',2),0.7,70000),
 'chrom':(org('chrom_seg',2),0.8,90000),
 'nucleolus':(org('nucleolus_seg',6),0.8,15000),
 'np':(org('np_seg',3),0.6,15000),
 'er':(org('er_seg',10),0.7,220000),
 'golgi':(org('golgi_seg',20),0.7,70000),
 'mito':(clip(F(L('mito_seg'))&cell,-1),0.9,70000),
 'mitomem':(org('mito-mem_seg',1),0.6,90000),
 'endo':(org('endo_seg',10),0.7,50000),
 'ld':(org('ld_seg',10),0.8,30000),
 'lyso':(org('lyso_seg',20),0.6,4000),
 'vesicle':(org('vesicle_seg',20),0.6,8000),
 'mt':(org('mt-out_seg',20),0.5,3000),
 'cent':(org('cent_seg',30),0.5,3000),
}
centre=np.array(shape)*vox/2; centre[1]=cut*vox[1]/2
# display: X = data z, Y = data x, Z = data y (towards viewer, cut face)
def disp(v): return (v-centre)[:,[0,2,1]]
meta={'parts':{}}; blob=bytearray()
half=12.0
def q(p): return np.clip((p/half*32767).round(),-32767,32767).astype('<i2')
def add(b):
    while len(blob)%4: blob.append(0)
    o=len(blob); blob.extend(b); return o
for n,(m,s,budget) in parts.items():
    if not m.any(): continue
    f=ndi.gaussian_filter(np.pad(m,3).astype(np.float32),s)
    if f.max()<=0.45: print(n,'empty after smoothing'); continue
    v,t,_,_=marching_cubes(f,0.45)
    v=(v-3+0.5)*vox
    if len(t)>budget: v,t=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_reduction=1-budget/len(t))
    p=disp(v); t=t[:,::-1] if False else t
    meta['parts'][n]={'v':[add(q(p).tobytes()),len(p)],'i':[add(t.astype('<u4').tobytes()),len(t)*3],'voxels':int(m.sum()),'volume_um3':round(float(m.sum()*vox.prod()),2)}
    print(n,len(t),m.sum())
# ribosomes: s2 coords are 2x s3
P=ribosomes/2
if not keep_low: P[:,1]=shape[1]-1-P[:,1]
I=np.clip(P.round().astype(int),0,np.array(shape)-1)
inside=ndi.binary_erosion(cell,iterations=4)[tuple(I.T)]&~F(L('nucleus_seg'))[tuple(I.T)]
total=int(inside.sum())
vis=P[inside&(P[:,1]<cut+4)&(P[:,1]>cut-14)]
rng=np.random.default_rng(1); vis=vis[rng.choice(len(vis),min(9000,len(vis)),replace=False)]
meta['ribo']={'v':[add(q(disp((vis+0.5)*vox)).tobytes()),len(vis)],'detected_in_cell':total}
cm=ndi.binary_erosion(cell,iterations=1)
meta.update(half=half,cell={'volume_um3':round(float(cell.sum()*vox.prod()),1),'extent_um':[round(float((np.ptp(a)+1)*vx),1) for a,vx in zip(np.nonzero(cell),vox)],
 'nucleus_um3':round(float((F(L('nucleus_seg'))&cell).sum()*vox.prod()),1)})
OUT.mkdir(parents=True, exist_ok=True)
(OUT / 'jurkat.bin').write_bytes(blob)
meta['dataset'] = DS
(OUT / 'jurkat.json').write_text(json.dumps(meta, separators=(',', ':')) + '\n')
print(meta['cell'],total,len(vis),len(blob)/1e6)
