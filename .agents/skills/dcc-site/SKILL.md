---
name: dcc-site
description: Maintain the Dungeon Crawler Carl fan homepage, public controls, art credits and offline distribution. Use for static packaging, Cloudflare Pages previews, GitHub deployment checks or an explicitly requested release of this repo.
---

# Fan site and static release

Work in `playtest/`. Keep the site free to play without sign-in. The homepage explains the game, and `/play/` opens it. Keep the large game payload out of the initial homepage load.

When writing in-world copy or choosing its tone, use a relevant book in `.agents/resources/books/` at the repository root if available. Otherwise, follow the dialogue and achievements in `src/story.js` and `src/awards.js`. Write original copy and keep instructions and credits straightforward.

## Edit the correct surface

- **Home** — Use `site/index.html` and `site/site.css`. Keep the Play link, keyboard and touch instructions, content warning, GitHub Issues feedback and art contribution links easy to find. Preserve keyboard focus, browser zoom and reduced motion. Gesture suppression belongs inside the game.
- **Voice and credit** — Credit Matt Dinniman and describe this as an unofficial fan game. Acknowledge AI-assisted code and artwork, the project's review process and the invitation for human artists. Describe open sourcing in the present tense. Use the root `NOTICES.md` for credits and license scope. The MIT grant covers original software and technical documentation. Keep third-party material and art terms distinct.
- **Game** — `build.mjs` bundles the playable HTML from `src/`, fonts and packed art. Preserve offline play. For title changes check the source selected by `tools/art.mjs`, the README image and both responsive covers. `tools/site.mjs` also extracts Donut, Carl's kick and the goblin from specific sheet frames.
- **Public boundary** — `tools/site.mjs` stages only the approved files into `dist/`. Preserve the size, file and link checks, `site/_headers` and `site/404.html`. Keep credentials, private book and reference files, QA builds, recordings and workspace contents outside the published tree. Keep hosting static. Paid services, server endpoints and changes to account limits are separate decisions.

## Verify locally

Use the Node version in `.node-version` and `npm ci` on a fresh clone.

1. Run `npm run check:site` to test and build. Inspect unexpected output errors before making changes to the file list.
2. Run `npm run preview:site` on loopback. From another terminal in `playtest/` run `npm run test:site` against the default `http://127.0.0.1:8787/`. For a different preview origin use `node qa/site.mjs <origin>`.
3. Inspect the desktop and mobile screenshots under `.cache/screens/`. Check the controls switcher, Play, first fight, pause and return. The suite also checks redirects, private paths returning 404, same-origin requests, the release hash and absence of `window.cabinet`. Stop only a preview you started for this task.

## When publication is requested

A push to upstream `main` triggers production. GitHub Actions checks the code and Cloudflare Pages builds independently from `playtest/`, publishing `dist/`. A green CI check alone does not verify the deployment.

Keep review and preview work local. For an authorized production release inspect the intended commit, branch, upstream and working tree. The existing `npm run publish:site` command tests, builds, pushes the committed HEAD to upstream main and waits for verification. For an already pushed release use `npm run verify:site` on its clean checkout. The verifier checks the homepage commit link, game SHA-256 and browser behavior. If it times out, inspect the deployment result and retry verification without pushing the same commit again. State whether results are local or live.
