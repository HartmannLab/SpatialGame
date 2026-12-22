---
name: new-round
description: Draft a new LabGame round (pick-until-you-bust, name-it, spot-the-region or guess-the-number) as a schema-valid YAML file with sources and reviewer notes. Use when the user asks to add, draft, suggest or convert a question/round for the game, or hands over a list of answers, an image, or an in-house ground truth to turn into a round.
---

# Drafting a round

1. **Read the audience rules** in `docs/content-guidelines.md` (Education players A/B/C, tiers, decoys, disease relevance; Expert audience). Then **read the format**: `src/content/schema.ts`, then one existing round of the same type in `content/rounds/` (for tone and level of detail).
2. **Place the file**: `content/rounds/<mode>/<id>.yaml`. `mode` is `education` or `expert` and must match the folder; `id` is kebab-case and must match the file name.
3. **Pick the right type** (see `docs/decisions.md`):
   - `name` only when the answer set is closed and can be listed fully (gene families, platforms, the 37 mtDNA genes...). Canonical gene answers use HGNC symbols; aliases cover CD names, protein names and old symbols. No spelling may map to two answers; common wrong answers go in `wrong` with a friendly note.
   - `pick`: 6–10 candidates (at most 10, enforced by the schema; an even number when shown as a 2-column grid), tiers 1 (obvious) to 3 (rare). Decoys must be clearly wrong to someone who knows, never arguable. An invented decoy name must be checked (web search) to make sure no real tool has it. Candidates can be text or images.
   - `spot`: a generator image (`src/images/`) or a file in `content/images/` with `credit` and `license`, plus polygon/circle targets in normalised coordinates.
   - `estimate` (guess the number): one well-defined quantity whose size is hard to picture (a zoom factor, a count per area). `answer`, a sourced `full_range` that covers the spread of the sources, a `unit`, a `tolerance` in powers of ten (2: ten times off scores half; 1.5 for quantities people tend to guess within a factor of ten) and an `explain` line saying where the number comes from. Set `dimensions` to 2 for a count per area or 3 per volume (errors are then judged per length). Link the quantity to something players know well, never a bare number about an unfamiliar technology. See `docs/content-guidelines.md`.
   - Every type: keep `prompt` to the bare question (at most 130 characters), background in `context` (at most 190), what to look for in the optional `hint`, and terms in the notes and the reveal. A `pick` round can also carry an `image` above its options. Word-based "name as many" rounds (never genes or markers) set `suggest_typos: true`.
4. **Source everything**: DOIs for methods and papers, HGNC/NCBI for genes, vendor docs for platforms. Ground truth computed on the group's unshared data is cited as `kind: inhouse`, `label: "Hartmann Lab datasets"`. Synthetic images get a `kind: synthetic` source.
5. **Reveal**: education rounds use a two-line dialogue between the hosts (`- speaker: lumma|noly`, `text: { en: ... }`), cute, light and accurate (see `docs/characters.md` for their personalities). Expert rounds use a neutral note (`reveal: { en: ... }`), with no character narration.
6. **Status**: always `status: draft`, `review.drafted_by: "Claude (draft)"`, `review.reviewed_by: []`. Never mark a round reviewed; only a group member does that. Put anything uncertain in `review.notes`.
7. **Translations**: draft in English first. Once the round is fact-checked, add `fr:` and `de:` to every text, local `names` for "Name it" answers, and a `translations:` block with `status: draft` (see `docs/translation-guide.md`).
8. **Validate**: `npx vitest run tests/content.test.ts tests/i18n.test.ts`.
9. **Optionally** run the `content-reviewer` agent on the new file, then report the reviewer flags to the user.
