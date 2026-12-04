# LabGame: a spatial omics edugame

A side project of a Spatial Omics research group. It is a browser "edugame". Its core loop is inspired by Krillion: name one thing that fits a prompt, and rarer valid answers score more. The content, theme, name and art are our own, and they are about spatial omics.

There are two audiences:
- **Education mode** is for people outside the field. Prompts are easy and every round teaches something.
- **Expert mode** is for spatial omics researchers. Prompts are hard enough to be fun for people in the field.

Prototypes are built mostly with Claude Code and playtested inside the group.

## Status

We are in the planning phase and there is no code yet.
- `docs/plan.md` is the living design doc: what we intend to build, phases, open questions.
- `docs/decisions.md` is the dated log of settled decisions.
- `docs/reference-games.md` has notes on Krillion and CyteSeeing.

## How to work in this repo

- Read `docs/plan.md` and `docs/decisions.md` before proposing design changes. Don't re-open a logged decision unless the user does.
- When the user settles a question, append it to `docs/decisions.md` (date, decision, why) and update `docs/plan.md` to match.
- Keep scope small. Each phase must end in something the group can actually play.
- Hard constraints, all logged in `docs/decisions.md`:
  - static site, no backend or third-party services, zero running cost
  - no collection of player answers
  - mobile-first
  - all player-facing text in per-language data files
- Planned stack: TypeScript + Vite + Vitest/Playwright for the game, and Python (`uv`) for offline content tooling. Add build/test commands here once the skeleton exists.

## Guardrails

- We take mechanic inspiration only. Don't copy Krillion's or CyteSeeing's name, text, art, ocean/depth theme or assets. CyteSeeing is BSD-3-Clause: if we ever reuse its code, keep its licence notice.
- Scientific correctness matters more than volume. Every answer set records its sources and who reviewed it. Claude may draft answer sets, but a group member signs them off before they ship.
- Check the licence of every external data source (gene databases, tool lists, images) before its content goes into the repo.
- Don't collect personal data (names, emails, answer logs tied to people) unless `docs/decisions.md` records an explicit decision to.
