# Round ideas: benchmark (2026-12-12)

The lead's suggestions after v0.7.1, evaluated and extended by Claude, plus gaps in the current pool. The lead picks which ideas go into the next version, and picked ideas move to `decisions.md`.

**2026-12-13: picked and drafted for v0.8.0** (see `decisions.md`, round 12): A1, A2, B1, B2, C1, C2, C4, C5, C6, D1, D3 and D4 (as the new "guess the number" type), E1, F2, G1, H2, H4. The rest stays here for later.

**Pool today:**
- **Education:** 28 rounds (16 pick, 3 image picks, 5 spot, 4 name). Heavy on cell biology, immunology and disease. Nothing yet on what computers do with the data.
- **Expert:** 29 rounds (15 pick, 4 image picks, 2 spot, 8 name). Strong on sequencing-based technologies and analysis methods. Thinner on multiplexed protein imaging, data transforms, experimental design and image processing.

**Constraints that shape the ideas:**
- A minor version (0.7.x) adds content only. Ideas that need an engine change are marked **0.8**: an image in a "Name it" round, or a new round type ("Order it", "Higher or lower").
- Images must be real and openly licensed (`image-sources.md`), or lab-owned.
- "Name it" rounds need a closed answer set.
- Decoys must be established as false, not merely unreported.
- A pick round has at most 10 options, and no surface cue (articles, hedges, brackets) may separate valid answers from decoys.

Effort: ● low, ●● medium, ●●● high.

---

## A. H&E: invasive vs in situ (lead)

**Verdict: strong.** It is the clearest "location decides the diagnosis" story there is: the same cancer cells are "in situ" while the duct's wall (the basement membrane) holds them in, and "invasive" once they cross it. That fits the game's message and adds image rounds, which Expert lacks.

| ID | Mode, type | Sketch | Effort |
|---|---|---|---|
| A1 | Education, spot | Breast slice with cancer still inside a milk duct (in situ) next to cancer that has broken out (invasive). "Tap where the cancer has broken out of the duct." Reveal: same cells, different place, different stage and treatment. | ●● |
| A2 | Education or Expert, image pick | 8–10 tiles: normal ducts, in situ, invasive. "Tap the tiles where cancer has invaded." The Expert version adds lymphovascular and perineural invasion, and microinvasion. | ●● |
| A3 | Expert, spot | The invasive front: tap the tumour buds, or the nerve with perineural invasion. | ●●● |

- **Other organs for variety:** cervix (CIN3 vs invasive squamous carcinoma), skin (melanoma in situ vs invasive), colon (high-grade adenoma vs adenocarcinoma).
- **Images:** Wikimedia Commons pathology series (CC BY-SA, check each file), TCGA slides via IDC (CC BY 3.0).
- **Risk:** the target outlines need a reviewer with histopathology experience, and the examples must be obvious at low magnification.

## B. Guess the tissue (lead)

**Verdict: strong.** It is fun in both modes, and the ground truth comes from the image's own metadata, so nothing needs annotating. That makes it the most reliable image round we can make.

| ID | Mode, type | Sketch | Effort |
|---|---|---|---|
| B1 | Education, image pick | 8–10 tiles from different organs. "Tap every slice of lung." Picks are distinctive tissues: lung air sacs, gut villi, skin layers, liver, kidney glomeruli, muscle, fat. Several rounds can reuse one tile set with a different target organ. | ● |
| B2 | Expert, image pick | Harder look-alikes: pancreas vs salivary gland, spleen vs lymph node, thyroid, adrenal, prostate. Optionally multiplex images instead of H&E ("which tissue is this IMC image from?"). | ●● |
| B3 | Both, Name it with an image (**0.8**) | One image, type the organ. It reuses the organ names and aliases of `name-organs`. This is the true "guess the tissue", but Name rounds can't show an image yet. | engine + ● |

- **Images:**
  - **HuBMAP:** CC BY 4.0, H&E and PAS.
  - **Human Protein Atlas:** CC BY 4.0, many organs. Its sections are immunohistochemistry (brown stain on a blue counterstain), not H&E.
  - **Kather colorectal tiles:** CC BY 4.0, colon only, 9 tissue classes. Good for a colon-only "which tissue type" round.
  - **Wikimedia histology.**
  - **GTEx H&E images:** licence not checked yet.

## C. Data science: transforms and annotation problems (lead)

**Verdict: strong for Expert, and a clear gap.** Today only qc-filters and segmentation-pitfalls touch data processing.

**Transforms: why the raw values get changed**

| ID | Type | Sketch | Effort |
|---|---|---|---|
| C1 | pick | **Multiplexed imaging intensities.** "Why do IMC/MIBI pipelines arcsinh-transform and clip intensities before clustering?"<br>• Valid: compress the dynamic range; stay near-linear close to zero; tame hot pixels and outliers (percentile clipping); put markers on comparable scales; spillover compensation comes first.<br>• Decoys: "it makes the data normally distributed"; "it removes batch effects between slides"; "it corrects segmentation errors". | ●● |
| C2 | pick | **Spatial transcriptomics counts.** "Why normalise and transform counts per spot or cell?"<br>• Valid: sequencing depth and capture efficiency differ; segmented cell size differs; variance grows with the mean (log1p, Pearson residuals).<br>• A spatial twist: library size follows tissue regions, so naive normalisation can erase real biology. | ●● |
| C3 | pick | **Mass spectrometry imaging peaks.** TIC normalisation, baseline removal, mass recalibration and peak alignment, removing matrix peaks. | ●● |

- **C1 sources:** Bendall 2011 (arcsinh in mass cytometry), Chevrier 2018 (spillover compensation), Windhager 2023 (IMC workflow).
- **C2 sources:** Ahlmann-Eltze & Huber 2023, Hafemeister & Satija 2019, Bhuva 2024 ("library size confounds biology in spatial transcriptomics data").
- **C3:** check against an MSI preprocessing review.

**Diagnose your cell-type annotation.** These are scenario rounds: a symptom, then "which of these could explain it?". It's a new format inside the pick type. The decoys must be causes that cannot produce that symptom, so they stay established false.

| ID | Symptom | Valid causes (examples) | Effort |
|---|---|---|---|
| C4 | "Your T cells also show keratin, mostly at tumour borders." | Undersegmentation (merged neighbours); signal from the neighbouring cell spilling over the membrane; channel crosstalk (isotope impurity or oxides in mass-based imaging, bleed-through in fluorescence); transcript diffusion in spatial transcriptomics; an unspecific antibody | ●● |
| C5 | "A cell type shows up in only one field of view." | Batch or staining differences between FOVs or slides; a local artefact (fold, bubble, edge); a real regional population; a cluster driven by one technical channel | ●● |
| C6 | "Your classifier never finds cell type X." | Too few training examples (supervised approach); no specific marker in the panel; an antibody that wasn't optimised; X isn't a discrete population (a continuum of states) | ●● |

- **Overlap:** some with segmentation-pitfalls. The scenario framing is new.
- **Better variant:** a spot round on a real image of spillover ("tap the cells whose CD3 signal comes from a neighbour") is stronger still, but needs lab images.

## D. Education: scale, and why we need computers and AI (lead)

**Verdict: strong, and the biggest Education gap.** Size is well covered: too-small-to-see, dna-length, body-hierarchy and the scale ladder. But no round tells players that the data is far too large for human eyes, or what "AI" means here: programs that learn from examples to recognise patterns in images, like a phone recognising faces, not chatbots.

| ID | Type | Sketch | Effort |
|---|---|---|---|
| D1 | pick | "Researchers map millions of cells in one slice. Which of these jobs do computers, including AI, do for them?"<br>• Valid: outlining every cell (segmentation); sorting cells into types; counting millions of cells; lining up neighbouring slices (registration); recognising tissue regions after learning from examples.<br>• Decoys: cutting the slices; choosing the research question; reading the patient's mind (fun). | ● |
| D2 | pick | "Which of these numbers are bigger than the number of molecules mapped in one slice?" The slice count comes from a real public dataset page (tens to hundreds of millions of RNA molecules). Comparisons: people in Germany, words in a long book series, stars you can see at night. | ●● |
| D3 | pick | "Which of these fit in one square millimetre of skin?" Thousands of cells, tiny blood vessels, a hair follicle, millions of proteins vs a grain of rice, a fingerprint. Message: one tiny square already holds a whole world. | ●● |
| D4 | Higher or lower (**0.8**) | Magnification and counts as quick comparisons, such as "to see a nucleus, magnify 2× or 400×?". Numeric questions fit this round type much better than pick, where ranges get ambiguous (a 10× loupe is borderline for a nucleus). | engine + ● |

- **Order it (0.8):** an "Order it" round (from planet to molecule, or slice to pixel) would also suit this theme.

## E. Uneven signal and image correction (lead)

**Verdict: good concept, but it depends on images and needs one wording fix.**

- **Wording:** mass-based imaging (IMC, MIBI) has no light, so it has no illumination artefacts like vignetting. Its gradients come from other causes, depending on the instrument, for example:
  - uneven staining or antibody penetration
  - tissue thickness
  - signal drift during long acquisitions
  - differences between stitched tiles

  Illumination and shading correction is a fluorescence issue (cyclic IF, CODEX; BaSiC, Peng 2017). Phrase the prompt as "uneven signal", which is true for both. The lead knows best which artefacts show up in their own MIBI/IMC data.

| ID | Mode, type | Sketch | Effort |
|---|---|---|---|
| E1 | Education, image pick | "Tap the images that need fixing before counting cells." Tiles with a gradient, stitching seams, stripes, hot pixels, saturation, blur or a fold, next to clean tiles. Analogy: fixing a phone photo before measuring anything in it. | ●● + images |
| E2 | Expert, pick | "Which corrections does mass-based imaging (IMC/MIBI) need that fluorescence imaging doesn't?"<br>• Valid: isotope spillover compensation (Chevrier 2018), hot-pixel removal, removing background mass channels.<br>• Decoys: flat-field or illumination correction; autofluorescence subtraction; photobleaching correction. All are established false for mass-based imaging. | ●● |

- **Images for E1:** real artefacts are rare in public data at display size. Lab-owned MIBI/IMC tiles (`kind: inhouse`) are the realistic source: 8–10 tiles would do.

## F. Expert: spatial multi-omics as of 2026 (lead)

**Verdict: valuable gap, but risky as a pick round.**
- **The gap:** same-section multi-omics isn't covered. spatial-platforms, beyond-rna and ffpe-vs-fresh-frozen cover parts of it.
- **Decoys:** they would have to say "X doesn't exist", which is an absence claim. The guidelines rule those out, and the field moves monthly.
- **Throughput:** numbers vary too much to quiz fairly.

| ID | Type | Sketch | Effort |
|---|---|---|---|
| F1 | Name as many | "Name methods that read two or more modalities from the same tissue section." The closed set comes from a dated review table plus checked additions: DBiT-seq, spatial-CITE-seq, SPOTS, spatial ATAC–RNA-seq, spatial CUT&Tag–RNA-seq, MISAR-seq, SMA (RNA + metabolites), Slide-TCR-seq, MALDI-IHC… The prompt note says "as of 2026". | ●● + research |
| F2 | pick | "Which modality pairs have published same-section methods?" Valid pairs are easy to source. Decoys only work if they are physically impossible, not merely unpublished, so few decoys are safe. | ●●● |

- **F1 sources:** Vandereyken 2023 (review), plus the method papers.
- **Research:** a web check for late-2026 methods is needed before drafting.

## G. Name as many image filters (lead)

**Verdict: fun for Expert, but the set must be closed.**
- **Closing the set:** "image filters" as such is open-ended. Close it with one reference list, such as the functions in scikit-image's `filters` module, Fiji's Process › Filters menu, or both. Accept aliases (Gaussian blur, LoG, DoG, unsharp mask…).
- **Tiers:**
  - Tier 1: Gaussian, median, mean.
  - Tier 2: Sobel, Laplacian of Gaussian, difference of Gaussians, unsharp mask, top-hat.
  - Tier 3: Frangi, Sato, Meijering, Gabor, Butterworth.

| ID | Type | Sketch | Effort |
|---|---|---|---|
| G1 | Name as many | Image filters, closed by the scikit-image and Fiji lists. | ● |
| G2 | Name as many | **Similar idea:** Fiji's Auto Threshold methods, a closed list of about 16 (Otsu, Li, Triangle, Yen, Huang…). | ● |
| G3 | Name as many | **Similar idea:** morphological operations (erosion, dilation, opening, closing, top-hat, skeletonisation…). | ● |

## H. Other gaps found in the pool (Claude)

| ID | Mode, type | Sketch | Why | Effort |
|---|---|---|---|---|
| H1 | Expert, pick | **Pseudoreplication.** "3 patients per group, 10 FOVs each: which analyses treat the data correctly?"<br>• Valid: aggregate per patient, then test; a mixed model with patient as a random effect; paired tests on regions matched within a patient.<br>• Decoys: a t-test on all 60 FOVs as independent; testing at the cell level. | A common mistake in the field, and well established (Squair 2021: pseudobulk). | ● |
| H2 | Education, pick | **From patient to tissue map.** "Which of these happen before researchers can study a patient's tissue?"<br>• Valid: the patient's consent; a small sample from a biopsy or surgery; fixing it so it keeps; cutting thin slices; staining or labelling.<br>• Decoys: publishing the patient's name; growing a new organ. | Adds ethics and privacy, which builds trust in outreach. | ● |
| H3 | Expert, pick | **Multiplexed protein imaging specifics:** antibody panel design and validation (clone choice, metal or fluorophore assignment by abundance, spillover). | The lab's own field is thin in the pool. | ●● |
| H4 | Expert, pick | **3D and registration:** what it takes to build a 3D map from serial sections (alignment, non-rigid deformation, section spacing, missing sections). | Not covered. | ●● |
| H5 | Education, spot | **Brain or nerve tissue** (e.g. cerebellum layers). | No nervous-system image yet. | ●● |

---

## Suggested set for 0.7.2 (content only)

Ten rounds, none of them waiting on an engine change or on lab images:
- **Education:** B1 guess the tissue; A1 in situ vs invasive; D1 computers and AI; H2 patient to map.
- **Expert:** C1 transforms (imaging); C2 transforms (counts); C4 diagnose annotation; E2 mass vs fluorescence corrections; H1 pseudoreplication; G1 image filters.

**Next, once inputs exist:**
- E1, once the lab has artefact tiles.
- F1, after a web check of 2026 methods.
- **0.8 (engine):** B3 (image in Name it) and D4 (Higher or lower).

## Spatial reasoning rounds (lead's list, 2026-12-22)

| Idea | Status | What it needs |
|---|---|---|
| Spatial statistics: real tissue vs a shuffled control | drafted: `shuffled-maps` (Education) | |
| Same cell types, different organisation | drafted: `t-cells-inside` (Education) | |
| Resolution: single-cell patterns behind a spot map | drafted: `spots-from-cells` (Expert) | |
| Sampling: a misleading field of view | drafted: `misleading-window` (Expert, tap) | |
| Segmentation failure: which cells owe their phenotype to a misplaced boundary | next | A multiplexed image with its segmentation mask. Tap round: "tap a cell whose mask swallows its neighbour". Lab images with known errors would be ideal; open alternative: a CC BY dataset that ships masks |
| Tissue registration: the same structure in the next section | next | Two adjacent sections, for example H&E and IHC of one block. Image above, tap the matching structure below. Lab images or an open registration benchmark (check the licence) |
| Marker ambiguity: the one extra marker that separates two interpretations | next, no image needed | Text pick, several scenarios. Must not become a gene quiz: name the two interpretations in the prompt and use markers everybody knows |
| Spatial confounding: which association is explained by tissue compartments | next | Can be drawn from the same CRC data: two cell types look attracted only because both avoid the tumour islands. Compare shuffling everywhere with shuffling within compartments |

