# The hosts: Lumma and Noly

Two fictional aliens study Earthlings from orbit and recruit the player as a citizen scientist.

Each is a light, affectionate **easter egg** that nods to a real researcher whose work shaped the field. They are fictionalised, not portraits.

**Their story** (2026-12-22): they are visitors on their first trip to Earth. They want to tell their friends back home about this planet, its little dwellers and their customs. Having seen Earthlings use postcards, they try sending one themselves, and need the player's help to know what to write. They get human customs slightly wrong, with affection; they never mock Earthlings.

## Guardrails (from the user, round 5)

- They are playful references, never mockery or caricature, and never an appropriation of anyone's identity.
- The game must not suggest that the real people endorse it.
- Visual cues may borrow a few key features, but must not reproduce photos or aim at realism.
- The test is "they shouldn't be able to complain about it". Both researchers will be told as a courtesy once there is a working draft.
- Names are alien names. Never use the real names in the game.

## Lumma

- **Inspired by:** a pioneer of spatial proteomics and of citizen science. She appeared as a character in a sci-fi space game whose players helped classify protein localisation.
- **Look:** mint-green alien with blonde hair pulled back, in a dark armoured space suit with white shoulder panels and red accents (like her inspiration's character in the sci-fi game), with a patch in the classic subcellular immunofluorescence colours: green protein, blue nucleus, red microtubules.
- **Personality:** precise and organised. She loves knowing where every protein lives in the cell, and she is the one who decides to ask an Earthling for help ("a citizen scientist!").
- **Name:** "Lumma", chosen by the user (2026-12-04).

## Noly

- **Inspired by:** a pioneer of highly multiplexed and spatial biology (mass cytometry, multiplexed tissue imaging), well known for also taking UFOs seriously.
- **Look:** lavender alien, short silver hair, thick rectangular dark glasses (like his inspiration's), a short white chin beard, a navy blazer over a white shirt, and an antenna with a multi-coloured tip ("multiplexed").
- **Personality:** enthusiastic and big-picture, always wanting to look at everything at once. The reversal joke: he's the alien who always insisted *Earthlings* were real.
- **Name:** "Noly", chosen by the user (2026-12-04).

## Use in the game

- **Education mode:** after each round, the hosts react in a two-line dialogue (`reveal` as a list of `{speaker, text}`). The first speaker's face matches the player's result.
- **Expert mode:** no character narration in reveals; they are neutral notes.
- **Intro, title and summary:** the hosts frame the story (intro dialogue, the title tagline, and a fun fact at the end).
- **Sprites:** text maps in `src/art/sprites.ts` (`lumma`, `noly`, with `-wow`/`-sad` moods and `-blink` frames). `src/ui/host.ts` adds irregular idle motion, with a random tempo and phase per instance and different keyframes per character, plus random blinks.
