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
