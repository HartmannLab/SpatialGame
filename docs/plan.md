# Game plan (living document)

Status: **planning: rounds 1–3 answered** (see `decisions.md`). Items marked _TBD_ are listed under Open questions.

## Pitch

A short browser game about spatial omics, played on your phone. Every round rewards pushing past the obvious answer.
- **Education mode** teaches outsiders what spatial omics is and why *where* matters.
- **Expert mode** lets researchers show off niche knowledge.

It costs nothing to run: it's a static site that works self-hosted or locally.

## Hard constraints

These are settled; see `decisions.md`.
- Static site with no backend and no third-party services. Zero running cost.
- No collection of player answers or personal data. Rarity comes from offline priors.
- Mobile-first, reached by QR code.
- English first, with all player-facing text in data files keyed by language.
- Every round and image carries its sources, licence and reviewer before it ships.

## Round types (prototype)

### 1. Pick until you bust

The main round type in Education mode. Expert mode uses it too.
- **Screen:** a prompt plus a grid of about 8–12 candidates. Some are valid and some are decoys.
- **Play:** tap candidates one at a time.
  - Each valid pick scores by rarity tier, so obvious picks earn little and rare ones earn a lot.
  - **Stop** banks the round's points.
  - A wrong pick ends the round and halves the round's points.
- **Reveal:** shows every valid answer with its tier, explains the decoys, and gives one teaching fact.
- **Education example:** "Which of these are organs where spatial omics has mapped cell neighbourhoods?" Mostly this is about plausible vs implausible items, building from general knowledge.
- **Expert example:** "Which of these are real deconvolution methods for spot-based data?" The decoys are plausible fake tool names, and each fake name must be checked to make sure it isn't a real tool.

### 2. Name it

Typed answer, Krillion-like. Mostly for Expert mode.
- Used **only** for prompts whose answer list is closed and fully known. Examples:
  - the 37 genes of the human mitochondrial genome
  - commercial imaging-based spatial platforms
  - a defined gene family
- Matching:
  - normalise case, spaces, hyphens and Greek letters
  - accept exact matches against the canonical name or curated aliases (HGNC for genes)
  - fuzzy matching is off for short tokens such as gene symbols; at most 1 edit, and only for long names where it can't be ambiguous
- Timer: about 20–25 s. Scored by rarity tier.

### 3. Spot the region

The most "spatial" round type.
- **Screen:** a tissue image or spatial map with a prompt: tap where X is.
- **Scoring:** a hit inside an annotated target region scores full points. Partial points decay with distance.
- **Education example:** "Tap the germinal centre" on a lymph node section.
- **Expert examples:**
  - "Spot the artefact": a tissue fold, a bubble, an edge effect, lateral diffusion
  - "Tap where gene Y should peak, given the cell-type map"
- **Data per image:** the image file, target polygons (GeoJSON), and provenance (source, licence, attribution).
- **Sources:** the group's own data, openly licensed public datasets, and synthetic code-drawn tissues.
- **Annotation workflow** (_TBD_): QuPath or napari GeoJSON export, or a small dev-only annotation page.

### Later round types (not in the prototype)

- Order it: technologies by resolution, protocol steps, tools by year
- Higher / lower
- Guess the gene from its spatial pattern

## Sessions

- **Quick play:** a random session of about 5 rounds from the pool. Replayable, and suits booths.
- **Daily:** about 5 rounds a day, the same for everyone, chosen deterministically from the date with no server. Ends with share text (emoji summary). One attempt a day, stored in the browser.

Content arithmetic:
- Daily with 5 rounds a day and no repeats within a month needs about 150 rounds per mode.
- Proposal: launch Daily only once the pool is big enough. Until then, Quick play only.

## Content model (proposal)

One YAML file per round, under `content/<mode>/<type>/`. It is validated against a schema in the test suite. Fields:
- `id`, `mode`, `type`
- `prompt` (per language)
- `answers`: canonical name, aliases, rarity tier, source
- `decoys`, with why each is wrong
- `image` and `targets`, for Spot the region
- `reveal` (per language)
- `sources`
- `reviewed_by` and `reviewed_on`. A round without a reviewer is excluded from builds.

Rarity priors:
- curated tiers (default)
- NCBI gene2pubmed publication counts for genes
- citation counts for tools and technologies

Candidate data sources (licences to check before use):
- **HGNC:** gene symbols, aliases, previous symbols
- **NCBI gene2pubmed:** publications per gene
- **Human Protein Atlas:** tissue- and cell-type-enriched genes
- **Museum of Spatial Transcriptomics** database (Moses & Pachter, 2022): technologies and tools
- **Cell Ontology / Uberon:** cell types and anatomy, with synonyms

## Architecture (proposal)

- **Web app:**
  - TypeScript + Vite.
  - Start without a UI framework and add a small one (for example Preact) only if UI state gets complicated.
  - All content and images are bundled at build time, so the game works offline once loaded. Conference Wi-Fi is unreliable.
- **Build outputs:**
  - a static folder for any web server
  - possibly a single self-contained HTML file that runs from disk. Handy for sharing playtest builds while the repo is private.
- **Tests:**
  - Vitest for scoring, matching, daily seeding and content schema validation
  - Playwright for end-to-end runs at phone viewport size
- **Content tooling:** Python with `uv`. Offline scripts draft answer sets and rarity priors from the sources above and record provenance. Humans review the drafts.
- **Claude tooling** (once the content format exists):
  - a `new-round` skill that drafts a round file from sources and never marks it reviewed
  - a content-reviewer agent that checks drafts for factual and decoy errors
  - project permissions for the test and build commands

## Phases (draft)

0. **Plan** (now): finish the open questions below.
1. **Skeleton:** repo tooling, content schema, the game shell (mode select, session runner, score screen) and one round type end to end. Proposed first type: Pick until you bust, with about 5 rounds per mode.
2. **Prototype for playtests:** all three round types, about 5 reviewed rounds per type per mode, Quick play, a playtest build the group can open, and a first group playtest.
3. **Content and polish:** the Python drafting pipeline, a larger pool, Daily mode with share text, and a theme and art pass.
4. **Public outreach release:** licence review, make the repo public, a public URL, a QR code and poster.
5. **Later** (optional): Order it and other round types, a German translation, a teacher page.

## Open questions

Round 4 is pending:
1. **Example rounds:** 2–3 rough examples for each round type in each mode. This is the most useful input for testing the concept.
2. **Images:** which of the group's datasets or tissues could be used, and who can confirm the rights?
3. **Reviewers:** who signs off content, and roughly how many hours a month?
4. **Theme and name:** our own visual identity (not ocean/depth).
5. **Target date:** is there a first event (retreat, conference, open day) that sets the prototype's deadline?
6. **GitHub:** a personal account or a lab organisation? Which licences when it goes public (code, and content/images)?
7. **Playtests:** how many players, and how they receive builds while the repo is private (a single HTML file in chat vs an internal static server).
8. **Daily:** is it fine for Daily mode to come after the first playtest (phase 3)?
