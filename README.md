# Cell Atlas · 細胞圖譜

[![License: MIT](https://img.shields.io/github/license/isaac070405/cell-atlas)](LICENSE)

Cell Atlas is the cell and molecule section of the Human Biology platform. It covers the scale chain from body to atom: body, system and organ (3D Anatomy Model) → tissue → **cell (Module A)** → organelle → **molecule (Module B)** → atom.

Every number on screen carries a source chip with species, cell type and method. Cell models are to-scale schematics. Molecular models are experimental PDB / EMDB structures, never AI predictions.

Live site: https://isaac070405.github.io/cell-atlas/ (laptop and desktop screens, 1024 px or wider; phones are not supported)

## Current state

This repo holds the site shell (roadmap stage 0), the data views (stages 2 and 3), the Module B Mol* viewer (stage 4) and the embedded 3D Anatomy Model (stage 5):

- Log-scale navigator from 2 m to 0.6 Å with eight levels: body, system, organ, tissue, cell, organelle, molecule (complex) and atom. The body, system and organ levels are the 3D Anatomy Model, embedded from `anatomy/` with its controls docked in the Cell Atlas panel style (desktop only); its labels follow the EN / 繁 / 雙語 switch (`anatomy/zh-hant.js`). System and organ levels list a Body item (the whole model with every panel) plus the systems and organs in `data/anatomy.json`; picking a system or organ isolates its parts, hides every panel and, for an organ, shows the model's cross-section (`?level=organ&part=heart`). The Organelle-level cell view has a cross-section panel in place of the cutting slider. Tissue level has 27 schematic 3D models grouped by type: epithelial overview (16 parts, with the tight, adherens, desmosome, gap and hemidesmosome junctions, lamina lucida and lamina densa, microvilli, cilia, stereocilia and microtubules) and eight epithelia (simple squamous, cuboidal, columnar; stratified squamous, cuboidal, columnar; pseudostratified columnar; transitional), connective tissue (12 parts grouped as ground substance, fibres and cells, including mast and mesenchymal stem cells) with blood, white, brown and beige adipocytes, fibroblast and osteocyte, muscular tissue, and nervous tissue with an overview, six neuroglia (astrocyte, microglial, ependymal, oligodendrocyte, satellite and Schwann cells) and three neurons (sensory, motor, interneuron). Nervous tissue shows afferent and efferent beside the model. The old Histology links (`tis:`) now open these models (`js/tissue3d.js`, `data/tissues.json`, `?level=tissue&part=nervous`, `?level=tissue&part=simple-columnar`). The bacterial cell (E. coli) and the virus (bacteriophage T4) are schematic models; E. coli has a periplasm range (Stock 1977) in the compare view, the phage has no data table. Selected cell buttons and the Cell band on the ruler use the cell type colour, listed in a legend under the cell list (colours only, no codes on screen): animal #C62828, plant #2E7D32, fungal #795548, protist #FFB300 (eukaryote); bacterial #00ACC1, archaeal #E96035 (prokaryote); viral #8E24AA (non-cellular). Dark mode uses lighter tones. `anat:` chips for heart, jejunum, biceps, liver and pancreas open the Organ level; `ent:` and `spec:` links are hidden until those sites are linked.
- **Organelle level** (`data/organelles.json`): schematic 3D models of the mitochondrion, nucleus, rough ER, the 80S ribosome (from PDB 8QOI coordinates with its ions and 2′-O-methyl and pseudouridine sites, E-site tRNA from 4UG0, `data/ribosome-model.json`), the cell death complex (PDB 3JBT apoptosome beside PDB 4HJE p53 on DNA, `data/cell-death-model.json`), three membrane models (plasma membrane, mitochondrial membranes and nuclear envelope, with 12 membrane proteins placed from OPM coordinates, `data/membrane-model.json`), Golgi apparatus, lysosome, peroxisome, microfilament, intermediate filament, microtubule and centrosome, with clickable parts. Sizes and function text come from the catalog compartment; the inner membrane and ribosome parts link to PDB 5XTD and 4UG0 (`?level=organelle&part=mito&sel=cristae`).
- **Atom level** (`data/atoms.json`): ball-and-stick water, ammonia, methane, ATP, ADP, NADH, xanthine, purine, pyrimidine and a [4Fe-4S] cluster. ATP, ADP, NADH, xanthine, purine and pyrimidine are computed conformers (ETKDG, relaxed with MMFF94), not experimental structures. For the small molecules, bond length is the sum of Cordero 2008 covalent radii, ball radius is 25% of the Bondi 1964 van der Waals radius; click an element for its radii (`?level=atom&part=water&sel=O`).
- System, organ and tissue levels share camera view buttons (anterior, posterior, right, left, superior, inferior) and a cross-section panel with a cutting-plane option; the tissue panel draws a thin slab of the model.
- One state controller (`js/state.js`) drives the header readout, viewer pane and three info panels.
- Language switch EN / 繁 / 雙語, remembered per browser. Strings live in `data/i18n.json`.
- Light and dark themes from `css/tokens.css`, with fixed organelle colours shared across the platform.
- Deep links `?cell=enterocyte`, `?pdb=5XTD`, `?level=organelle`.
- **Metabolic Pathway Diagram** (`metabolic/`, header button): 10 clickable maps of metabolic and signalling reactions (electron transport and respiration, photosynthesis, chemosynthesis, protein synthesis, apoptosis, adrenergic signalling), each part with a card and a source chip. Run `node metabolic/scripts/check-data.mjs` to check them. The Electron transport chain draws complexes I to V as lit side views of the deposited structures (PDB 5XTD, 1ZOY, 1BE3, 1OCC, 6ZPO) built from `data/membrane-model.json` by `python3 metabolic/scripts/build-complexes.py` (numpy and Pillow); the pictures are in `metabolic/img/` and their outlines in `metabolic/data/shapes.json`. Clicking a complex, coenzyme Q or cytochrome c zooms in: the redox centres (FMN, Fe–S clusters, hemes, copper, flavin) are drawn as ball-and-stick molecules at their positions in the structure, with the edge to edge distance between neighbours, and a button follows the electron from centre to centre (2 electrons in complexes I and II, 4 in complex IV; the coenzyme Q zoom shows ubiquinone, ubisemiquinone and ubiquinol). In the complex I zoom, Show subunits tints the core subunits as in the membrane arm figure (`metabolic/img/cI-sub.png`, built by `build-complexes.py` when it is given the folder of OPM files). Their coordinates are in `metabolic/data/centres.json`, built by `python3 metabolic/scripts/build-redox-centres.py <opm> <cif> <ligands>` (numpy and gemmi; the argument folders are listed in the script). The old Electron flow page (`?diagram=electron-path`) now redirects there. Photosynthesis: the light reactions has the same zoom views for photosystem II, cytochrome b6f, photosystem I and the ATP synthase (PDB 5XNM, 6RQF, 5L8R, 6FKF), built by `python3 metabolic/scripts/build-thylakoid.py <opm> <cif>` (numpy, Pillow and gemmi) into `metabolic/data/thylakoid-shapes.json`, `metabolic/data/thylakoid-centres.json` and `metabolic/img/`. The `diag:` link keys, the 5XTD, 4UG0, Bcl-2 family and 3SN6 structures and the enterocyte card open it, and an old `?diagram=<id>` link redirects there. The Digestion diagram is replaced by the Absorption part (see below).
- **Metabolic Pathway Diagram** (`metabolic/`, header button): 10 clickable maps of metabolic and signalling reactions (electron transport and respiration, photosynthesis, chemosynthesis, protein synthesis, apoptosis, adrenergic signalling), each part with a card and a source chip. Run `node metabolic/scripts/check-data.mjs` to check them. The Electron transport chain draws complexes I to V as lit side views of the deposited structures (PDB 5XTD, 1ZOY, 1BE3, 1OCC, 6ZPO) built from `data/membrane-model.json` by `python3 metabolic/scripts/build-complexes.py` (numpy and Pillow); the pictures are in `metabolic/img/` and their outlines in `metabolic/data/shapes.json`. Clicking a complex, coenzyme Q or cytochrome c zooms in: the redox centres (FMN, Fe–S clusters, hemes, copper, flavin) are drawn as ball-and-stick molecules at their positions in the structure, with the edge to edge distance between neighbours, and a button follows the electron from centre to centre (2 electrons in complexes I and II, 4 in complex IV; the coenzyme Q zoom shows ubiquinone, ubisemiquinone and ubiquinol). In the complex I zoom, Show subunits tints the core subunits as in the membrane arm figure (`metabolic/img/cI-sub.png`, built by `build-complexes.py` when it is given the folder of OPM files). Their coordinates are in `metabolic/data/centres.json`, built by `python3 metabolic/scripts/build-redox-centres.py <opm> <cif> <ligands>` (numpy and gemmi; the argument folders are listed in the script). The old Electron flow page (`?diagram=electron-path`) now redirects there. The `diag:` link keys, the 5XTD, 4UG0, Bcl-2 family and 3SN6 structures and the enterocyte card open it, and an old `?diagram=<id>` link redirects there. The Digestion diagram is replaced by the Absorption part (see below).
- **Nutrient absorption, signal regulation and nutrient fate** (`?view=absorption`, `?view=signal`, `?view=fate`, optional `&nut=<part>`; drawn by `js/nutrient.js` from `data/nutrient-fate.json` with `css/nutrient.css`, no separate page): three parts in the Cell level switch, each showing one section in its own palette and type. Absorption has an interactive villus map that zooms into the microvilli and 85 enterocyte views with one shape per nutrient. Signal regulation covers gut hormones and the GLP-1, insulin and leptin pathways. Nutrient fate has a body model with 11 organs, with cardiac, skeletal and smooth muscle as three separate groups, and 110 PubMed-checked references. The enterocyte card opens Absorption and Signal regulation, and the hepatocyte, skeletal myocyte, cardiomyocyte and smooth myocyte cards open their own organ (`nut:organ-liver`, `nut:organ-muscle`, `nut:organ-heart`, `nut:organ-smooth`). It replaces the Digestion diagram that was in Pathway Diagrams.
- Module B pane with the first-release queue; the Mol* viewer loads in it (see tour points below).
- **Compare view** (`?view=compare`): hepatocyte, enterocyte, muscle (skeletal, cardiac or smooth via `&muscle=`) and plant mesophyll side by side, one row per compartment, on one 0–100% scale. Species on every column; ranges drawn as spans; unmeasured compartments shown as a dash. A switch in the view opens the Bcl-2 family table (`?view=compare&cmp=bcl2`): BCL-2, BCL-XL, MCL-1, BID, BIM, BIK, BAX, BAK and BOK with PDB entries by method, BH3-peptide-only entries, best resolution and release years; members with a structure link to Module B.
- Volume-fraction chart for the selected cell, from `data/catalog.json`.
- **3D cell** (Module A): procedural Three.js cell for each cell in `data/catalog.json` (six with published volume fractions, plus the schematic general eukaryotic cell, E. coli and bacteriophage T4). Compartment volumes sum to the published fractions (`js/cellmodel.js`); shapes and positions are schematic. Orbit, cutting plane, click a compartment for its data card (`?cell=hepatocyte&org=mito`). Three.js r187 is self-hosted in `vendor/three/`.
- **Mol\* spike** (`spike/molstar.html`): loads 5XTD or 4UG0 as binary CIF from RCSB with Mol* 5.13.1, self-hosted in `vendor/molstar/`.
- **Domain map** (Module B checkbox, `js/molview.js`): Gaussian surface with black outlines on a white background, in the style of Maciag et al. (2025) Fig. 1A. Residue ranges per structure sit in `data/tour-points.json` under `domains` (3SN6, 1TQN, 1W0E, 1ZUM and 4UG0); a structure without ranges gets one colour per chain. Small proteins opt out with `domainMap: false` in `data/catalog.json` (the Bcl-2 family and 1CAG). `docs/chimerax-domain-map.cxc` is a ChimeraX template for the same look on a density map.
- **Module B tour points** (`data/tour-points.json`): preset views for 5XTD (FMN, Fe–S clusters, Q-site), 4UG0 (tRNA sites), 1TQN and 1W0E (heme, Cys442), 1ZOY (FAD, three Fe–S clusters, ubiquinone, heme b), 1BE3 (hemes bL, bH, c1, Rieske), 1OCC (CuA, hemes a and a3, CuB), 3SN6 (agonist BI-167107, Asp113, receptor, Gαs), 1ZUM (Cys302, Glu268, Lys487), 1MAZ (α1–α2 loop), 1G5M (loop gap), 2IMS (zinc site), 1F16 (helix α9) 2PQK (Bim BH3 peptide) and 1CAG (Gly→Ala site), each with a source chip and a `computed` or `literature` basis. A tour bar in the Module B pane focuses each point in Mol*.
- **Organelle size and function text**: the cell card shows size ranges and function text from PubMed and SciSpace sources. `data/citations.json` holds 97 citations in total, all verified.
- **`@isaac070405/cell-3d`** (`packages/cell-3d/`): the 3D cell model and view as an npm package, published to GitHub Packages by `.github/workflows/publish-cell-3d.yml`.
- **Protein subcellular location** (`data/protein-location.json`): Human Protein Atlas location, reliability and GO terms for 75 genes of the Module B structures, shown in the Module B cards. A gene can list a second structure (`also`, for example CYP3A4 on 1TQN and 1W0E). Only genes with reliability Approved in the HPA export are used (59 genes); 16 genes missing from the export (ALDH2, ATP4A, ATP5F1C, ATP5F1E, ATP5MC1 to ATP5MC3, BAK1, GNAS, LCT, NDUFS7, NUP93, NUP98, NUP205, NUP214, UCP1) come from UniProt and are labelled as such. Genes the export lists with a lower reliability stay in the file with `used: false` and are not shown (92 genes). Rebuilt with `scripts/build-protein-location.py`; HPA data is CC BY-SA 4.0 (`THIRD_PARTY_NOTICES.md`).
- Two-way links: each card lists its own `links.json` edges grouped by site, plus every item that links to it. Mitochondria and rough ER rows jump to PDB 5XTD and 4UG0.

## Terms used in this project

| Term | Repository | Meaning |
| --- | --- | --- |
| Metabolic Pathway Diagram | cell-atlas (`metabolic/`) | A set of maps of the metabolic reactions that happen in the body, with a card and a source for each part. |
| Pathway diagram | Diagrams | The editor for making and editing your own biological pathway diagram and saving it as an image. |

## Files

| Path | Holds |
| --- | --- |
| `index.html` | Page layout: HUD, scale ruler, viewer, three panels |
| `css/tokens.css` | Platform colours, fonts, spacing, organelle colours |
| `js/app.js` | Page wiring: data loading, panels, cards, theme, language, Module B pane |
| `css/app.css` | Layout and component styles |
| `js/state.js` | Scale controller and URL deep links |
| `js/derive.js` | Derives link edges from the data files and merges them with `links.json` |
| `js/i18n.js` | Language modes |
| `js/ruler.js` | Scale navigator |
| `js/compare.js` | Four-cell comparison and fraction chart |
| `js/molview.js` | Module B: Mol* loader and tour-point focus |
| `js/nutrient.js`, `data/nutrient-fate.json`, `css/nutrient.css` | Absorption, Signal regulation and Nutrient fate: SVG drawing code, the text, flows and 110 references, and the styles scoped to `.nf` |
| `js/tissue3d.js` | Schematic tissue, organelle and atom models (27 tissues, 10 organelles, 10 atoms) |
| `packages/cell-3d/` | Reusable npm package `@isaac070405/cell-3d`: cell layout (`src/model.js`, pure maths) and Three.js view (`src/view.js`) |
| `js/cellmodel.js`, `js/cell3d.js` | Re-exports of the package, so site imports keep working |
| `spike/molstar.html` | Stage 1 Mol* spike page |
| `scripts/check-data.mjs` | Stage 2 and 3 gate: citations resolve, none pending, model volumes within 2 points, organelle, atom and protein-location data consistent |
| `scripts/build-subunits.py` | Builds `data/subunits.json` from the mmCIF header of each catalog structure plus UniProt |
| `scripts/build-protein-location.py` | Builds `data/protein-location.json` from an HPA export plus UniProt |
| `vendor/` | Self-hosted Three.js and Mol* builds |
| `anatomy/` | Imported 3D Anatomy Model (stage 5), served at `/anatomy/`, no design system; see `anatomy/NOTICE.md` for licences. `anatomy/docs/` holds the model's wiki pages (Home, Interface, layers, 13 system pages) |
| `.design/cell-atlas/` | Design brief, information architecture, build tasks |
| `docs/DATA.md` | Schema of the data files and how to add a value |
| `docs/4UG0-summary.md` | Structural summary of the human 80S ribosome (4UG0): validation, per-chain fit, nomenclature |
| `CHANGELOG.md`, `CONTRIBUTING.md`, `SUPPORT.md`, `SECURITY.md`, `ACCESSIBILITY.md`, `CODE_OF_CONDUCT.md` | Project history and community files |
| `THIRD_PARTY_NOTICES.md` | Licences of vendored libraries and models |
| `data/catalog.json` | Cells with volume fractions, compartments, structures |
| `data/citations.json` | Shared citation registry (`verified` or `pending`) |
| `data/tour-points.json` | Module B preset views for 5XTD, 1ZOY, 1BE3, 1OCC, 4UG0, 1TQN, 1W0E, 1ZUM, 1MAZ, 1G5M, 2IMS, 1F16, 2PQK, 1CAG and 3SN6, with citations |
| `data/anatomy.json`, `data/tissues.json` | System, organ and tissue lists for the anatomy levels |
| `data/bcl2-compare.json` | Bcl-2 family table in Compare, built by `scripts/build-bcl2-compare.py` |
| `data/atlas-tables.json` | Human Protein Atlas 26.0 gene counts per organelle location and genes of seven tissue categories with chromosome position, protein class, function and tissue and cell type |
| `data/subunits.json` | Polymer entities of the 19 catalog structures (copies, length, UniProt accession, gene and name), shown in the Module B subunit list |
| `data/protein-location.json` | HPA and UniProt subcellular location for 167 genes, 75 shown (Approved HPA and UniProt) |
| `data/membrane-model.json` | Membrane protein point clouds, footprints and patch layouts for the three membrane organelle models (lazy loaded), built by `scripts/build-membrane-model.py` |
| `data/organelles.json`, `data/atoms.json` | Organelle and atom models for the Organelle and Atom levels |
| `data/links.json` | Shared link keys `anat:` `tis:` `cell:` `pdb:` `spec:` `diag:` `ent:` `org:` `sys:` `atom:` |
| `data/i18n.json` | All interface text in `en` and `zh-Hant` |

## Check the data

```bash
node scripts/check-data.mjs
```

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

The page fetches JSON, so opening `index.html` straight from disk does not work.

## Roadmap

Each stage has a pass condition. The next stage starts only after it passes.

| Stage | Work | Pass condition |
| --- | --- | --- |
| 0. Shell | HUD, scale navigator, state controller, i18n, links.json, citations.json | Live on GitHub Pages ✅ |
| 1. Technical spike | One page loads Mol* with 5XTD; test whether `<sr-mol>` and `<pdb-slot>` read 4UG0 | Displays on GitHub Pages and rotates on a phone. Built; needs a check on the live site and a phone (RCSB is unreachable from the build sandbox) |
| 2. Data | Data tables for the four first-release cell types, cross-layer index, full links.json | "Pending check" count is zero. The 97 citations are verified; the open data items below stay open |
| 3. Module A | Procedural Three.js cell, side-by-side compare, clipping plane, organelle pick, data card | Organelle volume ratios match the data table within 2 percentage points. Passes in `node scripts/check-data.mjs`; cardiomyocyte and plant outlines are too crowded to draw without overlap |
| 4. Module B | Mol* viewer, preset tour points, mitochondrion → Complex I and rough ER → ribosome jumps | One full cell → atom → cell round trip without stutter. Viewer, tour points and jumps are built. Cards show protein location (Human Protein Atlas, UniProt) for 75 genes of the structures. The subunit list with UniProt links is built (`data/subunits.json`); colouring modes are not built |
| 5. Platform integration | New section in the Human Biology home page; `?part=` deep link in the 3D model; jump buttons in Histology and Specimen Room | Body → tissue → cell → molecule chain works end to end. 3D model copied into `anatomy/`. Home page section and Histology / Specimen Room jumps dropped; only the 3D model and a `?part=` link from the cell views remain |
| 6. Polish | HUD layout, light and dark modes, three language modes, mobile, source cards | Every number on every screen has a citation |

### Releases

| Release | Cells | Structures |
| --- | --- | --- |
| 1 | Hepatocyte, enterocyte, skeletal / cardiac / smooth muscle, plant cell | 5XTD Complex I, 4UG0 80S ribosome, 1TQN and 1W0E cytochrome P450 3A4 (1W0E ligand-free), 1ZUM ALDH2*2, 3SN6 β2 adrenergic receptor with Gs, and the Bcl-2 family structures 1MAZ BCL-XL, 1G5M BCL-2, 2IMS BAK, 1F16 BAX, 2PQK MCL-1, and the collagen-like peptide 1CAG; candidates ATP synthase, nuclear pore complex, GLUT / SGLT1 |
| 2 | Sperm and egg, neurone types | Further Bcl-2 family members, other adrenergic receptor subtypes |
| Candidates | Parietal cell, intestinal L cell, brown adipocyte, bone cell, type II pneumocyte | ALDH2, GLP-1, lactase, HMG-CoA reductase, H⁺/K⁺-ATPase, UCP1 |

### Data to collect before stage 2 (18 items)

Cell data
- [x] Enterocyte organelle volume fractions (Buschmann & Manke 1981, hamster jejunum, EM stereology)
- [x] Skeletal, cardiac and smooth muscle organelle volume fractions (Larsen 2012; Barth 1992; Gabella 1976, EM stereology)
- [x] Plant mesophyll organelle volume fractions (Winter, Robinson & Heldt 1994, spinach leaf)
- [x] Hepatocyte compartment percentages checked one by one (Alberts MBoC Table 12-1, latest edition)
- [x] Organelle size ranges and function text (PubMed and SciSpace sources in place of Alberts and Lodish, which were not reachable). Open gaps: absolute vacuole size, function text for perinuclear space (tracked in #27)
- [x] Protein subcellular location (Human Protein Atlas, UniProt): `data/protein-location.json`, 75 genes, shown in the Module B cards

Molecular structures
- [ ] Human ATP synthase PDB ID (RCSB PDB)
- [ ] GLUT2, GLUT5, SGLT1 PDB IDs (RCSB PDB)
- [ ] Nuclear pore complex PDB or EMDB ID (RCSB PDB, EMDB)
- [x] Bcl-2 family and β2 adrenergic receptor PDB IDs (RCSB PDB): 1MAZ, 1G5M, 2IMS, 1F16, 2PQK and 3SN6
- [ ] Lactase, HMG-CoA reductase, H⁺/K⁺-ATPase, UCP1 PDB IDs (RCSB PDB)
- [ ] Rubisco / photosystem II, voltage-gated sodium channel, dynein PDB IDs (RCSB PDB)
- [ ] Bacterial 50S ribosome with macrolide bound, to compare with 4UG0 (RCSB PDB)
- [x] Literature locations of 5XTD and 4UG0 tour points: Q-site, Fe–S clusters, tRNA sites (Guo 2017 Cell; Khatter 2015 Nature)

Literature
- [ ] Latest evidence on metformin and Complex I (PubMed review)
- [ ] SGLT1, GLUT5, GLUT2 apical and basolateral distribution in enterocytes (physiology textbook or review)

Technical
- [x] Whether 4UG0 has a legacy .pdb file (RCSB download page): no, legacy PDB is disabled; use BinaryCIF
- [x] Latest Mol* version number and bundle size: npm `latest` is 5.13.1, the version in `vendor/molstar/`; bundle size under Sources already in use

## Decisions already made

- Mol* is the only molecule viewer; `<sr-mol>` (3Dmol.js) and `<pdb-slot>` will be replaced.
- The GitHub repo is the master copy of the 3D Anatomy Model.
- Human Biology home page TOP-01 is the master ALDH2 content; Specimen Room simplifies it.
- Final integrated version is edited in Claude and deployed to GitHub Pages.

## Open questions

- None on volume fractions. All six cells with volume fractions cite a verified source in `data/citations.json`.

## Cite

GitHub reads `CITATION.cff` and shows a "Cite this repository" button. The data sources are listed in `data/citations.json`.

## License

Code and data written for this repository are released under the MIT License (see `LICENSE`). Other material keeps its own terms, listed in `THIRD_PARTY_NOTICES.md`.

| Material | Terms |
| --- | --- |
| Site code, `data/` tables, `@isaac070405/cell-3d` | MIT |
| Three.js (`vendor/three/`, `anatomy/vendor/three/`) | MIT, licence text beside each copy |
| Mol* (`vendor/molstar/`) | MIT |
| PDB and EMDB structures loaded from RCSB | Archive terms, cited per entry in `data/citations.json` |
| `anatomy/assets/mni_brain*` | MNI template, licence not yet confirmed |
| Human Protein Atlas subcellular location (`data/protein-location.json`) | CC BY-SA 4.0 |
| Eye mesh | Removed (GPL-3.0-only source); the page draws a procedural eye |
| `CODE_OF_CONDUCT.md` | Adapted from the Contributor Covenant 2.1, CC BY 4.0 |

Published numbers belong to their authors. The site shows each value with its source and does not copy the papers' text or figures.

## Sources already in use

- BioNumbers BNID 110373, hepatocyte compartment volumes (values checked against Alberts MBoC; edition and table number to confirm).
- BioNumbers BNID 105782, mitochondria 22% of rat hepatocyte volume, Weibel et al. 1969 (verified).
- Guo et al. (2017) *Cell* 170:1247–1257, PDB 5XTD, EMD-6773 (verified).
- Khatter et al. (2015) *Nature* 520:640–645, PDB 4UG0 (verified).
- Shaanan (1983) *J Mol Biol* 171:31–59 (1HHO), Fermi et al. (1984) *J Mol Biol* 175:159–174 (2HHB), Hempstead et al. (1997) *J Mol Biol* 268:424–448 (2FHA), Wang et al. (2006) *Acta Crystallogr D* 62:800–806 (2FFX), Zhou et al. (2015) *Genes Dev* 29:2349–2361 (3JBT) and Chen et al. (2013) *Nucleic Acids Res* 41:8368–8376 (4HJE) (all verified).
- Holvec et al. (2024) *Nat Struct Mol Biol* 31:1251–1264, PDB 8QOI (verified).
- Vanden Broeck & Klinge (2023) bioRxiv 2023.03.14.532478, preprint (verified).

- Mol* 5.13.1 (npm, 2026-11-05): `molstar.js` 5.27 MB raw, about 1.5 MB gzipped; `molstar.css` 73 KB. Loaded only on the spike page.
