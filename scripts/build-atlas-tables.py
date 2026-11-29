"""Build data/atlas-tables.json from two Human Protein Atlas exports (.csv).
Run: python3 scripts/build-atlas-tables.py cell_location_data.csv tissue_category_rna.csv [more tissue category exports ...]
cell_location_data.csv is the subcellular location export: gene counts per location become the organelle table.
Each tissue category export gives one expressed-protein table: its highest RNA-specificity genes. The category comes from the title row and must be a key of TISSUE_MODEL.
Both exports have a title row, a header row and group rows, so rows are picked by the Gene column."""
import csv, json, sys
from collections import Counter
from pathlib import Path

VERSION = '26'
TOP = 100   # genes kept per tissue category
# Atlas tissue category (title row of the export) -> cards that show it, as (kind, id): a tissue model in tissues.json or a cell in catalog.json
TISSUE_MODEL = {'intestine': [('tissue', 'simple-columnar'), ('cell', 'enterocyte')], 'liver': [('cell', 'hepatocyte')],
                'skeletal muscle': [('cell', 'skeletal-myocyte')], 'heart muscle': [('cell', 'cardiomyocyte')], 'smooth muscle': [('cell', 'smooth-myocyte')],
                'adipose tissue': [('tissue', 'adipose-white')], 'brain': [('tissue', 'nervous')]}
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
# Only reliability Approved genes count, and only genes shown in Module B (the keys of data/protein-location.json, filled by build-protein-location.py)
module_b = {g for g, e in json.loads((Path(__file__).parent.parent / 'data/protein-location.json').read_text(encoding='utf-8'))['genes'].items() if e.get('used') is not False}
loc = [r for r in loc if r['Reliability'] == 'Approved' and r['Gene name'] in module_b]
main, extra = Counter(), Counter()
for r in loc:
    for k in filter(None, r['Main location'].split(';')): main[k] += 1
    for k in filter(None, r['Additional location'].split(';')): extra[k] += 1
locations = {k: {'main': main[k], 'additional': extra[k]} for k in sorted(main, key=lambda k: -main[k])}
for ids in MAP.values():
    for k in ids: locations.setdefault(k, {'main': 0, 'additional': 0})   # locations with no Module B gene show 0

split = lambda v: [x.strip() for x in v.split(',') if x.strip()]
def cells(r):
    found = {}
    for k, v in r.items():
        if v in LEVEL and (k.startswith('Tissue Cell type Annotation (IH) - ') or k.startswith('Tissue Annotation (IH) - ')):
            found[k.split(' - ', 1)[1]] = v
    return [f'{k} ({v})' for k, v in sorted(found.items(), key=lambda kv: -LEVEL[kv[1]])[:3]]
tables = []
for path in sys.argv[2:]:
    title = next(csv.reader(open(path, newline='', encoding='utf-8')))[0]   # e.g. tissue_category_rna_intestine_Tissue
    cat = title.replace('tissue_category_rna_', '').rsplit('_', 1)[0]
    assert cat in TISSUE_MODEL, f'{path}: category {cat} has no model in TISSUE_MODEL'
    _, tis = table(path)
    top = sorted(tis, key=lambda r: -int(r['RNA tissue specificity score'] or 0))[:TOP]
    genes = [{'gene': r['Gene'], 'description': r['Gene description'], 'chromosome': r['Chromosome'], 'position': r['Position'], 'rna': r['RNA tissue specificity'],
              'score': int(r['RNA tissue specificity score'] or 0), 'proteinClass': split(r['Protein class']), 'function': split(r['Molecular function']), 'cells': cells(r)} for r in top]
    tables.append({'cards': [{'kind': k, 'id': i} for k, i in TISSUE_MODEL[cat]], 'category': cat, 'total': len(tis), 'genes': genes})
    print(f'{cat}: {len(tis)} genes, {len(genes)} kept')

doc = {'_schema': 'Human Protein Atlas tables. organelle.locations counts reliability Approved genes of Module B by Atlas location (main and additional), over `genes` genes; organelle.map lists which locations each model in organelles.json shows. tissue is a list of tables, each the 100 highest RNA-specificity genes of one tissue category export, shown on every card in `cards` (`kind` tissue or cell, with `id`) (the first 12 open, the rest under a button); cells are the highest immunohistochemistry levels. Rebuild with scripts/build-atlas-tables.py.',
       'version': VERSION, 'cite': 'hpa-subcellular', 'citeTissue': 'hpa-tissue',
       'organelle': {'genes': len(loc), 'map': MAP, 'locations': locations},
       'tissue': tables}
out = Path(__file__).parent.parent / 'data/atlas-tables.json'
# One line per gene keeps the file small (it loads at start-up) and diffs readable
def dump(v, depth=0):
    if isinstance(v, dict) and depth < 2 and not (depth == 1 and 'gene' in v):
        inner = ',\n'.join(' ' * (depth + 1) + json.dumps(k) + ': ' + dump(x, depth + 1) for k, x in v.items())
        return '{\n' + inner + '\n' + ' ' * depth + '}'
    if isinstance(v, list) and depth >= 1 and v and isinstance(v[0], dict) and 'gene' in v[0]:
        return '[\n' + ',\n'.join(' ' * (depth + 1) + json.dumps(x, ensure_ascii=False) for x in v) + '\n' + ' ' * depth + ']'
    if isinstance(v, list) and v and isinstance(v[0], dict):
        return '[\n' + ',\n'.join(' ' * (depth + 1) + dump(x, depth + 1) for x in v) + '\n' + ' ' * depth + ']'
    return json.dumps(v, ensure_ascii=False)
out = Path(__file__).parent.parent / 'data/atlas-tables.json'
out.write_text(dump(doc) + '\n', encoding='utf-8')
print(f'{len(loc)} location genes, {len(locations)} locations')
