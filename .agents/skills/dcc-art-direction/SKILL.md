---
name: dcc-art-direction
description: Create, replace, animate or review Dungeon Crawler Carl pixel art in this repo. Use for sprite sheets, character continuity, splash art, cutscenes, layering, animation defects and visual reviews of contributed artwork.
---

# Floor One art direction

Start with the rendered moment. Identify the scene and time or the combat action, facing, outfit and target. Compare with the actual PNG and neighboring frames before deciding where the defect lives. For a review, report the visible issues and evidence. For a repair, keep unaffected pixels, poses and timing stable.

## Match the game

Aim for a chunky 16-bit arcade brawler. Use stepped dark outlines, bold clusters of light and shadow, expressive faces and asymmetrical poses. Quiet masonry and pools of colored light should leave feet, threats and attack silhouettes easy to read. Inspect a reference from `playtest/assets/` at the intended size. Compare `carl.png` and `strikes.png` for post-guild poses, `gang.png` for goblins and `halls.png` or `forge.png` for backgrounds. For HUD changes use the existing ink, cream, gold, red and aqua in `src/paint.js`. Keep Arcade for short labels and Talk for readable dialogue.

| Moment | Visual continuity |
| --- | --- |
| Street through the stairway | Carl wears an open black leather jacket, plain cream boxers and two pink clogs. Donut has no crown. Keep outfits consistent through the catch, turn and descent. |
| Prologue | Carl loses the clogs on entry. Use the barefoot jacket and leather attack sheets. Donut stays uncrowned. |
| Guild and later | The biscuit gives Donut her voice. Her bright jeweled tiara persists after a skip or stage select. Carl wears an olive shirt, dark cloak, red-heart boxers and knee pads with bare feet. |
| Cast proportions | Donut is a fluffy, knee-high tortoiseshell Persian with a readable tail. Guild Mordecai is a shorter bearded rat in a black vest, blue trousers and sandals. See `court.png`. |

## Choose the fix

Code and assets below use paths relative to `playtest/`. The README, contribution guide and notices live at the repo root.

- **Source art** — Follow the live key in `tools/art.mjs`. Verify anatomy, distinct digits where visible, grips, fur, jewelry, overlapping limbs and the direction of light. Compare both feet and both hands. Preserve the quiet lower left of the title for the live menu. Check the game, website covers and root README for alternate copies.
- **Packing** — Most sheets use 4 × 4 cells, numbered from zero across each row. Check exceptions in the packer. Keep margins, dimensions and adjacent cells intact. Magenta (`#ff00ff`) removal and automatic trimming can eat pink highlights, leave halos or move the apparent center. Inspect the packed frame before repainting. For the goblin walk see `CONTRIBUTING.md`.
- **Motion** — Trace `src/world.js` frame order, height and pelvis anchor after trimming. Check the planted foot in both directions. Compare `src/motion.js` contact geometry with the rendered fist or foot and the impact tick. Preserve clear anticipation, impact and recovery.
- **Depth** — In `src/cinema.js` inspect background, shadow, actor and foreground separately. For stairs, a near post hides the actor, open ironwork shows through and the far rail stays behind. Check entry and exit at each occluder. Keep the 640 × 360 drawing space distinct from the 1280 × 720 canvas.

## Verify in motion

From `playtest/` build `node build.mjs --test` and use `node qa/visual.mjs` for scene samples, `node qa/motion.mjs` for fighter poses or `node qa/contact.mjs` for strike timing. Open the relevant images in `.cache/screens/`. These scripts use Chrome.

For a specific shot, run `node ../.agents/skills/dcc-art-direction/scripts/shot-strip.mjs snow 5`. Replace `snow 5` with a scene key and zero-based shot from `src/story.js`. The [helper](scripts/shot-strip.mjs) captures 12 samples at 60 simulation ticks per second and prints the output path. For up to 12 consecutive frames, append the first tick, for example `snow 5 60` for one second into the descent. Rebuild after edits.

Watch the action at normal speed too. Look for shoe or costume flashes, frame pops, gliding, tail reversals, contact before impact and scenery crossing the wrong plane. Check both busy and quiet backgrounds. Report the exact frame or time, the cause if known and what was actually viewed. For contributed artwork, preserve authorship and record credit and terms per `NOTICES.md`.
