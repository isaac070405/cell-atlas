"""Merge gene details from an HPA tissue-category export (.csv) into data/protein-location.json as `info`.
Run: python3 scripts/build-gene-info.py path/to/tissue_category_rna.csv
The export has a title row, a header row, group rows and one row per gene. Only genes already in the file get `info`."""
import csv, json, sys
from pathlib import Path

rows = list(csv.reader(open(sys.argv[1], newline='', encoding='utf-8')))
head = next(r for r in rows if 'Gene' in r)
by = {r[head.index('Gene')]: dict(zip(head, r)) for r in rows[rows.index(head) + 1:] if len(r) > 1 and not r[0] and r[head.index('Gene')]}

path = Path(__file__).parent.parent / 'data/protein-location.json'
doc = json.loads(path.read_text(encoding='utf-8'))
split = lambda v: [x.strip() for x in v.split(',') if x.strip()]
def detected(r, prefix):
    out = {}
    for k, v in r.items():
        if k.startswith(prefix) and v and v != 'not detected':
            out[k[len(prefix):].strip()] = v
    return out
hit = 0
text = path.read_text(encoding='utf-8')
for g, e in doc['genes'].items():
    r = by.get(g)
    if not r: continue
    info = {'description': r['Gene description'], 'chromosome': r['Chromosome'], 'position': r['Position'],
            'proteinClass': split(r['Protein class']), 'function': split(r['Molecular function']), 'evidence': r['Evidence'],
            'tissue': detected(r, 'Tissue Annotation (IH) - '), 'cellType': detected(r, 'Tissue Cell type Annotation (IH) - ')}
    info = {k: v for k, v in info.items() if v}
    # Insert into the gene's entry as text so the file keeps its hand-kept layout (one-line lists)
    start = text.index(f'"{g}": {{', text.index('"genes"'))
    end = text.index('\n  }', start)
    block = text[start:end]
    if '"info":' in block: block = block[:block.index(',\n   "info":')]
    text = text[:start] + block + ',\n   "info": ' + json.dumps(info, ensure_ascii=False) + text[end:]
    hit += 1
json.loads(text)
path.write_text(text, encoding='utf-8')
print(f'{hit} of {len(doc["genes"])} genes matched ({len(by)} genes in the export)')
