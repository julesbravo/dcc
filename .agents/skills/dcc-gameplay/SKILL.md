---
name: dcc-gameplay
description: Plan, implement or review Dungeon Crawler Carl gameplay decisions in this Phaser repo. Use for combat, enemy AI, encounter pacing, new stages, progression, input mappings, cutscene logic, dialogue, achievements or companion behavior.
---

# Floor One gameplay

Use these as the current design decisions. A new explicit design request can change them. For proposals, explain what the player will see and the tradeoff for pacing, controls or fairness. For implementation, trace the affected path from input to outcome and test it. Paths below start in `playtest/`.

Before writing dialogue, narration or achievements, or choosing a writing style, check `.agents/resources/books/` at the repository root. If a relevant book is available, use a comparable scene to check character voice, pacing and humor. Write original lines and keep the book out of commits and builds. If no book is available, use `src/story.js` and `src/awards.js` as references.

## Protect the arcade loop

- Carl is the sole fighter. Donut trails, turns, jumps and reacts without taking damage, blocking movement or deciding a loss. The guild gives her a voice and tiara. Playable Donut, Mongo, mana and character selection are future ideas.
- Aim for 15–20 minutes before retries. Fast attacks, crowds, readable warnings, lane changes and knockback into other enemies matter more than longer health bars. Reward movement with score, pickups and brief achievements. Keep inventory management out of the action.
- Floor One spans a playable prologue and three stages. Preserve the progression through the guild, Warrens, workshop, gym, Meadow Lark, maze and ballroom. The Copper Chopper is a skippable story beat. Fighting stays on foot.
- The Hoarder exposes the Scatterer during `spew` for a high flying kick. Sidestep the Juicer's rush and strike during `flex`. Lure the Ball of Swine into the ramp for a stagger, then break the ball and clear the Tusklings. Clues reward skill with extra damage. Keep ordinary melee viable with zero bombs. The maze and ballroom are separate retries.
- Keep Carl terse, Donut imperious and the System AI gleefully unhelpful. Write original short lines with dark humor and occasional profanity. Give the Hoarder's aftermath room for silence. Check that `run.quiet` silences the music and award notices and that the fight clears banter.

## Follow the code

| Change | Decision and implementation |
| --- | --- |
| Simulation | `src/main.js` runs Phaser with fixed 1/60-second updates. Keep state changes in `src/run.js` or `src/battle.js` so repeated renders, pauses and the headless pilot behave consistently. Reuse the battle's seeded generator. |
| Controls | Feed named actions through `src/input.js` and `src/touch.js`. Keep held actions distinct from press and release edges. WASD or arrows steer, held J chains punches, horizontal movement plus J kicks, Space jumps and airborne J kicks. K tosses a bomb. Match touch equivalents, in-game help and public controls when mappings change. |
| Strike timing | Check `moves` in `src/battle.js`, shared reach and height in `src/motion.js` and displayed poses in `src/world.js`. The y coordinate controls lane position and z controls height. Test both facings, low and tall targets, one hit per target per strike and the sound on contact. |
| Rooms and bosses | `src/stages.js` defines floors, stages and rooms. Spaces separate waves and uppercase letters mark elites. Check `advance`, hazards and entry scenes. Pair `src/bosses.js` transitions with damage handling in `src/battle.js` and visible tells in `src/world.js`. Make warnings legible on mute and keep attacks readable before damage. |
| Story | `src/story.js` stores duration, shot, speaker and line. `src/cinema.js` draws the shot. `Run.storyStep` advances or skips. Keep story rewards and required state in the shared transition so skipping reaches the same gameplay. Use `src/audio.js` for punchy 16-bit music, crunchy impacts and short synthesized speech cues. Keep dialogue in text and achievement lines in `src/awards.js`. |
| Progress | `Run.retry` restarts the current fight at full health with three bombs and earned points intact. Use stable award IDs so repeat kills, crates and achievements cannot farm points. Preserve health pickups and bomb refills from enemies and crates. Keep full-run and stage records separate, including when storage is unavailable or malformed. |

When adding a stage or floor, check the stage list, menu counts, unlock limits, save compatibility, stage art selection and integration expectations together. A new room alone rarely needs those changes.

Add a focused case to `test/game.test.js` or `test/input.test.js` using existing fixtures. Run `npm test`. For pacing use `node qa/run.mjs` and sample an actual fight. Pilot timings help compare changes but do not establish human playtime.
