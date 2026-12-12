# Reviewer checklist · 審稿人檢查清單

This checklist lets a reviewer verify the claims of Cell Atlas without trusting the author. Each row names a claim, where it is stored, and how to check it. Commands run from the repository root.

## 1. Run the automated gates

| Check | Command | Passing result |
| --- | --- | --- |
| Data, citations, model volumes | `node scripts/check-data.mjs` | `all checks pass`; no citation `pending`; every model volume within 2 percentage points of the published fraction |
| Pathway diagrams | `node metabolic/scripts/check-data.mjs` | `all checks pass` |
| Cache-busting hashes current | `node metabolic/scripts/stamp-assets.mjs` then `git diff --stat` | No diff |

## 2. Numbers and citations

| Claim | Where | How to check |
| --- | --- | --- |
| Every number on screen has a source | Source chip on each card; `data/citations.json` | Click the chip, open `url`, compare the number, species, cell type and method with the source |
| Citations are real | `data/citations.json` (`status`: `verified` or `abstract-only`) | Sample at least 10 ids at random; resolve each DOI or PMID; confirm title, year and the quoted value. `abstract-only` ids were read at abstract level only, so check these first |
| Volume fractions match the literature | `data/catalog.json` `cells[].fractions`, `data` citation id | Compare against the cited table (for example Blouin, Bolender & Weibel 1977, J Cell Biol 72:441, via BioNumbers BNID 110373). Textbook-compiled values carry a `note` asking for an edition and table number |
| Nutrient section references | `data/nutrient-fate.json` (110 references) | Resolve each PMID on PubMed; confirm the claim sits in the abstract or text |
| Organelle size ranges | `data/catalog.json` `compartments[].sizes[]` | Each entry has a `cite`; resolve it |

## 3. Structures

| Claim | Where | How to check |
| --- | --- | --- |
| Molecular models are experimental PDB or EMDB entries | `data/catalog.json` `structures`; `data/tour-points.json` | Open `https://www.rcsb.org/structure/<ID>`; compare method, resolution and release year |
| Tour-point residues exist | `data/tour-points.json` (`computed` or `literature` basis) | Load the ID in Mol*, select the listed residue, confirm the name and number; for `literature` points read the cited paper |
| Subunit list is correct | `data/subunits.json` | Compare entity names and UniProt accessions with the mmCIF header; rebuild with `scripts/build-subunits.py` and diff |
| Redox-centre distances | `metabolic/data/centres.json` | Rebuild with `metabolic/scripts/build-redox-centres.py`; measure the same atom pair in ChimeraX or PyMOL |
| Diagram pictures match the structure | `metabolic/img/`, `metabolic/data/*shapes.json` | Rebuild with `build-complexes.py`, `build-signalling.py` or `build-thylakoid.py` from the PDB files; compare the output hashes |
| Computed small molecules | `data/atoms.json` (ATP, ADP, NADH, xanthine, purine, pyrimidine) | Confirm the page labels them as ETKDG plus MMFF94 conformers; regenerate with RDKit and compare coordinates |
| Bond and ball radii | `data/atoms.json` | Bond length is the sum of Cordero 2008 covalent radii; ball radius is 25% of the Bondi 1964 van der Waals radius |

## 4. Protein location data

| Claim | How to check |
| --- | --- |
| HPA location, reliability and GO terms | Download the HPA export; run `python3 scripts/build-protein-location.py <export>`; `git diff data/protein-location.json` should be empty |
| Only reliability Approved genes shown | Count entries with `used: true`; compare with the 59 HPA genes plus UniProt genes stated in the README |
| UniProt fallback genes | Open `rest.uniprot.org` for each accession; compare location text |

## 5. Stated limits (reviewer should not expect these to hold)

- Cell compartment shapes and positions are schematic. Only volumes are tied to published fractions.
- The tissue and organelle models (27 tissues, 10 organelles) are schematic; their dimensions come from the cited size ranges.
- The 3D Anatomy Model in `anatomy/` has its own licences (`anatomy/NOTICE.md`) and no Cell Atlas design system.
- Sizes and function text from SciSpace sources are only as reliable as the cited paper.

## 6. Reproducibility and licences

- `git log` shows every change as a numbered pull request with its diff.
- `CITATION.cff` gives the citation form; `THIRD_PARTY_NOTICES.md` lists vendored libraries (Three.js r187, Mol* 5.13.1) and data licences (HPA CC BY-SA 4.0).
- Build scripts need numpy, Pillow, gemmi and RDKit; `rest.uniprot.org` and RCSB must be reachable for the data rebuilds.

## 7. Known inconsistencies to resolve before submission

- README says `data/citations.json` holds 97 citations. The file holds 137 (136 `verified`, 1 `abstract-only`) and the check script reports 90 resolved from the data files.
- One citation is `abstract-only`; upgrade it to `verified` after reading the full text.
- BNID 110373 asks for the Alberts MBoC edition and table number.

## Reviewer sign-off

| Item | Reviewer | Date | Result |
| --- | --- | --- | --- |
| Automated gates | | | |
| Citation sample (n ≥ 10) | | | |
| Structure sample (n ≥ 5) | | | |
| Rebuild of at least one derived file | | | |
