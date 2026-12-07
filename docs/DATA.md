# Data files

All site data is JSON in `data/`. The site fetches the files at load, and `node scripts/check-data.mjs` checks them. Interface text is separate and lives in `data/i18n.json`.

Names and long text use an object with `en` and `zh-Hant` keys. Write Traditional Chinese.

## `catalog.json`

| Key | Holds |
| --- | --- |
| `compartments` | One entry per organelle: `id`, colour `token` (a CSS variable from `css/tokens.css`), `name`, and `sizes[]` with a `cite` and a `text` |
| `compareRows`, `compareColumns`, `muscleTypes` | Layout of the compare view |
| `cells` | Nine cells (six with volume fractions, plus the general eukaryotic cell, E. coli and bacteriophage T4 as schematic models): `id`, `kind` (`animal`, `plant`, `bacterial`, `virus`), `name`, `release`, `species`, `basis`, `data` (a citation id), `fractions[]` |
| `structures` | Molecular structures: `id` (PDB ID), `name`, `method`, `from`, `release`, `cite`, and an optional `group` (for example `transport`) that opens a titled section in the Complex queue; the title is the `section.<group>` string in `i18n.json` |

Rules for `fractions[]`:
- `value` is a percentage, or a range `[low, high]`.
- `basis: "cell"` means the denominator is whole cell volume.
- `approx` marks a value the paper gives as "about".
- `negligible` marks a compartment too small to report.
- Every cell points to a citation, and `check-data.mjs` fails if a model volume differs from the table by more than 2 percentage points.

## `citations.json`

One object per source, keyed by id (for example `guo-2017`). Fields: `source`, `detail` (`en`, `zh-Hant`), `species`, `method`, `year`, `url`, `status`.

`status` is `verified` or `pending`. Set `verified` only after reading the source. The check script fails on `pending`. Every number on screen must resolve to an id here.

## `links.json`

`targets` maps a prefix to a label and a URL template where `{id}` is the part after the colon. Prefixes: `anat`, `tis`, `cell`, `pdb`, `spec`, `diag`, `ent`, `org` (organelle model), `sys` (system) and `atom` (atom model). `edges` lists one-way links such as `cell:hepatocyte` to `pdb:5XTD`. The site shows the reverse direction under "Linked from". `js/derive.js` adds edges at load that are not written in the file: `cell:` to `org:` (organelle compartment in the cell's `fractions`, or a part of the schematic eukaryote cell model in `tissues.json`), `org:` to `pdb:` (compartment `structure` and part `link`), `sys:` to `anat:` (shared `keys`) and `tis:` overview to `tis:` children (same `category`). `atom:` edges are written by hand, and `scripts/check-data.mjs` checks that `atom:` and `org:` keys name a real model.

## `protein-location.json`

Human Protein Atlas subcellular location for the genes of the Module B structures. `genes` is keyed by gene symbol. Each entry has `source` (`hpa` or `uniprot`), `structure` (PDB ID, or `candidate`), `used` (`false` for HPA genes graded below Approved: kept in the file, not shown), `reliability` (HPA: Enhanced, Supported, Approved, Uncertain; UniProt: Experimental, Annotated), `ensembl` or `accession`, `main[]`, `additional[]` and `go[]`. Rebuild with `python3 scripts/build-protein-location.py <export>`. 25 genes come from UniProt: COL1A1, COL1A2, COL2A1, COL3A1 and ELN (collagen types I to III and elastin, UniProt P15502), plus 20 genes missing from the export (BAK1, ALDH2, HMGCR, LCT, UCP1, ATP4A, NDUFS7, ATP5 and NUP subunits) come from UniProt, so the build needs network access to rest.uniprot.org. UniProt location names differ from HPA names. CC BY-SA 4.0, see `THIRD_PARTY_NOTICES.md`.

`info` (optional, Atlas genes only) holds the gene details from the Atlas tissue export: `description`, `chromosome`, `position`, `proteinClass`, `function`, `evidence`, `tissue` and `cellType` (immunohistochemistry levels, "not detected" left out). Merge it with `python3 scripts/build-gene-info.py path/to/tissue_category_rna.csv`. The export holds 745 intestine-category genes and 2 of the 167 genes here match (LCT, SLC5A1).

## `atlas-tables.json`

Two Human Protein Atlas tables (version 26.0), built by `scripts/build-atlas-tables.py` from the subcellular location export and a tissue category export. `organelle.locations` counts reliability Approved genes of Module B by Atlas location (main and additional), over the 59 Module B genes that are Approved in the export, and `organelle.map` lists the locations shown for each model in `organelles.json`. `tissue` is a list of tables, each holding the 100 genes with the highest RNA tissue specificity score of one tissue category export (seven categories: intestine, liver, skeletal muscle, heart muscle, smooth muscle, adipose tissue, brain), with chromosome position, protein class, molecular function and the highest immunohistochemistry tissue and cell type levels. They appear on every card listed in `cards` (`kind` `tissue` or `cell`, and `id`; for example intestine on simple columnar epithelium and the enterocyte, liver on the hepatocyte), the first 12 open and the rest under a button. To add a category, download it from the Atlas (search `tissue_category_rna:<tissue>;Tissue enriched,Group enriched,Tissue enhanced`, columns Gene, Gene description, Chromosome, Position, Protein class, Molecular function, Evidence, RNA tissue specificity and score, and the tissue's IH columns), add its name to `TISSUE_MODEL` in the script and pass the CSV as a further argument. Cites: `hpa-subcellular`, `hpa-tissue`.

## `ribosome-model.json`

Point cloud and subunit axes of the human 80S ribosome (PDB 8QOI, Holvec 2024, 1.9 Å, model 1, angstrom) for the Ribosome model in `organelles.json`, built by `scripts/build-ribosome-model.py` from https://files.rcsb.org/download/8QOI.cif and https://files.rcsb.org/download/4UG0.cif. `subunits.large` and `subunits.small` give the centroid, principal axes and half-extents of the C4′ and Cα positions. `cloud` holds thinned points per component (28S, 5.8S, 5S and 18S rRNA, 60S and 40S proteins, E-site tRNA). `ions` holds every Mg²⁺ (`mg`), K⁺ (`k`) and Zn²⁺ (`zn`) position. `mods` holds the C4′ position of every 2′-O-methylated nucleotide (`ome`), pseudouridine (`psi`) and base-modified nucleotide (`base`), split by `large` and `small` subunit. `counts` are the modelled nucleotides, residues, ions and modified nucleotides before thinning.

8QOI has no tRNA, so the E-site tRNA of 4UG0 (`citeTrna`) is moved into the 8QOI frame by fitting 2,400 rRNA C4′ atoms of each particle (5 Å root-mean-square). The 4UG0 coordinates are only read for that tRNA.

## `cell-death-model.json`

Point clouds for the Cell death complex model in `organelles.json`, built by `scripts/build-cell-death-model.py` from https://files.rcsb.org/download/3JBT.cif (human Apaf-1 apoptosome with cytochrome c, Zhou 2015) and https://files.rcsb.org/download/4HJE.cif (p53 core domain on the BAX response element, Chen 2013). `cloud.apaf1` and `cloud.cytc` hold thinned Cα positions of the seven Apaf-1 and seven cytochrome c chains, centred with the seven-fold axis along z. `cloud.p53` holds thinned Cα positions of the four p53 core domains, and `cloud.dna1` and `cloud.dna2` the C4′ positions of the two DNA strands in chain order, turned so the DNA axis lies along x and set beside the apoptosome. `counts` are the modelled residues and nucleotides before thinning and `size` is the extent in angstrom. The two entries are separate structures, not a physical complex.
## `tour-points.json`

Preset views for Module B (5XTD, 4UG0, 1TQN, 1ZUM, 1MAZ, 1G5M, 2IMS, 1F16, 2PQK, 1CAG), keyed by PDB ID. Each point has `id`, `label`, `kind`, `comp`, `chain`, `subunit`, `xyz` (Å in the deposited frame, model 1), `basis` and `select` (a Mol* locus). `basis` is `computed` (read from deposited coordinates) or `literature` (stated in the cited paper). Each structure carries a `cite`.

## `membrane-model.json`

Coordinates for the three membrane models (`membrane-pm`, `membrane-mito`, `membrane-ne`) in `organelles.json`, each drawing the patch named in its `patch` key from this one file (lazy loaded through the `lazy` key and fetched once), built by `scripts/build-membrane-model.py` from Orientations of Proteins in Membranes (OPM) files (3SN6, 4PYP, 3WGV, 7SL8, 7CK6, 3EMN, 5XTD, 1ZOY, 1BE3, 1OCC, 6ZPO, 1OKC) and the RCSB entries 7R5K and 4DXR. OPM puts the membrane normal on z and the bilayer centre at z = 0 (angstrom), with positive z on the extracellular, cytosolic or intermembrane side. `types` holds one entry per protein: `half` (hydrophobic half-thickness), `fp` (footprint polygon used to cut the bilayer and pack copies), `zmin`, `zmax`, and `groups` of thinned Cα positions as flat x, y, z lists with part id, colour and sphere radius. `patches` lists the three flat patches (`pm`, `mito`, `ne`) with `inst` entries (`t` type, `b` bilayer, `x`, `y`, `rot`). `npc` holds one spoke of PDB 7R5K (every 8th Cα) in bands that the viewer repeats 8 times. `linc` holds the SUN2-KASH1 trimer from 4DXR. `ne` holds the envelope dimensions. `checks` records the side test of each protein (none had to be flipped). Copy numbers are packed, not measured.

## `organelles.json` and `atoms.json`

`organelles.json` holds 15 schematic organelle models (mitochondrion, nucleus, rough ER, Golgi apparatus, lysosome, peroxisome, microfilament, intermediate filament, microtubule, centrosome). Each has clickable parts whose sizes and function text point to a compartment in `catalog.json`. `atoms.json` holds 10 ball-and-stick models and the element radii table (Cordero 2008 covalent, Bondi 1964 van der Waals). Computed conformers (ETKDG, MMFF94) are marked as such and are not experimental structures.
Coordinates for the Membranes model in `organelles.json` (lazy loaded through its `lazy` key), built by `scripts/build-membrane-model.py` from Orientations of Proteins in Membranes (OPM) files (3SN6, 4PYP, 3WGV, 7SL8, 7CK6, 3EMN, 5XTD, 1ZOY, 1BE3, 1OCC, 6ZPO, 1OKC) and the RCSB entries 7R5K and 4DXR. OPM puts the membrane normal on z and the bilayer centre at z = 0 (angstrom), with positive z on the extracellular, cytosolic or intermembrane side. `types` holds one entry per protein: `half` (hydrophobic half-thickness), `fp` (footprint polygon used to cut the bilayer and pack copies), `zmin`, `zmax`, and `groups` of thinned Cα positions as flat x, y, z lists with part id, colour and sphere radius. `patches` lists the three flat patches (`pm`, `mito`, `ne`) with `inst` entries (`t` type, `b` bilayer, `x`, `y`, `rot`). `npc` holds one spoke of PDB 7R5K (every 8th Cα) in bands that the viewer repeats 8 times. `linc` holds the SUN2-KASH1 trimer from 4DXR. `ne` holds the envelope dimensions. `checks` records the side test of each protein (none had to be flipped). Copy numbers are packed, not measured.

## `organelles.json` and `atoms.json`

`organelles.json` holds 13 schematic organelle models (mitochondrion, nucleus, rough ER, Golgi apparatus, lysosome, peroxisome, microfilament, intermediate filament, microtubule, centrosome). Each has clickable parts whose sizes and function text point to a compartment in `catalog.json`. `atoms.json` holds 10 ball-and-stick models and the element radii table (Cordero 2008 covalent, Bondi 1964 van der Waals). Computed conformers (ETKDG, MMFF94) are marked as such and are not experimental structures.

## `anatomy.json` and `tissues.json`

`anatomy.json` classifies the 3D Anatomy Model levels: `systems[]` with the model's system `keys` (`null` shows the whole body) and `match` patterns tested against part labels. `tissues.json` holds 27 schematic tissue models (epithelial, connective, blood, white, brown and beige adipocytes, fibroblast, osteocyte, muscular, nervous, neuroglia and neurons) and the `cellModels` for the general eukaryotic cell (17 parts: plasma membrane, cytoplasm, nuclear membrane, chromatin, nucleolus, rough and smooth ER, Golgi apparatus, mitochondrion, lysosome, vacuole, centrioles, ribosomes, glycogen and the three cytoskeletal fibres), E. coli and bacteriophage T4. They carry no measured values and follow textbook figures.

## Pathway diagrams

The diagrams live in the Pathway Diagrams site (`site/pathways/` of isaac070405/Diagrams). `diag:<id>` link keys in `links.json` open `https://isaac070405.github.io/Diagrams/pathways/?diagram=<id>`, and `scripts/check-data.mjs` checks the id format only.

## `bcl2-compare.json`

The Bcl-2 family table in the Compare view (`?view=compare&cmp=bcl2`). `members[]` holds BCL-2, BCL-XL, MCL-1, BID, BIM, BIK, BAX, BAK and BOK with `class`, human `uniprot`, the Module B `structure` (`null` for BID, BIM, BIK and BOK; `bestResolution` and the release years are `null` for BIK, which has no PDB entries), `peptideOnly` (entries holding only a BH3 peptide), `entries` (unique PDB IDs), `xray`, `nmr` and `cryoem` (these add up to `entries`), `bestResolution` (Å) and the first and last release years. Rebuild with `python3 scripts/build-bcl2-compare.py` from `data/bcl2-family/`. `check-data.mjs` checks the sums and that each structure exists in `catalog.json`.

## `bcl2-family/`

PDB structure catalogue for the Bcl-2 family: 543 rows covering 445 unique PDB IDs, across 9 family members (BIK has no entries) plus one non-member control, BIT1/PTRH2. `bcl2_family_pdb_catalogue.csv` (and the `.xlsx` copy) lists one row per entry and family member with UniProt accession, species, construct class, method, resolution, release year, PubMed ID and DOI. `bcl2_family_pdb_summary.csv` counts entries per member by method (X-ray, NMR, cryo-EM). The files are reference tables and no page loads them yet.

## Adding a value

1. Add or find the source in `citations.json`, read it, and set `verified`.
2. Add the value with its `cite`, species and method.
3. Add `en` and `zh-Hant` text.
4. Run `node scripts/check-data.mjs`.

### data/subunits.json

Polymer entities of every structure in `data/catalog.json`, shown in the Module B "Subunit composition" panel. `structures` is keyed by PDB ID; each value is a list in PDB entity order. An entity has `name` (PDB description), `kind` (`protein`, `rna`, `dna` or `hybrid`), `length` (residues or nucleotides), `copies` (chains of the entity in the deposited file) and, when the entry links a UniProt accession, `uniprot`, `entry` (UniProt entry name), `gene` and `protein`. Entities without `uniprot` are rRNA, tRNA, peptides, engineered chains, or accessions UniProt has deleted. `cite` is `uniprot-subunits`. Rebuild with `python3 scripts/build-subunits.py <cache dir>`; `node scripts/check-data.mjs` checks one list per catalog structure and well-formed accessions.
