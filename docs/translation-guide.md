# Translation guide (EN → FR, DE)

The game is written in English and translated into French (France) and German (Germany). Translations are reviewed like rounds (see `decisions.md`, round 9).

## How translations are stored and reviewed

- **Interface strings:** `src/i18n/fr.json` and `src/i18n/de.json`, with the same keys and `{placeholders}` as `en.json`.
- **Content:** every localized text in a round file (every map with an `en:` key) gets `fr:` and `de:` entries: context, prompt, prompt_note, hint, labels, notes, reveal lines, image alt texts and wrong-answer notes. Source labels and `review.notes` stay in English.
- **Status:** each round file has a `translations:` block, one entry per language:

  ```yaml
  translations:
    fr: { status: draft, translated_by: Claude }
    de: { status: draft, translated_by: Claude }
  ```

  `content/translations.yaml` holds the status of the interface strings, the intro, the scale ladder and the credits.
- **Review:** a group member who speaks the language checks the text on the `#review` page, switched to that language. It shows each translation above the English original and flags missing ones. They record the result in the review sheet (`npm run review-sheet` has a column block per language). Then they set `status: reviewed` and add their name to `reviewed_by`.
- **Release builds** only offer languages whose interface translation is reviewed. They also drop every unreviewed translation, so players see the English text instead.
- **Tests** (`tests/i18n.test.ts`) check key parity, placeholders, complete translation of each listed language, and that local answer names don't collide.

## "Name it" answers in other languages

- Players of every language type answers. Each accepted answer can carry local names:

  ```yaml
  - canonical: "Liver"
    aliases: []
    tier: 1
    names: { fr: ["Foie"], de: ["Leber"] }
  ```

- The first entry is the name shown in that language; all entries are accepted from every player, in every language. Add `names` only where the local name differs from the canonical name and its aliases. Gene symbols, technology names and eponyms usually need none.
- To keep showing a gene or platform name while accepting local descriptive names, list the canonical name first: `fr: ["MT-CO1", "cytochrome c oxydase I"]`.
- Matching already ignores case, accents, spaces, punctuation and a leading article ("le foie", "die Leber"), and reads ß as ss. Add variants players will really type: common synonyms, plural forms when that's the usual way to say it ("Poumons", "Lungen"), and umlaut spellings with ae/oe/ue ("Roeteln" for "Röteln").
- Wrong answers (`wrong:`) take `names` the same way, so a typed near-miss in French or German still gets its friendly note.

## Style

- Address the player informally: French "tu", German "du".
- **Tone:** cute and light, never grown-up or sci-fi.
  - In Education rounds, Lumma and Noly speak in short, warm, curious lines; keep their personalities (see `characters.md`).
  - Expert notes are neutral and precise.
- **Audience:**
  - Education text must stay understandable for the reference players A/B/C in `content-guidelines.md`: everyday words, with jargon explained.
  - Expert text uses the terms researchers in France and Germany actually use. English loanwords are fine where labs use them (e.g. "Spatial Transcriptomics", "Single-Cell", "Cluster", "Pipeline" in German).
  - German field names: where a text first introduces the field, the English term leads and the German one defines it („Spatial Biology“, die räumliche Biologie; „Spatial Omics“ (räumliche Omik)). Expert texts use the English term alone. The adjective "räumlich" stays for plain descriptions ("räumliche Daten", "räumlich variable Gene").
- **Untranslated:**
  - gene and protein symbols
  - technology, product and tool names
  - Latin species names
  - the working title "Spatial Visitors"
  - the host names Lumma and Noly
- Never add company names: the rule applies in every language.
- **Typography:**
  - French: « guillemets », and a no-break space before ! ? : ; and inside guillemets.
  - German: „Anführungszeichen“.
  - Both: decimal comma ("7,5 µm"). Thousands: FR "12 742", DE "12.742".
- **Length:** pick labels and buttons should stay close to the English length (phone screens, 2-column grids). In a text pick round, if any label in any language is longer than 34 characters, the round switches to one column in all languages.
- Keep pick labels from giving away validity, as in English (see "Jargon" in `content-guidelines.md`).

## Glossary

The German mode names and the German entries on single-cell, spatial maps and the field names (spatial biology, spatial omics, spatial transcriptomics) come from the lead's review of the German translation on 2026-12-09. The French column of those rows still needs a French review.

| English | French | German |
|---|---|---|
| Earthlings | Terriens | Erdlinge |
| observation (a round) | observation | Beobachtung |
| Daily observation | Observation du jour | Beobachtung des Tages |
| Quick play | Partie rapide | Schnelles Spiel |
| Education / Expert (modes) | Découverte / Expert | Entdecken / Experte |
| common / uncommon / rare! (tiers) | courant / peu courant / rare ! | häufig / seltener / selten! |
| spatial biology | biologie spatiale | first mention: „Spatial Biology“, die räumliche Biologie (Expert: Spatial Biology) |
| spatial omics | omique spatiale | first mention: „Spatial Omics“ (räumliche Omik) (Expert: Spatial Omics; likewise Spatial Proteomics, Spatial Metabolomics) |
| spatial transcriptomics | transcriptomique spatiale | first mention: „Spatial Transcriptomics“ (räumliche Transkriptomik) (Expert: Spatial Transcriptomics) |
| single-cell | current texts: unicellulaire, cellule unique (to settle in the French review; labs also say "single-cell") | Single-Cell (Single-Cell-Auflösung, Single-Cell-Daten, Single-Cell-RNA-Sequenzierung / scRNA-seq), never "Einzelzell-"; everyday "einzelne Zellen" stays |
| spatial map / mapping | current texts: carte, cartographie (to settle in the French review) | Kartierung, räumliche Kartierung, or rephrase ("räumliche Daten"); "Karte" only for a literal, picture-like map or an explicit metaphor (Expert: "räumliche Expressionskarte" is fine) |
| citizen scientist | scientifique citoyen·ne | Bürgerforscher·in |
| H&E stain | coloration HE (hématoxyline-éosine) | HE-Färbung (Hämatoxylin-Eosin) |
| tissue section, also "slice" in Education texts / slide | coupe (de tissu), never "tranche" / lame | (Gewebe-)Schnitt, never "Scheibe" / Objektträger |
| cell segmentation | segmentation cellulaire | Zellsegmentierung |
| spot (Visium-type array) | spot | Spot |
| reviewer mode / content review | mode relecture / relecture du contenu | Prüfmodus / Inhaltsprüfung |
