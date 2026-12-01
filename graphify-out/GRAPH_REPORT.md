# Graph Report - cell-atlas  (2026-12-01)

## Corpus Check
- 138 files · ~228,604 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 15 file(s) not represented in the graph (top: (none) 6, .whl 3, .csv 2)

## Summary
- 944 nodes · 1729 edges · 61 communities (48 shown, 13 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 71 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- app cluster
- index cluster
- misc cluster
- README cluster
- package cluster
- anatomy-part1 cluster
- model cluster
- anatomy-part2 cluster
- anatomy-fit cluster
- anatomy-extras cluster
- anatomy-alveolus cluster
- publish-cell-3d cluster
- tissue3d cluster
- anatomy-lymph cluster
- anatomy-tooth cluster
- anatomy-part1 cluster 2
- regions cluster
- q-and-a cluster
- bug_report cluster
- impeccable-asset-producer cluster
- camera-tools cluster
- explode cluster
- DATA cluster
- index cluster 2
- data-and-sources cluster
- data_error cluster
- feature_request cluster
- molview cluster
- DESIGN_BRIEF cluster
- ideas cluster
- show-and-tell cluster
- anatomy-head cluster
- anatomy-part2 cluster 2
- search cluster
- layers cluster
- 4UG0-summary cluster
- anatomy-part2 cluster 3
- dependabot cluster
- README cluster 2
- pins cluster
- 4ug0-overview cluster
- derive cluster
- config cluster
- anatomy-part2 cluster 4
- anatomy-part2 cluster 5
- embed cluster
- tree cluster
- explode-slider cluster
- requirements cluster
- impeccable-documenter cluster
- impeccable-manual-edit-appli cluster
- perf cluster
- shortcuts cluster
- snapshot cluster
- anatomy-part2 cluster 6
- zh-hant cluster
- impeccable-documenter.agent cluster
- impeccable-finish-reviewer.a cluster
- package cluster 2
- _Footer cluster
- impeccable-asset-producer.ag cluster

## God Nodes (most connected - your core abstractions)
1. `V()` - 39 edges
2. `reg()` - 38 edges
3. `html()` - 35 edges
4. `render()` - 33 edges
5. `buildOral()` - 26 edges
6. `buildNeck()` - 22 edges
7. `Home` - 22 edges
8. `createTissueView()` - 21 edges
9. `esc()` - 20 edges
10. `README: Cell Atlas` - 20 edges

## Surprising Connections (you probably didn't know these)
- `vp-mol Mol* viewport` --semantically_similar_to--> `Mol* spike page`  [INFERRED] [semantically similar]
  index.html → spike/molstar.html
- `3D Anatomy Model import notice` --semantically_similar_to--> `eye.glb removed (GPL-3.0-only)`  [INFERRED] [semantically similar]
  anatomy/NOTICE.md → THIRD_PARTY_NOTICES.md
- `Pathway Diagrams site` --shares_data_with--> `index.html Cell Atlas shell`  [INFERRED]
  docs/DATA.md → index.html
- `three.js import map (vendor/three)` --semantically_similar_to--> `three.js peer dependency`  [INFERRED] [semantically similar]
  index.html → packages/cell-3d/README.md
- `Pull request template` --conceptually_related_to--> `Design Brief: Cell Atlas`  [INFERRED]
  .github/pull_request_template.md → .design/cell-atlas/DESIGN_BRIEF.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **13 body system wiki pages** — anatomy_docs_system_skin, anatomy_docs_system_subcutaneous_fat, anatomy_docs_system_skeletal, anatomy_docs_system_muscular, anatomy_docs_system_circulatory, anatomy_docs_system_respiratory, anatomy_docs_system_digestive, anatomy_docs_system_urinary, anatomy_docs_system_reproductive_male, anatomy_docs_system_reproductive_female_and_breast, anatomy_docs_system_eye_and_ear, anatomy_docs_system_endocrine_thyroid_parathyroid_thymus, anatomy_docs_system_nervous [EXTRACTED 1.00]
- **Cell Atlas design brief, IA and task list** — design_cell_atlas_design_brief, design_cell_atlas_information_architecture, design_cell_atlas_tasks [EXTRACTED 1.00]
- **Cell Atlas index.html viewports** — index_vp_cell, index_vp_mol, index_vp_tissue, index_vp_anatomy, index_vp_compare [EXTRACTED 1.00]
- **Repository community and policy files** — code_of_conduct, contributing, security, support, accessibility [EXTRACTED 1.00]
- **Data files validated by check-data.mjs** — scripts_check_data, docs_data_catalog_json, docs_data_citations_json, docs_data_links_json, docs_data_bcl2_compare_json [EXTRACTED 1.00]
- **Impeccable review/production subagents** — _claude_agents_impeccable_asset_producer, _claude_agents_impeccable_documenter, _claude_agents_impeccable_finish_reviewer, _claude_agents_impeccable_manual_edit_applier, _claude_agents_impeccable_motion_reviewer [EXTRACTED 1.00]
- **Components of human 80S ribosome in 4UG0** — docs_4ug0_overview_60s_subunit, docs_4ug0_overview_40s_subunit, docs_4ug0_overview_met_trnai [EXTRACTED 1.00]
- **Layer, peel and explode view controls** — anatomy_body_layers_14, anatomy_peel_layers_slider, anatomy_exploded_view_slider, anatomy_explode_mode [INFERRED 0.75]
- **Anatomy model parts listings** — anatomy_docs_anatomical_model_contents, anatomy_docs_anatomical_structures_by_body_system, anatomy_docs_anatomy_review_additions [INFERRED 0.85]
- **Impeccable shipped subagents run at finish** — github_agents_impeccable_finish_reviewer_agent, github_agents_impeccable_documenter_agent, github_agents_impeccable_asset_producer_agent, github_agents_impeccable_motion_reviewer_agent, github_agents_impeccable_manual_edit_applier_agent [INFERRED 0.85]
- **4UG0 ribosome data and docs** — docs_4ug0_summary_pdb_4ug0, docs_data_ribosome_model_json, docs_data_tour_points_json [INFERRED 0.85]

## Communities (61 total, 13 thin omitted)

### Community 0 - "app cluster"
Cohesion: 0.07
Nodes (82): atlasOne(), atlasOrganelle(), atlasTable(), atlasTables(), atlasTissue(), AXIS_KEYS, card(), grouped() (+74 more)

### Community 1 - "index cluster"
Cohesion: 0.07
Nodes (54): Anatomical directions guide, Approximate model disclaimer, 14 body layers, skin to bone, Brachial plexus, Brain axial series (MRI/Atlas), Cell Atlas embedding (body, system, organ levels), Cranial nerves CN I-XII, Cross-section hidden in explode mode (+46 more)

### Community 2 - "misc cluster"
Cohesion: 0.07
Nodes (14): main(), solid_to_mesh(), largest(), main(), surface(), classify(), largest_component(), main() (+6 more)

### Community 3 - "README cluster"
Cohesion: 0.06
Nodes (46): Accessibility statement, Known accessibility limits (desktop only, no 3D keyboard, contrast unmeasured), WCAG 2.2 AA goal (unaudited), Anatomical Model Contents, anatomy-extras.js additions after anatomy review, 14 body layers, skin to bone (layers.js), Explode mode and selection tab, Anatomical Structures by Body System (+38 more)

### Community 4 - "package cluster"
Cohesion: 0.05
Nodes (37): download(), notifyExport(), ThreeDStage, description, exports, ./model, ./view, files (+29 more)

### Community 5 - "anatomy-part1 cluster"
Cohesion: 0.06
Nodes (38): BL, bone(), box(), cap(), CC, colonS(), CR, F (+30 more)

### Community 6 - "model cluster"
Cohesion: 0.08
Nodes (29): buildModel(), capsuleVolume(), clamp(), contains(), crowded(), ends(), len3(), norm() (+21 more)

### Community 7 - "anatomy-part2 cluster"
Cohesion: 0.06
Nodes (26): AX, bms, cam, clip, FATG, LAYERS, LEG, lifeEnv (+18 more)

### Community 8 - "anatomy-fit cluster"
Cohesion: 0.22
Nodes (29): add(), blob(), curve(), cutOut(), drop(), DS, find(), ga() (+21 more)

### Community 9 - "anatomy-extras cluster"
Cohesion: 0.10
Nodes (21): bellyM(), cen(), FA, FIB, LIG, lig(), loft(), LYM (+13 more)

### Community 10 - "anatomy-alveolus cluster"
Cohesion: 0.09
Nodes (26): alvG, art, arterioleM, axisTube(), B0, blue, capM, cartM (+18 more)

### Community 11 - "publish-cell-3d cluster"
Cohesion: 0.10
Nodes (20): NODE_AUTH_TOKEN, jobs, publish, name, on, push, permissions, contents (+12 more)

### Community 12 - "tissue3d cluster"
Cohesion: 0.20
Nodes (18): createTissueView(), applyClip(), attachSlice(), buildAtoms(), cloneIntoSlice(), draw(), drawSlice(), epi() (+10 more)

### Community 13 - "anatomy-lymph cluster"
Cohesion: 0.19
Nodes (16): add(), bean(), chain(), deepC, mergeGeo(), nodeM, nodes(), nodesBoth() (+8 more)

### Community 14 - "anatomy-tooth cluster"
Cohesion: 0.15
Nodes (14): G, B0, edge(), layer(), lbl(), lerp(), m, mt() (+6 more)

### Community 15 - "anatomy-part1 cluster 2"
Cohesion: 0.20
Nodes (17): alveolus(), addFascia(), avValve(), chordae(), digit(), reg(), seg(), sheet() (+9 more)

### Community 16 - "regions cluster"
Cohesion: 0.18
Nodes (9): init(), frame(), plane(), reset(), restore(), say(), show(), VIEWS (+1 more)

### Community 17 - "q-and-a cluster"
Cohesion: 0.14
Nodes (13): description, label, options, placeholder, value, body, attributes, id (+5 more)

### Community 18 - "bug_report cluster"
Cohesion: 0.14
Nodes (13): description, label, options, placeholder, body, attributes, id, type (+5 more)

### Community 19 - "impeccable-asset-producer cluster"
Cohesion: 0.17
Nodes (10): Decision Comps job, Raster plate, Measured spec (.impeccable/build/spec.json), Transparent cutout vs opaque plate, Ceiling check against QUALITY BAR, Disposition vocabulary (recapture, rebuild, fix, ship), Check 0: evidence of valid captures, Fidelity element matrix (TYPE, MATERIAL, GROUND) (+2 more)

### Community 20 - "camera-tools cluster"
Cohesion: 0.24
Nodes (10): init(), boxOfLabel(), flyTo(), focusLabel(), hullFor(), hullGeometry(), setOutline(), step() (+2 more)

### Community 21 - "explode cluster"
Cohesion: 0.27
Nodes (12): COLS, init(), applySel(), buildLabels(), clearSel(), frame(), layout(), place() (+4 more)

### Community 22 - "DATA cluster"
Cohesion: 0.22
Nodes (13): DATA.md data files guide, anatomy.json, atlas-tables.json, atoms.json, bcl2-compare.json, bcl2-family PDB catalogue, catalog.json, citations.json (+5 more)

### Community 23 - "index cluster 2"
Cohesion: 0.17
Nodes (13): i18n.json, index.html Cell Atlas shell, Bilingual EN/zh-Hant UI, css/tokens.css and css/app.css, Info panels (chart, card, sources), vp-anatomy iframe, vp-compare viewport, vp-mol Mol* viewport (+5 more)

### Community 24 - "data-and-sources cluster"
Cohesion: 0.17
Nodes (11): description, label, value, body, attributes, id, type, validations (+3 more)

### Community 25 - "data_error cluster"
Cohesion: 0.17
Nodes (11): description, label, body, attributes, id, type, validations, description (+3 more)

### Community 26 - "feature_request cluster"
Cohesion: 0.17
Nodes (11): description, label, body, attributes, id, type, validations, description (+3 more)

### Community 27 - "molview cluster"
Cohesion: 0.33
Nodes (11): addSurface(), applyLook(), chainTest(), clearDomainParts(), getViewer(), hex(), inRange(), loadAssets() (+3 more)

### Community 28 - "DESIGN_BRIEF cluster"
Cohesion: 0.24
Nodes (10): Design Brief: Cell Atlas, Compare view (four cell types, shared 0-100% scale), Four cell types (hepatocyte, enterocyte, muscle, plant mesophyll), Project design system (css/tokens.css), Information Architecture: Cell Atlas, Content model (Cell, Fraction, Compartment, Structure, Citation, Edge), URL state patterns (?view, &muscle, ?cell, ?pdb), Build Tasks: Cell Atlas (+2 more)

### Community 29 - "ideas cluster"
Cohesion: 0.18
Nodes (10): description, label, body, attributes, id, type, validations, labels (+2 more)

### Community 30 - "show-and-tell cluster"
Cohesion: 0.18
Nodes (10): description, label, body, attributes, id, type, validations, labels (+2 more)

### Community 31 - "anatomy-head cluster"
Cohesion: 0.36
Nodes (9): add(), buildHead(), drop(), sd(), SIDES, tg(), tint(), M() (+1 more)

### Community 32 - "anatomy-part2 cluster 2"
Cohesion: 0.39
Nodes (9): buildIndex(), pick(), requestSlice(), setPin(), setSys(), setView(), showInfo(), trackPin() (+1 more)

### Community 33 - "search cluster"
Cohesion: 0.39
Nodes (8): ALIASES, init(), render(), search(), searchZh(), lev(), norm(), wait

### Community 34 - "layers cluster"
Cohesion: 0.36
Nodes (6): init(), layerOf(), LAYERS, MUSCLE, stem(), wait

### Community 35 - "4UG0-summary cluster"
Cohesion: 0.32
Nodes (8): 4UG0 structural summary, Chain inventory (81 chains), Khatter et al. 2015 Nature, Ribosomal protein nomenclature (Ban 2014), Human 80S ribosome (PDB 4UG0), Per-component Q-score fit, wwPDB validation metrics, tour-points.json

### Community 36 - "anatomy-part2 cluster 3"
Cohesion: 0.29
Nodes (7): avgN(), buildHemi(), buildWall(), classify(), cortexPos(), fold(), wallClass()

### Community 37 - "dependabot cluster"
Cohesion: 0.29
Nodes (6): interval, updates, directory, package-ecosystem, schedule, version

### Community 38 - "README cluster 2"
Cohesion: 0.29
Nodes (7): three.js import map (vendor/three), vp-cell 3D cell viewport, cell-3d README, buildModel, createCellView, GitHub Packages install flow, three.js peer dependency

### Community 39 - "pins cluster"
Cohesion: 0.47
Nodes (4): init(), add(), kill(), wait

### Community 40 - "4ug0-overview cluster"
Cohesion: 0.40
Nodes (6): 40S subunit: 18S rRNA and 33 proteins, 60S subunit: rRNA (28S, 5.8S, 5S) and 43 proteins, Human 80S ribosome 4UG0 overview figure (three orthogonal projections), Human 80S ribosome (PDB 4UG0, cryo-EM, 3.6 A), Met-tRNAi (E/E site), Front (x,y), Side (z,y), Top (x,z) projections of C4' and C-alpha positions

### Community 41 - "derive cluster"
Cohesion: 0.33
Nodes (5): links.json, tissues.json, deriveEdges(), mergeEdges(), PART_TO_MODEL

### Community 42 - "config cluster"
Cohesion: 0.33
Nodes (5): blank_issues_enabled, contact_links, about, name, url

### Community 43 - "anatomy-part2 cluster 4"
Cohesion: 0.40
Nodes (5): bmat(), closeBox(), renderSlice(), setAxis(), zset()

### Community 44 - "anatomy-part2 cluster 5"
Cohesion: 0.40
Nodes (5): ell(), openBox(), sliceSegs(), update(), updateMNI()

### Community 45 - "embed cluster"
Cohesion: 0.60
Nodes (4): init(), frame(), show(), wait

### Community 46 - "tree cluster"
Cohesion: 0.60
Nodes (4): init(), fill(), reveal(), wait

### Community 48 - "requirements cluster"
Cohesion: 0.50
Nodes (4): anatomy scripts requirements.txt, cadquery-ocp, nibabel, trimesh

## Knowledge Gaps
- **60 isolated node(s):** `Decision Comps job`, `Transparent cutout vs opaque plate`, `Measured spec (.impeccable/build/spec.json)`, `Never canonize craft-floor refusals`, `Shipped artifact is ground truth` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 346 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Human Anatomy Body Systems explorer (index.html)` connect `index cluster` to `package cluster`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **What connects `Decision Comps job`, `Transparent cutout vs opaque plate`, `Measured spec (.impeccable/build/spec.json)` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `app cluster` be split into smaller, more focused modules?**
  _Cohesion score 0.06788766788766788 - nodes in this community are weakly interconnected._
- **Why does `index.html Cell Atlas shell` connect `index cluster 2` to `app cluster`, `README cluster 2`, `layers cluster`, `DATA cluster`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `index cluster` be split into smaller, more focused modules?**
  _Cohesion score 0.0734006734006734 - nodes in this community are weakly interconnected._
- **Why does `createTissueView()` connect `tissue3d cluster` to `app cluster`, `package cluster`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Should `misc cluster` be split into smaller, more focused modules?**
  _Cohesion score 0.0734006734006734 - nodes in this community are weakly interconnected._