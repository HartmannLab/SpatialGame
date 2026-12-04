# Game plan (living document)

Status: **prototype v0.2** (2026-12-04). Planning rounds 1–5 are answered (see `decisions.md`). Items marked _TBD_ are listed under Open questions.

## Pitch

A cute browser game about spatial omics, played on your phone.
- **Story:** two aliens, Lumi and Nolo, study humans from orbit ("spatial", as in from space). They're puzzled that humans are so robust, yet so many things can go wrong, and they recruit the player as a citizen scientist. They are fictional easter eggs; see `characters.md`.
- **Score:** every round helps them zoom in. Your score decides how small a thing you "observed" today, from planet Earth down to the DNA helix.
- **Share line:** for example "🔬 I observed glomeruli (200 µm)".

## Hard constraints

These are settled; see `decisions.md`.
- Static, with no backend and no third-party services. Zero running cost.
- The build is one HTML file that works from disk or any static host. Later it may become an installable web app or an APK.
- No collection of player answers. Rarity comes from offline tiers.
- Mobile-first, reached by QR code. English first, with all text in per-language data.
- Every round carries sources and a reviewer before it ships in a release build.

## Round types

| Type | Mechanic | Used in |
|---|---|---|
| **Pick until you bust** | A grid of text or image candidates. Tap valid ones one by one: tier 1 = 10 pts, tier 2 = 25, tier 3 = 50. **Stop** banks the points. A wrong pick ends the round and halves its points. | Education (main), Expert |
| **Name it** | Type one answer before the timer ends. Retries are allowed until time's up. The answer scores by tier, so obvious answers float. Only for closed answer sets. Matching is exact on canonical names and aliases after normalisation. One typo is forgiven only for answers of 8 characters or more. | Mostly Expert |
| **Spot the region** | Tap on a tissue image or spatial map. Each distinct target found counts, up to the number of taps. | Both |

Each round scores a fraction from 0 to 1. A session is 5 rounds. The mean fraction maps linearly onto the 15-level scale ladder.

Later types: Order it, Higher/lower, Guess the gene from its pattern.

## Sessions

- **Daily observation:** 5 rounds a day, the same for everyone, picked from the date and mode with no server. One attempt per day per mode, saved in the browser, ending in share text. Repeats across days are fine while the pool is small.
- **Quick play:** 5 random rounds, replayable.

## Content

- **Format:** one YAML file per round (see `src/content/schema.ts`), validated at build and in tests. Drafts carry a "draft" badge in playtest builds and are excluded from `build:release`.
- **Review workflow:**
  1. Claude drafts rounds with the `new-round` skill and fact-checks them with the `content-reviewer` agent.
  2. Group members check rounds on the in-game **content review page** (`#review`: every answer, decoy, tier, note and source).
  3. The developer applies corrections and sets `status: reviewed` with the reviewer's name.
- **Images:**
  - code-drawn synthetic placeholders (exact ground truth)
  - the group's shareable images, supplied on request
  - openly licensed public data

  File images go in `content/images/` with credit and licence.
- **In-house ground truths** are cited as "Hartmann Lab datasets".

Prototype pool (all drafts):
- **Education:**
  - cell contents (pick)
  - what spatial omics measures (pick)
  - blood cells (pick)
  - organs vs organelles (pick)
  - blood vessels in H&E (spot)
  - spot the tumour (spot)
- **Expert:**
  - myeloid markers (name)
  - mitochondrial genome genes (name)
  - spatial platforms (name)
  - imaging-based ST (pick)
  - deconvolution methods (pick)
  - TLS panels (image pick)
  - Visium-like artefact (spot)

## Look and feel

- Cute, light 2D pixel sprites on a pastel night-sky background, with chunky outlined cards.
- Small scripted moments:
  - a skippable intro (the UFO arrives and the hosts explain the mission), shown on the first visit and replayable from the title
  - the UFO hovers over Earth on the title screen and now and then beams up a tiny cow, human, flask or molecule
  - after each round, a zoom strip shows how far you've zoomed so far
  - the summary zooms through the scale ladder in a microscope view
- Reveals: in Education, the hosts react in a short dialogue, and the first speaker's face matches your result. In Expert, a neutral note.
- Score emojis follow the scale theme: 🧬 great, 🔬 good, 🫁 a start, 🌍 missed, 💥 bust.
- The current sprites are programmer art, to be iterated on.

## Architecture

- TypeScript 7 + Vite 8, with no UI framework. There's a tiny DOM helper in `src/ui/dom.ts`.
- Tests: Vitest for logic, content and sprites. Playwright end-to-end tests are a candidate once the UI settles.
- `vite-plugin-singlefile` inlines everything, including images, into `dist/index.html`.

## Phases

0. ~~Plan~~ (rounds 1–4).
1. ~~Skeleton~~ → ~~prototype v0.1~~ → **v0.2**: Lumi and Nolo, intro, abductions, zoom progress per round, themed emojis, expert notes, AGPL licence.
2. **Iterate with the user** (about 6 rounds of feedback):
   - art and theme
   - the name
   - scoring feel
   - real images from the group
   - first group playtest with a single-file build
3. **Content push:** more rounds per mode, group validation sessions, the Python drafting pipeline (HGNC, PubMed counts) if useful.
4. **Public release:**
   - settle licences
   - make the repo public
   - static hosting (for example GitHub Pages)
   - QR poster
   - optional PWA or APK wrapper
5. **Later:** more round types, German, a teacher page.

## Open questions

- **Name:** "Spatial Visitors" is a working title. Alternatives: Lost in Spatial, Spatial Odyssey, Close Encounters of the Cellular Kind…
- **Licence details:**
  - AGPL-3.0-or-later plus a commercial licence is decided.
  - Still open: the copyright holder's name, a contact for commercial licensing, a contributor licence agreement, and sign-off from the institute's tech transfer office.
- **Scoring feel:** are tier points (10/25/50) and the linear ladder mapping right?
- **Player-facing sources:** reveal cards currently show them in a collapsible list.
