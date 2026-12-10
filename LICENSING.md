# Licensing

Spatial Visitors (working title) is **dual-licensed**.

1. **Open source: GNU AGPL-3.0-or-later.** See [LICENSE](LICENSE). You may use, study, modify and share the game, including the content written for it (rounds, texts, sprites drawn in code), as long as you follow the AGPL. In short: if you distribute the game or run a modified version for others over a network, you must make your complete source available under the same licence.
2. **Commercial licence.** For uses that can't meet the AGPL's terms, for example closed-source or proprietary products, a separate paid licence is available from the copyright holders. Contact: Loan Vulliard (Hartmann Lab), who forwards each request to the right office.

Copyright © 2026 Loan Vulliard and the Hartmann Lab.

## Third-party material

Images or data from other sources keep **their own licences**. Each one is listed with its source, licence and attribution in the round file that uses it, and in the game's "Sources" panel for that round. The commercial licence above does not cover third-party material: it is offered under its own terms only. See [docs/image-sources.md](docs/image-sources.md) for which sources we use and why. This is currently an education/outreach edition: NonCommercial (NC) images may be included, but each one is labelled in its round file and listed by `npm run licences`, so that a commercial edition can drop or replace them. Before any app-store release, check that the store's DRM is compatible with the Creative Commons 4.0 ban on adding technical restrictions to CC-licensed images.

## Contributions

Dual licensing only works if the copyright holders can relicense every contribution. Before outside contributions are merged, contributors will be asked to agree to a contributor licence agreement (_to be set up_). Group members contributing as part of their work should check with the lab what applies to them.

## Characters

The two hosts, Lumma and Noly, are fictional aliens. They are playful nods to the field and not portraits of real people. Nothing in the game implies that any real person endorses it.

## Before the repository goes public

Open points to settle first (decided 2026-12-09: the copyright holders are Loan Vulliard and the Hartmann Lab):

1. **Who legally holds the rights.** A lab is not a legal entity. Work that lab members do as part of their job, or that the lab pays for (including the Claude subscription), usually belongs to their employer. Ask the technology-transfer office how the holder should be named, for example "Loan Vulliard and [research centre]", and whether anything changes now that the project is no longer a purely personal side project.
2. **The commercial licence.** Requests go to Loan Vulliard, who forwards them (decided 2026-12-10). Before going public, add a contact route that is fine to publish (a work address or the lab's page), and check who is entitled to sign a licence. Dual licensing also needs a contributor agreement before contributions from lab members or outsiders are merged (see above).
3. **AI-assisted work.** Much of the code and text was drafted with Claude under the author's direction and review. How far such work is protected by copyright depends on the human contribution and differs between countries. Mention it when asking the technology-transfer office.
4. **Third-party material.** Run `npm run licences`. NonCommercial images can't ship in a commercial edition, and every CC BY source must keep its attribution (rounds, credits screen).
5. **The characters.** Lumma and Noly are nods to real people, and comments in `src/art/sprites.ts` describe what inspired them. Check that the people concerned are happy with that, or make the comments neutral.
6. **History and documents.** Publishing the repository publishes its whole git history and every file in `docs/`. Check them for anything not meant to be public: internal notes, references to unpublished lab data, or personal details.

_This file is not legal advice. Have the institute's technology-transfer office check the setup before the first public release._
