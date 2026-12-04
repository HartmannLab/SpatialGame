# Image sources and licences

> **Not legal advice.** This is a desk review of public terms pages by a non-lawyer. Get advice before relying on it for the commercial licence.

Checked on 2026-12-04. Each section links the terms page it is based on. Licence clauses are **paraphrased closely**, not copied; follow the link for the exact wording. Where a page could not be read or is unclear, that is said explicitly.

## What we need from a licence

- **How we ship:** one self-contained HTML file with images inlined as data URLs. Later a public URL and maybe a phone app. No server.
- **Code licence:** AGPL-3.0, plus a separate paid commercial licence. So an image licence must allow **redistribution and commercial use**. Each image keeps its own licence and credit, shown in the game.
- **What we do to images:** show them as-is, crop or downscale them, and sometimes draw target outlines on top. Treat cropping and outlines as **adaptation**.

How the common licences fit:

| Licence | Bundle in our game? | Crop / overlay? | Notes |
| --- | --- | --- | --- |
| CC0, public domain | yes | yes | No credit is legally needed. Credit anyway. |
| CC BY 2.0 / 3.0 / 4.0 | yes | yes | Credit the author, link the licence and the source, and say if modified. |
| CC BY-SA (any version) | yes | yes, but the **adapted image** must stay CC BY-SA | Putting the image next to our code does not make the code SA. The image just keeps its licence, and buyers of the commercial licence get it under CC BY-SA too. |
| CC BY-NC, CC BY-NC-SA | **no** | – | Not allowed in anything sold. That conflicts with the commercial licence offer, so avoid. |
| CC BY-ND, CC BY-NC-ND | **no** | no | Cropping and outlines count as derivatives. |
| "Noncommercial / research use" terms (custom) | **no** | – | Same problem as NC. |

**Two points that apply to every source:**

1. **The commercial licence must exclude third-party images.** It should say that bundled third-party images are not covered and stay under the licences listed in the credits. The lab cannot relicense a CC BY image (or a CC BY-SA one) as proprietary.
2. **Phone app stores:** all CC 4.0 licences forbid adding technical measures (DRM) that stop recipients using the material. The same game is also published as a plain, DRM-free HTML file, which should keep a store wrapper on the safe side, but **check this before an app-store release**. This is a known grey area and was not researched in depth here.

## Summary of verdicts

| # | Source | Typical licence | Verdict |
| --- | --- | --- | --- |
| 1 | Human Protein Atlas | CC BY 4.0 (own content); some third-party data differ | **good** |
| 2 | 10x Genomics datasets | CC BY 4.0 per dataset | **good** (dataset files only) |
| 3a | Image Data Resource (IDR) | per study: mostly CC BY 4.0 or CC0, a few legacy CC BY-NC | **good** (check each study) |
| 3b | BioImage Archive | per entry: CC0 or CC BY 4.0 for direct submissions; imports may differ | **good** (check each entry) |
| 4a | HuBMAP | CC BY 4.0 | **good** |
| 4b | HTAN | imaging CC BY 4.0 | **good** |
| 4c | Human Cell Atlas data portal | CC BY 4.0 (wording unclear) | **usable with care** |
| 5 | Wikimedia Commons | per file: CC BY-SA 3.0/4.0, CC BY 2.0–4.0, CC0, PD | **usable with care** |
| 6 | Allen Institute (Allen Brain Atlas etc.) | custom terms, noncommercial only | **avoid** |
| 7a | Cell Image Library | per image: many NC or copyrighted | **usable with care** (only CC BY / PD images) |
| 7b | The Cancer Imaging Archive (TCIA) | per collection: mostly CC BY 3.0/4.0 | **good** (check each collection) |
| 7c | GDC / TCGA diagnostic slides | CC BY 3.0 (as labelled in IDC); no licence stated on GDC pages | **usable with care** |
| 8 | NCI Imaging Data Commons, Kather CRC sets (Zenodo), Schürch CODEX CRC, Servier Medical Art, HuBMAP 2D FTU illustrations | CC BY 3.0/4.0 | **good** |

---

## 1. Human Protein Atlas (HPA)

- **Terms page:** <https://www.proteinatlas.org/about/licence>. Current release: v26.0, 2026-11-11 (<https://www.proteinatlas.org/about/releases>).
- **Licence:** all copyrightable parts of the database are under **CC BY 4.0**. HPA explicitly encourages research **and commercial** use, as long as content is properly cited.
- **Third-party data:** some data in the atlas come from other sources, and users must respect their terms. HPA's own table lists, for example:
  - AlphaFold 3 structures: CC BY-NC-SA 4.0
  - ProteinTalks-DB: non-commercial
  - MetabolicAtlas and IUHPARDB: CC BY-SA 4.0
  - TCDB: CC BY-SA 3.0
  - GTEx, TCGA, Tabula Sapiens and others: "user terms"

  The tissue IHC and subcellular IF images are HPA's own work, so CC BY 4.0 applies to them. Don't take structures, GTEx or TCGA-derived panels from HPA pages.
- **Attribution (required in every display):**
  - Cite a primary HPA publication. For tissue images that is Uhlén et al. 2015, *Science*, doi:10.1126/science.1260419. For subcellular images it is Thul et al. 2017, *Science*, doi:10.1126/science.aal3321.
  - Reference the website (proteinatlas.org).
  - For an image, add the image credit and a direct, versioned URL to that image or gene page (`v26.proteinatlas.org/...`). The page's wording is: "Include image credit: Human Protein Atlas".
  - For websites that integrate HPA data, the page says the citation must be clear, easy to find, and never missing where the content is shown. **So the credit line must be visible with the image**, not only on a credits screen.
- **Bulk use and modification:** the licence page sets no restriction on bulk download or modification beyond attribution. For uses that are "otherwise restricted" it points to contact@proteinatlas.org. I did not check the separate downloads page.
- **Caveats:**
  - HPA tissue images are **IHC** (brown DAB plus hematoxylin), **not H&E**. The subcellular images are IF of cell lines, which suits protein-localisation rounds.
  - IDR's copy of HPA tissue images (idr0043) is labelled **CC BY-SA 3.0**, linking HPA v18's licence. Take images from the current HPA site (CC BY 4.0), not from that IDR copy.
- **Verdict: good.** Best source for subcellular localisation. For blood vessels, IHC images for endothelial markers (e.g. PECAM1/CD31) could support an easier non-H&E variant.

## 2. 10x Genomics public datasets (Visium, Visium HD, Xenium)

- **Licence:** each dataset page carries its own licence line. Every page checked states **CC BY 4.0** and links to 10x's citation guidelines:
  - Visium (Space Ranger 1.1.0):
    - Human Breast Cancer (Block A Section 1): <https://www.10xgenomics.com/datasets/human-breast-cancer-block-a-section-1-1-standard-1-1-0>
    - Human Lymph Node: <https://www.10xgenomics.com/datasets/human-lymph-node-1-standard-1-1-0>
  - Visium:
    - Human Colorectal Cancer, 11 mm Capture Area (FFPE): <https://www.10xgenomics.com/datasets/human-colorectal-cancer-11-mm-capture-area-ffpe-2-standard>
    - Human Breast Cancer: DCIS, Invasive Carcinoma (FFPE): <https://www.10xgenomics.com/datasets/human-breast-cancer-ductal-carcinoma-in-situ-invasive-carcinoma-ffpe-1-standard-1-3-0>
  - Visium HD:
    - Human Colorectal Cancer (FFPE): <https://www.10xgenomics.com/datasets/visium-hd-cytassist-gene-expression-libraries-of-human-crc>
  - Xenium:
    - FFPE Human Breast with Pre-designed Panel: <https://www.10xgenomics.com/datasets/ffpe-human-breast-with-pre-designed-panel-1-standard>
    - FFPE Human Breast (entire sample area): <https://www.10xgenomics.com/datasets/ffpe-human-breast-using-the-entire-sample-area-1-standard>
    - Xenium Prime Human Skin: <https://www.10xgenomics.com/datasets/xenium-prime-ffpe-human-skin>
    - Human Kidney preview: <https://www.10xgenomics.com/datasets/human-kidney-preview-data-xenium-human-multi-tissue-and-cancer-panel-1-standard>
- **Citation format:** <https://www.10xgenomics.com/support/software/cell-ranger/latest/miscellaneous/cr-citations>. The pattern is dataset name, product and pipeline version, "10x Genomics", and release date, e.g. *"Human Lymph Node, Spatial Gene Expression Dataset by Space Ranger 1.1.0, 10x Genomics, (date)"*. Take the release date from the dataset page.
- **Restrictions to respect:**
  - **Use dataset files only.** The general website terms (<https://www.10xgenomics.com/legal/terms-of-use>) give only a narrow licence to site content: informational use, no copying, distributing or modifying without consent. They defer to more specific terms attached to content, and the dataset licence is such a term. So the H&E or spot images inside a dataset download are CC BY 4.0. Marketing figures, page thumbnails and screenshots of 10x software are **not**.
  - The citation page says other uses of 10x trademarks, logos, figures or images need prior written permission (copyright@10xgenomics.com). **Don't show the 10x logo** and don't imply endorsement.
  - Some human datasets withhold sequencing data for donor anonymity. That doesn't affect the images.
- **Fetching note:** 10x blocks automated fetching (HTTP 429). In a browser, dataset pages put up a registration form that asks for personal details before showing content. I read the licence line from the page HTML and did not fill in the form. Whoever downloads the files will have to deal with that form themselves.
- **Verdict: good**, for dataset files. It is the obvious source for spot-based maps with a matching H&E.

## 3a. Image Data Resource (IDR)

- **Policy:** <https://idr.openmicroscopy.org/about/faq> and <https://idr.openmicroscopy.org/about/submission.html>.
  - Authors keep copyright. Every study is published under a permissive public licence, **usually CC0 or CC BY 4.0**.
  - IDR declines non-commercial licences as policy. A few legacy studies, mostly re-published from the JCB DataViewer (2009–2016), are **CC BY-NC**. Avoid those.
  - The CC BY 4.0 notice in the site footer covers the website, not automatically every dataset.
- **Where the licence lives:**
  - The study's `License` metadata in the IDR web client: open a study, then "Study" attributes.
  - The curation file `idrNNNN-study.txt` in `github.com/IDR/idrNNNN-*`.

  For the studies below I checked both, and they agree.
- **Attribution:** CC BY credit to the authors named in the study's `Copyright` field, plus the paper and the IDR data DOI.
- **Relevant studies (licence verified):**

| Study | Content | Licence | Data DOI |
| --- | --- | --- | --- |
| idr0054-segura-tonsilhyperion | Imaging mass cytometry of human tonsil (germinal centres, Tfh/cDC2), Durand et al. 2019 *JEM* | CC BY 4.0 | 10.17867/10000122 |
| idr0073-schaadt-immuneinfiltrates | Tertiary lymphoid organs vs. other lymphocyte infiltrates, whole-slide **bright-field** IHC (not fluorescence), Schaadt et al. 2020 *PLoS Comput Biol* | CC BY 4.0 | 10.17867/10000134 |
| idr0076-ali-metabric | IMC, 37 proteins, 483 breast tumours (METABRIC), Ali et al. 2020 *Nat Cancer* | CC BY 4.0 | 10.17867/10000146 |
| idr0163-greenwald-tnbc | MIBI, 37 proteins, TNBC (TONIC trial), Greenwald et al. The author list includes "Hartmann F": if that is our group, ask them for images directly | CC0 1.0 | 10.17867/10000201 |
| idr0158-radtke-lymphoma | Multiplex imaging, follicular lymphoma, Radtke et al. 2024 *Cancer Cell* | CC BY 4.0 | 10.17867/10000199 |
| idr0161-yayon-thymus | Spatial thymus atlas, Yayon et al. 2024 *Nature* | CC BY 4.0 | 10.17867/10000200 |
| idr0042-nirschl-wsideeplearning | Human heart **H&E** whole slides, Nirschl et al. 2018 *PLoS One* | CC BY 4.0 | 10.17867/10000113 |
| idr0082-pennycuick-lesions | Pre-invasive lung squamous lesions, Pennycuick et al. 2020 *Cancer Discov* | CC BY 4.0 | none listed |
| idr0043-uhlen-humanproteinatlas | HPA tissue IHC (old copy) | **CC BY-SA 3.0** | none listed; use HPA directly |

- **Verdict: good**, with a per-study check. It is the strongest source for multiplex panels.

## 3b. BioImage Archive (EMBL-EBI)

- **Policy:** <https://www.ebi.ac.uk/bioimage-archive/help-policies/>.
  - All new data submitted directly is released under **CC0 or CC BY 4.0**.
  - Datasets brokered or imported from other resources may have other licences. Where an entry is not CC0 or CC BY 4.0, the licence appears as an attribute on that dataset.
- **Ambiguity:** the policy doesn't say which of CC0 or CC BY 4.0 applies by default. Read the licence attribute on each entry. If none is shown, assume CC BY 4.0 (credit the authors), which is the stricter of the two.
- **Verdict: good**, with a per-entry check. I did not pick specific entries.

## 4a. HuBMAP (Human BioMolecular Atlas Program)

- **Terms page:** <https://hubmapconsortium.org/acknowledgement-in-publications>.
  - Since a March 2022 Steering Committee agreement, data and resources shared through the HuBMAP Data Portal are under **CC BY 4.0**. You may reproduce, share and adapt them, with attribution and an indication of changes.
  - The older policy (<https://hubmapconsortium.org/policies/external-data-sharing-policy/>) only promised a permissive licence such as CC BY 4.0, without settling which.
- **Attribution:**
  - Non-members should include HuBMAP's acknowledgement statement, which credits the NIH HuBMAP Program and links hubmapconsortium.org. Copy the exact sentence from the page.
  - Cite **each dataset's DOI** as given in the portal.
  - Citing the program papers (Snyder et al. 2019 *Nature*; Jain et al. 2023 *Nat Cell Biol*) and the portal paper (Turner et al. 2026 *Nat Commun*) is encouraged.
- **Scope:**
  - Healthy human tissue only: no tumours. Imaging includes CODEX/PhenoCycler, IMC, MIBI, PAS/H&E and Visium.
  - Useful for normal lymph node, spleen, thymus and intestine (crypts).
  - Controlled-access sequencing data is outside the CC BY release, but images are not affected.
- **Verdict: good.**

## 4b. HTAN (Human Tumor Atlas Network)

- **Terms:** Governance and Policy page, <https://docs.humantumoratlas.org/addtnl_info/governance/>. It states plainly that HTAN imaging data is **CC BY 4.0**.
  - Access levels (<https://docs.humantumoratlas.org/data_access/introduction/>): multiplex images, processed data and de-identified clinical data are open. Raw sequencing is controlled (dbGaP).
  - Open data is served from Synapse, which needs a free account and Synapse's terms, and from the NCI Imaging Data Commons. IDC needs no registration.
- **Attribution** (<https://docs.humantumoratlas.org/data_access/citing_htan/>):
  - Cite Rozenblatt-Rosen et al. 2020 *Cell* (doi:10.1016/j.cell.2020.03.053) and de Bruijn et al. 2025 *Nat Methods* (doi:10.1038/s41592-025-02643-0).
  - Also cite the dataset-specific publication.
  - If taken from IDC, cite the IDC dataset DOI too (see section 8).
- **IDC check (API, 2026-12-04):** every series in the IDC collections `htan_hms`, `htan_ohsu`, `htan_vanderbilt`, `htan_wustl` and `htan_tnp_sardana` is labelled CC BY 4.0.
- **Verdict: good.** Tumour multiplex images (CyCIF, CODEX, MIBI) with matched H&E.

## 4c. Human Cell Atlas (HCA) Data Portal

- **Terms page:** <https://data.humancellatlas.org/about/data-use-agreement>.
  - Each dataset in "this release" is **CC BY 4.0**.
  - The page warns that the licence for other HCA data in the future may differ. It links a Data Release Policy, which I did not read.
- **Ambiguity:** "this release" is not defined on the page. To be safe, check each project before use, and keep the date you checked.
- **Scope:** mostly single-cell sequencing. There are few image datasets. One relevant project is the human DLPFC Visium dataset (Maynard et al. 2021 *Nat Neurosci*), <https://explore.data.humancellatlas.org/projects/7b393e4d-65bc-4c03-b402-aae769299329>. The HCA API reports it as open (`dataUseRestriction: NRES`), with 12 TIFF images plus spot matrices.
- **Attribution:** CC BY credit to the project's contributors and paper, plus the portal URL.
- **Verdict: usable with care**, because of the licence wording.

## 5. Wikimedia Commons

- **Policy:** <https://commons.wikimedia.org/wiki/Commons:Licensing>.
  - Commons accepts only free licences that allow redistribution, derivatives and commercial use.
  - Media licensed only under **non-commercial licences is not accepted**, so NC files should not exist there. If you find one, it is a policy breach.
  - SA and attribution requirements are allowed, so plenty of CC BY-SA exists.
- **Typical licences in histology categories:** I sampled them through the Commons API on 2026-12-04.

| Category | Licences found |
| --- | --- |
| Histopathology of colorectal adenocarcinoma (95 files) | 62 CC BY-SA 4.0, 21 CC BY-SA 3.0, 5 CC BY-SA 2.0, 4 CC BY 2.0, 3 CC0 |
| Lymph node histology | mostly CC BY-SA 2.0–4.0; some CC BY 2.0/4.0; 1 public domain (Gray's Anatomy) |
| Immunofluorescence | 30 CC BY-SA 4.0, 15 CC BY-SA 3.0, 10 CC BY 4.0, 5 CC0, plus a few others |

  Prolific pathology contributors include Nephron (CC BY-SA 3.0), Ed Uthman (CC BY 2.0, imported from Flickr) and Mikael Häggström (CC0).
- **How to filter:**
  - In Special:MediaSearch, set the **License** filter:
    - "No restrictions" (`haslicense=unrestricted`): CC0 and PD
    - "Use with attribution" (`haslicense=attribution`): CC BY
    - "Use with attribution and same license": CC BY-SA

    Example: <https://commons.wikimedia.org/wiki/Special:MediaSearch?type=image&haslicense=attribution&search=histology>. The filter relies on structured data, so it can miss files.
  - Always confirm the licence template on the file page itself. For Flickr imports, look for a `flickrreview` "passed" tag.
- **Pitfalls:**
  - Licences are uploader claims. Prefer "own work" by named pathologists, or files with a licence review tag.
  - A file may carry several licences; pick the least restrictive.
  - Many "histology" files are not H&E. During this check, two blood-vessel images turned out to be special stains.
  - Credit the author by the exact name in the "Author" field and link the file page (the TASL convention: title, author, source, licence).
  - Avoid textbook figures re-uploaded from OpenStax or similar that embed third-party micrographs: the credit chain can be unclear.
- **Verdict: usable with care.** Prefer CC0 and CC BY. CC BY-SA is fine if the image (and any adapted version) keeps CC BY-SA.

## 6. Allen Institute (Allen Brain Atlas, brain-map.org)

- **Terms page:** <https://alleninstitute.org/terms-of-use/>.
  - Use of the content, including derivative works, must be for **research or other noncommercial purposes** unless Allen agrees in writing.
  - Commercial use is defined as putting the content into anything designed for sale, or using it for a commercial service to a third party.
  - Redistributing content or "Improvements" for commercial purposes needs written permission (terms@alleninstitute.org).
  - There is a carve-out: a limited set of content may appear in scholarly or professional publications.
  - A citation policy also applies.
- **Fit:** this is effectively an NC licence. That conflicts with the commercial-licence offer.
- **Verdict: avoid.** Only reconsider for a specific Allen dataset that another archive republishes under CC BY, after checking that record. I did not search for such records.

## 7a. Cell Image Library (CIL)

- **Terms page:** <https://www.cellimagelibrary.org/pages/license>.
  - Submitters choose per image: Public Domain; CC Attribution; CC Attribution-NonCommercial-ShareAlike; CC Attribution-NonCommercial-NoDerivatives; or Copyrighted, meaning permission on request.
  - Images from *J Cell Biol* (and *MBoC* since Sept 2010) default to Attribution-NonCommercial-ShareAlike. Older *MBoC* and pre-2010 *PNAS* images are copyrighted. PLoS images are Attribution.
- **Fit:** only "Public Domain" and "Attribution" images are usable. The licence is shown on each image's detail page.
- **Verdict: usable with care.** Expect most images to be NC or copyrighted.

## 7b. The Cancer Imaging Archive (TCIA)

- **Terms page:** <https://www.cancerimagingarchive.net/data-usage-policies-and-restrictions/>.
  - Most data is under **CC BY 3.0 or CC BY 4.0** and free for commercial, scientific and educational use.
  - A small number of older collections carry non-commercial CC licences; that option is closed for new submissions.
  - Each collection's licence is in the **Data Access table** on its page.
- **Conditions:**
  - Don't try to identify or contact participants.
  - Acknowledge the dataset and repository.
  - Cite the dataset's **full Data Citation with DOI**, not just the web page.
  - Mirrors must attribute each dataset and link the TCIA policy. We only show a few derived crops, which is not mirroring, but the credit should still carry the DOI.
- **Example:** Schürch et al. CODEX CRC collection, CC BY 4.0 (see Candidates). The TCGA-COAD radiology on TCIA is CC BY 3.0. TCGA pathology slides are hosted by GDC and IDC, not TCIA.
- **Verdict: good**, with a per-collection check.

## 7c. GDC / TCGA diagnostic slide images

- **GDC pages:** <https://gdc.cancer.gov/access-data/data-access-policies>.
  - Open-access data needs no login.
  - Under the NIH Genomic Data Sharing Policy, users must not try to identify participants and must acknowledge the datasets and repositories used.
  - **No CC licence is stated** on the GDC pages I read.
- **TCGA acknowledgement** (<https://www.cancer.gov/about-nci/organization/dcb/research-programs/past-programs/tcga>): acknowledge the TCGA Research Network for any TCGA data, imaging included. The page suggests a standard sentence.
- **Licence in IDC (API, 2026-12-04):** all slide-microscopy series in `tcga_coad` (1,442) and `tcga_brca` (3,111) are labelled **CC BY 3.0**. So is the Zenodo record for the TCGA-COAD DICOM conversion (doi:10.5281/zenodo.12689970). CPTAC slides (`cptac_coad`) are **CC BY 4.0**.
- **Pitfalls:**
  - Use IDC as the source of record for the licence.
  - Never crop the slide **label or macro images**, which can carry identifiers.
  - Many TCGA slides are frozen sections with poor morphology. The FFPE "DX" slides look better.
- **Verdict: usable with care.** It is fine under CC BY 3.0 via IDC, but GDC itself states no licence.

## 8. Other clearly licensed sources

- **NCI Imaging Data Commons (IDC):** <https://learn.canceridc.dev/data/licensing>.
  - All IDC data is public with no registration.
  - Each DICOM *series* has a licence. As of IDC v24, about 97% of the data by size is CC BY 3.0/4.0, and under 3% is CC BY-NC (5 + 4 collections, mostly radiology).
  - The licence is **per series, not per collection**, so check `license_short_name` for the exact series used. The REST endpoints `POST /v3/licenses` and `/v3/citations` return licences and formatted citations.
  - Cite the series' `source_DOI` plus Fedorov et al. 2023 *RadioGraphics* (doi:10.1148/rg.230180).
  - **Good.** It is a single, machine-checkable route to TCGA, CPTAC and HTAN slides.
- **Kather et al. colorectal H&E sets (Zenodo):**
  - NCT-CRC-HE-100K / CRC-VAL-HE-7K, doi:10.5281/zenodo.1214456, **CC BY 4.0**: 100k H&E tiles, 224×224 px at 0.5 µm/px, colour-normalised. Nine classes, including normal mucosa (NORM), tumour epithelium (TUM), lymphocytes, stroma and muscle.
  - "Collection of textures in colorectal cancer histology", doi:10.5281/zenodo.53169, **CC BY 4.0**: 5,000 tiles of 150 px plus **10 larger 5000×5000 px images** with several tissue types.
  - **Good.**
- **Schürch et al. CODEX colorectal cancer (TCIA):** **CC BY 4.0**, details under Candidates. **Good.**
- **Servier Medical Art** (organ and anatomy drawings): <https://smart.servier.com/how-to-cite/>.
  - All illustrations are **CC BY 4.0**, commercial use and adaptation allowed.
  - Credit "Servier Medical Art" with its URL and a link to CC BY 4.0. The page gives an exact recommended credit sentence to copy.
  - It is a pharma company's service, so don't use its logo.
  - **Good** for anatomy and organ images. The style differs from our pixel art, so use it as reference or for redrawing (an adaptation, so credit it).
- **HuBMAP 2D functional tissue unit illustrations:** <https://hubmapconsortium.github.io/ccf/pages/ccf-2d-reference-library.html>.
  - All CCF 2D FTU files (SVG) are **CC BY 4.0**.
  - The page covers the June 2022 set; I did not read the newer humanatlas.io pages.
  - **Good** for tissue-unit schematics (glomerulus, crypt, alveolus…).
- **Checked and not recommended:** the SpotSweeper example sample with a documented Visium "hangnail" artefact (`DLPFC_artifact`, from spatialLIBD). I found software licences (MIT, Artistic-2.0) but **no data licence**, so it is excluded.

---

## Recommendations

### Best sources for our needs

1. **NCI IDC / TCIA**, for H&E and tumour multiplex. Licences are machine-readable per series, and citation strings come from the API. It covers CPTAC H&E (CC BY 4.0), TCGA H&E (CC BY 3.0), HTAN CyCIF and H&E (CC BY 4.0), and the Schürch CODEX TLS dataset.
2. **IDR**, for multiplex and IMC/MIBI panels and TLS histology. The licence is in each study's metadata, and IDR's policy is CC BY or CC0.
3. **HPA and 10x Genomics**, for the two specialised image types. HPA covers subcellular IF and IHC (CC BY 4.0, visible credit required). 10x covers Visium, Visium HD and Xenium spot maps with matching H&E (CC BY 4.0, dataset files only).

Wikimedia Commons is a good backup for single teaching micrographs. Prefer CC0 and CC BY files.

### Per-image metadata and credit format

`src/content/schema.ts` currently gives `FileImage` the fields `src`, `alt`, `credit` and `license`. A suggested extension is below. This is a proposal only; no code was changed.

```yaml
image:
  src: crc-whole-mount-uthman.jpg
  alt: { en: "H&E whole-mount section of a colon adenocarcinoma" }
  source: Wikimedia Commons (from Flickr)          # repository / atlas name
  url: https://commons.wikimedia.org/wiki/File:Colon_Adenocarcinoma,_Whole-Mount_Scan_(1858505117).jpg
  license: CC BY 2.0                                # SPDX-style short name
  license_url: https://creativecommons.org/licenses/by/2.0/
  attribution: "Ed Uthman, 'Colon Adenocarcinoma, Whole-Mount Scan', CC BY 2.0, via Wikimedia Commons"
  modified: true                                    # cropped, downscaled or overlaid
  changes: "Cropped and downscaled; target outlines drawn in game"
  retrieved: 2026-12-04
  doi: null                                         # dataset DOI where one exists (TCIA, IDR, IDC, HuBMAP)
```

The on-screen credit line is generated from these fields, for example:

> Ed Uthman · Wikimedia Commons · CC BY 2.0 · modified

**Rules:**

- Show the credit line **next to the image** during the round. HPA requires this; CC licences accept a reasonable placement.
- Repeat every entry, with full URLs and licence links, on a Credits/Sources screen.
- Set `modified: true` whenever we crop, recolour or overlay. It costs nothing and covers the "indicate changes" duty in CC BY.
- For SA images, the attribution must also say the adapted image is under the same CC BY-SA licence.

### Candidate images and datasets for current rounds

Only sources whose licence I verified on 2026-12-04 are listed. Image content was confirmed only where noted; a group member still needs to pick crops and set targets.

1. **Blood vessels in H&E (education):** Ed Uthman, "Colon Adenocarcinoma, Whole-Mount Scan".
   - URL: <https://commons.wikimedia.org/wiki/File:Colon_Adenocarcinoma,_Whole-Mount_Scan_(1858505117).jpg>
   - Licence: **CC BY 2.0** (Flickr review passed). 3639×2426 px whole-mount H&E.
   - On a thumbnail I could see several blood-filled vessels (bright red lumens) in the tissue below the tumour, which makes for an easy spot-the-vessel crop. The author describes the tumour as invading almost through the muscularis propria, so the image could also serve a tumour round. A pathologist should confirm which areas are normal.
   - Alternative with more vessels but harder morphology: IDR **idr0042** human heart H&E slides, **CC BY 4.0** (doi:10.17867/10000113).
2. **Tumour vs normal H&E:** Kather et al., **NCT-CRC-HE-100K**.
   - DOI: <https://doi.org/10.5281/zenodo.1214456>. Licence: **CC BY 4.0**.
   - Labelled NORM vs TUM tiles (plus LYM, STR, MUS…). This is ideal for an image pick-until-you-bust round ("Which tiles show tumour?") with expert-validated labels.
   - For a larger scene with tumour and normal tissue side by side, use the 5000×5000 px images in **doi:10.5281/zenodo.53169**, also **CC BY 4.0**.
3. **Tumour vs normal, whole slides:** CPTAC-COAD slide microscopy via IDC.
   - DOI: <https://doi.org/10.5281/zenodo.12666784>. Licence: **CC BY 4.0**.
   - Cite that DOI plus Fedorov et al. 2023. Check that a slide is tumour or normal using the CPTAC clinical and biospecimen metadata before using it.
4. **Multiplex: TLS vs diffuse immune infiltrate (expert):** Schürch et al., "High-dimensional imaging of colorectal carcinoma and other tumors with 50+ markers" (CODEX, 56 markers).
   - Page: <https://www.cancerimagingarchive.net/collection/crc_ffpe-codex_cellneighs/>. DOI: <https://doi.org/10.7937/TCIA.2020.FQN0-0326>. Licence: **CC BY 4.0**.
   - Patients fall into two groups:
     - 17 with Crohn's-like reaction, which brings many TLS.
     - 18 with diffuse inflammatory infiltration and no TLS.

     That maps directly onto "Which of these show a TLS?".
   - Cite the data DOI and Schürch et al. 2020 *Cell* (doi:10.1016/j.cell.2020.07.005).
   - The full download is about 2 TB through Aspera. Pick a few regions.
5. **Multiplex: lymphoid follicle / germinal centre reference (expert):** IDR **idr0054**, imaging mass cytometry of human tonsil.
   - URL: <https://idr.openmicroscopy.org/webclient/?show=project-701>. Data DOI: 10.17867/10000122. Licence: **CC BY 4.0**.
   - Credit Durand et al. 2019 *JEM* (doi:10.1084/jem.20181994).
   - This is a secondary lymphoid organ, so it works well as a "germinal centre" decoy or companion next to TLS images.
   - Bright-field TLS vs non-TLS infiltrates: **idr0073**, **CC BY 4.0**.
6. **Visium-type spot map with an artefact:** 10x Genomics **Human Lymph Node** (Visium, Space Ranger 1.1.0).
   - URL: <https://www.10xgenomics.com/datasets/human-lymph-node-1-standard-1-1-0>. Licence: **CC BY 4.0**. Alternatives: Human Breast Cancer Block A Section 1, or Human Colorectal Cancer FFPE, both **CC BY 4.0**.
   - **Caveat:** none of these sources documents a specific artefact. A group member must find one in the data, such as a low-UMI patch at a tissue fold or tear, or edge effects. Otherwise, add a simulated artefact and **label it simulated** in the round's sources (`modified: true`).
   - The HCA DLPFC Visium project (CC BY 4.0, with the caveats in 4c) is another base.

## Open points

- 10x pages could only be read through a browser, behind a registration form. The licence line was read from the page HTML.
- I did not read the HCA Data Release Policy or the HPA downloads page.
- Ambiguities that could matter:
  - BioImage Archive's default between CC0 and CC BY.
  - The HCA "this release" wording.
  - GDC stating no licence itself; IDC labels TCGA slides CC BY 3.0.
- Before a phone-app release, check app-store DRM against the CC 4.0 rule on technical measures. Also check how the AGPL code and the commercial licence describe bundled third-party images.
