---
name: dcc-playtest
description: Reproduce Dungeon Crawler Carl bugs and verify game changes with this repo's Node tests, Playwright runs, visual captures and manual play. Use for regressions, input parity, combat timing, frame pacing, saves and offline builds.
---

# Playtest Floor One

Start in `playtest/` with the Node version from `.node-version` and dependencies installed from the lockfile. Use `npm ci` for a fresh checkout. Record the build, browser, controls and shortest path to reproduce. Use an isolated browser profile when testing saves.

## Pick the right build

| Question | Run | Evidence |
| --- | --- | --- |
| Can the rules produce the bug? | `npm test` or `node --test --test-name-pattern="keyword" test/game.test.js` | Direct state assertions, including melee-only and mixed-input runs in the full suite. Use `test/input.test.js` for action edges. |
| Does balancing change completion? | `node qa/run.mjs` | Compare retries, completion, stuck rooms and fight times for the same pilot options. Check the outlier by hand. |
| Does the real browser progress? | `node build.mjs --test` then `node qa/integration.mjs` | An accelerated run, results, reload, stage select and replay. It checks the current 22 encounters and expected story order. |
| Are poses and impact aligned? | On the fresh test build, run `node qa/motion.mjs` and `node qa/contact.mjs` | Open `.cache/screens/poses0.png` and `poses1.png` and the affected contact sheets. Compare the reported hit tick to the visible contact. |
| Is motion smooth? | On the test build, run `node qa/pacing.mjs --intro` or omit `--intro` for combat | Compare frame intervals, stalls and simulated versus elapsed time. Watch normal speed as well. These metrics depend on the machine. |
| Does touch work? | On the test build, run `node qa/touch.mjs` | Check portrait, landscape, simultaneous input, rapid taps and pointer cancellation. |
| Does standalone play work? | `npm run build` then `node qa/smoke.mjs` | Test the root offline HTML with real keyboard and mouse input. It must run without remote dependencies or a public test hook. |

Browser scripts default to installed Chrome. Only `qa/touch.mjs` and `qa/site.mjs` explicitly select WebKit with `BROWSER=webkit` when its Playwright browser is available. Label emulated mobile checks accurately.

## Test the boundary that changed

- **Input** — Hold movement and attack together. Release one thumb, slide Jump to Attack, drag past Bomb and lose focus. Look for accidental bombs, stuck directions, lost taps or zoom. Check the translucent left pad and right buttons near both screen edges.
- **Story and saves** — Compare normal playback, single-shot advance, skip, pause and stage select. Retry with damage and zero bombs. Confirm full health, three bombs, unchanged points and no double-scoring. Verify records after reload and fallback with blocked storage.
- **Animation** — Use `node qa/visual.mjs` on a fresh test build for representative shots. For short defects use the [art skill's shot helper](../dcc-art-direction/SKILL.md#verify-in-motion). Inspect actual captures. A completed script alone cannot establish visual quality.

Keep the original failure case and repeat it on the fixed build. Give the room or shot, inputs, expected and observed behavior, checks run and any missing coverage. Keep large captures in ignored output. For public HTTP checks use the [site workflow](../dcc-site/SKILL.md).
