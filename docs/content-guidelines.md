# Content guidelines: who each mode is for

These are settled in `decisions.md` (2026-12-04, round 7). Every round must fit the audience of its mode, and the `new-round` skill and the `content-reviewer` agent apply these rules.

## Education mode: a large audience

Three reference players:

| Player | Background | Target experience |
|---|---|---|
| **A: basic** | Very basic biology: what someone with a non-scientific focus at school is likely to know (cells, blood, organs, DNA, germs, cancer as a disease) | Can play and enjoy every round, scores on the obvious answers, does not get everything right |
| **B: high-school science** | Scientific track at secondary school (cell organelles, types of blood cells, basic genetics, how vaccines and the immune system work in broad strokes) | Fails only on the hardest questions or the trickiest choices |
| **C: BSc molecular biology** | Undergraduate degree in molecular biology or similar | Gets everything right |

What that means for each round:

- **Tiers map to the players:**
  - tier 1 = player A knows it
  - tier 2 = player B knows it
  - tier 3 = player C knows it

  Nothing in Education requires more than a BSc.
- **Easy answers first:** every pick round has at least 2 tier-1 valid answers, so player A always scores.
- **Decoys:**
  - Mix "fun, unrealistic" decoys that player A can rule out (e.g. "its star sign") with plausible decoys that player B can rule out.
  - At most one decoy per round should need player C's knowledge.
  - Never use a decoy that only a specialist could rule out.
- **Jargon:**
  - No unexplained jargon in prompts.
  - A candidate label may carry a short plain-language gloss, but only if the gloss doesn't reveal whether the candidate is valid.
  - If a whole round depends on B- or C-level words (e.g. eosinophils, basophils), rethink the round rather than gloss every label.
- **Reveals:** a two-line Lumma/Noly dialogue that explains *why*, in everyday words, and where possible links to health or disease.
- **Images:** the prompt explains what the picture is and what to look for. Player A should understand what is being asked.

## Disease relevance

Spatial omics matters because of what it shows about health and disease, so the pool should make that visible, especially in Education.

- Include rounds whose topic is a disease or a medical question: cancer, infections, Alzheimer's disease, diabetes, inflammatory bowel disease, COVID-19 lung damage, transplants. Reveals of other rounds can also mention a disease link when it's natural.
- Tone: curious and hopeful, never scary or graphic. No medical advice, no claims of cures, no blaming of patients.
- Accuracy matters even more here. Every disease statement is sourced (reviews or guidelines, not press releases).

## Expert mode: spatial omics researchers

- **Audience:** PhD students to PIs working in or next to spatial omics.
- **Tiers:**
  - tier 1 = what most people in the field would say
  - tier 2 = solid working knowledge
  - tier 3 = subfield or specialist knowledge
- **Decoys:** must be unambiguous to an expert in that subfield. Invented names are allowed only after checking that no real tool or product uses them.
- **Reveals:** neutral notes, with no character narration.

## Both modes

- No company names in player-facing text. Technology and product names are fine.
- Everything is sourced. Claude drafts with `status: draft`, and a group member reviews.
- "Name it" rounds only for closed answer sets. In "name as many as you can" rounds, put the data source in `prompt_note` (e.g. "(source: Human Protein Atlas)"), not the duration (the timer shows it), and explain the selection rule in the reveal.
