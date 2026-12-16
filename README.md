# Dungeon Crawler Carl · Floor One

![Carl and Princess Donut charging through the dungeon](playtest/assets/title-v2.png)

You went outside to get the cat. Now you’re fighting goblins in your underwear.

An unofficial, single-player arcade game based on Matt Dinniman’s *Dungeon Crawler Carl*. Play Carl through a prologue and three stages with Princess Donut at your heels. The first floor has 22 encounters, three bosses and a dozen achievements. Expect strong language, pixel blood and Floor One spoilers.

[Play Now](https://dcc.julesbravo.com/play/) · [Join the Discord](https://discord.gg/ydv2H4cYEg) · [How to play](https://dcc.julesbravo.com/#how-to-play) · [Report a bug](https://github.com/julesbravo/dcc/issues) · [Contribute code or art](CONTRIBUTING.md) · [Credits and licensing](NOTICES.md)

## Run it locally

Use Node.js 22.24.0 and npm. From the repository root, run the following commands.

```sh
cd playtest
npm ci
npm run build
npm start
```

Open [the game on localhost](http://127.0.0.1:5186/). For offline play, open **Dungeon Crawler Carl.html** from the repository root after building. Best scores, unlocked stages and sound preferences stay in the current browser and origin. Reloading ends the current run.

## Controls

Connect a controller and press a button while the game has focus. The game uses [Phaser’s standard gamepad layout](https://phaser.io/oss/docs/api-documentation/class/input-gamepad-gamepad). Prompts use Xbox labels. On PlayStation, A is Cross, X is Square, B is Circle, Y is Triangle and Start is Options.

| Action | Keyboard | Controller | Touch |
| --- | --- | --- | --- |
| Start or select | Enter | A (or Start on the title screen) | Tap the choice |
| Move | WASD or arrow keys | Left stick or D-pad | Left D-pad |
| Punch combo | Hold J | Hold X | Hold Attack |
| Kick | Left or right + J | Left or right + X | Move sideways + Attack |
| Jump | Space | A | Jump |
| Flying kick | Space then J | A then X | Slide from Jump to Attack |
| Aim a bomb, release to throw | Hold K | Hold B | Hold Bomb |
| Next line / skip scene | Space or J / Enter | A / B | Tap scene / Skip |
| Pause or resume | Escape or P | Start / Menu | Pause / Resume |
| Back | Escape | B | Back |
| Retry after defeat | Enter or R | A on Retry Fight | Retry |
| Toggle sound | M | Y on title or pause | Speaker on title or pause |

Tap for a short throw or hold to sweep the arrow out and back. Release when it reaches your target. The blast circle turns red when you’re in it. Get clear before the bomb lands.

Line up your feet with the enemy’s. Break crates for health and bombs. If you go down, retry the encounter and keep your score. Turn a phone sideways for a bigger view.

After the guild, monsters occasionally drop a tiara in a purple ring. Walk over it to give Donut **Magic Missile** for 10 seconds. She fires from her eyes in the direction she’s facing. Each missile hits the first monster in its path.

## Website and checks

Run these commands from `playtest/`.

| Command | What it does |
| --- | --- |
| `npm test` | Checks combat, progression, saves and controls |
| `npm run build:site` | Builds the offline game, homepage and public files in `dist/` |
| `npm run check:site` | Runs the tests and builds the static release with file and size checks |
| `npm run preview:site` | Serves the built site at [127.0.0.1:8787](http://127.0.0.1:8787/) |
| `npm run test:site` | Checks the running preview in Chrome with desktop and mobile layouts |
| `node build.mjs --test` | Builds a separate local copy for the browser tests in `qa/` |
| `node qa/gamepad.mjs` | Tests the Phaser plugin with a simulated controller in Chrome after the test build |

The game uses Phaser and JavaScript. Most gameplay changes belong in [src](playtest/src). The [art packer](playtest/tools/art.mjs) processes the PNG sheets, and [the site builder](playtest/tools/site.mjs) stages only public assets. The homepage links to the standalone game at `/play/` so visitors download it only when they choose to play. The game runs entirely in the browser and needs no API key, password or player account.

GitHub Actions tests pull requests and pushes to `main` with read-only access. Cloudflare Pages runs `npm test && npm run build:site` from `playtest/` and publishes only `dist/`. Pushes to `main` update production. Every other branch in this repository gets a preview on push, even before a pull request opens.

To test a pull request, open the branch link in Cloudflare’s PR comment. It follows the latest successful build. Sign in through Cloudflare Access for the preview, then select **Play Now** on the homepage.

Pull requests from forks run the GitHub checks without a Cloudflare preview. To host your own fork, change the project name, domain and project links.

## Optional writing reference

If you own the *Dungeon Crawler Carl* EPUB, you can place it in `.agents/resources/books/` at the repository root. Create the folder if needed. Your agent can use the book to match the characters’ voices and comic timing when writing original dialogue and achievements. Git ignores everything in that folder.

## Help draw the dungeon

I used AI to build the game and create the initial artwork. I’m looking for artists who want to replace the generated sprites and backgrounds with hand-drawn pixel art. A good first project is [the standard goblin’s walk cycle](CONTRIBUTING.md#goblin-walk-cycle). Playtesters can help by reporting missed hits, awkward movement or controls that get in the way.

The original game code is available under the [MIT license](LICENSE). The [notices](NOTICES.md) explain how the art, underlying story, dependencies and fonts are handled.
