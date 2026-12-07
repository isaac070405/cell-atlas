"""Build data/subunits.json: the polymer entities of every structure in data/catalog.json, with copy numbers and UniProt entries.
Run: python3 scripts/build-subunits.py path/to/cache_dir     (mmCIF files are downloaded into cache_dir when missing)
Per structure, files.rcsb.org/download/<ID>.cif gives each polymer entity (description, type, residues, copies in the entry) and its UniProt accession (_struct_ref).
rest.uniprot.org then gives the entry name, primary gene and protein name of each accession. Needs network access to both hosts.
Entities without a UniProt reference (rRNA, tRNA, DNA, peptides, engineered chains) stay in the list with no `uniprot`."""
import csv, io, json, re, sys, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).parent.parent
CAT = ('_entity', '_entity_poly', '_struct_asym', '_struct_ref')
TOKEN = re.compile(r"""'(?:[^']|'(?=\S))*'(?=\s|$)|"(?:[^"]|"(?=\S))*"(?=\s|$)|\S+""")


def parse(path):
    """rows of the wanted categories of an mmCIF file: {category: [ {field: value} ]}"""
    out, tags, vals, cat, skip, multi = {}, [], [], None, True, None
    def flush():
        if cat in CAT and tags:
            n = len(tags)
            out.setdefault(cat, []).extend(dict(zip(tags, vals[i:i + n])) for i in range(0, len(vals) - n + 1, n))
    awaiting = False   # a single-row tag whose value is on the next line
    mode = None   # 'loop' while reading loop values, 'tags' while reading loop tags, 'pair' for single-row categories
    for line in open(path, encoding='utf-8', errors='replace'):
        if multi is not None:
            if line.startswith(';'):
                if not skip: vals.append(' '.join(multi))
                multi, awaiting = None, False
            else: multi.append(line.rstrip('\n'))
            continue
        if line.startswith(';'):
            multi = [line[1:].rstrip('\n')]
            continue
        s = line.strip()
        if not s or s.startswith('#'):
            continue
        if s == 'loop_':
            flush(); tags, vals, cat, mode, skip = [], [], None, 'tags', True
            continue
        if s.startswith('data_'):
            continue
        if s.startswith('_'):
            c, _, f = s.split(None, 1)[0].partition('.')
            if mode == 'tags':
                if cat is None: cat, skip = c, c not in CAT
                tags.append(f)
                continue
            if c != cat or mode != 'pair':
                flush(); tags, vals, cat, mode, skip = [], [], c, 'pair', c not in CAT
            if not skip:
                tags.append(f)
                rest = s.split(None, 1)[1:]
                if rest: vals.append(TOKEN.findall(rest[0])[0].strip('\'"'))
                else: awaiting = True   # the value is a following ; block or line
            continue
        if mode == 'pair' and awaiting:
            awaiting = False
            if not skip: vals.append(TOKEN.findall(s)[0].strip('\'"'))
            continue
        if mode == 'tags': mode = 'loop'
        if mode == 'loop' and not skip:
            vals.extend(t.strip('\'"') if t[0] in '\'"' and len(t) > 1 else t for t in TOKEN.findall(s))
    flush()
    return out


def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'cell-atlas-build'}), timeout=120) as r:
        return r.read().decode('utf-8')


def structure(pid, cache):
    f = cache / f'{pid}.cif'
    if not f.exists(): f.write_text(fetch(f'https://files.rcsb.org/download/{pid}.cif'))
    p = parse(f)
    poly = {r['entity_id']: r for r in p.get('_entity_poly', [])}
    chains = {}
    for r in p.get('_struct_asym', []): chains[r['entity_id']] = chains.get(r['entity_id'], 0) + 1
    refs = {}
    for r in p.get('_struct_ref', []):
        if r['db_name'] == 'UNP' and r['entity_id'] not in refs: refs[r['entity_id']] = r['pdbx_db_accession']
    rows = []
    for e in p['_entity']:
        if e['type'] != 'polymer': continue
        pl = poly[e['id']]
        t = pl['type']
        kind = 'protein' if t.startswith('polypeptide') else 'hybrid' if 'hybrid' in t else 'dna' if 'deoxy' in t else 'rna' if 'ribonucleotide' in t else t
        seq = re.sub(r'\s', '', pl['pdbx_seq_one_letter_code_can'])
        rows.append({'name': e['pdbx_description'], 'kind': kind, 'length': len(seq), 'copies': chains.get(e['id'], int(e['pdbx_number_of_molecules'])), **({'uniprot': refs[e['id']]} if e['id'] in refs else {})})
    return rows


def table(accs):
    """{accession: row} for the active entries among accs, from rest.uniprot.org, 200 accessions per request"""
    out, accs = {}, sorted(accs)
    for i in range(0, len(accs), 200):
        q = urllib.parse.urlencode({'accessions': ','.join(accs[i:i + 200]), 'fields': 'accession,id,gene_primary,protein_name,organism_name', 'format': 'tsv'})
        for r in csv.DictReader(io.StringIO(fetch('https://rest.uniprot.org/uniprotkb/accessions?' + q)), delimiter='\t'):
            out[r['Entry']] = {'id': r['Entry Name'], 'gene': r['Gene Names (primary)'], 'name': r['Protein names'], 'organism': r['Organism']}
    return out


def uniprot(accs):
    """({accession: {id, gene, name}}, {old accession: current accession}). An inactive accession follows UniProt's merge record;
    a demerged one is taken only when exactly one of its successors is a human entry. Deleted accessions have no successor."""
    out = table(accs)
    moved = {}
    for a in sorted(set(accs) - set(out)):
        entry = json.loads(fetch(f'https://rest.uniprot.org/uniprotkb/{a}.json'))   # a merged accession redirects to its successor
        why = entry.get('inactiveReason', {})
        to = why.get('mergeDemergeTo', [])
        if 'inactiveReason' not in entry and entry['primaryAccession'] != a: moved[a] = entry['primaryAccession']
        elif why.get('inactiveReasonType') == 'MERGED' and len(to) == 1: moved[a] = to[0]
        elif why.get('inactiveReasonType') == 'DEMERGED':
            human = [t for t, r in table(to).items() if r['organism'].startswith('Homo sapiens')]
            if len(human) == 1: moved[a] = human[0]
    out.update({t: r for t, r in table(set(moved.values()) - set(out)).items()})
    return out, moved


if __name__ == '__main__':
    cache = Path(sys.argv[1]); cache.mkdir(parents=True, exist_ok=True)
    ids = [s['id'] for s in json.load(open(ROOT / 'data/catalog.json'))['structures']]
    data = {pid: structure(pid, cache) for pid in ids}
    info, moved = uniprot({e['uniprot'] for rows in data.values() for e in rows if 'uniprot' in e})
    for pid, rows in data.items():
        for e in rows:
            if e.get('uniprot') in moved: print(f'{pid}: {e["uniprot"]} ({e["name"]}) is now {moved[e["uniprot"]]}'); e['uniprot'] = moved[e['uniprot']]
            u = info.get(e.get('uniprot'))
            if e.get('uniprot') and not u: print(f'{pid}: {e["uniprot"]} ({e["name"]}) has no current UniProt entry, left without a link'); del e['uniprot']
            elif u: e.update({k: v for k, v in (('entry', u['id']), ('gene', u['gene'].split()[0] if u['gene'] else ''), ('protein', re.sub(r' \(.*', '', u['name']))) if v})
        print(f'{pid}: {len(rows)} entities, {sum(e["copies"] for e in rows)} chains, {sum(1 for e in rows if "uniprot" in e)} with UniProt')
    doc = {'_schema': 'Polymer entities per structure of data/catalog.json. Per entity: name (PDB description), kind (protein, rna, dna or hybrid), length (residues or nucleotides of the sequence in the entry), copies (chains of the entity in the deposited file) and, when the entry links one, uniprot (accession from the PDB _struct_ref), entry (UniProt entry name), gene (primary gene) and protein (recommended UniProt name). Rebuild with scripts/build-subunits.py.',
           'cite': 'uniprot-subunits', 'structures': data}
    (ROOT / 'data/subunits.json').write_text(json.dumps(doc, ensure_ascii=False, separators=(',', ':')) + '\n')
