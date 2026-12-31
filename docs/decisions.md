# Decisions log

Append-only. Each entry gives a date, the decision, and why. If a decision changes, add a new entry that supersedes the old one; don't edit the old entry.

## 2026-12-04: Project framing

- **Decision:** Build a browser edugame about spatial omics. Its core mechanic is inspired by Krillion: name one thing, and rarer valid answers score more. It has two modes: Education (outsiders) and Expert (researchers in the field).
- **Why:** This is the user's initial brief. The game should teach newcomers and still be fun for the group itself.

## 2026-12-04: Project setup

- **Decision:** This folder is a self-contained git repo. Prototypes are implemented largely with Claude Code and playtested within the Spatial Omics group. Planning lives in `docs/`, and Claude's project instructions live in `CLAUDE.md`.
- **Why:** This keeps the side project small and reviewable, and lets each Claude Code session pick up the context from the repo.

## 2026-12-04: Mix of round types, looser than Krillion

- **Decision:** Krillion inspires the rarity idea, but the game mixes round types. The first prototype has three:
  1. **Name it** (typed answer). Used only for prompts whose answer list is closed and fully known, so no complex fuzzy matching is needed.
  2. **Pick until you bust** (multiple choice, pick valid answers one by one).
  3. **Spot the region** (tap a location on a tissue image or spatial map).

  "Order it" and other types are deferred.
- **Why:** In spatial omics, open-ended answer lists can't be made exhaustive the way celebrity or animal lists can. Closed sets plus choice- and image-based rounds keep scoring fair and add spatial flavour.

## 2026-12-04: Rarity from priors only

- **Decision:** Rarity is computed offline from priors: curated tiers, publication counts, tool citations, and so on. Player answers are never collected.
- **Why:** No server, no personal data, and no dependence on player numbers.

## 2026-12-04: Zero running cost, no external servers

- **Decision:** The game is a static site that can be self-hosted on any static web server or run locally. It needs no backend or third-party service to work.
- **Why:** Running costs must stay at zero, and the game must keep working without anyone maintaining infrastructure.

## 2026-12-04: Audience

- **Decision:** The group playtests first. The eventual audience is conferences and outreach (booths, open days, schools, retreats). That means a public URL and a solid Education mode, but no growth ambitions.
- **Why:** The goal is outreach and fun, not a commercial or viral product.

## 2026-12-04: Education mode = pick until you bust

- **Decision:**
  - Education mode is built on multiple choice. The player picks as many valid answers as they dare, one at a time, starting with the obvious ones and pushing to the limit of what they know or can guess.
  - Rarer valid answers score more.
  - A **Stop** button banks the round's points. A wrong pick ends the round and **halves** the round's points.
  - The same round type is also used in Expert mode, with harder candidates and plausible decoys.
- **Why:** Newcomers are never stuck in front of a blank text box. The bust rule gives a real "do I dare?" decision without being harsh on beginners.

## 2026-12-04: Sessions = Daily + Quick play

- **Decision:** There are two ways to play:
  - **Daily:** the same rounds for everyone, picked deterministically from the date (no server), with shareable result text.
  - **Quick play:** random rounds from the pool, replayable, for booths and practice.
- **Why:** Daily builds a habit in the group. Quick play suits short sessions at conferences.

## 2026-12-04: Devices = players' own phones

- **Decision:** The layout is mobile-first, reached by QR code. There is no kiosk mode for now.
- **Why:** At events people play on their own phones, from posters or slides, with no hardware to bring.

## 2026-12-04: Images for Spot the region

- **Decision:** Images come from a mix of three sources:
  - the group's own (published or publishable) data
  - openly licensed public datasets
  - synthetic, code-drawn tissues

  Each bundled image records its source, licence and attribution.
- **Why:** Own data showcases the group's work, and public and synthetic images fill gaps. Every image ships with the game, so its licence must allow redistribution.

## 2026-12-04: Stack chosen for robustness, since Claude writes most code

- **Decision:** Claude writes most of the code, and humans playtest and edit content files. So we pick the most robust option: TypeScript + Vite with automated tests. The offline content/data tooling is in Python.
- **Why:** Type checking and tests catch regressions in code that humans won't read line by line.

## 2026-12-04: Repo = private GitHub, public later

- **Decision:** Develop in a private GitHub repo and make it public once content is reviewed and licences are checked. The public site launches at that point.
- **Why:** Unreviewed content and unchecked images must not be public, even in git history.

## 2026-12-04: English, translation-ready

- **Decision:**
  - The game ships in English only.
  - All player-facing text (UI strings and content) lives in data files keyed by language, so German or another language can be added without code changes.
- **Why:** This keeps content review work down now and leaves the door open for local outreach in German.

## 2026-12-04: Round 4 answers

- **Example rounds from the user** (the seed content for the prototype):
  - Education, pick until you bust: "What do you find in most human cells?" Valid: lipid membrane, nucleus, mitochondria, mRNAs, proteins, metabolites. Decoys: docking station, sulfuric acid, cyanide, chlorophyll.
  - Education, spot the region: "Where are the blood vessels in this H&E?"
  - Expert, name it: "Which markers can you use for myeloid cells or myeloid subpopulations?" (CD14, CD68, CD163, ARG1, …).
  - Expert, image choice: "Which of these multiplexed images show a TLS?" The candidates are images (TLS, germinal centres, immune infiltrates, …).

  So **pick-until-bust candidates can be text or images**.
- **Sourcing:**
  - Every round is sourced.
  - The group provides only images it knows can be shared, on request. If we need, say, colorectal crypts, they supply suitable images.
  - Ground truths computed on larger in-house datasets that aren't shared are cited as "Source: Hartmann Lab datasets".
- **People:** the user develops, with Claude. Group members with different sub-expertise suggest and validate rounds, so validation must work for non-developers.
- **Theme:**
  - Progression is **scale, not depth**: the better you score, the smaller the thing you resolve.
  - The Daily share line is "today I observed glomeruli (200 µm)", or "lysosomes (500 nm)" for a better day, instead of percentile ranks.
  - Art is cute, light 2D sprite art, less grown-up than CyteSeeing. There's no walking around, but small scripted visual moments are welcome.
  - The story is a pun on "spatial" (biology) and space: cute aliens trying to understand human biology and disease, puzzled that humans are so robust yet so many things can go wrong.
- **Pace:** get a playable prototype early, within about six rounds of back-and-forth. Claude implements features proactively, and the user reviews and gives feedback each round.
- **Repo and licence:**
  - Linked to the lab's GitHub, private first, published when ready.
  - Open source, but commercial derivatives need extra licensing.
  - Licences must stay compatible with the tools and data the game builds on. The exact licences are still _open_.
- **Distribution:**
  - No central web server.
  - For testers: HTML files, or run it locally from a terminal.
  - Later on smartphones, either as an installable web app or an APK.
- **Daily** comes early. Rounds repeating across days is fine while the pool is small.

## 2026-12-04: Round 5 feedback on prototype v0.1

- **Characters:** Zib is replaced by a pair of aliens who talk to each other. They are fictionalised, playful easter eggs, never caricatures, and must not imply endorsement:
  - one is inspired by a pioneer of multiplexed and spatial biology (and of taking UFOs seriously)
  - one is inspired by a pioneer of spatial proteomics (and of citizen science through a character in a sci-fi video game)

  The real names were removed from this log on 2026-12-10, before the repository went public (`characters.md` describes both hosts).

  Key visual features may be borrowed for humanoid sprites, but photos must not be reproduced and the sprites must not aim at realism. Both researchers will be told as a courtesy once there is a working draft.
- **Expert mode** reveals are neutral notes, not alien narration.
- **Zoom progress** shows after every round, not only in the final summary. Score symbols are thematic emojis instead of abstract coloured squares.
- **Visuals:** the art style is fine for now, and slightly more visual elements are welcome. The UFO on the title screen occasionally abducts tiny characters (humans, animals, science items). There is a short, skippable intro animation that gives context.
- **Content:**
  - Education rounds avoid arbitrary-feeling distinctions (blood counted as "tissue, not organ" next to skin as "organ").
  - "Where a medicine went" is only valid with unambiguous human-tissue examples, for example drug mapping by MALDI-MSI in tissue harvested after dosing.
  - Atera (10x Genomics) is a valid spatial omics platform.
- **Name:** "Spatial Visitors" stays as the working title.
- **Licence:** AGPL-3.0 plus a paid commercial licence (dual licensing).
- **Images:** check whether HPA and other resources can be used within their terms and licences.

## 2026-12-04: Round 6 feedback on v0.2

- **Hosts renamed to Lumma and Noly.**
  - Noly gets thick rectangular dark glasses, like his inspiration's.
  - Lumma gets a dark armoured space suit with white panels and red accents, like her inspiration's character in the sci-fi game.
  - Idle motion is irregular, randomised per character, and the hosts blink.
  - Spelling is "Noly"; the user also wrote "Nolly" once, so confirm.
- **Abductions:**
  - Rarer and more irregular: at least 5 s apart, about 12 s on average.
  - Abductees fade out completely before reaching the UFO.
  - The round cell icon (which looked like a nipple) is replaced by a polygonal tissue cell, and the cell is no longer abducted.
- **Intro:** Lumma's reply now starts with "Right, you've been telling us for years!", and the text types faster.
- **Fonts:** Pixelify Sans for display text and Nunito for body text, both OFL and bundled.
- **No companies in questions:** company names can change, and some companies might not like being cited or left out. Technology and product names are fine.
- **Licensing for now:**
  - This is an education/outreach edition, so NonCommercial images (e.g. Allen Institute) may be used.
  - They must be tracked (`npm run licences`) so a commercial edition can drop them.
- **Images:** start including real images from the reviewed sources; the user reviews them.
- **Phones:** the user tests on Android with an APK.
- **Reviewing:** reviewers play the app and record feedback in a shared Google Drive sheet with these columns:
  - round ID
  - approved / corrected (+ what to change) / rejected (+ why: not fun, too hard…)
  - reviewer name

  The user shares the results periodically.
- **Credits** screen in the main menu: game design, reviewers, translation, "Inspired by Krillion and CyteSeeing", "Implemented with Claude Code".
- **Seed questions from the user:**
  - famous protein locations (HPA)
  - bigger/smaller than a biological unit (BioNumbers)
  - what is longer than the DNA in one cell
  - "name as many X as you can in 45 seconds" (e.g. mitochondrial proteins)
  - "select the organelles"

  This adds a **multi-answer Name it** mode (name as many as you can; distinct answers add up towards a par score).

## 2026-12-04: Round 7 feedback (APK tested on Android)

- **APK works.** Fixes:
  - Content now keeps clear of the notch and status bar: safe-area insets with `viewport-fit=cover`.
  - Status-bar icons are light on the dark background.
  - Digits are excluded from the pixel font, because its "5" looked odd. Numbers render in Nunito everywhere.
  - The menu shows the version (v0.4.0) instead of "working title".
- **"Name as many" prompts:** no duration in the question (the timer shows it). A less prominent `prompt_note` gives the source (e.g. "(source: Human Protein Atlas)"), which explains why some answers aren't listed. Details go in the reveal.
- **Review page:** long lists are folded by default and expand on tap.
- **More HPA image rounds** for other organelles, following the mitochondria one the user liked.
- **Disease relevance:** the pool should show relevance to diseases, especially in Education.
- **Education audience**, written up in `docs/content-guidelines.md`. It's for a large audience:
  - Player A (very basic biology, non-scientific school focus) can play but may not get everything right.
  - Player B (high-school science) fails only on the hardest or trickiest items.
  - Player C (BSc molecular biology) gets everything right.
  - Tiers map 1 = A, 2 = B, 3 = C. "Fun, unrealistic" decoys are good for player A.

## 2026-12-05: App icon

- **Decision:** the app icon is the UFO beaming up a scientist. The scientist is a small, gender-neutral figure with a chin-length bob, dot eyes and a long lab coat (lapels, front opening, pocket with a pen). The beam keeps the original translucent look.
- **How it's built:** `npm run icons` (`scripts/icons.ts`) generates it from the game's pixel maps:
  - the Android adaptive icon as vector drawables, crisp at every density (minSdk 26, so no bitmap icons are needed)
  - the web favicon and touch icon
  - a 512 px store icon in `design/icons/`

  Other candidates stay available in the designer page `/icons.html`.

## 2026-12-05: Round 8: balancing the pool

- **The APK works on Android** (icon, notch fix, v0.4 content).
- **Fair scoring:**
  - Every round is worth 100 points; "name as many" rounds 120 (longer, less bounded).
  - Rarity weights decide the share within a round. A single "Name it" answer earns 40, 70 or 100 by tier.
  - A session's score is the share of all available points, so the deepest zoom needs about 96%: nearly full points in Expert, or BSc-level play in Education.
- **Sessions:** 7 rounds, for both Daily and Quick play.
- **Balance rules,** now in `content-guidelines.md`:
  - Prefer general knowledge to name-dropping: group variants, e.g. "FISH-based methods". Name rounds stay a minority.
  - Expert mode is for expert humans: well-established mechanisms, not single-paper findings or exhaustive literature recall.
  - Decoys must be repeatedly established as false, not merely "not reported".
  - Rarity tracks human difficulty: mainstream beats age (Atera vs MIBI), less crowded fields (proteomics, metabolomics) are rarer, superseded methods are rarer, and images are tiered by visual difficulty rather than protein fame.
- **Starting set:** 25 rounds per mode, planned in `docs/round-plan.md`, then reviewed one by one.
- **"Name as many" scoring:** the full 120 means scoring non-stop at a reasonable typing pace, about one answer every 5 s, not finding every answer. Rarer answers count 1.5× or 2×.
- **No synthetic images:** the synthetic placeholders looked too obvious. All image rounds move to real, openly licensed images.
- **`mito-proteins-many` is parked** in `content/parked/` (not loaded) until its source is settled.
- **Versioning:** `0.X.Y`. Bump X for mechanics or engine changes, Y for minor changes or question-database updates. This batch is 0.5.0, because scoring and session length changed.

## 2026-12-06: Round 9: towards a first shareable version (v0.6.0)

- **The v0.5.0 APK works.** The user's feedback before sharing:
- **End-of-game recap:** the summary page ends with one entry per round: the question, the score, what you found, what you missed (or busted on) and the reveal's take-home message. Round results now store what the player chose, so the saved Daily shows the recap too. Results saved before v0.6 show the question and the message only.
- **Even 2-column grids:** a pick round shown in two columns needs an even number of candidates. A test enforces it. The longest label in any language decides whether a text round uses one or two columns, so the layout is the same in every language.
- **Translations (EN, FR, DE):**
  - Players choose the language by tapping a pixel flag on the title screen.
  - The first visit follows the device language.
  - Translations are reviewed like rounds:
    - each round file has a `translations:` status per language
    - `content/translations.yaml` covers the interface, intro, ladder and credits
    - the `#review` page shows each translation above the English original
    - the review sheet has a column block per language
  - Release builds only offer languages whose interface is reviewed, and drop unreviewed translations.
  - "Name it" answers accept local names from every player, in every language.
  - Rules and glossary: `docs/translation-guide.md`.
- **Reviewer mode:**
  - Off by default, so the game feels finished.
  - Triple-tap the title UFO to toggle it.
  - It shows round ids, draft badges, the round count and the link to the content review page. `#review` still works directly.
- **Android status bar:** a translucent band now sits under the status bar, so scrolled content no longer runs into the clock and icons. The system bars stay visible.
- **Spot rounds** get the same Give up / Stop & bank button as pick rounds.
- **"Name as many" rounds per session:** at least 1, at most 2, in both Daily and Quick play, when the pool allows. The cap is Claude's suggestion, to keep sessions varied; the user asked for at least one.
- **Content fixes:**
  - `resolution-classes` now asks for single-cell resolution *and* a spatial readout. Dissociated scRNA-seq has the resolution but no positions.
  - `spatial-statistics`: neighbourhood enrichment is now explicitly a permutation test on a spatial neighbour graph, and Moran's I explicitly "across the tissue".
- **New "name as many" rounds** (drafts, to be reviewed; they ship in v0.6.1 after a fact-check and translation):
  - Expert: immune cell types, monogenic disease genes, eponymous cell types, disease ambassadors
  - Education: infections, age-related diseases, skin diseases
- **Answer matching** ignores a leading article ("le foie", "die Leber") and reads ß as ss.

## 2026-12-07: v0.6.1: more "name as many" rounds

- **Seven new "name as many" rounds** (drafts, fact-checked by the `content-reviewer` agent, translated to French and German as drafts):
  - Education: infections, age-related diseases, skin diseases
  - Expert: immune cell types, eponymous cell types, monogenic disease genes, disease ambassadors
- **Answer notes in multi rounds:** an accepted answer's `note` now shows in the feedback line, after the points. Notes stay one short sentence.
- **Matching:**
  - No typo tolerance for answers containing digits, so PAFAH1B2 never counts as PAFAH1B1 or SLC25A13 as SLC25A12 (short answers already had no typo tolerance).
  - En and em dashes are ignored, like hyphens.
  - œ and æ read as oe and ae.
- **Monogenic disease genes:** generated from Orphadata (CC BY 4.0), ClinGen and HGNC (CC0) by `tools/monogenic_genes_round.py` (raw downloads stay in the gitignored `data/raw/`). Two caps keep the tiers honest:
  - **Family cap:** members of a gene family with 4 or more accepted genes (BBS1–9, PEX, MT-ND, FANC…) are tier 1, except a few curated flagships, so listing one family can't reach full points.
  - **"Famous for other reasons" cap:** cell-type markers and well-known cancer or risk genes are at most tier 2.
- **Pace per round** (`seconds_per_answer`, default 5 s, the round 8 rule): answers that are short to type get a faster pace, longer ones a slower pace. **To confirm by the user.**
  - monogenic disease genes 4 s (gene symbols)
  - immune cell types 3.5 s (Treg, Th17, pDC…)
  - infections 4.5 s
  - age-related diseases 6 s (fewer answers, harder to recall)
  - disease ambassadors 8 s (full names, fewer people)
  - skin diseases and eponymous cell types keep 5 s
- **Disease ambassadors** includes people from outside the English-speaking world, and counts injuries (Christopher Reeve, Phineas Gage) as "medical conditions".

## 2026-12-09: Round 10: feedback on v0.6.1 (v0.7.0)

- **Language menu:** the title screen shows only the current language's flag. Tapping it opens a small menu with every offered language (flag and name).
- **Recap:** each round in the end-of-game recap is folded: its tile, question and points show, and a tap opens the details (found, missed, take-home message). Its sources fold open separately, as on the reveal screen.
- **Daily replays (user's choice):** the Daily can be played more than once a day. The same 7 rounds come back, so the title screen shows **today's high score** per mode (points and the zoom level), and says how many attempts it took when there was more than one. Shared Daily results name the attempt when it wasn't the first ("attempt 3"), so a replayed score is never passed off as a first try. Opening the result from the title screen shows the best attempt.
- **Real terms in Education (user's choice: in brackets):** when Education text paraphrases a scientific term, it also names the term in brackets, e.g. "Copying the gene into RNA (transcription)". Decoys that paraphrase something get their term too, so brackets never give validity away. Rule in `content-guidelines.md`. `gene-to-protein` is reworded so its scope is clearly the whole path from gene to protein, not only translation.
- **German wording** (from the lead's review): the field is introduced as „Spatial Biology“, die räumliche Biologie; "Single-Cell" instead of "Einzelzell-" compounds; "Kartierung" rather than "Karte" for the method; the Expert mode is "Experte" (was "Expertise"). Glossary in `translation-guide.md`.
- **Credits:** Mathilde J. Friedrich joins the reviewers. A new "Citizen testers" category shows an invitation line until names are added (user's choice).
- **Copyright holders:** Loan Vulliard and the Hartmann Lab.
- **Version:** 0.7.0, because the Daily rules and the title screen flow change.

## 2026-12-10: Licence contact and web build

- **Commercial licence contact:** Loan Vulliard, who forwards each request to the right office (user's choice). `LICENSING.md` names them.
- **Web build in CI:** the "Web build" workflow (`.github/workflows/web-build.yml`) runs the typecheck, the tests and `npm run build` on every push to `main`, on version tags, on pull requests and on demand, and uploads the single HTML file (drafts included) as the `spatial-visitors-html` artifact. No version bump: the game does not change.
- **GitHub Pages (user's choice: now, the repository is going public anyway):** the same workflow publishes the test build (drafts included) at https://hartmannlab.github.io/SpatialGame/ on every push to `main`. Switch it to `npm run build:release` once enough rounds are reviewed.

## 2026-12-12: Round 11: feedback on v0.7.0 (v0.7.1)

- **At most 10 options per pick round** (players spent too long on single questions). The schema enforces it. The 25 rounds above 10 were trimmed by removing options only, preferring overlapping, ambiguous or weak ones and keeping the tier spread and the decoy mix of the guidelines. Each round's `review.notes` says what went and why.
- **blood-cells:** the liver cells and the alien spaceship are gone (lead's choice), which leaves 10.
- **body-hierarchy:** every decoy started with "A"/"An" and was vaguer than the organ names, so decoys were easy to spot by form. Labels now share one form (bare names), "A gene" became "DNA", and the English "Thymus" became "Thymus gland" so that two-word labels aren't all decoys. Spleen and nerve cell removed for the cap. New guideline: options must not differ in form between valid answers and decoys.
- **why-location-matters:** the hypoxia option is removed. It was ambiguous at best, since hypoxia has more direct readouts than the distance to a vessel. The second fun decoy (tumour dreams) went for the cap.
- **Lymph nodes** are no longer called small (too-small-to-see, lymph-node-zones): the point is that they are bigger than people think, up to about 2.5 cm.
- **Future ideas** for the game (such as timed rounds everywhere) are tracked in `plan.md`, not implemented.
- **Version:** 0.7.1 (content and a content rule; the game mechanics don't change).

## 2026-12-13: Round 12: new rounds and "Guess the number" (v0.8.0)

- **Every release ships both builds** (lead's rule): commit the version bump, push `main` (the website deploys to GitHub Pages), then push a tag `v0.X.Y` (the APK builds). v0.7.1 got its tag and APK after the fact. The rule is in `CLAUDE.md`.
- **New round type, "Guess the number"** (`type: estimate`, lead's ideas D3 and D4): the player types an estimate of one well-defined quantity. Full points inside a sourced range; outside it, points fall linearly per power of ten off (`tolerance`, 2 by default: half at 10× off, nothing at 100× off). Typed numbers are read whatever the habit ("10 000", "10,000", "10.000", "10'000", "1e4"; a single separator followed by three digits counts as thousands). The reveal shows the answer and the guess on a log-scale bar. At most one per session, so they stay a surprise. Rules in `content-guidelines.md`.
- **First estimate rounds** (Education): `orange-zoom` (how many times a surface skin cell must grow to reach an orange's width; "your skin" read as "a skin cell"), `scalp-hairs` (hairs per cm² of scalp), `skin-cell-count` (living cells under 1 mm² of epidermis).
- **Sixteen more draft rounds from the lead's picks** (`round-ideas.md`), each with its own review notes:
  - **Education:** `invasion-spot` (A1; the only openly licensed image found shows an encapsulated papillary carcinoma inside a swollen duct next to invasive carcinoma, so the text says "in situ" without naming DCIS); `guess-tissue-lung` and `guess-tissue-small-intestine` (B1; four tissue types each, Human Protein Atlas cores, one stain per round); `computers-and-ai` (D1, rephrased: concrete jobs, lab steps as decoys); `patient-to-map` (H2; decoys are scientific-sounding steps that don't belong, such as RNA splicing and sample demultiplexing); `image-fixes` (E1; CC0 Cell Painting images from the Image Data Resource).
  - **Expert:** `invasion-tiles` (A2; one entity, invasive carcinoma, against in situ and benign look-alikes); `tissue-lineup` (B2; 10 tiles from 8 organs, digestive tract or not); `transform-intensities` (C1, without the "normally distributed" decoy), `transform-counts` (C2), `annotation-double-positive` (C4, the symptom gives no location hint), `annotation-one-fov` (C5), `annotation-missing-type` (C6, without the "continuum" answer); `multiomics-2026` (F2, dated prompt: decoys only need to be unpublished as of December 2026, the lead's exception); `image-filters` (G1, closed by scikit-image's filters module and Fiji's Filters menu); `serial-sections-3d` (H4, including "2.5D").
- **Images with gradients:** no public image showed a clear illumination gradient, so the lead will share lab images (tracked in `plan.md`, ideas for the game).
- **Version:** 0.8.0 (new round type and session rule).

## 2026-12-18: Round 13: feedback on v0.8.0 (v0.8.1)

- **Giveaways in the logic of the options, not just their form:** a decoy that can't be the kind of thing the prompt asks for (a whole cell among parts of a cell, an "A ..." noun among plain names) is spotted without any knowledge. Rule added to `content-guidelines.md`. Audit of every text pick round: `select-organelles` (red blood cell → cytoplasm, a real trap), `inflammation-signs` (decoys no longer start with "The spot ..."), `infection-in-tissue`, `tumour-immune-map` and `ffpe-vs-fresh-frozen` (hedge words like "some", "usually" no longer separate valid answers from decoys), `qc-filters` ("every" removed from decoys), `spatial-statistics` (decoys name tools too).
- **Rarity bonus shown in Name it rounds:** a line stays visible for the whole round: the points per tier (single answer) or "uncommon ×1.5, rare ×2" (name as many). The old one-line hint did not make it clear that niche answers pay more.
- **Several answers typed at once** ("acné, eczéma"): a tester got zero points that way. Matching ignores case and accents, so capitals were not the cause (not reproduced). The game now says "One answer at a time" instead of "Not on our list". Scoring is unchanged; splitting such input into separate answers would be a mechanism change and was not made.
- **End-of-session heading:** "Today I observed a kidney" puzzled a tester. It now reads "Your score zoomed us in to a kidney", with a line explaining that more points zoom deeper. The mechanism is unchanged; the lead decides on any change to it.
- **French, everywhere:** "tranche" → "coupe" (or "section"), "Touche" → "Sélectionne" in prompts and "Appuie" on the intro, consequence "alors" → "donc" (15 places), plus the specific fixes in `guess-tissue-small-intestine`, `hpa-nucleus-images`, `patient-to-map` and `invasion-spot`.
- **Content:** `name-skin-diseases` adds cutaneous B-cell lymphoma (cutaneous DLBCL), Sézary syndrome counts as CTCL, and bare "lymphoma" asks "which kind?"; `annotation-double-positive` says "contamination" for signal from one channel detected in another; `lymph-node-architecture` explains the unnamed marker as a puzzle; `skin-cell-count` no longer links its 47,000 cells to segmentation (they are a stack through the whole layer, not one section).
- **image-fixes:** the dark-edge tile is gone: the uneven brightness was hard to see on a phone, and a dark border is a physical effect (the well's shadow), a different kind of problem from imaging artefacts. It is replaced by a dye clump (precipitate) from idr0036, the most common artefact in Vulliard et al. 2022 (Bioinformatics 38:1692).
- **Feedback channel:** the README invites anyone to open a GitHub issue, with templates for content corrections, bug reports and joining as a regular contributor.
- **Download counts:** each version tag now attaches the APK to a GitHub release, whose download count GitHub shows. The website (GitHub Pages) has no visitor statistics; counting visits would need a third-party service at runtime, which the static, no-third-party rule excludes, so that is left to the lead. Repository page views (not the game) are under Insights → Traffic for 14 days.
- **Version:** 0.8.1 (content, wording and hints; the game mechanics don't change).

## 2026-12-20: Round 14: first feedback on v0.8.1 (for the next release)

- **German "Scheibe" → "Schnitt"** (lead's review): a tissue section is a "Schnitt" or "Gewebeschnitt", never a "Scheibe". Changed in 31 places across 11 rounds, with articles and adjectives adjusted. "Scheibe" stays where it means a disc or a slice: the red blood cell, the round outline of a cross-section, the sliced banana. The glossary in `translation-guide.md` now says so for French ("coupe", never "tranche") and German.
- **Ribosome icon redrawn** (lead's request): two shaded subunits with a dark channel between them, and the messenger RNA, with its bases, running through it, so it reads as RNA passing through the middle.
- **`liver-zonation` is parked** (lead's review) in `content/parked/expert/`: it relies on knowing many liver-specific genes and leaves little room for informed guesses by people who work on other tissues. It can come back with a better phrasing. Its "(for CYP3A4, human)" also gave that answer away.
- **New Expert round `liver-central-veins`** (lead's choice among the suggestions): tap 2 central veins on a Human Protein Atlas glutamine synthetase stain of human liver (CC BY 4.0). The prompt gives the flow direction and what the enzyme does, but not where it sits, so the player reasons that the brown rings sit downstream, around the veins. Portal tracts were too small in this core to tap fairly.
- **Prompt qualifiers that point at an answer:** rule added to `content-guidelines.md`. Fixed in `bigger-than` ("length for long cells"), `imaging-based-st` ("any number of genes") and `protein-locations` ("fibrillar centres" echoed Fibrillarin).
- **Warburg and metabolic niche ideas** (lead's review of five suggestions): "who eats the glucose" needs more work (the per-cell finding that macrophages take up the most glucose comes from mouse tumours, Reinfeld et al. 2021; hedging must be balanced between valid answers and decoys); "burn or ferment" is dropped (too fuzzy for players A); the glucose-scan idea needs a link to what happens inside the tissue; the pseudohypoxia idea is worth trying with image tiles if good images exist.
- **New Expert round `oxygen-distance`** (guess the number): how far oxygen reaches from a perfused vessel in a tumour (about 150 µm, full points from 100 to 200). The reveal carries the lead's caveat: hypoxia does not simply track the nearest vessel, because hypoxia itself grows leaky, poorly perfused vessels (plus cycling perfusion and vessels outside the 2D plane).

## 2026-12-21: Round 15: guess-the-number scoring per length, new metabolic rounds

- **Counts per area or volume are judged per length** (lead's request): a new `dimensions` field (1 by default, 2 per area, 3 per volume) multiplies the tolerance. Misjudging a length by 10× puts a per-area guess 100× off, which is a reasonable mistake, not an absurd one: 10,000 hairs/cm² (one hair every 100 µm) now scores about half instead of nothing. `scalp-hairs` and `skin-cell-count` use `dimensions: 2` with a per-length tolerance of 1.5. This changes scoring, so the next release is 0.9.0.
- **Guess-the-number questions must link the quantity to something players know well** (their skin, their hair, a fruit; for experts, a cell or a spot). A number about an unfamiliar technology is a random guess, so the "cells per PET-scan pixel" idea is dropped. Rule added to `content-guidelines.md`.
- **New Expert round `hypoxia-tiles`** (idea 5, with the kidney tiles as the trap): six Human Protein Atlas CA9 cores. Head and neck carcinoma nests and glioma bands are hypoxic; three clear-cell kidney cancers are brown everywhere next to capillaries, because VHL loss keeps HIF on (pseudohypoxia). Normal stomach and gallbladder were dropped as decoys: no source shows their CA9 is free of physiological hypoxia.
- **`warburg-glucose` is parked as a draft** (idea 1, reworked): no macrophage answer (per-cell glucose uptake was measured only in mice), with balanced hedging.

## 2026-12-22: Playtest before the release (Claude, phone-sized screen)

The Education Daily played to the end and the Expert Daily to round 5; all 78 rounds rendered (not played) in three languages at 320 px, with no overflow. Not tested on a real phone or in the APK. Fixed:

- **Leaving a timed round** with the Home button left its clock running: the results then popped up on the title screen, or inside the next session. The abandoned session now ends quietly.
- **Tap rounds on phones:** starting to scroll on the image used up a tap, which ended one-tap rounds at 0 points. Only a real tap counts now.
- **Pick rounds:** the rules now come before the options, and the Stop button follows the player down the list once there are points to bank. Before, both sat below ten options, off screen. The mechanism is unchanged.
- **"Found 2 of 4" at full score:** tap rounds now count out of what the taps allow (`liver-central-veins`, `colon-glands-he`, `blood-vessels`, `visium-artefact`).
- **Name as many:** once the full score is reached, new answers no longer announce points that aren't added.
- **Smaller fixes:** the line explaining the zoom was unreadable on the end screen; image descriptions now reach screen readers; "Images: Image credit" doubled; image tiles align after the reveal; play buttons stay in view on short screens; a Daily played across midnight counts for the day it started; recap answers are separated by dots.
- **Content:** `qc-filters` ("a universal count cut-off" could pass for the valid minimum-count filter) and `oxygen-distance` (vessels surround the tumour cords, not the reverse).
- **Version:** 0.9.0 (scoring change from round 15, layout of pick rounds), together with rounds 14 and 15.

## 2026-12-22: Round 16: variety, shorter questions, spatial reasoning (for v0.10.0)

- **What makes a session** (lead's rules, `src/game/variety.ts`): an image round within the first two; at least two image rounds; at least one tap round when the pool has one; never three rounds in a row with the same interaction (image picks and text picks count apart); never a timed typing round first. The older caps stay (one or two "name as many", at most one "guess the number"), with at most three typing rounds. A test builds 200 Dailies per mode from the real pool and checks every rule. Consequence: with 6 (Education) and 4 (Expert) tap rounds, these come back often until there are more.
- **Shorter questions** (lead): `context`, `prompt` and optional `hint` replace long prompts; 48 rounds rewritten; limits tested. Terms are introduced after the answer. Rules in `content-guidelines.md`.
- **Priority for new content** (lead): questions like `invasion-spot` over technology lists and gene inventories.
- **Four new draft rounds from real cell maps** (Schürch et al. 2020, CODEX of colorectal cancer, CC BY 4.0): `shuffled-maps`, `t-cells-inside` (Education), `spots-from-cells`, `misleading-window` (Expert). The other ideas from the lead's list are in `round-ideas.md` with what they need.
- **Zoom:** during the game it now uses the same measure as the end screen (points as a share of everything the session is worth). Before, it averaged rounds as if all were worth the same, so the last step could differ from the final result.
- **Leaving a session** asks first once a round is finished. The back button of the browser and of the phone does the same as Home.
- **Typos:** in rounds about words (infections, skin diseases, diseases of age, organs, disease ambassadors, cells named after people), a near miss is corrected in the text box and the player submits again to confirm. Never in gene, marker or technology rounds (lead).
- **Shared result** ends with the game's address.
- **Scale ladder in Education:** an eyeball (24 mm) and an egg cell (120 µm) replace the Visium capture area and spot; Expert keeps those. The rule (lead): a landmark must have a well-established size and be something everybody can picture. A first attempt ("a small square of tissue", "one dot on a tissue map") was rejected: no defined size, and still only clear to people who know the technology.
- **`invasion-spot`:** only the clusters of invasive cells count, not the stroma between them. **`hypoxia-tiles`:** asks which patterns fit limited oxygen diffusion, without implying that clear-cell tumours have no hypoxic regions. **`cell-contents`:** "A solid cell wall".
- **Review page:** sources are folded.
- **README:** play links, QR code and screenshots come first. The APK is always called `spatial-visitors.apk`, so `releases/latest/download/spatial-visitors.apk` is a lasting direct link.
- **Visual identity: postcards** (lead, 2026-12-22). The hosts are visitors, so they behave like tourists. Rejected on the way: "the stars are cells", "inside the ship", "field notebook", "beamed aboard".
  - **Lore** (intro): the hosts want to tell their friends back home about this planet, its little dwellers and their customs; they have seen Earthlings use postcards and try to send one themselves. Hence the player's help.
  - **Postcards** (airmail border) carry the title, the question and the end screen ("Greetings from an egg cell"). The hosts' comments after a round stay a conversation with the player, because the texts talk to the player ("your hair"), not to friends back home.
  - **Images stay square:** photo prints at slight angles. Text options are paper tags.
  - **Rubber stamps** mark picks: one word and the points ("SEEN +22"; "RARE! +38" in golden ink), worn ink, never the same word twice. A mistake is "RETURN TO SENDER". The ink colour shows the rarity.
  - **Postage stamps:** one per scale, collected in an album on the home page only (question rounds stay free of them). A session collects every place it passed on the way in, so nobody has to play badly to fill gaps. Saved on the device, per mode.
  - **The Earth** turns slowly at the end of every page, below the content, so text never sits on it. It stands still if the player's device asks for less motion.
  - **Wording:** nothing says "send" or "post" about results, since players could take it for sharing on social media; the button stays "Copy result". The end screen gives the exact points missing to the next place, not "good answers".
- **Version:** 0.10.0 (session rules, zoom, look and new interactions).

## 2026-12-25: Feedback on v0.10.0

- **Timed rounds start with "Get ready"** (lead: players were surprised by the clock, or only noticed it when time was up). A card says that the round is timed, for how long, and what to do; the question appears and the clock starts when the player taps "Start the clock". The seconds left are written next to the bar.
- **The home page's Earth spins** on an upright axis: the pole stays under the UFO. It shows the real continents, like the horizon. Both now turn eastwards, as the real one does (the horizon turned the wrong way in v0.10.0).
- **Stamp album:** three rows of five, straight and evenly spaced.
- **Hints say something concrete** (lead, on `liver-central-veins`: "meaningless" in French). No riddles, no figures of speech.
- **Notes stand alone** (lead, on `hypoxia-tiles`): options appear in random order, so no note says "again", "another" or "too". Fixed in five rounds; tested.
- **`spots-from-cells`:** the question is now "Which of these tissues would give exactly this map?" (see 2026-12-26). The mirrored and upside-down decoys are gone, since consecutive sections can be turned over. The new ones test the idea itself: tumour cells only between the spots, and a tumour diluted by half.

## 2026-12-26: Second look at the texts

- **All texts re-read, in each language on its own** (lead: "try not to be sloppy"). Seven rules now say what a text must pass ("Is this text good enough?" in `content-guidelines.md`); the glossary gained "carte de spots" (never "carte par spots"), "en cellule unique", "taille de la bibliothèque" and others.
- **Expert reveals are short:** about 90 words, never more than 120. They give the principle and don't repeat the notes.
- **Numbers must be ones people really use** (lead, on the 80 µm window of `misleading-window`: "seems very arbitrary"). The round now shows four real fields of one patient, 500 µm wide, a size used in MIBI (800 µm doesn't fit on the 0.6 mm cores of this dataset). The player picks the one field that comes closest to all four together: 28%, against 10, 19 and 63% in the others. The player's own window (`tap_window`) is gone from the engine.
- **One mark for each job:** the game shows ’ for every apostrophe and “ ” for English quotes, however they were typed, and keeps "T cells", "500 µm", "snRNA-seq" and "p. ex. Visium" on one line (`typeset` in `src/i18n/index.ts`).
- **One French word per term:** "puce" (not "array"), "codes-barres" (not "barcodé"), "communication intercellulaire". The glossary in `translation-guide.md` has about 30 new rows.
- **Facts corrected on the way:** the Huntington group was founded in the year Woody Guthrie died, not after his death; PIGB is in ClinGen, but only as "Moderate"; white matter gives few UMIs because it holds few neurons, not few cells; the notes on the head-and-neck tiles of `hypoxia-tiles` and the fat tile of `invasion-tiles` now say what the pictures show.
- **`guess-tissue-small-intestine`:** tile si-a is a new crop of the same core, because the old one missed the villi and looked like colon.
- **German tiers** are "häufig / weniger häufig / selten!": "seltener" sounded rarer than "selten".

## 2026-12-26: Open counter, and outside services from v1 on

- **The website counts how often it is opened** (lead: "let's try the simple open counter"). The game fetches a tiny file, `opened.txt`, attached to the v0.11.0 release, and GitHub counts its downloads. No cookies, nothing stored on the device, no referrer. The app, files opened from disk, local servers and the review page don't count. The credits screen says so.
  - It counts opens, not people or finished sessions. In our tests GitHub updated the number after about ten minutes and counted fetches made at the same moment from one network as one, even from different devices. A group opening the game together on one Wi-Fi is therefore undercounted.
  - It relies on a side effect of GitHub's download counts, so it may stop working one day; the game doesn't depend on it.
- **"No outside services while the game runs" will change before v1** (lead), to collect feedback and results from players who agree. How, where the data goes and what players are told is still to be designed. This supersedes the 2026-12-04 decisions "Rarity from priors only" and "Zero running cost, no external servers" only once that is settled.
- **README:** badges for the APK downloads and the "Web games" (opens). The opener now says that this is real science played as a game, instead of introducing Lumma and Noly, and promises "no tracking of personal information" (lead).
- **No version bump** (lead): players see one new line in the credits and nothing else, so the website is updated under 0.11.0 and no new APK is built.

## 2026-12-31: Early feedback on v0.11.0

- **`shuffled-maps` explains itself before playing** (lead: it wasn't clear what the fake tissues are and why they matter). The context now asks whether cell types are arranged by chance, and says that scientists compare the real map with shuffled ones to find out. This is now rule 8 of "Is this text good enough?" in `content-guidelines.md`.
- **German:** no "am Ende" for the English "end up" (lead: a literal translation). Fixed in `tumour-immune-map` and `annotation-missing-type`; noted in `translation-guide.md`.
- **Reaching the DNA double helix is celebrated** (lead). On the end screen a double helix grows and turns in front of golden rays, and base pairs (A–T, G–C) fly out of it; in the last round's zoom strip the scope glows and the ladder does a wave. The helix has the proportions of B-DNA: right-handed, 3.4 nm per turn for a width of 2 nm, 10.5 base pairs per turn, a minor and a major groove. With "reduce motion" switched on, the helix stands still and nothing flies.
- **All drawings checked for scientific errors** (lead: "Make sure illustrations are scientifically sound"). Redrawn in the scale ladder:
  - DNA: one strand was always in front, so the two were not wound around each other.
  - Ribosome: the bases of the mRNA pointed at the small subunit; they face the tRNAs, towards the large one.
  - Visium spots: now all the same size and 100 µm apart (they nearly touched). Visium capture area: the square with its fiducial frame, not a whole slide.
  - Earth: the real continents. Kidney: with its ureter. Glomerulus: two arterioles and the tubule. Liver cell: a round nucleus in the middle and many mitochondria. Mitochondrion: folds of the inner membrane.
  - The README overview figure uses these drawings and now counts the rounds itself.
- **Version:** 0.11.1 (texts, drawings and one visual effect; no change to scoring or round types).
