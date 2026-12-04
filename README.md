# Spatial Visitors (working title)

A cute browser game about spatial omics. Two aliens, Lumi and Nolo, study humans from orbit, and every round helps them zoom in, from planet Earth down to the DNA helix. The game has two modes:
- **Education**, for people new to the field
- **Expert**, for researchers

Rounds come in three types:
- **Pick until you bust:** tap valid answers one at a time; a wrong pick costs half the round's points.
- **Name it:** type one answer before the timer runs out; rarer answers score more.
- **Spot the region:** tap on a tissue image or spatial map.

It plays on phones and needs no server or account.

Status: early prototype. All content is a **draft** and not yet reviewed.

## Play a build (testers)

Open `dist/index.html` in any browser. It's a single self-contained file: you can send it around and it works offline.

## Run from source

Requires Node.js 22 or newer.

```bash
npm install
npm run dev        # then open the printed localhost URL (add --host to try it on your phone over Wi-Fi)
npm run build      # writes dist/index.html
```

## Review content

Open the game, then follow **content review** at the bottom of the title screen (or add `#review` to the URL). The page lists every round with its answers, decoys, rarity tiers, notes and sources. Send corrections with the round id.

## For contributors

- Planning: [docs/plan.md](docs/plan.md) and [docs/decisions.md](docs/decisions.md).
- Rounds are YAML files in `content/rounds/`. Their format is defined in `src/content/schema.ts`.
- `npm run check` runs the type check, tests and build.

## Licence

The game is dual-licensed: [GNU AGPL-3.0-or-later](LICENSE), or a separate paid commercial licence. Third-party images keep their own licences. See [LICENSING.md](LICENSING.md).
