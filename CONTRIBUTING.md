# Contributing to Floor One

You can help by testing a fight, improving the code or drawing a sprite. Check [open issues](https://github.com/julesbravo/dcc/issues) first so two people don’t redraw the same goblin.

## Send a change

1. Fork [julesbravo/dcc](https://github.com/julesbravo/dcc) and clone your fork. Create a branch with `git switch -c art/goblin-walk` or a name that describes your change.
2. Follow the [local setup](README.md#run-it-locally). Work in `playtest/`. Keep generated HTML, caches, personal files and credentials out of your commit.
3. Run `npm run check:site`. For gameplay changes, try the changed fight with keyboard and touch. Mention the browsers and devices you actually tested.
4. Push your branch with `git push -u origin HEAD` and open a pull request to `julesbravo/dcc:main`. Explain what you changed and why. Include a short clip for changes to movement, hit timing or animation.

Code contributions use the [MIT license](LICENSE). If you contribute art, tell us how to credit you and which license applies to your original work. See [credits and licensing](NOTICES.md). Please leave book files, scans and assets taken from other games out of issues and pull requests.

## First art task · Give the goblin a new walk

The first two rows of [gang.png](playtest/assets/gang.png) contain the standard goblin. Keep the image dimensions and the other two rows intact. Number cells from zero, left to right, across four columns.

| Action | Cells in playback order |
| --- | --- |
| Walk | 0, 1, 5, 1 |
| Windup and strike | 2, 3 |
| Idle | 4 |
| Hit and fall | 6, 7 |

Keep the feet on a consistent ground line, preserve the reach of the strike and check the silhouette against a dark wall. The current [art packer](playtest/tools/art.mjs) removes magenta, so check pink highlights after building. The animation choices live in [world.js](playtest/src/world.js).

Run `node build.mjs --test` followed by `node qa/contact.mjs` in `playtest/` with Chrome installed. Review the contact sheets in `.cache/screens/` and play the opening encounter at full speed. A before-and-after clip helps reveal sliding feet and attacks that connect too early.

## Report a bug

Include the room name, browser, input method, exact steps and what you expected. Avoid posting account details or private information. Progress is saved locally. Please don’t clear browser storage while investigating a save issue.
