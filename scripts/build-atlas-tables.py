"""Build data/atlas-tables.json from two Human Protein Atlas exports (.csv).
Run: python3 scripts/build-atlas-tables.py cell_location_data.csv tissue_category_rna.csv
cell_location_data.csv is the subcellular location export: gene counts per location become the organelle table.
tissue_category_rna.csv is a tissue category export: the highest RNA-specificity genes become the expressed-protein table.
Both exports have a title row, a header row and group rows, so rows are picked by the Gene column."""
import csv, json, sys
from collections import Counter
from pathlib import Path

VERSION = '26'
LEVEL = {'high': 3, 'medium': 2, 'low': 1}
# Site organelle model -> Atlas location names counted for it. The Atlas has no rough ER class, so rough ER uses the ER class.
MAP = {'mito': ['Mitochondria'], 'nucleus': ['Nucleoplasm', 'Nuclear membrane', 'Nucleoli', 'Nuclear speckles'], 'er-rough': ['Endoplasmic reticulum'],
       'golgi': ['Golgi apparatus'], 'lyso': ['Lysosomes'], 'perox': ['Peroxisomes'], 'microfilament': ['Actin filaments'],
       'intermediate': ['Intermediate filaments'], 'microtubule': ['Microtubules'], 'centrosome': ['Centrosome', 'Centriolar satellite']}

def table(path):
    rows = list(csv.reader(open(path, newline='', encoding='utf-8')))
    head = next(r for r in rows if 'Gene' in r)
    g = head.index('Gene')
    return head, [dict(zip(head, r)) for r in rows[rows.index(head) + 1:] if len(r) > g and not r[0] and r[g]]

_, loc = table(sys.argv[1])
main, extra = Counter(), Counter()
for r in loc:
    for k in filter(None, r['Main location'].split(';')): main[k] += 1
    for k in filter(None, r['Additional location'].split(';')): extra[k] += 1
locations = {k: {'main': main[k], 'additional': extra[k]} for k in sorted(main, key=lambda k: -main[k])}
for ids in MAP.values():
    for k in ids: assert k in locations, k

_, tis = table(sys.argv[2])
split = lambda v: [x.strip() for x in v.split(',') if x.strip()]
def cells(r):
    found = {}
    for k, v in r.items():
        if v in LEVEL and (k.startswith('Tissue Cell type Annotation (IH) - ') or k.startswith('Tissue Annotation (IH) - ')):
            found[k.split(' - ', 1)[1]] = v
    return [f'{k} ({v})' for k, v in sorted(found.items(), key=lambda kv: -LEVEL[kv[1]])[:3]]
top = sorted(tis, key=lambda r: -int(r['RNA tissue specificity score'] or 0))[:12]
genes = [{'gene': r['Gene'], 'description': r['Gene description'], 'chromosome': r['Chromosome'], 'position': r['Position'], 'rna': r['RNA tissue specificity'],
          'score': int(r['RNA tissue specificity score'] or 0), 'proteinClass': split(r['Protein class']), 'function': split(r['Molecular function']), 'cells': cells(r)} for r in top]

doc = {'_schema': 'Human Protein Atlas tables. organelle.locations counts genes by Atlas location (main and additional) over `genes` genes; organelle.map lists which locations each model in organelles.json shows. tissue.genes are the 12 highest RNA-specificity genes of a tissue category export, shown on the tissue model `tissue.model`; cells are the highest immunohistochemistry levels. Rebuild with scripts/build-atlas-tables.py.',
       'version': VERSION, 'cite': 'hpa-subcellular', 'citeTissue': 'hpa-tissue',
       'organelle': {'genes': len(loc), 'map': MAP, 'locations': locations},
       'tissue': {'model': 'simple-columnar', 'category': 'intestine', 'total': len(tis), 'genes': genes}}
out = Path(__file__).parent.parent / 'data/atlas-tables.json'
out.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print(f'{len(loc)} location genes, {len(locations)} locations, {len(tis)} tissue genes, {len(genes)} shown')
