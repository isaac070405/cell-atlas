# Changelog

All notable changes to Cell Atlas are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The project has no version numbers yet, so entries are grouped by date. The `@isaac070405/cell-3d` package has its own version, currently 0.1.1.

Pull request numbers refer to https://github.com/isaac070405/cell-atlas/pull/.

## Unreleased

### Added
- Electron transport chain zoom views. Clicking a complex, coenzyme Q or cytochrome c zooms the diagram to it and draws its redox centres as ball-and-stick molecules at their positions in the structure: FMN, N3, N1b, N4, N5, N6a, N6b, N2 and N1a in complex I (PDB 5XTD), FAD, three Fe–S clusters, ubiquinone and heme b in complex II (1ZOY), the Rieske cluster and hemes bL, bH and c1 in complex III (1BE3, both halves of the dimer) and CuA, heme a, heme a3 and CuB in complex IV (1OCC). Edge to edge distances between neighbours are measured from the coordinates, and for complex I they reproduce the earlier values (6.7, 11.4, 11.4, 8.4, 14.8, 8.4 and 10.3 Å, 12.2 Å for N1a). A button follows the electron from centre to centre. NADH, succinate, ubiquinone and heme c are shown as single molecules; the Q sites of complex III and the NADH, succinate and ubiquinone poses are placed schematically (dashed). The Electron flow diagram (`electron-path`) is merged into this page: its parts, texts and sources moved to the chain, `?diagram=electron-path` links redirect, and `diag:electron-path` links now point to `diag:etc-pathway`. Adds `metabolic/data/centres.json`, `metabolic/scripts/build-redox-centres.py`, citations `grba-2020`, `beghiah-2026`, `iwata-1998` and `tsukihara-1996`, and checks for the zoom data in `metabolic/scripts/check-data.mjs`.
- The Electron transport chain diagram shows complexes I to V as lit side views of their structures (PDB 5XTD, 1ZOY, 1BE3, 1OCC, 6ZPO) instead of coloured boxes. The pictures (`metabolic/img/`) and click outlines (`metabolic/data/shapes.json`) are built from the C-alpha positions in `data/membrane-model.json` by `metabolic/scripts/build-complexes.py`. The diagram is relaid at about 1 unit per angstrom (viewBox 1120 by 470). Coenzyme Q and cytochrome c stay as ellipses, not to scale. The structures are from human, pig and cow, as the caption says.
- Six verified citations for the enterocyte sugar transporter review (issue 16): `ait-omar-2011`, `gouyon-2003`, `blakemore-1995`, `afshar-2021`, `jss-2011` and `caco2-2003`. They cover apical GLUT2 recruitment and its dispute, basolateral GLUT5 in human jejunum, and the apical SGLT1 and basolateral GLUT2 absorption model. Seven further sources were added as `pending` until read in full. `chaudhry-2012`, `paulussen-2023` and `physiome-2023` are now `verified`. `castello-1995`, `le-gall-2007` and `de-vito-2024` (renamed from `joim-2024-duodenal`; it reports GLUT5 higher in NAFLD and GLUT2 unchanged) are `verified` from the full text. Only `tarpey-1995` stays `pending` until its full text is read. `check-data.mjs` fails while they are pending.

### Removed
- The Diagram view (`js/diagram.js`, `data/diagrams.json`, the diagram menu and its styles and strings) and the citations only the diagrams used. The 12 pathway diagrams now live in [Pathway Diagrams](https://isaac070405.github.io/Diagrams/pathways/). `diag:` link chips open the new site in a new tab, and an old `?diagram=<id>&sel=<part>` URL redirects there.

### Changed
- Inner membrane card of the mitochondrion model adds the rotary mechanism of ATP synthase (120° steps, 40° and 80° substeps, 44° and 76° in F1 structures) from Bacillus PS3 cryo-EM structures. Adds citation `courbon-2022`.
- Inner membrane card of the mitochondrion model adds complex I (44 subunits, 7 mtDNA-encoded, 4 modules, 4 protons per cycle, about 100 Å Fe–S chain, 40% of the proton motive force, main superoxide source). Adds citation `giachin-2016`.
- Mitochondrial DNA card gives the genome of the 751-NA neuroblastoma line (GenBank MF737176.1, 16,566 bp, 13 protein genes, 2 rRNAs, 22 tRNAs, 1,136 bp D-loop) and its base composition counted from the record. Adds citation `zhang-2017`.
- Mitochondrion organelle model adds three parts: the TOM–VDAC2–PINK1 supercomplex on the outer membrane (PDB 9EIH, 3.1 Å, entity copy numbers read from the entry), the mitochondrial pyruvate carrier MPC1/MPC2 and the respiratory megacomplex I₂III₂IV₂ (140 subunits, 17.4 Å) on the inner membrane, all drawn not to scale. Adds citations `callegari-2025` and `sun-2025`, extends `guo-2017`, and organelle sources now list a model's own `cites` before its compartment citations (`js/tissue3d.js`, `js/app.js`).
- Ribosome (80S) organelle model now reads PDB 8QOI (human 80S, 1.9 Å, Holvec 2024) in place of 4UG0 (3.6 Å). It adds 292 Mg²⁺, 108 K⁺ and 8 Zn²⁺ ions, 101 2′-O-methylated nucleotides and 110 pseudouridines as three new parts, corrects the protein counts (42 large and 33 small subunit proteins, 6,556 and 4,884 Cα positions), and fits the 4UG0 E-site tRNA into the 8QOI frame because 8QOI has none. Adds citations `holvec-2024` and `vanden-broeck-2023` and a `cites` list on the model (`data/ribosome-model.json`, `scripts/build-ribosome-model.py`).
- Human Protein Atlas subcellular data uses only genes with reliability Approved: 92 Enhanced, Supported and Uncertain genes stay in `data/protein-location.json` with `used: false` and are not shown (75 genes shown), 12 genes read from the export instead of UniProt, and the organelle gene counts cover the 59 Approved Module B genes only.

### Added
- Metabolic Pathway Diagram site (`metabolic/`) moved back from the Diagrams repository: 11 maps, 58 citations and its data check. The header button is renamed Metabolic Pathway Diagram and opens it in the same tab; `diag:` links and old `?diagram=` links point to it. The Digestion diagram is replaced by the Absorption part of the Cell level.
- Smooth muscle group in Nutrient fate gets amino acids (arginine, nitric oxide and cGMP relaxation) and vitamin D, and cards on the calcium, potassium, magnesium, amino acid and vitamin D pages, with 6 new PubMed-checked references (105 to 110, 110 in total).
- README: terms Metabolic Pathway Diagram (Cell Atlas maps of metabolic reactions) and Pathway diagram (Diagrams editor for personal diagrams saved as images).
- Absorption, Signal regulation and Nutrient fate as three parts of the Cell level switch (`?view=absorption|signal|fate&nut=<part>`), drawn in the page from `js/nutrient.js`, `data/nutrient-fate.json` and `css/nutrient.css` (the standalone `nutrient-fate/index.html` and its iframe are gone) in place of the Digestion diagram. Cardiac, skeletal and smooth muscle are three separate groups in the body model (smooth muscle is new: potassium, calcium and magnesium). Cell cards open their own part with `nut:` links; the `diag:nutrient-absorption` link is removed.
- Three membrane organelle models (26 parts in total), one per patch, `membrane-pm`, `membrane-mito` and `membrane-ne`, built by one builder from a shared data file: the plasma membrane (β2 adrenergic receptor with Gs, GLUT1, SGLT1, Na⁺/K⁺-ATPase), the mitochondrial inner and outer membranes (complexes I to IV, ATP synthase, ADP/ATP carrier, TOM, VDAC) and the nuclear envelope (nuclear pore complex from PDB 7R5K with its fused pore membrane, SUN2-KASH1 from PDB 4DXR). Each protein is placed from its OPM coordinates (bilayer centre at z = 0, side checked by reference residues) so its transmembrane segments sit in the hydrophobic core and its domains lie on the correct face. Copies are packed without overlap and are not at measured density, the lipids are drawn as plates, and the SUN2 coiled coil and transmembrane helices are sketches. Adds citations `lomize-2012`, `deng-2014`, `kanai-2013`, `han-2022`, `wang-2020-tom`, `ujwal-2008`, `pinke-2020`, `pebay-peyroula-2003`, `mosalaganti-2022` and `sosa-2012` (`data/membrane-model.json`, `scripts/build-membrane-model.py`, `js/tissue3d.js`).
- Subunit list in the Module B "Subunit composition" panel: the polymer entities of the selected structure with copies, length and a link to the UniProt entry (19 structures, 81 entities for 4UG0, 44 for 5XTD). Entity names, chain counts and UniProt accessions come from each PDB mmCIF header, and gene and protein names from UniProt (`data/subunits.json`, `scripts/build-subunits.py`, citation `uniprot-subunits`). UniProt merged P0CW22, P01922 and P02023, so they read P08708, P69905 and P68871. Two deleted accessions in 5XTD (X5BVZ3, B2XJG5) stay unlinked. `scripts/check-data.mjs` checks the file.
- A-site tRNA, P-site tRNA, mRNA, eEF1A, eEF2 and eIF5A parts on the Ribosome (80S) organelle model. Only entities with source organism Homo sapiens are used, except the synthetic mRNA. The A-site tRNA, P-site tRNA, mRNA and eEF1A (443 Cα) come from PDB 8G60 (codon recognition state, 2.9 Å, Holm et al. 2023), eIF5A (150 Cα) from PDB 8G61 and eEF2 (846 Cα) from PDB 6Z6M (Wells et al. 2020). Each is fitted onto the 8QOI rRNA by `icp` in `scripts/build-ribosome-model.py`, started from the four principal-axis alignments: 4.4 Å root-mean-square on the C4′ atoms for 8G60, 4.8 Å for 8G61 and 3.1 Å for 6Z6M on the 28S rRNA alone, because the 40S is rotated against the 60S in 6Z6M. The E-site tRNA fit reads 4.7 Å. The 8G61 tRNAs are *Escherichia coli* in the entry, so they are not used. No human eRF1 structure was found, and the rabbit 5LZV was left out. Adds citations `holm-2023` and `wells-2020` and the `trnaA`, `trnaP`, `mrna`, `eef1a`, `eef2` and `eif5a` clouds in `data/ribosome-model.json`.
- Primary transport proteins section in the Complex queue: human oxyhemoglobin (1HHO), deoxyhemoglobin (2HHB) and ferritin H (2FHA) and L (2FFX) chains. A structure's optional `group` in `data/catalog.json` opens a titled section (`section.transport` in `data/i18n.json`). Adds citations `shaanan-1983`, `fermi-1984`, `hempstead-1997` and `wang-2006`.
- Cell death complex organelle model: the Apaf-1 apoptosome with seven cytochrome c (PDB 3JBT) beside the p53 core domain tetramer on the BAX response element DNA (PDB 4HJE), drawn as thinned Cα clouds and a C4′ DNA trace with four clickable parts. The two entries are separate structures placed side by side. Adds citations `zhou-2015` and `chen-2013` (`data/cell-death-model.json`, `scripts/build-cell-death-model.py`).
- Header button to Pathway Diagrams (`nav.pathways`), and `diag:nutrient-fate` links on the enterocyte, hepatocyte, skeletal myocyte and cardiomyocyte cards. The Nutrient fate page now lives in [Pathway Diagrams](https://isaac070405.github.io/Diagrams/pathways/nutrient-fate/); its first copy in this repository (#89) is removed.
- Bcl-2 family table: larger type, taller rows and wider text, and the cell colour legend is hidden in that table.
- Ribosome (80S) organelle model drawn from the deposited coordinates of PDB 4UG0: 60S and 40S ellipsoids on their principal axes, thinned rRNA and protein positions, 5S and 5.8S rRNA, and the E-site tRNA (`data/ribosome-model.json`, `scripts/build-ribosome-model.py`).
- Expressed-protein tables (100 genes each) for skeletal muscle, heart muscle, smooth muscle, adipose tissue and brain, on the skeletal myocyte, cardiomyocyte, smooth myocyte, white adipocyte and nervous tissue cards, and the intestine table on the enterocyte card too. Tissue cards list the Atlas citation in the sources panel. `data/atlas-tables.json` now holds one line per gene.
- The 100 liver genes with the highest RNA tissue specificity (845 in the Atlas 26.0 liver category) on the hepatocyte cell card, with chromosome position, protein class, molecular function and tissue and cell type (`data/atlas-tables.json`).
- Human Protein Atlas gene counts per location on the organelle cards (10 models) and the 100 intestine genes with the highest RNA tissue specificity (12 open, the rest behind a button) on the simple columnar epithelium card, with chromosome position, protein class, molecular function and tissue and cell type (`data/atlas-tables.json`, `scripts/build-atlas-tables.py`, citation `hpa-tissue`).
- Gene details from the Atlas tissue export on the location card: description, chromosome and position, protein class, molecular function, tissue and cell type immunohistochemistry (`info` in `data/protein-location.json`, `scripts/build-gene-info.py`). 2 of 167 genes match the export (LCT, SLC5A1).
- Human Protein Atlas credit and a per-gene link on each Atlas location card (`https://v##.proteinatlas.org/<Ensembl ID>-<gene>/subcellular`), as the Atlas licence requires. `hpaVersion` in `data/protein-location.json` sets ##; it is 26 (Atlas 26.0, released 2026-11-11, Ensembl 109).
- Distances for complexes II, III and IV in the electron flow diagram, measured from deposited coordinates: complex II from porcine 1ZOY (6.9 to 11.0 Å edge to edge, plus heme b), the two b hemes of complex III from bovine 1BE3 (8.1 Å) and complex IV from bovine 1OCC (CuA to heme a 11.7 Å, heme a to a3 4.6 Å, heme a3 iron to CuB 4.7 Å). The Rieske head domain moves between crystal forms, so it has no distance. Adds Module B structures 1ZOY, 1BE3 and 1OCC with 14 tour points and two citations (Iwata 1998, Tsukihara 1996).
- Electron flow diagram (`?diagram=electron-path`): the path of electrons centre by centre through complexes I to IV (NADH, FMN, N3, N1b, N4, N5, N6a, N6b, N2 and ubiquinone in complex I, with the N1a side branch; FAD and three Fe–S clusters in II; Rieske, heme c1, heme bL and bH and the Q cycle in III; cytochrome c, CuA, heme a and heme a3–CuB to oxygen in IV). The complex I distances (6.7 to 14.8 Å edge to edge) are measured from the 5XTD coordinates, and each centre links to its 5XTD tour point. Adds 9 citations, including the Bender chapter on oxidative phosphorylation.
- Protein location for 3SN6: ADRB2 (HPA, Supported: plasma membrane) now points to this structure, and its Gs partners GNAS, GNB1 and GNG2 are filled from UniProt (annotated, mainly cell membrane). Four new location names have Traditional Chinese labels.
- Module B structure 3SN6 (human β2 adrenergic receptor with Gs, X-ray 3.2 Å, Rasmussen et al. 2011) with four preset views read from the deposited coordinates (agonist BI-167107, Asp113, the receptor and Gαs), linked both ways with the adrenergic receptor diagram (β receptor and Gs parts).
- Protein synthesis diagram (`?diagram=protein-synthesis`): transcription (initiation, elongation, termination, RNA processing, mature mRNA) in the nucleus and translation (43S complex, scanning, 80S assembly, elongation, termination) in the cytosol, with the 80S ribosome part linked to PDB 4UG0 and 4UG0 linked back. Adds 9 verified citations.
- Adrenergic receptor signalling diagram (`?diagram=adrenergic`): α1 (Gq/11, phospholipase C, IP3 and DAG, Ca²⁺ and PKC), α2 (Gi/o, adenylyl cyclase inhibition, Gβγ) and β (Gs, cAMP, PKA and EPAC), plus GRK and β-arrestin internalisation and signalling. Adds 7 verified citations.
- Module B structure 1W0E (human cytochrome P450 3A4, ligand-free, X-ray 2.8 Å, Williams et al. 2004) with heme and Cys442 tour points read from the deposited coordinates, location data shared with 1TQN (`also` in `protein-location.json`), and two citations (Williams 2004, Sevrioukova & Poulos 2013). A structure's `cite` may now be a list.
- Fourth diagram, `?diagram=respiration`: cellular respiration from glycolysis in the cytosol (glucose to two pyruvate, net 2 ATP and 2 NADH) through pyruvate entry and the pyruvate dehydrogenase complex to the eight intermediates of the TCA cycle in the matrix, with the NADH and FADH₂ node linked to the electron transport chain diagram and Complex I linking back. Adds 5 verified citations.
- Third diagram, `?diagram=apoptosis`: extrinsic (death ligand, receptor, FADD and the DISC, caspase-8) and intrinsic (stress, BH3-only proteins, BCL-2 family at the mitochondrion, MOMP, cytochrome c, apoptosome, caspase-9) apoptosis meeting at the executioner caspases. BCL-2, BCL-XL, MCL-1, BAX and BAK link to their Module B structures, and those structures link back. Adds 7 verified citations, an inhibition arrow type, and several `links` per node.
- Diagram menu above the viewport on every level, so each diagram opens in one click. Diagram labels now shrink to fit their box, arrowheads keep a fixed size, and arrows no longer cross parts in the electron transport chain.
- Second diagram, `?diagram=nutrient-absorption`: digestion and absorption of carbohydrate, protein and fat in the small intestine, from luminal enzymes and brush border enzymes through enterocyte transporters to the blood capillary (sugars and amino acids) or the lacteal (chylomicrons). It has 21 clickable parts, 8 verified citations, and a chip on the enterocyte card. The diagram legend is now set per diagram in `data/diagrams.json`.
- Diagram view (`?diagram=etc-pathway`) for the Diagram Workspace link: a clickable SVG of the electron transport chain (complexes I to IV, coenzyme Q, cytochrome c, ATP synthase, electron and proton flow) with a card and sources per part, opened from the `diag:etc-pathway` chip on PDB 5XTD. Adds `data/diagrams.json`, `js/diagram.js` and three verified citations.
- Epithelial overview model: lamina lucida, lamina densa, tight junction, adherens junction, desmosome, gap junction, hemidesmosome, stereocilia, cilia and microtubule as separate clickable parts. They replace the combined cell junction and basal lamina parts, and the apical part is now microvilli only. Connective tissue model: mast cell and mesenchymal stem cell (`data/tissues.json`, `js/tissue3d.js`). Reticular fibre and ground substance parts already existed and have longer descriptions. 13 verified review and primary papers (Scite check) are cited on 14 of these parts, and descriptions were trimmed to what the cited abstracts support.
- Tissue models for blood (plasma, red cells, five white cell types, platelets), white, brown and beige adipocytes, fibroblast and osteocyte, listed under connective tissue (`data/tissues.json`, `js/tissue3d.js`).
- BID, BIM, BIK and BOK in the Bcl-2 family table in Compare, with a new "BH3 peptide only" row. None has a Module B structure yet, so their headers are not links. BIK has no PDB entries and shows dashes for resolution and years.
- Bcl-2 family table in the Compare view (`?view=compare&cmp=bcl2`): BCL-2, BCL-XL, MCL-1, BAX and BAK with PDB entries by method, best resolution and release years, linked to their Module B structures (`data/bcl2-compare.json`, `scripts/build-bcl2-compare.py`). A Cells / Bcl-2 family switch sits at the top of Compare.
- Collagen types I to III and elastin: Module B structure 1CAG (collagen-like triple helix peptide, 1.85 Å, with a tour point on the Gly→Ala substitution), location entries for COL1A1, COL1A2, COL2A1, COL3A1 and ELN (UniProt P15502, 164 genes), and cited text on the collagen and elastic fibre parts of the connective tissue model. Tissue parts can now carry a `cite` list, shown in the Sources panel when the part is selected. Sources: Shoulders & Raines 2009, Samad & Sikarwar 2016, Moroy et al. 2005, Bella et al. 1994.
- Module B structure 2PQK (human MCL-1 with a Bim BH3 peptide, 2.0 Å) with a verified citation (Fire et al. 2010), one tour point (the Bim BH3 peptide, centroid read from the deposited coordinates), links to hepatocyte, cardiomyocyte and skeletal myocyte, and the MCL1 location entry moved from `candidate` to 2PQK.
- General eukaryotic cell (`eukaryote-general`): a schematic animal cell drawn after a textbook figure, with 17 clickable parts. It has no measured volume fractions and no source chip (`data/tissues.json`, `js/tissue3d.js`).
- Protein subcellular location for the Bcl-2 structures: BCL2, BCL2L1 and BAX (HPA) now point to 1G5M, 1MAZ and 1F16, and BAK1 (UniProt, experimental evidence: mitochondrion outer membrane) is added for 2IMS, making 159 genes.
- Module B structures for the Bcl-2 family: 1MAZ (human BCL-XL, 2.2 Å), 1G5M (human BCL-2, NMR), 2IMS (human BAK, 1.48 Å) and 1F16 (human BAX, NMR), each with a verified citation and links to hepatocyte, cardiomyocyte and skeletal myocyte. The mitochondrion outer membrane part links to 2IMS. Each has one tour point read from the deposited coordinates: BCL-XL and BCL-2 loop ends, the BAK zinc ion and BAX helix α9. The full PDB catalogue is in `data/bcl2-family/`.
- Human Protein Atlas subcellular location for 158 genes of the Module B structures, with 19 genes missing from the HPA export filled from UniProt (`data/protein-location.json`, `scripts/build-protein-location.py`) (#59, #60).
- Cell type colour legend, view buttons and cross-section for the system and tissue levels, and epithelial, neuroglia and neuron tissue models (#49, #50, #51).
- Traditional Chinese names for the embedded 3D Anatomy Model: all 2,348 structure labels, group headings, systems and the 14 layers follow the EN / 繁 / 雙語 switch, and the search box accepts Chinese (`anatomy/zh-hant.js`).
- Tissue models: eight epithelial subtypes, six neuroglia and three neuron types; the tissue picker is grouped by type and connective tissue parts are grouped as ground substance, fibres and cells.
- Organelle level: schematic 3D models of mitochondrion, nucleus, rough ER and Golgi apparatus, with parts, cited sizes and links to PDB 5XTD and 4UG0.
- Atom level: ball-and-stick water, ammonia and methane with element radii (Cordero 2008, Bondi 1964).
- Module B structures 1TQN (human cytochrome P450 3A4, 2.05 Å) and 1ZUM (human ALDH2*2, 2.10 Å) with tour points read from the deposited coordinates.
- Organelle models: lysosome, peroxisome, microfilament, intermediate filament, microtubule, centrosome.
- Atom models: ATP, ADP, NADH, xanthine, purine, pyrimidine (computed conformers) and a [4Fe-4S] cluster; NADH and the cluster link to PDB 5XTD.
- `scripts/check-data.mjs` checks the new models.

### Fixed
- Opening a structure, cell or level from a diagram card now leaves the diagram view. Before, the structure chips in diagram cards changed state but the diagram stayed on screen.

### Changed
- The "Histology" link target is now "Tissue" and `tis:` links open the Tissue level.
- Anatomy sex and skin tone preferences are whitelisted and stored as literals (#56, #58).
- README, `docs/DATA.md` and the wiki pages in `anatomy/docs/` now match the current data (45 citations, 21 tissues, eight levels).
- Removed `anatomy/assets/eye.glb` (GPL-3.0-only, incompatible with the MIT licence); the procedural eye is drawn instead.
- Added the Three.js MIT licence text to `vendor/three/LICENSE`.

### Added
- Issue forms for bug reports, data or citation errors and feature requests, plus `config.yml` that turns blank issues off (#40).
- `CITATION.cff`, `SUPPORT.md`, `CHANGELOG.md` and a LICENSE badge in the README (#40).
- `THIRD_PARTY_NOTICES.md`, `docs/DATA.md`, `.editorconfig`, `.github/CODEOWNERS` and `.github/dependabot.yml` (#40).

## 2026-11-11

### Added
- `CODE_OF_CONDUCT.md`, adapted from Contributor Covenant 2.1, and a pull request template (#39).
- `CONTRIBUTING.md` with setup, checks, data rules and pull request steps (#37).
- `SECURITY.md` and `ACCESSIBILITY.md` (#35).
- Body group, focus mode for the system and organ levels, heart parts, a cell cross-section, and afferent and efferent pathways in the embedded 3D Anatomy Model (#38).
- Stage 5: the 3D Anatomy Model in `anatomy/`, system, organ and tissue levels, the E. coli cell and the bacteriophage T4 virus (#30).
- `@isaac070405/cell-3d` npm package with a publish workflow, extracted from the site code (#33).
- Module B tour points for 5XTD and 4UG0, wired into the preset views (#22, #25).
- Organelle size ranges and function text with citations, including rat hepatocyte mitochondria, peroxisome and nucleus sizes, a second lysosome size, perinuclear space width and cytosol function text (#24, #28, #29, #31).

### Changed
- README current state, roadmap status and files table now match the built features (#34, #35).
- Volume-fraction data items ticked in the README, and the Mol* version item recorded as 5.13.1 (#35, #37).
- Nucleus function source replaced (#29).

### Fixed
- Hepatocyte citation record: year, data source name and table number flag (#21, #23).
- The 3D Anatomy Model no longer requests body meshes that are not in the repository (#36).
- Formatting of the `LICENSE` file (#32).

## 2026-11-10

### Added
- Stages 1 to 3: Mol* spike page, `scripts/check-data.mjs` data gate, and the procedural 3D cell with cutting plane and organelle picking (#20).

## 2026-11-03

### Added
- Four-cell compare view, volume-fraction chart and two-way links (#19).

## 2026-11-01

### Added
- Site shell: log-scale navigator, state controller, English / Traditional Chinese / bilingual switch, shared data files and the roadmap.
- MIT license section in the README and the first GitHub Pages build.
