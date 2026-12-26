# Spatial Visitors

[![APK downloads](https://img.shields.io/github/downloads/HartmannLab/SpatialGame/spatial-visitors.apk?displayAssetName=false&label=APK%20downloads&color=8fd3a8)](https://github.com/HartmannLab/SpatialGame/releases) [![Web games](https://img.shields.io/github/downloads/HartmannLab/SpatialGame/v0.11.0/opened.txt?displayAssetName=false&label=Web%20games&color=f7d56e)](https://hartmannlab.github.io/SpatialGame/)

**Real science, played as a game.** Find the cancer in a real tissue slice, work out which tumours let immune cells in, and zoom from planet Earth down to DNA. The images and maps come from real human tissue and cells, and every question shows its sources.

It is about *spatial omics*: the research that maps which genes and proteins are at work in our bodies, right where the cells live.

<table>
<tr>
<td align="center">
<a href="https://hartmannlab.github.io/SpatialGame/"><img src="docs/img/play-qr.png" width="130" alt="QR code that opens the game in the browser"></a>
<br><b>Scan&nbsp;to&nbsp;play&nbsp;on&nbsp;your&nbsp;phone</b>
</td>
<td>

### ▶ [Play now in your browser](https://hartmannlab.github.io/SpatialGame/)

### 📱 [Download the Android app (APK)](https://github.com/HartmannLab/SpatialGame/releases/latest/download/spatial-visitors.apk)

Free, no account, no ads, no tracking of personal information. In English, French and German.

</td>
</tr>
</table>

![The title screen, a round that asks in which tumours T cells mix with the cancer cells, and the end screen, a postcard from the place the score reached](docs/img/screens.png)

- **Education** is for anyone curious about how bodies work, up close.
- **Expert** is for people who know their Visium from their Xenium.

Seven short rounds make a session: tap the right answers before you make a mistake, find a region in a real tissue image, name as many as you can, or guess a number. Rarer answers score more, and your score decides how far the aliens can zoom in and which stamps you collect. Everyone gets the same Daily, so you can compare results.

> Early prototype (working title). All questions are drafts that experts are still reviewing. Spotted a mistake? [Tell us](https://github.com/HartmannLab/SpatialGame/issues/new/choose).

**Installing the APK:** open the file on your phone and allow installs from unknown sources when Android asks. [All versions](https://github.com/HartmannLab/SpatialGame/releases).

## Help us

[Open an issue on GitHub](https://github.com/HartmannLab/SpatialGame/issues/new/choose) if you spot a mistake, have an idea for a round, or want to help more regularly. There are templates for content corrections (give the round id), bug reports, and joining in: suggesting rounds, reviewing content in your field, reviewing translations or testing on phones. You need a free GitHub account. Group members can also send corrections to the maintainer directly.

**Reviewers:** the [content review page](https://hartmannlab.github.io/SpatialGame/#review) lists every round with its answers, decoys, rarity tiers, notes and sources. For a shared sheet, run `npm run review-sheet` and import `review/review-sheet.csv` into Google Sheets: one row per round, with columns for the status (approved, corrected or rejected), what to change or why, and the reviewer's name.

## How it is made

![How Spatial Visitors is made: ideas from the lab, Claude as managing agent, the game engine, and two audiences (Education for outreach, Expert for exchange in the field), with expert reviewers and citizen testers closing the feedback loop](docs/img/overview.png)

## For developers

Requires Node.js 24 or newer.

```bash
npm install
npm run dev        # then open the printed localhost URL (add -- --host to try it on your phone over Wi-Fi)
npm run check      # type check, tests and build
npm run build      # writes dist/index.html
```

- **One file, no server:** `dist/index.html` holds the whole game. Open it from disk, send it around, play offline. The "Web build" workflow keeps it as the `spatial-visitors-html` artifact.
- **Releases:** every push to `main` updates the website; every version tag (`v0.X.Y`) builds the APK and attaches it to a [release](https://github.com/HartmannLab/SpatialGame/releases). Locally, `npm run android:apk` does the same if JDK 21 and the Android SDK are installed.
- **Counts:** both badges are GitHub download counts. The website fetches a tiny file (`opened.txt`, on the v0.11.0 release) each time it is opened, without cookies or any data about the player (`src/opens.ts`). "Web games" is therefore roughly the number of times the website was opened (GitHub counts quick repeats once).
- **Rounds** are YAML files in `content/rounds/`; their format is `src/content/schema.ts`.
- **Planning:** [docs/plan.md](docs/plan.md) and [docs/decisions.md](docs/decisions.md).
- **The figure above** is drawn by `src/dev/overview.ts`. To update it, edit the texts there, run `npm run dev`, open `/overview.html` at 1600×900 and save a 2× screenshot (browser dev tools, device scale factor 2) as `docs/img/overview.png`.

## Licence

The game is dual-licensed: [GNU AGPL-3.0-or-later](LICENSE), or a separate paid commercial licence. Third-party images keep their own licences. See [LICENSING.md](LICENSING.md). The tissue maps in the screenshot are drawn from Schürch et al. 2020 (Cell 182:1341, [data](https://data.mendeley.com/datasets/mpjzbtfgfr/1), CC BY 4.0).
