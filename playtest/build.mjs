import { build } from 'esbuild'
import { readFile,writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import {art} from './tools/art.mjs'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))

const fontDir = 'node_modules/@fontsource/press-start-2p/'
const talkDir = 'node_modules/@fontsource/jersey-10/'
const phaserDir = 'node_modules/phaser/'
const test = process.argv.includes('--test')
const bundled = await build({
  entryPoints: ['src/main.js'], bundle: true, write: false,
  format: 'iife', target: 'es2020', charset: 'utf8',
  define:{__QA__:String(test)}
})
const page = await readFile('src/shell.html', 'utf8')
const assets = {
  touchCSS: await readFile('src/touch.css','utf8'),
  touchHTML: await readFile('src/touch.html','utf8'),
  license: 'Original game code only. See https://github.com/julesbravo/dcc/blob/main/NOTICES.md for material outside this license.\n'
    + (await readFile('../LICENSE','utf8')) + '\nPhaser\n' + (await readFile(phaserDir+'LICENSE.md', 'utf8'))
    + '\nPress Start 2P\n' + (await readFile(fontDir+'LICENSE','utf8'))
    + '\nJersey 10\n' + (await readFile(talkDir+'LICENSE','utf8')),
  talk: await readFile(talkDir+'files/jersey-10-latin-400-normal.woff2','base64'),
  font: await readFile(fontDir+'files/press-start-2p-latin-400-normal.woff2','base64'),
  phaser: await readFile(phaserDir+'dist/phaser.min.js', 'utf8'),
  art: JSON.stringify(await art()),
  game: bundled.outputFiles[0].text
}
const html=page.replace(/@@(license|talk|font|phaser|game|art|touchCSS|touchHTML)@@/g, (_, name) => assets[name])
const out=test?'.cache/test.html':'../Dungeon Crawler Carl.html'
await writeFile(out,html)
console.log(out+'  '+(html.length/1048576).toFixed(1)+' MiB')
