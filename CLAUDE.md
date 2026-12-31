# LabGame: a spatial omics edugame

A side project of a Spatial Omics research group (the Hartmann Lab). It is a cute browser game played on phones. Two aliens, Lumma and Noly, study human biology from space ("spatial" pun), and the player, as their citizen scientist, helps them zoom in from planet Earth down to molecules. Krillion inspired one idea: rarer valid answers score more. The rest is our own design.

- **Education mode** is for people outside the field.
- **Expert mode** is for spatial omics researchers.
- Working title: "Spatial Visitors". The final name isn't decided yet.

The user develops with Claude. Group members suggest and validate rounds.

## Docs

- `docs/plan.md` is the living design doc.
- `docs/decisions.md` is the dated log of settled decisions. Read both before proposing design changes. Don't re-open a logged decision unless the user does. When the user settles something new, append it there and update the plan.
- `docs/reference-games.md` has notes on Krillion and CyteSeeing.
- `docs/round-ideas.md` benchmarks round ideas that wait for the lead's pick.
- `docs/content-guidelines.md` defines who each mode is for (Education: players A/B/C; Expert: researchers), how tiers and decoys map to them, and the rules on disease relevance. Every round must follow it.
- `docs/characters.md` covers the two hosts and the guardrails for these easter eggs. Read it before touching characters, dialogue or sprites.
- `docs/image-sources.md` lists which image sources may be bundled, and under what terms.
- `docs/translation-guide.md` covers the French and German translations: how they are stored and reviewed, style rules and the glossary.

## Commands

```bash
npm install            # once
npm run dev            # local dev server with hot reload
npm test               # Vitest: game logic + content validation
npm run typecheck      # tsc (TypeScript 7)
npm run build          # dist/index.html: one self-contained file, works from disk, drafts included (CI: .github/workflows/web-build.yml)
npm run build:release  # same, but only reviewed rounds
npm run check          # typecheck + test + build
npm run review-sheet   # review/review-sheet.csv for the reviewers' Google Sheet
npm run licences       # bundled image files and their licences (flags NonCommercial)
npm run icons          # regenerate the app icon (Android adaptive vector icon, favicon, 512 px store icon)
npm run android:apk    # debug APK (needs JDK 21 + Android SDK; CI does it: .github/workflows/android-apk.yml)
```

## Layout

- `content/rounds/<mode>/<id>.yaml`: one file per round. The format is `src/content/schema.ts`, and `vite.config.ts` and `tests/content.test.ts` validate it.
- `content/scale-ladder.yaml`: score-to-scale levels (Earth to DNA), with the share-text names.
- `content/images/`: real image files, if any. They're inlined into the build.
- `src/game/`: pure logic (scoring, matching, daily seeding, which rounds make a session and in what order (`variety.ts`), RNG). Keep it DOM-free and unit-tested.
- `src/rounds/`: one UI module per round type (`pick`, `name`, `spot`, `estimate`).
- `src/images/`: synthetic image generators (H&E, multiplex, spot maps). They return the exact targets.
- `src/art/sprites.ts`: pixel sprites. Characters are text maps; ladder icons are drawn in code, snapped to pixels and outlined.
- `src/ui/`: the screens (intro, title, session, summary with recap), dialogue bubbles, the zoom strip, reviewer mode (`reviewer.ts`: triple-tap the title UFO) and the `#review` content-review page.
- The look is "postcards" (see `docs/decisions.md`, round 16): `src/ui/backdrop.ts` (pixel sky, turning Earth), `src/ui/globe.ts` (the home page's spinning Earth), `src/ui/ink.ts` (rubber stamps), `src/ui/postage.ts` (postage stamps) and `src/game/album.ts` (the collection, on the device only).
- `src/ui/deepest.ts` and `src/art/helix.ts`: the turning DNA helix and the flying base pairs for reaching the deepest level.
- `src/story/characters.ts`: the two hosts (names, sides, sprite moods); `src/ui/host.ts` handles their idle motion and blinks.
- `content/credits.yaml`: the credits screen (reviewers from round files are added automatically).
- `android/`: the Capacitor Android project (generated; web assets are copied in by `cap sync`).
- `scripts/icons.ts` and `src/dev/icons.ts` (`/icons.html`): the app icon generator and the icon designer page.
- `tools/`: scripts that turn public data into rounds or images (see `tools/README.md`).
- `src/fonts/`: bundled OFL fonts (Pixelify Sans for display text, Nunito for body text).
- `src/i18n/{en,fr,de}.json`: every UI string. Content text uses `{ en, fr, de }` maps, and round files carry a `translations:` review status per language. `content/translations.yaml` holds the status of the interface, ladder and credits translations.

## Versioning

- `package.json` holds `0.X.Y`, and it's shown in the menu.
- Bump **X** when game mechanics or the engine change (scoring, round types, sessions, UI flow).
- Bump **Y** for minor changes or question-database updates.
- **Every release ships both builds** (the lead's rule): commit the version bump, push `main` (the "Web build" workflow deploys the website to GitHub Pages), then push a tag `v0.X.Y` (the "Android APK" workflow builds the APK and attaches it to that version's GitHub release). Check that both runs pass.

## Hard constraints

These are all in `docs/decisions.md`.
- Static, with no backend and no third-party services or CDNs at runtime. Zero running cost. The build must keep working as a single HTML file opened from disk.
  - One exception: the website's open counter (`src/opens.ts`), a GitHub download count without cookies or data about the player. Never delete or replace `opened.txt` on the v0.11.0 release: that resets the count.
  - Before v1 this rule will change, so that players who agree can send feedback and results (lead, 2026-12-26). Until that is designed and logged, add no other service.
- No collection of player answers or personal data. Rarity comes from offline priors (tiers).
- Mobile-first.
- All player-facing text goes in i18n files or `{ en, fr, de }` content maps, never hard-coded.

## Content rules

- Every round is sourced. Ground truth computed on unshared lab data is cited as `kind: inhouse`, "Hartmann Lab datasets".
- Claude drafts rounds with `status: draft`. Only a group member marks a round `reviewed`, and release builds ship reviewed rounds only. Use the `new-round` skill to draft and the `content-reviewer` agent to fact-check.
- "Name it" rounds only for closed answer sets that can be listed fully.
- Reveals: in education rounds, a short Lumma/Noly dialogue; in expert rounds, a neutral note (no character narration). The schema enforces the expert rule.
- Check image and data licences before anything enters the repo. NonCommercial images are allowed in the outreach edition, but `license` must say so.
- Questions never name companies; technology and product names are fine.

## Guardrails

- Licence: AGPL-3.0-or-later plus a paid commercial licence (see `LICENSING.md`). Third-party images keep their own licences; never bundle NonCommercial (NC) material.
- The characters are fictional easter eggs. Never use the real people's names in the game, and never suggest that they endorse it.
- We take mechanic inspiration only. Don't copy Krillion's or CyteSeeing's name, text, art, ocean/depth theme or assets. CyteSeeing is BSD-3-Clause: if we ever reuse its code, keep its notice.
- The tone is cute and light (2D sprite art), not sci-fi or grown-up.
