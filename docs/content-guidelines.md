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
- **Real terms in brackets** (2026-12-09): when Education text paraphrases a scientific term, it also names the real term in brackets, so nobody has to guess what is meant.
  - This applies to prompts, prompt notes, pick labels, answer notes and reveal lines, in every language, each with its own standard term.
  - Examples:
    - "Copying the gene into RNA (transcription)": FR "(transcription)", DE "(Transkription)".
    - "a web of tiny vessels (capillaries)"; "the tiny air sacs (alveoli)", but German needs no bracket there, because "Lungenbläschen" is itself the standard term.
    - Decoys too: in a round about the nucleus, "Building most of the cell's proteins (translation)" is a decoy. Decoys that paraphrase something get their term wherever one exists, so a bracket never signals a valid answer.
  - Only where a real term exists and the plain words stand in for it. No brackets for everyday words (blood, germs, redness, outlook) or for descriptions of what something looks like.
  - Once per round: don't double up when the same text already names the term, and a later text in the round (a note, the reveal) may use the plain words once the prompt or a label has named it.
  - A term can push a label over 34 characters; the round then uses one column, which is fine.
- **Reveals:** a two-line Lumma/Noly dialogue that explains *why*, in everyday words, and where possible links to health or disease.
- **Images:** the prompt explains what the picture is and what to look for. Player A should understand what is being asked.

## Short questions (2026-12-22, both modes)

- **One question, short.** `prompt` holds only the question or task (at most 130 characters in English). What the player must know first goes into `context`: one or two short sentences (at most 190 characters), shown above it in lighter type. A test checks both limits.
- **Help is optional.** "What to look for" goes into `hint`, which the player opens if they want. It costs nothing. A hint says something concrete to look for or to know, in plain words: no riddles and no figures of speech, which also translate badly (lead, 2026-12-25).
- **Every note stands alone** (lead, 2026-12-25): options appear in random order, so a note can't say "again", "another", "too" or refer to an option "above". A test catches the usual words.
- **Thresholds are fixed numbers** ("25% T cells or more"), not comparisons that leave open with what ("double").
- **Decoys must stay wrong in a real experiment** (lead, 2026-12-25): a mirrored or turned map is arguable, since sections can be mounted either way.
- **Terms come after the answer.** Words like basement membrane, carcinoma in situ or H&E are introduced in the notes and the reveal, once the player has something to attach them to. This takes precedence over "real terms in brackets" for prompts: a prompt names a term only when the question needs it.
- Model: `invasion-spot`.

## Is this text good enough? (lead, 2026-12-26)

The lead sent texts back twice as sloppy. Every context, question, hint, note and reveal must pass this list, in each language on its own.

1. **It can be read once.** One idea per sentence, about 20 words at most. No "and ..., and ..." chains, no sentence held together by three commas, brackets inside brackets, or a colon after a colon.
2. **Every pointing word has something to point at.** "Same", "this", "it", "such", "there" must refer to something the player has just read or can see. Bad: "Which tissues would give the same spot map?" (the same as what?). Good: "Which of these tissues would give this spot map?", with the map right below.
3. **It says the thing itself.** No figures of speech in Expert mode ("tames the variance", "the spatial twist", "drives", "nobody looks between them"), and no riddles anywhere. Education may be playful, but the fact must still be stated plainly.
4. **A note answers "why is this right (or wrong) for the question asked?"**, not "what else do I know about it?".
5. **The reveal adds what the notes can't:** the principle behind the round. It doesn't repeat the notes one by one. Expert: about 90 words, never more than 120.
6. **Numbers are explained by their setting.** A size, a threshold or a window is one that people really use, and the text says so ("0.8 mm, the size of a MIBI field"). An arbitrary number is a reason to rework the round.
7. **French and German are written, not transposed.** Read them without looking at the English: would a French or German researcher (Expert) or a curious friend (Education) put it like that? If only someone who knows the English sentence understands it, rewrite it. Shared words follow the glossary in `translation-guide.md`.

8. **The set-up makes sense before playing** (lead, 2026-12-31, on `shuffled-maps`). If a round shows something made up or altered, such as a randomised control, a simulation or a computed map, the context says what it is and which question researchers answer with it. An explanation in the reveal comes too late.

**Drawings must be right too** (lead, 2026-12-31: "Make sure illustrations are scientifically sound"). A drawing may be simplified, but nothing in it may be wrong, even at 20 pixels. Check handedness, what is in front, relative sizes and distances, how many vessels go in and out, and which side faces which. DNA is right-handed: the strand in front runs from lower left to upper right.

**Landmarks and comparisons** (scale ladder, estimates, reveals) use things with a well-established size that the player can picture: an eyeball, an egg cell, planet Earth. "Small", "large" or "a dot" is not a size.

## What to write next (lead, 2026-12-22)

Rounds in which the player looks at a tissue or a map and works something out come before new technology lists or gene inventories. Spatial reasoning is the point: segmentation failures, spatial confounding, resolution, registration, marker ambiguity, sampling, randomised controls, the same cells arranged differently. `docs/round-ideas.md` tracks these. Sessions need them too: each one holds at least one tap round and two image rounds, and there are few tap rounds, so the same ones come back often.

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

## Balance (round 8, 2026-12-05)

No single round has to sit at the centre of every axis below. The **pool** must be balanced, per mode and across modes. `docs/round-plan.md` tracks it.

### Specifics vs general knowledge

- Prefer understanding over name-dropping. When a concept is what matters, ask about the concept or the family, not each variant.
  - Example: knowing that FISH-based methods read RNA by imaging is enough. Don't list osmFISH, MERFISH and seqFISH+ as separate candidates.
  - Group variants into one candidate ("FISH-based methods, e.g. MERFISH, seqFISH"), or ask about the principle.
- Rounds that are naturally about names (markers, technologies, tools) are fine, but they should be a minority. Aim for about a third of each mode's rounds. Within them, favour names a practitioner actually uses or meets.

### Expert means expert humans, not expert systems

- Ask about well-established knowledge: mechanisms, principles and findings replicated across many studies, found in reviews, textbooks or consensus guidelines. Not results from a single paper, and not exhaustive literature recall across every disease.
- **Decoys must be established as false**, repeatedly, in the literature: not merely "not reported", and not "absent from what I read". If an expert could say "actually, there is evidence for that", it's not a decoy. Drop it, or rephrase the prompt so it's unambiguous.
- Source claims with reviews or consensus papers where possible. A single primary paper is a weak basis for a valid answer and never enough for a decoy.

### Scoring within and between rounds

- Every round is worth the same (100 points). "Name as many as you can" rounds are worth 120, because they take longer and are less bounded. The code enforces this in `src/game/scoring.ts`.
- In "name as many" rounds, the full 120 means scoring non-stop at a reasonable typing pace (about one answer every 5 s; set `seconds_per_answer` higher for long answers). It does not require finding every answer. Rarer answers count 1.5× (tier 2) or 2× (tier 3).
- **Images are real**, never synthetic: the synthetic placeholders looked too obvious. Maps drawn from real single-cell data count as real, and computed variants of them (shuffled labels, spot averages) are fine when the round is about exactly that (`tools/crc_maps.py`). Use openly licensed images (see `docs/image-sources.md`).
- Within a round, rarer answers earn a larger share. A tier-1 answer in a single "Name it" round still earns 40, a tier-2 answer 70.
- A full score must be reachable in every round by the mode's top player: an expert in the field in Expert mode, player C (BSc) in Education mode. The deepest zoom level then needs nearly full points (about 96% of a 7-round session).
- Aim for similar average difficulty across rounds, so that a typical 7-round session lands in the same score range whichever rounds are drawn. A round that most target players would ace, or almost no one could score in, needs adjusting.

### Rarity reflects how hard an answer is for a human to come up with

- Tiers measure human recall or recognition difficulty, not raw publication counts:
  - **Mainstream beats age.** A new but widely discussed technology (e.g. Atera) is more common than an older niche one (e.g. MIBI).
  - **Field crowding matters.** Spatial proteomics and metabolomics are less crowded than transcriptomics, so their methods are rarer to recall at equal paper counts.
  - **Superseded methods are rarer.** People forget what was used years ago and then replaced.
  - **For images, it's visual difficulty that counts.** How hard the pattern is to recognise sets the tier, not how famous the protein is.
- Publication counts can inform tiers but never decide them alone. Note the reasoning in `review.notes` when it isn't obvious.

## Both modes

- **At most 10 options** in a pick round (2026-12-12): more makes players spend too long on one question. The schema enforces it.
- **No giveaway in the form of the options:** valid answers and decoys share one style (articles, length, how specific they are), so that no surface cue tells them apart. Example: in an organ round, "Heart", "Liver"… next to "A red blood cell", "A gene" let players spot every decoy by its article.
- **No giveaway in the logic of the options either** (2026-12-18): a decoy that can't be the kind of thing the prompt asks for (a whole cell when the prompt asks for parts of a cell, an "A ..." noun among plain category names) is spotted without any knowledge. Use a real trap instead, and keep obvious ones only as deliberate fun decoys. Hedging counts too: if valid answers say "some", "often" or "can" and decoys say "only", "every" or "never", hedge a decoy or two as well. The prompt counts too (2026-12-20): a bracket or exception that only one option needs, such as "(for CYP3A4, human)", points straight at that option. Drop it, reword the option, or drop the option.
- No company names in player-facing text. Technology and product names are fine.
- Everything is sourced. Claude drafts with `status: draft`, and a group member reviews.
- **Guess the number** rounds (2026-12-13) ask for one well-defined quantity: say exactly what is counted or compared (which cells, which skin, which area), so that one sourced number answers it. `full_range` covers the spread of the sources (people, body sites, methods); guesses inside it score full points. `tolerance` sets how fast points fall outside it (2 powers of ten by default). Set `dimensions: 2` for a count per area and `3` per volume (2026-12-21): misjudging a length by 10× puts such a guess 100× or 1000× off, so the tolerance is applied per length. At most one per session. The quantity must link what players are learning about to something they know well (their skin, their hair, a fruit; for experts, a cell or a spot); a number about an unfamiliar technology is just a random guess (lead, 2026-12-21).
- "Name it" rounds only for closed answer sets. In "name as many as you can" rounds, put the data source in `prompt_note` (e.g. "(source: Human Protein Atlas)"), not the duration (the timer shows it), and explain the selection rule in the reveal.
