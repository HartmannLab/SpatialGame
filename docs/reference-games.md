# Reference games

Notes taken 2026-12-04 from the public sites. These are for inspiration only; see the guardrails in `CLAUDE.md`.

## Krillion (krillion.io)

- **Type:** daily general-knowledge naming game by a solo developer. It is ocean-themed: your score is shown as dive depth.
- **Daily loop:** 7 prompts a day, the same for everyone. You get 25 seconds per prompt to type **one** answer that fits the category. Each point takes you deeper, and a perfect day hits the bottom. One attempt per day.
- **Scoring:** each valid answer has a rarity. Obvious answers score little and rare valid answers score a lot. Rarity comes from a word/name familiarity database for some prompts and from LLM-assisted plus manual tuning for others. Each prompt also has one hidden "gem" answer chosen for rarity and fun.
- **Answer matching:** answer sets are aggregated from dictionaries, wikis and encyclopaedias, then cleaned. Aliases are accepted, and so are typos within 1–2 letters of an alias.
- **Other modes:** Unlimited, Archive (past days), Themed packs (paid unlock), Friends/accounts, and "Puffer Party". Puffer Party is real-time multiplayer hot potato: a shared fuse timer, and you pass the puffer by giving a valid answer.
- **Takeaways for us:**
  - The loop is tiny and replayable.
  - The real work is curating answer sets with aliases and rarity, not code.
  - The "the obvious pick scores nothing" twist makes experts dig for niche knowledge. That suits a research audience.

## CyteSeeing (github.com/NygenAnalytics/CyteSeeing)

- **Type:** pixel-art walkable adventure that teaches single-cell RNA-seq analysis end to end. It runs in the browser and is BSD-3-Clause, made by Nygen Analytics.
- **Loop:** you walk around a research institute. Each analysis step (QC, normalisation, PCA, clustering, annotation, batch correction, DE, pseudotime) is a hands-on mini-puzzle: dials, sliders, dragging thresholds. A mentor explains each pass or fail, and you earn stars. Your choices carry over between stages, and at the end the game writes a methods section from them.
- **Data:** all synthetic, generated in the browser with a few hundred cells per stage. Expression levels were sanity-checked against CELLxGENE. There is no data pipeline and no downloads.
- **Tech:** plain HTML/CSS/JS with no dependencies and no backend. Saves live in the browser. Analytics are cookieless PostHog. It has a Node test suite of scripted playthroughs and fuzzing, plus a separate `teach.html` with lesson plans.
- **"Spatial"** is listed as a planned, not yet built, stage. There's no direct overlap with a spatial-omics naming game.
- **Takeaways for us:**
  - Zero-dependency static sites are enough for a polished edugame.
  - Synthetic data avoids licensing and size problems.
  - A teacher's page is a cheap win for the education mode.
  - Its procedural-puzzle format is a much bigger build than a Krillion-style loop.
