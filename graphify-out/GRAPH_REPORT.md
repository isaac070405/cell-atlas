# Graph Report - cell-atlas  (2026-12-01)

## Corpus Check
- Large corpus: 260 files · ~519,232 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder.

## Summary
- 2693 nodes · 6782 edges · 130 communities (111 shown, 19 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 281 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- live-browser cluster
- live-browser cluster 2
- app cluster
- live-browser cluster 3
- live-browser cluster 4
- live-browser cluster 5
- live-browser cluster 6
- anatomy-part2 cluster
- anatomy-part1 cluster
- modern-screenshot.umd cluster
- modern-screenshot.umd cluster 2
- index cluster
- misc cluster
- live-browser cluster 7
- live-browser cluster 8
- live-browser cluster 9
- live-browser cluster 10
- live-browser cluster 11
- live-browser cluster 12
- live-browser cluster 13
- live-browser cluster 14
- anatomy-fit cluster
- live-browser cluster 15
- live-browser cluster 16
- new-work cluster
- anatomy-extras cluster
- live-browser cluster 17
- live-browser cluster 18
- critique cluster
- anatomy-alveolus cluster
- anatomy-tooth cluster
- live-browser cluster 19
- live-browser cluster 20
- README cluster
- three-d-stage cluster
- live-browser-dom cluster
- live-browser-session cluster
- live-browser-dom cluster 2
- live-browser-session cluster 2
- tissue3d cluster
- index cluster 2
- package cluster
- model cluster
- document cluster
- anatomy-lymph cluster
- live-browser cluster 21
- live-browser cluster 22
- check-data cluster
- regions cluster
- critique cluster 2
- live cluster
- new-work-world cluster
- live-browser cluster 23
- q-and-a cluster
- bug_report cluster
- live-browser cluster 24
- colorize cluster
- camera-tools cluster
- explode cluster
- DATA cluster
- impeccable-finish-reviewer cluster
- SKILL cluster
- polish cluster
- data-and-sources cluster
- data_error cluster
- feature_request cluster
- impeccable-asset-producer cluster
- document cluster 2
- DESIGN_BRIEF cluster
- ideas cluster
- show-and-tell cluster
- publish-cell-3d cluster
- finish-reviewer cluster
- live cluster 2
- new-work-world cluster 2
- PRODUCT cluster
- ACCESSIBILITY cluster
- publish-cell-3d cluster 2
- adapt.native cluster
- layers cluster
- search cluster
- view cluster
- audit cluster
- animate cluster
- Anatomical Model Contents cluster
- DESIGN cluster
- 4UG0-summary cluster
- animate cluster 2
- hooks cluster
- harden cluster
- live-browser-ignores cluster
- dependabot cluster
- live-browser-ignores cluster 2
- adapt.native cluster 2
- delight cluster
- pins cluster
- 4ug0-overview cluster
- config cluster
- adapt cluster
- manual-edit-applier cluster
- layout cluster
- embed cluster
- tree cluster
- impeccable-documenter cluster
- new-work-comp cluster
- explode-slider cluster
- requirements cluster
- package cluster 2
- model.test cluster
- impeccable-manual-edit-appli cluster
- foundations cluster
- harden cluster 2
- hooks cluster 2
- new-work-comp cluster 2
- overdrive cluster
- perf cluster
- shortcuts cluster
- snapshot cluster
- overdrive cluster 2
- extract cluster
- extract cluster 2
- optimize cluster
- shape cluster
- zh-hant cluster
- operate cluster
- package cluster 3
- _Footer cluster
- engine-checksums cluster

## God Nodes (most connected - your core abstractions)
1. `V()` - 39 edges
2. `connectSSE()` - 38 edges
3. `connectSSE()` - 38 edges
4. `reg()` - 38 edges
5. `html()` - 35 edges
6. `setLiveState()` - 34 edges
7. `setLiveState()` - 34 edges
8. `showToast()` - 33 edges
9. `resumeSession()` - 33 edges
10. `showToast()` - 33 edges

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
- **Live mode flow** — _claude_skills_impeccable_reference_live, _claude_skills_impeccable_reference_live_setup, _claude_skills_impeccable_reference_generate [EXTRACTED 0.90]
- **Native platform variants (adapt, audit, android)** — _github_skills_impeccable_reference_adapt_native, _github_skills_impeccable_reference_audit_native, _github_skills_impeccable_reference_android [EXTRACTED 0.90]
- **Inline review agents** — _claude_skills_impeccable_reference_degraded_finish_reviewer, _claude_skills_impeccable_reference_degraded_motion_reviewer, _claude_skills_impeccable_reference_degraded_manual_edit_applier [EXTRACTED 0.90]
- **Visitor mode rule sets** — _claude_skills_impeccable_reference_mode_operate_operate_mode, _claude_skills_impeccable_reference_mode_persuade_persuade_mode, _claude_skills_impeccable_reference_mode_read_read_mode [EXTRACTED 0.90]
- **Critique pipeline (Assessment A, Assessment B, severity, persistence)** — _github_skills_impeccable_reference_critique_assessment_a, _github_skills_impeccable_reference_critique_assessment_b, _github_skills_impeccable_reference_critique_severity_p0_p3, _github_skills_impeccable_reference_critique_snapshot_persistence, _github_skills_impeccable_reference_critique_rubric [EXTRACTED 0.95]
- **Degraded inline reviewer and worker roles** — _github_skills_impeccable_reference_degraded_asset_producer, _github_skills_impeccable_reference_degraded_documenter, _github_skills_impeccable_reference_degraded_finish_reviewer, _github_skills_impeccable_reference_degraded_manual_edit_applier, _github_skills_impeccable_reference_degraded_motion_reviewer [EXTRACTED 0.95]
- **13 body system wiki pages** — anatomy_docs_system_skin, anatomy_docs_system_subcutaneous_fat, anatomy_docs_system_skeletal, anatomy_docs_system_muscular, anatomy_docs_system_circulatory, anatomy_docs_system_respiratory, anatomy_docs_system_digestive, anatomy_docs_system_urinary, anatomy_docs_system_reproductive_male, anatomy_docs_system_reproductive_female_and_breast, anatomy_docs_system_eye_and_ear, anatomy_docs_system_endocrine_thyroid_parathyroid_thymus, anatomy_docs_system_nervous [EXTRACTED 1.00]
- **Cell Atlas design brief, IA and task list** — design_cell_atlas_design_brief, design_cell_atlas_information_architecture, design_cell_atlas_tasks [EXTRACTED 1.00]
- **Cell Atlas index.html viewports** — index_vp_cell, index_vp_mol, index_vp_tissue, index_vp_anatomy, index_vp_compare [EXTRACTED 1.00]
- **Repository community and policy files** — code_of_conduct, contributing, security, support, accessibility [EXTRACTED 1.00]
- **Data files validated by check-data.mjs** — scripts_check_data, docs_data_catalog_json, docs_data_citations_json, docs_data_links_json, docs_data_bcl2_compare_json [EXTRACTED 1.00]
- **Live variant mode flow (generate, live, live-setup)** — _github_skills_impeccable_reference_generate, _github_skills_impeccable_reference_live, _github_skills_impeccable_reference_live_setup [EXTRACTED 1.00]
- **New visual work flow (init, new-work, world, comp, document)** — _github_skills_impeccable_reference_init, _github_skills_impeccable_reference_new_work, _github_skills_impeccable_reference_new_work_world, _github_skills_impeccable_reference_new_work_comp, _github_skills_impeccable_reference_document [EXTRACTED 1.00]
- **Commands that hand off to polish** — claude_skills_impeccable_reference_onboard, claude_skills_impeccable_reference_optimize, claude_skills_impeccable_reference_quieter, claude_skills_impeccable_reference_typeset, claude_skills_impeccable_reference_polish [EXTRACTED 1.00]
- **Impeccable review/production subagents** — _claude_agents_impeccable_asset_producer, _claude_agents_impeccable_documenter, _claude_agents_impeccable_finish_reviewer, _claude_agents_impeccable_manual_edit_applier, _claude_agents_impeccable_motion_reviewer [EXTRACTED 1.00]
- **Visitor-mode rule files (persuade, operate, read)** — _github_skills_impeccable_reference_mode_persuade, _github_skills_impeccable_reference_mode_operate, _github_skills_impeccable_reference_mode_read [EXTRACTED 1.00]
- **Components of human 80S ribosome in 4UG0** — docs_4ug0_overview_60s_subunit, docs_4ug0_overview_40s_subunit, docs_4ug0_overview_met_trnai [EXTRACTED 1.00]
- **Layer, peel and explode view controls** — anatomy_body_layers_14, anatomy_peel_layers_slider, anatomy_exploded_view_slider, anatomy_explode_mode [INFERRED 0.75]
- **Anatomy model parts listings** — anatomy_docs_anatomical_model_contents, anatomy_docs_anatomical_structures_by_body_system, anatomy_docs_anatomy_review_additions [INFERRED 0.85]
- **Impeccable design command references** — _github_skills_impeccable_reference_polish, _github_skills_impeccable_reference_quieter, _github_skills_impeccable_reference_typeset, _github_skills_impeccable_reference_shape, _github_skills_impeccable_reference_visualize, _github_skills_impeccable_reference_region_map [INFERRED 0.85]
- **Native-platform command variants** — _claude_skills_impeccable_reference_adapt_native, _claude_skills_impeccable_reference_audit_native, _claude_skills_impeccable_reference_android [INFERRED 0.85]
- **Impeccable shipped subagents run at finish** — github_agents_impeccable_finish_reviewer_agent, github_agents_impeccable_documenter_agent, github_agents_impeccable_asset_producer_agent, github_agents_impeccable_motion_reviewer_agent, github_agents_impeccable_manual_edit_applier_agent [INFERRED 0.85]
- **4UG0 ribosome data and docs** — docs_4ug0_summary_pdb_4ug0, docs_data_ribosome_model_json, docs_data_tour_points_json [INFERRED 0.85]

## Communities (130 total, 19 thin omitted)

### Community 0 - "live-browser cluster"
Cohesion: 0.03
Nodes (129): absolutizeUrls(), applyGlobalBarLabelState(), applyPlaceholderSizingStyles(), averageRgb01(), beginEditPin(), bindEditBadgeProxy(), bufferToBase64(), buildAnnotationsForCapture() (+121 more)

### Community 1 - "live-browser cluster 2"
Cohesion: 0.03
Nodes (129): absolutizeUrls(), applyGlobalBarLabelState(), applyPlaceholderSizingStyles(), averageRgb01(), beginEditPin(), bindEditBadgeProxy(), bufferToBase64(), buildAnnotationsForCapture() (+121 more)

### Community 2 - "app cluster"
Cohesion: 0.05
Nodes (98): links.json, tissues.json, atlasOne(), atlasOrganelle(), atlasTable(), atlasTables(), atlasTissue(), AXIS_KEYS (+90 more)

### Community 3 - "live-browser cluster 3"
Cohesion: 0.06
Nodes (86): abortSvelteComponentInjection(), applyParamDefaults(), applyParamValue(), applyPlaceholderDimensions(), applySavedParamValues(), applySavedSessionMeta(), buildParamsPanel(), clampVariantIndex() (+78 more)

### Community 4 - "live-browser cluster 4"
Cohesion: 0.06
Nodes (86): abortSvelteComponentInjection(), applyParamDefaults(), applyParamValue(), applyPlaceholderDimensions(), applySavedParamValues(), applySavedSessionMeta(), buildParamsPanel(), clampVariantIndex() (+78 more)

### Community 5 - "live-browser cluster 5"
Cohesion: 0.10
Nodes (65): applyLiveBarPreference(), beginNewLiveConfiguration(), cancelEditing(), cancelEditingToPicking(), cancelInsertConfigure(), cleanup(), cleanupAcceptedSession(), clearAnnotations() (+57 more)

### Community 6 - "live-browser cluster 6"
Cohesion: 0.10
Nodes (65): applyLiveBarPreference(), beginNewLiveConfiguration(), cancelEditing(), cancelEditingToPicking(), cancelInsertConfigure(), cleanup(), cleanupAcceptedSession(), clearAnnotations() (+57 more)

### Community 7 - "anatomy-part2 cluster"
Cohesion: 0.05
Nodes (54): avgN(), AX, bmat(), bms, buildHemi(), buildIndex(), buildWall(), cam (+46 more)

### Community 8 - "anatomy-part1 cluster"
Cohesion: 0.06
Nodes (53): addFascia(), avValve(), BL, bone(), box(), cap(), CC, chordae() (+45 more)

### Community 9 - "modern-screenshot.umd cluster"
Cohesion: 0.09
Nodes (53): ae(), be(), bt(), Ce(), Ct(), de(), dt(), _e() (+45 more)

### Community 10 - "modern-screenshot.umd cluster 2"
Cohesion: 0.09
Nodes (53): ae(), be(), bt(), Ce(), Ct(), de(), dt(), _e() (+45 more)

### Community 11 - "index cluster"
Cohesion: 0.07
Nodes (54): Anatomical directions guide, Approximate model disclaimer, 14 body layers, skin to bone, Brachial plexus, Brain axial series (MRI/Atlas), Cell Atlas embedding (body, system, organ levels), Cranial nerves CN I-XII, Cross-section hidden in explode mode (+46 more)

### Community 12 - "misc cluster"
Cohesion: 0.07
Nodes (14): main(), solid_to_mesh(), largest(), main(), surface(), classify(), largest_component(), main() (+6 more)

### Community 13 - "live-browser cluster 7"
Cohesion: 0.08
Nodes (54): actionLabel(), applyConfigureBarChrome(), bindConfigureCountPillTooltip(), bindConfigureInlineControlHover(), bindConfigureModifierPillHover(), buildConfigureActionControl(), buildConfigureCountControl(), buildConfigureRow() (+46 more)

### Community 14 - "live-browser cluster 8"
Cohesion: 0.08
Nodes (54): actionLabel(), applyConfigureBarChrome(), bindConfigureCountPillTooltip(), bindConfigureInlineControlHover(), bindConfigureModifierPillHover(), buildConfigureActionControl(), buildConfigureCountControl(), buildConfigureRow() (+46 more)

### Community 15 - "live-browser cluster 9"
Cohesion: 0.05
Nodes (52): addManualContextText(), applyEditing(), buildLocatorForLeaf(), buildPlaceholderResizeHandles(), canRestoreManualEditElement(), collectEditableTextRows(), visit(), collectManualContextPieces() (+44 more)

### Community 16 - "live-browser cluster 10"
Cohesion: 0.05
Nodes (52): addManualContextText(), applyEditing(), buildLocatorForLeaf(), buildPlaceholderResizeHandles(), canRestoreManualEditElement(), collectEditableTextRows(), visit(), collectManualContextPieces() (+44 more)

### Community 17 - "live-browser cluster 11"
Cohesion: 0.09
Nodes (49): armPageChatForTyping(), attachSteerFocusDebug(), attachSteerFocusGuard(), buildSteerProcessingDots(), buildSteerQueueHint(), clearSteerAwaitTimer(), clearSteerFocusRecoverTimer(), collapsePageChat() (+41 more)

### Community 18 - "live-browser cluster 12"
Cohesion: 0.09
Nodes (49): armPageChatForTyping(), attachSteerFocusDebug(), attachSteerFocusGuard(), buildSteerProcessingDots(), buildSteerQueueHint(), clearSteerAwaitTimer(), clearSteerFocusRecoverTimer(), collapsePageChat() (+41 more)

### Community 19 - "live-browser cluster 13"
Cohesion: 0.07
Nodes (40): buildCollapsible(), buildColorModels(), buildDesignHeader(), buildListHtml(), buildRadiiModels(), buildTypographyModels(), cssSafe(), designEmptyMessage() (+32 more)

### Community 20 - "live-browser cluster 14"
Cohesion: 0.07
Nodes (40): buildCollapsible(), buildColorModels(), buildDesignHeader(), buildListHtml(), buildRadiiModels(), buildTypographyModels(), cssSafe(), designEmptyMessage() (+32 more)

### Community 21 - "anatomy-fit cluster"
Cohesion: 0.22
Nodes (29): add(), blob(), curve(), cutOut(), drop(), DS, find(), ga() (+21 more)

### Community 22 - "live-browser cluster 15"
Cohesion: 0.13
Nodes (33): clearStoredManualApplyState(), copyToClipboard(), discardOrphanedSession(), dismissToast(), fetchPendingCount(), handleManualEditActivity(), hidePendingApplyDock(), manualApplyLoadingText() (+25 more)

### Community 23 - "live-browser cluster 16"
Cohesion: 0.13
Nodes (33): clearStoredManualApplyState(), copyToClipboard(), discardOrphanedSession(), dismissToast(), fetchPendingCount(), handleManualEditActivity(), hidePendingApplyDock(), manualApplyLoadingText() (+25 more)

### Community 24 - "new-work cluster"
Cohesion: 0.07
Nodes (30): new-work.md (New visual work flow), Color strategy (Restrained, Committed, Full palette, Drenched), Comp-led vs code-led build path, Direction contract (six blocks), Finish review and dispositions (recapture/rebuild/ship/fix), onboard.md (Onboarding design), Empty state design (five parts, five types), Time to value / aha moment principle (+22 more)

### Community 25 - "anatomy-extras cluster"
Cohesion: 0.10
Nodes (22): bellyM(), cen(), FA, FIB, LIG, lig(), loft(), LYM (+14 more)

### Community 26 - "live-browser cluster 17"
Cohesion: 0.11
Nodes (28): agentHasWorkInFlight(), agentStatusText(), barPaletteForTheme(), brandMarkSvg(), designPanelCss(), detectPageTheme(), ensureAgentPollTooltip(), ensureSpinKeyframes() (+20 more)

### Community 27 - "live-browser cluster 18"
Cohesion: 0.11
Nodes (28): agentHasWorkInFlight(), agentStatusText(), barPaletteForTheme(), brandMarkSvg(), designPanelCss(), detectPageTheme(), ensureAgentPollTooltip(), ensureSpinKeyframes() (+20 more)

### Community 28 - "critique cluster"
Cohesion: 0.10
Nodes (23): adapt (web adaptation playbook), Responsive design (mobile-first, pointer queries, safe areas), audit (web technical audit), Audit Health Score (5 dimensions, 0-20), Implementation Integrity dimension, bolder (amplification playbook), Skeleton test, clarify (UX copy playbook) (+15 more)

### Community 29 - "anatomy-alveolus cluster"
Cohesion: 0.09
Nodes (27): alveolus(), alvG, art, arterioleM, axisTube(), B0, blue, capM (+19 more)

### Community 30 - "anatomy-tooth cluster"
Cohesion: 0.11
Nodes (23): add(), buildHead(), drop(), sd(), SIDES, tg(), tint(), G (+15 more)

### Community 31 - "live-browser cluster 19"
Cohesion: 0.11
Nodes (25): abandonForeignSession(), abandonSupersededGo(), applyOriginalAttrsToSvelteAnchor(), captureAndEmit(), checkpointPayload(), commitAcceptedSvelteComponentToDom(), componentModuleCandidates(), cyclingCounterText() (+17 more)

### Community 32 - "live-browser cluster 20"
Cohesion: 0.11
Nodes (25): abandonForeignSession(), abandonSupersededGo(), applyOriginalAttrsToSvelteAnchor(), captureAndEmit(), checkpointPayload(), commitAcceptedSvelteComponentToDom(), componentModuleCandidates(), cyclingCounterText() (+17 more)

### Community 33 - "README cluster"
Cohesion: 0.15
Nodes (22): 3D Anatomy Model import notice, zh-hant.js local change (Traditional Chinese names), Changelog, Bcl-2 family Module B structures (1MAZ, 1G5M, 2IMS, 1F16, 2PQK), Diagram view removed, moved to Pathway Diagrams site, HPA data limited to reliability Approved genes, 80S ribosome model from PDB 4UG0, README: Cell Atlas (+14 more)

### Community 34 - "three-d-stage cluster"
Cohesion: 0.16
Nodes (6): download(), notifyExport(), ThreeDStage, peerDependencies, three@>=0.160.0, three

### Community 35 - "live-browser-dom cluster"
Cohesion: 0.16
Nodes (15): createLiveBrowserDomHelpers(), activeElementDeep(), cloneWithoutChrome(), copyTextViaSelection(), cssId(), liveUiRoot(), makeFrozenAnchor(), raiseHitModal() (+7 more)

### Community 36 - "live-browser-session cluster"
Cohesion: 0.19
Nodes (17): createLiveBrowserSessionState(), clearHandled(), clearScrollY(), clearSession(), isHandled(), loadSession(), markHandled(), nextCheckpointRevision() (+9 more)

### Community 37 - "live-browser-dom cluster 2"
Cohesion: 0.16
Nodes (15): createLiveBrowserDomHelpers(), activeElementDeep(), cloneWithoutChrome(), copyTextViaSelection(), cssId(), liveUiRoot(), makeFrozenAnchor(), raiseHitModal() (+7 more)

### Community 38 - "live-browser-session cluster 2"
Cohesion: 0.19
Nodes (17): createLiveBrowserSessionState(), clearHandled(), clearScrollY(), clearSession(), isHandled(), loadSession(), markHandled(), nextCheckpointRevision() (+9 more)

### Community 39 - "tissue3d cluster"
Cohesion: 0.20
Nodes (18): createTissueView(), applyClip(), attachSlice(), buildAtoms(), cloneIntoSlice(), draw(), drawSlice(), epi() (+10 more)

### Community 40 - "index cluster 2"
Cohesion: 0.12
Nodes (19): i18n.json, index.html Cell Atlas shell, Bilingual EN/zh-Hant UI, css/tokens.css and css/app.css, Info panels (chart, card, sources), three.js import map (vendor/three), vp-cell 3D cell viewport, vp-compare viewport (+11 more)

### Community 41 - "package cluster"
Cohesion: 0.11
Nodes (18): description, exports, ./model, ./view, files, license, name, peerDependenciesMeta (+10 more)

### Community 42 - "model cluster"
Cohesion: 0.23
Nodes (16): buildModel(), capsuleVolume(), clamp(), contains(), crowded(), ends(), len3(), norm() (+8 more)

### Community 43 - "document cluster"
Cohesion: 0.18
Nodes (16): craft (deprecated alias), doctor reference, Doctor finding severities (auto, mention, route), document reference, .impeccable/design.json sidecar, DESIGN.md, DESIGN.md scan mode, DESIGN.md seed mode (+8 more)

### Community 44 - "anatomy-lymph cluster"
Cohesion: 0.19
Nodes (16): add(), bean(), chain(), deepC, mergeGeo(), nodeM, nodes(), nodesBoth() (+8 more)

### Community 45 - "live-browser cluster 21"
Cohesion: 0.29
Nodes (17): actOnAgentTarget(), agentTargetBusyReason(), agentTargetOverlayGone(), agentTargetTaken(), claimAgentTarget(), claimAndActOnAgentTarget(), declineAgentTargetBusy(), declineAgentTargetUnresolvable() (+9 more)

### Community 46 - "live-browser cluster 22"
Cohesion: 0.29
Nodes (17): actOnAgentTarget(), agentTargetBusyReason(), agentTargetOverlayGone(), agentTargetTaken(), claimAgentTarget(), claimAndActOnAgentTarget(), declineAgentTargetBusy(), declineAgentTargetUnresolvable() (+9 more)

### Community 47 - "check-data cluster"
Cohesion: 0.12
Nodes (12): atl, atoms, cat, { citations }, fam, links, loc, orgs (+4 more)

### Community 48 - "regions cluster"
Cohesion: 0.18
Nodes (9): init(), frame(), plane(), reset(), restore(), say(), show(), VIEWS (+1 more)

### Community 49 - "critique cluster 2"
Cohesion: 0.21
Nodes (12): Actionable error pattern, Message hierarchy, Assessment A: design review, Assessment B: detector and browser evidence, Degraded single-context banner, Assessment A and B isolated sub-agents, Final-question gate, Cognitive load assessment (+4 more)

### Community 50 - "live cluster"
Cohesion: 0.17
Nodes (14): degraded manual-edit-applier (inline role), generate reference, live-generate fast lane, layout reference, Spatial thesis and squint test, live reference, Carbonize cleanup after accept, Agent-driven fallback for generated files (+6 more)

### Community 51 - "new-work-world cluster"
Cohesion: 0.16
Nodes (9): mode-operate reference, mode-persuade reference, mode-read reference, Visitor modes (Persuade, Operate, Read, Experience), new-work-world reference, concept-seed roll and challengers, Decision page (serve-question), Standing exit (canon card) (+1 more)

### Community 52 - "live-browser cluster 23"
Cohesion: 0.23
Nodes (14): acceptedDomAlreadyClean(), clearHandledWrapperReloadStamp(), commitAcceptedVariantToDom(), deferredRecoverySuperseded(), ensureAcceptedDomClean(), findAcceptedRuntimeWrappers(), handledWrapperReloadKey(), reloadAfterMissingAcceptedDom() (+6 more)

### Community 53 - "q-and-a cluster"
Cohesion: 0.14
Nodes (13): description, label, options, placeholder, value, body, attributes, id (+5 more)

### Community 54 - "bug_report cluster"
Cohesion: 0.14
Nodes (13): description, label, options, placeholder, body, attributes, id, type (+5 more)

### Community 55 - "live-browser cluster 24"
Cohesion: 0.23
Nodes (14): acceptedDomAlreadyClean(), clearHandledWrapperReloadStamp(), commitAcceptedVariantToDom(), deferredRecoverySuperseded(), ensureAcceptedDomClean(), findAcceptedRuntimeWrappers(), handledWrapperReloadKey(), reloadAfterMissingAcceptedDom() (+6 more)

### Community 56 - "colorize cluster"
Cohesion: 0.17
Nodes (13): colorize (color strategy playbook), Color roles and WCAG contrast pairs, Live-mode color-amount parameter, component-review (plan and asset review checkpoint), Hero review manifest (hero.json, schemaVersion 2), Raster plates and approved comp, craft-floor (quality floor and bans), Refuse list (page scaffolds and surface habits) (+5 more)

### Community 57 - "camera-tools cluster"
Cohesion: 0.24
Nodes (10): init(), boxOfLabel(), flyTo(), focusLabel(), hullFor(), hullGeometry(), setOutline(), step() (+2 more)

### Community 58 - "explode cluster"
Cohesion: 0.27
Nodes (12): COLS, init(), applySel(), buildLabels(), clearSel(), frame(), layout(), place() (+4 more)

### Community 59 - "DATA cluster"
Cohesion: 0.22
Nodes (13): DATA.md data files guide, anatomy.json, atlas-tables.json, atoms.json, bcl2-compare.json, bcl2-family PDB catalogue, catalog.json, citations.json (+5 more)

### Community 60 - "impeccable-finish-reviewer cluster"
Cohesion: 0.20
Nodes (9): Never canonize craft-floor refusals, Ceiling check against QUALITY BAR, Disposition vocabulary (recapture, rebuild, fix, ship), Check 0: evidence of valid captures, Live-mode color-amount param, Color roles strategy, WCAG AA contrast table, Refuse list (kickers, gradient text, side stripes, ...) (+1 more)

### Community 61 - "SKILL cluster"
Cohesion: 0.18
Nodes (9): Scope is sovereign, Skeleton test, craft is a deprecated alias for new-work, The brief wins principle, Commands table, Doctor, hooks, foundations subcommands, Visitor modes (Persuade, Operate, Read, Experience), Refinement preserves, redesign replaces (+1 more)

### Community 62 - "polish cluster"
Cohesion: 0.20
Nodes (9): Impeccable polish reference, critique-storage snapshot workflow, Impeccable quieter reference, Impeccable routing reference, Context-aware no-argument menu from impeccable signals, Impeccable typeset reference, text-wrap balance and pretty line-break rules, Typographic assessment plus mechanical scan (+1 more)

### Community 64 - "data-and-sources cluster"
Cohesion: 0.17
Nodes (11): description, label, value, body, attributes, id, type, validations (+3 more)

### Community 65 - "data_error cluster"
Cohesion: 0.17
Nodes (11): description, label, body, attributes, id, type, validations, description (+3 more)

### Community 66 - "feature_request cluster"
Cohesion: 0.17
Nodes (11): description, label, body, attributes, id, type, validations, description (+3 more)

### Community 68 - "impeccable-asset-producer cluster"
Cohesion: 0.24
Nodes (8): Decision Comps job, Raster plate, Measured spec (.impeccable/build/spec.json), Transparent cutout vs opaque plate, Fidelity element matrix (TYPE, MATERIAL, GROUND), Hero manifest (schemaVersion 2), Plan and asset review checkpoint, Inline role substitution (no subagent harness)

### Community 69 - "document cluster 2"
Cohesion: 0.20
Nodes (11): Doctor command, Finding severity (auto, mention, route), Three kinds of drift (tool version, schema, truth), Document command (DESIGN.md), Sidecar .impeccable/design.json, DESIGN.md format (frontmatter tokens + eight sections), Scan mode (extract then confirm), Seed mode (pre-implementation) (+3 more)

### Community 70 - "DESIGN_BRIEF cluster"
Cohesion: 0.24
Nodes (10): Design Brief: Cell Atlas, Compare view (four cell types, shared 0-100% scale), Four cell types (hepatocyte, enterocyte, muscle, plant mesophyll), Project design system (css/tokens.css), Information Architecture: Cell Atlas, Content model (Cell, Fraction, Compartment, Structure, Citation, Edge), URL state patterns (?view, &muscle, ?cell, ?pdb), Build Tasks: Cell Atlas (+2 more)

### Community 71 - "ideas cluster"
Cohesion: 0.18
Nodes (10): description, label, body, attributes, id, type, validations, labels (+2 more)

### Community 72 - "show-and-tell cluster"
Cohesion: 0.18
Nodes (10): description, label, body, attributes, id, type, validations, labels (+2 more)

### Community 73 - "publish-cell-3d cluster"
Cohesion: 0.18
Nodes (10): jobs, publish, name, on, push, permissions, contents, packages (+2 more)

### Community 74 - "finish-reviewer cluster"
Cohesion: 0.24
Nodes (10): Impeccable Finish Reviewer (degraded), Check 6: Floor (craft-floor Refuse list), Disposition vocabulary (recapture, rebuild, fix, ship), Check 0: Evidence (captures valid), Check 2: Fidelity matrix (TYPE, MATERIAL, GROUND), Verdict Pass (resolved/partial/unresolved), Impeccable Motion Reviewer (degraded), Continuity check (crossfade-dip, orphan-linger, end-paint-swap) (+2 more)

### Community 75 - "live cluster 2"
Cohesion: 0.22
Nodes (10): Generate command, Generate fast lane into live mode, Live mode, Carbonize cleanup after accept, Identity lock (Phase A), Live poll loop, Live setup, CSP detection and dev-only patch (+2 more)

### Community 76 - "new-work-world cluster 2"
Cohesion: 0.27
Nodes (10): Operate mode rules, Operate mode, Persuade and Experience mode rules, Persuade and Experience mode, Read mode rules, Read mode, New work: create or replace visual world, concept-seed direction roll (+2 more)

### Community 77 - "PRODUCT cluster"
Cohesion: 0.22
Nodes (8): Impeccable region map reference, comp-spec command, Impeccable visualize reference, Raster plates and embedded prompt provenance, Three comps, one approval point, PRODUCT.md: Cell Atlas product context, Scale chain body to atom (2 m to 0.6 A), Undergraduate life-science students (target users)

### Community 78 - "ACCESSIBILITY cluster"
Cohesion: 0.29
Nodes (10): Accessibility statement, Known accessibility limits (desktop only, no 3D keyboard, contrast unmeasured), WCAG 2.2 AA goal (unaudited), Code of conduct, Contributor Covenant 2.1, Contributing guide, scripts/check-data.mjs gate, data/citations.json citation registry (+2 more)

### Community 79 - "publish-cell-3d cluster 2"
Cohesion: 0.20
Nodes (10): NODE_AUTH_TOKEN, steps, env, run, uses, with, working-directory, node-version (+2 more)

### Community 80 - "adapt.native cluster"
Cohesion: 0.33
Nodes (8): adapt.native (native adaptation playbook), iOS to Android idiom translation table, Size classes and window size classes, android (platform reference), Material Design 3 (color roles, type scale, tonal elevation), audit.native (native technical audit), Adaptivity dimension, Platform Conformance dimension

### Community 81 - "layers cluster"
Cohesion: 0.31
Nodes (7): init(), layerOf(), LAYERS, MUSCLE, stem(), wait, vp-anatomy iframe

### Community 82 - "search cluster"
Cohesion: 0.39
Nodes (8): ALIASES, init(), render(), search(), searchZh(), lev(), norm(), wait

### Community 83 - "view cluster"
Cohesion: 0.44
Nodes (9): createCellView(), attachSlice(), clear(), draw(), drawSlice(), resize(), select(), setClip() (+1 more)

### Community 84 - "audit cluster"
Cohesion: 0.32
Nodes (6): Audit Health Score (5 dimensions, 0-20), Implementation Integrity dimension, Native audit health score, Platform Conformance dimension, RTL scope rule, Score bands and P0-P3 severity

### Community 85 - "animate cluster"
Cohesion: 0.39
Nodes (7): animate (motion playbook), motion-capture verification (normal and reduced), Motion thesis (focal moment, continuity, feedback, budget), prefers-reduced-motion alternative path, degraded motion-reviewer (inline role), delight (personality playbook), Delight thesis

### Community 86 - "Anatomical Model Contents cluster"
Cohesion: 0.32
Nodes (7): Anatomical Model Contents, anatomy-extras.js additions after anatomy review, 14 body layers, skin to bone (layers.js), Explode mode and selection tab, Anatomical Structures by Body System, 945 parts across 13 systems, Anatomy Review Additions

### Community 87 - "DESIGN cluster"
Cohesion: 0.29
Nodes (4): DESIGN.md: Cell Atlas design system (The Lab Notebook), css/tokens.css colour tokens, Creative North Star: The Lab Notebook, Scale ruler component

### Community 88 - "4UG0-summary cluster"
Cohesion: 0.32
Nodes (8): 4UG0 structural summary, Chain inventory (81 chains), Khatter et al. 2015 Nature, Ribosomal protein nomenclature (Ban 2014), Human 80S ribosome (PDB 4UG0), Per-component Q-score fit, wwPDB validation metrics, tour-points.json

### Community 89 - "animate cluster 2"
Cohesion: 0.43
Nodes (5): Continuity failure shapes (entrance-replay, crossfade-dip, orphan-linger, end-paint-swap, start-jump), Reduced-motion comparison, motion-capture verification, Motion thesis (focal moment, continuity, feedback, budget), Timing and easing table

### Community 90 - "hooks cluster"
Cohesion: 0.29
Nodes (7): foundations reference, Product foundations checklist (secrets, contrast, 404, icons, CI, etc.), hooks reference, Design detector hook, Finding triage and narrowest-ignore policy, .impeccable/config.json, .impeccable/live/config.json

### Community 91 - "harden cluster"
Cohesion: 0.29
Nodes (7): harden reference, Error and edge-case handling, Internationalization and RTL hardening, Interrupted gesture handling, onboard reference, Empty state design, Time to value and aha moment

### Community 92 - "live-browser-ignores cluster"
Cohesion: 0.52
Nodes (6): globToRegex(), matchesScope(), normalizeIgnoreRule(), normalizeIgnoreValue(), pageCandidates(), resolveDetectIgnores()

### Community 93 - "dependabot cluster"
Cohesion: 0.29
Nodes (6): interval, updates, directory, package-ecosystem, schedule, version

### Community 94 - "live-browser-ignores cluster 2"
Cohesion: 0.52
Nodes (6): globToRegex(), matchesScope(), normalizeIgnoreRule(), normalizeIgnoreValue(), pageCandidates(), resolveDetectIgnores()

### Community 95 - "adapt.native cluster 2"
Cohesion: 0.47
Nodes (4): iOS to Android idiom translation table, Size-class driven adaptation, Android slop test, Material Design 3 rulebook

### Community 96 - "delight cluster"
Cohesion: 0.33
Nodes (6): Delight command, Delight thesis (one sentence), Delight must not block task or accessibility, Distill command, Progressive disclosure, Simplification dimensions (IA, visual, layout, interaction, content, code)

### Community 97 - "pins cluster"
Cohesion: 0.47
Nodes (4): init(), add(), kill(), wait

### Community 98 - "4ug0-overview cluster"
Cohesion: 0.40
Nodes (6): 40S subunit: 18S rRNA and 33 proteins, 60S subunit: rRNA (28S, 5.8S, 5S) and 43 proteins, Human 80S ribosome 4UG0 overview figure (three orthogonal projections), Human 80S ribosome (PDB 4UG0, cryo-EM, 3.6 A), Met-tRNAi (E/E site), Front (x,y), Side (z,y), Top (x,z) projections of C4' and C-alpha positions

### Community 99 - "config cluster"
Cohesion: 0.33
Nodes (5): blank_issues_enabled, contact_links, about, name, url

### Community 100 - "adapt cluster"
Cohesion: 0.50
Nodes (4): Custom control gesture verification, Detect input method (pointer, hover), Responsive design reference, Hover motion never moves its pointer target

### Community 101 - "manual-edit-applier cluster"
Cohesion: 0.40
Nodes (5): Impeccable Manual Edit Applier (degraded), Entry atomicity (all ops or fail entry), Live manual_edit_apply event, Coupled lookup key renaming, Manual edit JSON output contract (done/partial/error)

### Community 102 - "layout cluster"
Cohesion: 0.40
Nodes (5): iOS platform reference, iOS slop test (ported from website), Layout command, Live density parameter, Spatial thesis

### Community 103 - "embed cluster"
Cohesion: 0.60
Nodes (4): init(), frame(), show(), wait

### Community 104 - "tree cluster"
Cohesion: 0.60
Nodes (4): init(), fill(), reveal(), wait

### Community 106 - "new-work-comp cluster"
Cohesion: 0.50
Nodes (4): New work: comp-led build, Comp-led build-phase state machine, Hero gate (72% score, hard vetoes), Plates (raster regions)

### Community 108 - "requirements cluster"
Cohesion: 0.50
Nodes (4): anatomy scripts requirements.txt, cadquery-ocp, nibabel, trimesh

### Community 109 - "package cluster 2"
Cohesion: 0.50
Nodes (4): repository, directory, type, url

### Community 112 - "foundations cluster"
Cohesion: 0.67
Nodes (3): Foundations command, Product foundations roadmap, secrets-out-of-repo item

### Community 113 - "harden cluster 2"
Cohesion: 0.67
Nodes (3): Harden command, Hardening dimensions (overflow, i18n, errors, edge cases), Interrupted gesture handling

### Community 114 - "hooks cluster 2"
Cohesion: 0.67
Nodes (3): Hooks command, Design detector hook, Triage findings (fix, narrow ignore, leave)

### Community 115 - "new-work-comp cluster 2"
Cohesion: 1.00
Nodes (3): new-work-comp reference, build-phase state machine (comps, spec, plates, hero, sections, motion, responsive), Hero gate (comp-diff 72% bar)

### Community 120 - "overdrive cluster 2"
Cohesion: 0.67
Nodes (3): overdrive.md (Push past conventional limits), Progressive enhancement for advanced browser techniques, Propose before building (2-3 directions, user pick)

## Knowledge Gaps
- **174 isolated node(s):** `Decision Comps job`, `Transparent cutout vs opaque plate`, `Shipped artifact is ground truth`, `Ceiling check against QUALITY BAR`, `Continuity failure shapes (entrance-replay, crossfade-dip, orphan-linger, end-paint-swap, start-jump)` (+169 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 514 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Human Anatomy Body Systems explorer (index.html)` connect `index cluster` to `three-d-stage cluster`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **What connects `Decision Comps job`, `Transparent cutout vs opaque plate`, `Shipped artifact is ground truth` to the rest of the system?**
  _174 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `live-browser cluster` be split into smaller, more focused modules?**
  _Cohesion score 0.029297954671088998 - nodes in this community are weakly interconnected._
- **Why does `index.html Cell Atlas shell` connect `index cluster 2` to `layers cluster`, `app cluster`, `DATA cluster`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **Should `live-browser cluster 2` be split into smaller, more focused modules?**
  _Cohesion score 0.029297954671088998 - nodes in this community are weakly interconnected._
- **Why does `Human 80S ribosome (PDB 4UG0)` connect `4UG0-summary cluster` to `index cluster 2`, `DATA cluster`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Should `app cluster` be split into smaller, more focused modules?**
  _Cohesion score 0.053007135575942915 - nodes in this community are weakly interconnected._