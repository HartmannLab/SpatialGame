# Starting set: 25 rounds per mode

Status: **written and fact-checked (2026-12-06), v0.5.0; translated to French and German (drafts) in v0.6.0; 7 "name as many" rounds added in v0.6.1 (see below).** All 50 rounds exist as drafts. Each batch went through the `content-reviewer` agent, and must-fix and should-fix items were applied (see each file's `review.notes`). Next: the user reviews them in the APK, one by one. This plan balances the pool along the axes in `content-guidelines.md`:
- specifics vs general knowledge
- well-established knowledge, with decoys that are firmly false
- equal scoring
- rarity based on human difficulty
- round types
- topics

**Status codes:**
- ✅ keep (minor fixes allowed)
- 🎚 retier (tiers or decoys need rebalancing)
- 🔧 rework (same idea, substantially rewritten)
- ♻️ replace
- 🆕 new

The **Spec?** column marks name-dropping rounds ("specifics"). Target: about a third per mode.

## Education (target 25)

| # | Category | Round | Type | Status | Spec? | Notes |
|---|---|---|---|---|---|---|
| 1 | Cells | cell-contents | pick | ✅ | | audited |
| 2 | Cells | select-organelles | pick | ✅ | | audited |
| 3 | Cells | hpa-nucleus-images | image pick | ✅ | | real HPA images |
| 4 | Cells | hpa-cell-edge-images | image pick | 🆕 | | "green protein at the cell's edge?" (plasma membrane vs inside), HPA |
| 5 | Genes → proteins | gene-to-protein | pick | 🆕 | | which steps turn a gene into a protein (DNA → RNA → protein), plain words |
| 6 | Genes → proteins | in-the-nucleus | pick | 🆕 | | which jobs happen inside the nucleus vs elsewhere in the cell |
| 7 | Scale | body-hierarchy | pick | ✅ | | audited |
| 8 | Scale | dna-length | pick | ✅ | | check that the "about 2 m" fact is player-B level |
| 9 | Scale | too-small-to-see | pick | 🆕 | | which things need a microscope to be seen (scale theme) |
| 10 | Scale | name-organs | name multi | 🆕 | | "name as many organs as you can": closed curated list, the only Education multi round |
| 11 | Blood & immunity | blood-cells | pick | ✅ | | audited |
| 12 | Blood & immunity | immune-splinter | pick | ✅ | | new in v0.4 |
| 13 | Blood & immunity | inflammation-signs | pick | 🆕 | | signs of inflammation in a tissue (redness, swelling, immune cells arriving) |
| 14 | Disease | cancer-cell-clues | pick | ✅ | | new in v0.4 |
| 15 | Disease | disease-maps | pick | 🎚 | | disease–organ pairs: check every pair is textbook-level |
| 16 | Disease | tumour-immune-map | pick | 🎚 | | keep only well-established statements |
| 17 | Disease | infection-in-tissue | pick | 🆕 | | what a spatial map can show in an infected tissue (where germs and immune cells are) |
| 18 | Tissue images | blood-vessels-he | spot | ✅ | | real H&E (umbilical cord) |
| 19 | Tissue images | blood-vessels | spot | 🔧 | | swap the synthetic H&E for a real one (a different tissue from the umbilical cord) |
| 20 | Tissue images | spot-tumour | spot | 🔧 | | swap the synthetic H&E for a real one with the tumour region annotated |
| 21 | Tissue images | tumour-tiles | image pick | ✅ | | real colon tiles |
| 22 | Tissue images | colon-glands-he | spot | 🆕 | | real colon H&E (Commons): tap the glands or crypts |
| 23 | Spatial omics | spatial-measures | pick | ✅ | | audited |
| 24 | Spatial omics | why-location-matters | pick | 🆕 | | which questions need to know *where* cells are, not just which cells |
| 25 | Spatial omics | lymph-node-zones | spot | 🆕 | | real lymph node image: tap the immune "meeting points" (germinal centres) |

**Totals:** 16 pick, 5 spot, 3 image pick, 1 name multi. 10 new; 2 retiered.

**Added in v0.6.1** (name multi, 🆕, user request): `name-infections`, `name-age-diseases`, `name-skin-diseases`. Education now has 4 multi rounds in 28.

**Specifics:** none. Education uses everyday words, and names only appear when they're the point (organs, cell types).

## Expert (target 25)

| # | Category | Round | Type | Status | Spec? | Notes |
|---|---|---|---|---|---|---|
| 1 | Technologies | imaging-based-st | pick | 🔧 | | ask by family or principle ("FISH-based imaging", "in situ sequencing", "barcoded spot arrays", …), not variants |
| 2 | Technologies | spatial-platforms | name | 🎚 | ✓ | retier by mainstream use (Atera common, MIBI rarer, superseded instruments rare) |
| 3 | Technologies | resolution-classes | pick | 🆕 | | which approaches routinely reach single-cell or subcellular resolution (families, not products) |
| 4 | Technologies | beyond-rna | pick | 🆕 | | what MALDI or imaging mass spectrometry can map (metabolites, lipids, glycans, drugs): balances transcriptomics |
| 5 | Technologies | ffpe-vs-fresh-frozen | pick | 🆕 | | well-established statements about FFPE vs fresh-frozen tissue for spatial assays |
| 6 | QC & artefacts | visium-artefact | spot | 🔧 | | real artefact example (openly licensed) instead of the synthetic map |
| 7 | QC & artefacts | qc-filters | pick | 🆕 | | standard QC filters for spot- or cell-level data (low counts, low genes, high mitochondrial fraction, off-tissue spots) |
| 8 | QC & artefacts | segmentation-pitfalls | pick | 🆕 | | well-known error sources in cell segmentation (transcript spillover, partial cells in the section, nuclear-only stains) |
| 9 | QC & artefacts | mito-genome-genes | name multi | ✅ | ✓ | closed set, relevant to QC |
| 10 | Analysis | deconvolution-methods | pick | 🎚 | ✓ | keep widely used tools only; tiers by usage |
| 11 | Analysis | spatial-statistics | pick | 🆕 | | which analyses use spatial coordinates directly (spatially variable genes, neighbourhood enrichment, co-occurrence, Ripley's K) vs not |
| 12 | Analysis | ligand-receptor-pairs | pick | 🆕 | ✓ | textbook ligand–receptor pairs (CXCL12–CXCR4, CCL19/21–CCR7, PD-L1–PD-1, …) vs mismatched pairs |
| 13 | Cell identity | myeloid-markers | name | 🎚 | ✓ | retier by how commonly each marker is used in spatial panels |
| 14 | Cell identity | t-cell-states | name | 🆕 | ✓ | markers of regulatory or exhausted T cells (closed, well-established list) |
| 15 | Cell identity | stromal-markers | pick | 🆕 | | fibroblast, endothelial and pericyte markers vs epithelial or immune ones (textbook-level) |
| 16 | Tissue architecture | tls-panels | image pick | 🔧 | | real, openly licensed TLS vs non-TLS images instead of the synthetic panels |
| 17 | Tissue architecture | liver-zonation | pick | 🆕 | | genes marking pericentral vs periportal hepatocytes (widely replicated); parked 2026-12-20, see `content/parked/README.md` |
| 18 | Tissue architecture | lymph-node-architecture | spot | 🆕 | | real lymph node image (e.g. HPA immunohistochemistry): tap the T-cell zone or B-cell follicle |
| 19 | Tissue architecture | established-niches | pick | ♻️ | | replaces `disease-niches`: textbook niches (crypt base stem cells, germinal centre zones, TB granuloma layers) |
| 20 | Subcellular | hpa-mito-images | image pick | 🎚 | | tiers by visual difficulty |
| 21 | Subcellular | hpa-golgi-images | image pick | 🎚 | | tiers by visual difficulty |
| 22 | Subcellular | hpa-nucleoli-images | image pick | 🎚 | | tiers by visual difficulty |
| 23 | Subcellular | protein-locations | pick | 🔧 | | merge with `-nucleoli` into one round; decoys must be firmly established elsewhere (drop SOD1, COIL) |
| 24 | Disease | spatial-prognosis | pick | 🔧 | | keep replicated findings only (Immunoscore, TLS, immune desert or excluded, tumour budding); drop single-paper items |
| 25 | Scale | bigger-than | pick | 🎚 | | keep items with direct, well-established sizes |

**Retired, or folded into others:**
- `disease-niches`, replaced by #19 (single-paper findings)
- `protein-locations-nucleoli`, merged into #23
- `mito-proteins-many`, parked: HPA-only coverage misses famous proteins (VDAC1, PINK1, NDUFA9…). Bring it back once its source is settled (a curated mitochondrial protein inventory, if its licence allows).

**Totals:** 15 pick, 3 name (single), 1 name multi, 2 spot, 4 image pick. 9 new, 1 replaced, 4 reworked, 8 retiered.

**Added in v0.6.1** (name multi, 🆕, user request): `immune-cell-types`, `eponymous-cells` (Spec?), `monogenic-disease-genes` (Spec?, generated by `tools/monogenic_genes_round.py`), `disease-ambassadors` (Spec?). Expert now has 5 multi rounds in 29.

**Specifics:** 6 of 25 (#2, 9, 10, 12, 13, 14), about a quarter.

**Rarity balance:**
- Technologies cover transcriptomics, proteomics and metabolomics (#1–4).
- Images are tiered by visual difficulty (#20–22).
- Platforms are tiered by mainstream use (#2).

## Open points

- **Real images everywhere:** the user found the synthetic placeholders too obvious, so every image round uses real, openly licensed images (Commons, HPA, CC BY figures from open-access papers). Shareable lab images can replace them later.
- **In-house ground truths** ("Hartmann Lab datasets") could feed later Expert rounds, e.g. tissue composition or co-localisation facts.
- **Multi rounds:** v0.6.1 brings Education to 4 and Expert to 5. Each session holds 1 or 2. Still possible later: "name as many T cell or myeloid markers" (Expert) or a curated mitochondrial inventory.
