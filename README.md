# Spatial Visitors (working title)

A cute browser game about spatial omics. Two aliens, Lumma and Noly, study humans from orbit, and every round helps them zoom in, from planet Earth down to the DNA helix. The game has two modes:
- **Education**, for people new to the field
- **Expert**, for researchers

Rounds come in three types:
- **Pick until you bust:** tap valid answers one at a time; a wrong pick costs half the round's points.
- **Name it:** type one answer before the timer runs out; rarer answers score more.
- **Spot the region:** tap on a tissue image or spatial map.

It plays on phones and needs no server or account.

![How Spatial Visitors is made: ideas from the lab, Claude as managing agent, the game engine, and two audiences (Education for outreach, Expert for exchange in the field), with expert reviewers and citizen testers closing the feedback loop](docs/img/overview.png)

Status: early prototype. All content is a **draft** and not yet reviewed.

## Play a build (testers)

Open `dist/index.html` in any browser. It's a single self-contained file: you can send it around and it works offline.

## Run from source

Requires Node.js 24 or newer.

```bash
npm install
npm run dev        # then open the printed localhost URL (add --host to try it on your phone over Wi-Fi)
npm run build      # writes dist/index.html
```

## Try it on a phone

- **Same Wi-Fi:** run `npm run dev -- --host` and open the printed network URL on the phone.
- **Online:** https://hartmannlab.github.io/SpatialGame/ (the latest test build of `main`, drafts included).
- **HTML file:** the GitHub Actions workflow "Web build" runs on every push to `main`. Download the `spatial-visitors-html` artifact: it holds one HTML file (drafts included) that works when opened from disk, on a phone too.
- **Android APK:** the GitHub Actions workflow "Android APK" builds a debug APK. Download the `spatial-visitors-apk` artifact and install it (allow installs from unknown sources). Locally, `npm run android:apk` does the same if JDK 21 and the Android SDK are installed.

## Review content

Open the game, then follow **content review** at the bottom of the title screen (or add `#review` to the URL). The page lists every round with its answers, decoys, rarity tiers, notes and sources. Send corrections with the round id. In playtest builds, each round shows its id under the progress bar.

For a shared review sheet, run `npm run review-sheet` and import `review/review-sheet.csv` into Google Sheets. It has one row per round, with columns for status (approved, corrected or rejected), what to change or why, and the reviewer's name.

## For contributors

- Planning: [docs/plan.md](docs/plan.md) and [docs/decisions.md](docs/decisions.md).
- Rounds are YAML files in `content/rounds/`. Their format is defined in `src/content/schema.ts`.
- `npm run check` runs the type check, tests and build.
- The overview figure above is drawn by `src/dev/overview.ts`. To update it, edit the texts there, run `npm run dev`, open `/overview.html` at 1600×900 and save a 2× screenshot (browser dev tools, device scale factor 2) as `docs/img/overview.png`.

## Licence

The game is dual-licensed: [GNU AGPL-3.0-or-later](LICENSE), or a separate paid commercial licence. Third-party images keep their own licences. See [LICENSING.md](LICENSING.md).
