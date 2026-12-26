# Game plan (living document)

Status: **v0.11.0** (2026-12-26): every text re-read and corrected in English, French and German, two cell-map rounds rebuilt, a "Get ready" card before timed rounds, and a spinning Earth on the home page. Planning rounds 1–16 are answered (see `decisions.md`). The APK runs on Android. Audience rules are in `content-guidelines.md`, translation rules in `translation-guide.md`. Items marked _TBD_ are listed under Open questions.

## Pitch

A cute browser game about spatial omics, played on your phone.
- **Story:** two aliens, Lumma and Noly, study humans from orbit ("spatial", as in from space). They're puzzled that humans are so robust, yet so many things can go wrong, and they recruit the player as a citizen scientist. They are fictional easter eggs; see `characters.md`.
- **Score:** every round helps them zoom in. Your score decides how small a thing you "observed" today, from planet Earth down to the DNA helix.
- **Share line:** for example "🔬 I observed glomeruli (200 µm)".

## Hard constraints

These are settled; see `decisions.md`.
- Static, with no backend and no third-party services. Zero running cost. One exception so far: the website's open counter. Before v1, players who agree will be able to send feedback and results (see `decisions.md`, 2026-12-26).
- The build is one HTML file that works from disk or any static host. Later it may become an installable web app or an APK.
- No collection of player answers. Rarity comes from offline tiers.
- Mobile-first, reached by QR code. English, French and German, with all text in per-language data.
- Every round carries sources and a reviewer before it ships in a release build.

## Round types

| Type | Mechanic | Used in |
|---|---|---|
| **Pick until you bust** | A grid of up to 10 text or image candidates. Tap valid ones one by one: tier 1 = 10 pts, tier 2 = 25, tier 3 = 50. **Stop** banks the points. A wrong pick ends the round and halves its points. | Education (main), Expert |
| **Name it** | A "Get ready" card first; the player starts the clock. Single mode: type one answer before the timer ends. Multi mode: name as many as you can (e.g. 45 s); distinct answers add up towards a par score. Retries are allowed until time's up. The answer scores by tier, so obvious answers float. Only for closed answer sets. Matching is exact on canonical names and aliases after normalisation. One typo is forgiven only for answers of 8 characters or more. | Mostly Expert |
| **Spot the region** | Tap on a tissue image or spatial map. Each distinct target found counts, up to the number of taps. Give up / Stop banks what was found. | Both |
| **Guess the number** | Type an estimate of one well-defined quantity (a zoom factor, a count per area). Full points inside the sourced range, then linearly fewer per power of ten off (default: half at 10× off, nothing at 100× off). The reveal shows the answer and the guess on a log scale. | Education (so far) |

Each round scores a fraction from 0 to 1 of its budget (100 points; "name as many" rounds 120). A session is 7 rounds. The share of all available points maps onto the 15-level scale ladder.

Later types: Order it, Higher/lower, Guess the gene from its pattern.

## Sessions

- **Daily observation:** 7 rounds a day, the same for everyone, picked from the date and mode with no server. One attempt per day per mode, saved in the browser, ending in share text. Repeats across days are fine while the pool is small.
- **Quick play:** 7 random rounds, replayable.
- **Every session** holds one or two "name as many" rounds (when the pool allows) and at most one "guess the number" round.
- **Summary:** the zoom-in animation, the share text, then a recap of each round (found, missed, take-home message).

## Content

- **Format:** one YAML file per round (see `src/content/schema.ts`), validated at build and in tests. Drafts carry a "draft" badge in playtest builds and are excluded from `build:release`.
- **No companies** are named in questions; technology names are fine.
- **Review workflow:**
  1. Claude drafts rounds with the `new-round` skill and fact-checks them with the `content-reviewer` agent.
  2. Group members play a playtest build in **reviewer mode** (triple-tap the title UFO: round ids, draft badges, a link to the review page) and check rounds on the **content review page** (`#review`). They record verdicts in a shared Google Sheet made from `npm run review-sheet`: approved, corrected (+ what to change) or rejected (+ why), plus the reviewer's name.
  3. The developer applies corrections and sets `status: reviewed` with the reviewer's name.
  4. Translations follow the same path, per language (`translation-guide.md`): the review page switches language and shows the English original under each text.
- **Images:**
  - code-drawn synthetic placeholders (exact ground truth)
  - the group's shareable images, supplied on request
  - openly licensed public data

  File images go in `content/images/` with credit and licence.
- **In-house ground truths** are cited as "Hartmann Lab datasets".

Prototype pool (all drafts, 21 rounds):
- **Education:**
  - cell contents, what spatial omics measures, blood cells, organs vs smaller things, select the organelles, longer than the DNA in one cell (pick)
  - colon tumour vs normal tiles (image pick; real Commons H&E)
  - blood vessels: synthetic H&E, and a real umbilical cord H&E (spot)
  - spot the tumour (spot)
- **Expert:**
  - myeloid markers, spatial technologies (name)
  - mitochondrial genome genes, mitochondrial proteins from HPA (name as many as you can, 45 s)
  - imaging-based ST, deconvolution methods, bigger than a Visium spot, protein locations: mitochondria and nucleoli (pick)
  - TLS panels (synthetic) and HPA mitochondrial staining (real HPA images) (image pick)
  - Visium-like artefact (spot)

The data tool `tools/hpa_mito_round.py` (uv) regenerates the HPA mitochondrial-protein round.

## Look and feel

- Cute, light 2D pixel sprites on a pastel night-sky background, with chunky outlined cards.
- Small scripted moments:
  - a skippable intro (the UFO arrives and the hosts explain the mission), shown on the first visit and replayable from the title
  - the UFO hovers over Earth on the title screen and, at irregular intervals, beams up a tiny cow, human, flask or molecule, which fades out before it reaches the saucer
  - the hosts sway irregularly (each in their own way) and blink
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
1. ~~Skeleton~~ → ~~prototype v0.1~~ → ~~v0.2~~ → ~~v0.3~~ → **v0.4**: notch-safe layout, version label, review folding, audience guidelines, Education audit, disease rounds, more HPA image rounds. **v0.3** brought: Lumma and Noly (glasses, space suit, idle motion, blinks), new fonts, credits screen, multi-answer Name it, seed rounds from the user, first real images, company-free questions, review sheet, Android APK via CI.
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
5. **Later:** more round types, more languages, a teacher page.

## Milestone: Girls' Day, 22 April 2027

The lab will run one session with the game, in person, as part of a day-long programme organised by a partner (lead, 2026-12-26). Girls' Day is for school years 5 and up, so what counts most is Education mode in German: reviewed rounds, reviewed German texts, and a build that also works without a network connection.

## Next steps (proposal, 2026-12-04)

1. **First review round (1–2 weeks):**
   - Import `npm run review-sheet` into the shared Google Sheet.
   - Send the APK or single HTML file to 3–5 group members with different sub-expertise.
   - Apply their verdicts and mark rounds `reviewed`, so the first release build contains reviewed rounds only.
2. **Playtests by audience:** one lab-meeting session for Expert mode, plus a few players A and B (friends, family, admin staff) for Education. Watch whether the rules are understood without help, where people get stuck, how fun it is, and whether the difficulty matches A/B/C.
3. **Content volume:** about 40 rounds per mode, so Daily rarely repeats.
   - Generate more rounds with the data tools (HPA, BioNumbers).
   - Add in-house ground truths ("Hartmann Lab datasets").
   - Use real shareable images from the group (multiplex panels for TLS, artefacts in real spot data).
4. **Game feel:**
   - optional sound and haptics (off by default)
   - a colour-blind check of stain colours
   - ~~a German translation~~ French and German translations, drafted in v0.6 (to be reviewed)
5. **Going public:**
   - Settle the copyright holder and contact.
   - Make the repo public.
   - Host on GitHub Pages (public URL plus a QR-code poster).
   - Build a signed release APK.
   - Later, maybe the Play Store (developer account, privacy statement: no data collected), and iOS or a PWA.
6. **Courtesy notes** to the two researchers behind Lumma and Noly once the draft is stable.

## Future ideas (from the lead, 2026-12-12: tracked, not scheduled)

1. **Timed rounds everywhere** (to test against the current untimed pick rounds): for example 10 s plus 5 s per answer, enough to read everything while keeping the pressure on. Try it in a playtest before deciding.
2. **Event edition:** a clone of the repository for local events (open days, conferences) with a shared leaderboard on GitHub. A leaderboard stores nicknames and scores, so it goes against two hard constraints (no backend, no collected player data): the event clone would need its own rules, e.g. opt-in nicknames only.
3. **Question platform:** scientists, including external ones, submit questions in several formulations. Once the lead approves a question, Claude adds its own best phrasing, the game shuffles the variants, and we compare them by how well players say they understood and by the share of correct answers. This needs player data, so it reopens the hard constraints (static, no backend, no data collection): it would need a backend or service, consent and a privacy statement, and possibly an ethics check if the results are published.
4. **Images with uneven signal from the lab** (2026-12-13): the public images found for `image-fixes` show blur, glare, debris and a dark band, but no clear illumination gradient (bright centre, dark corners) and nothing from mass-based multiplexed imaging. The lead will share lab images with gradients for a future round or tile swap.

## Open questions

- **Name:** "Spatial Visitors" is a working title. Alternatives: Lost in Spatial, Spatial Odyssey, Close Encounters of the Cellular Kind…
- **Copyright holder:** Loan Vulliard and the Hartmann Lab (decided 2026-12-09). Points to check before the repository goes public are listed in `LICENSING.md`.
- **Licence details:**
  - AGPL-3.0-or-later plus a commercial licence is decided.
  - Commercial licence contact: Loan Vulliard, who forwards requests (decided 2026-12-10).
  - Still open: a contact route that is fine to publish, a contributor licence agreement, and sign-off from the institute's tech transfer office.
- **Scoring feel:** are tier points (10/25/50) and the linear ladder mapping right?
- **Player-facing sources:** reveal cards currently show them in a collapsible list.
