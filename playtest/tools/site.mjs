// Build only the public, static release. Never serve the source tree.
import {mkdir,readFile,readdir,writeFile,lstat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {coverPath} from './art.mjs'
import {buildPassword,protect} from './protect.mjs'

process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const game=await readFile('../Dungeon Crawler Carl.html')
if(!game.includes('window.ART=')||!game.includes('id="touch"')||!game.includes('if (false) window.cabinet = this;')||
   !game.subarray(-64).includes('</html>'))throw Error('Build the production game before publishing.')
const fontDir='node_modules/@fontsource/'
const files=new Map()
const add=async(path,source)=>files.set(path,await readFile(source))
const password=await buildPassword(process.env)
const {release:metadata,body:encrypted}=await protect(game,password)
const gate=(await readFile('site/unlock.html','utf8')).replace('@@release@@',JSON.stringify(metadata))
files.set('play/index.html',Buffer.from(gate))
files.set('play/game.bin',encrypted)
for(const file of ['unlock.js','crypto.js'])await add('play/'+file,'site/'+file)
for(const file of ['site.css','404.html','_headers'])await add(file,'site/'+file)
const revision=process.env.CF_PAGES_COMMIT_SHA||process.env.GITHUB_SHA||''
const release=/^[0-9a-f]{40}$/.test(revision)
  ? '<a href="https://github.com/julesbravo/dcc/commit/'+revision+'">Build '+revision.slice(0,7)+'</a>'
  : ''
files.set('index.html',Buffer.from((await readFile('site/index.html','utf8')).replace('<!-- release-link -->',release)))
for(const key of ['jersey-10','press-start-2p']){
  await add(key+'.woff2',fontDir+key+'/files/'+key+'-latin-400-normal.woff2')
  await add(key+'-license.txt',fontDir+key+'/LICENSE')
}
for(const width of [840,1672]){
  files.set('cover-'+width+'.webp',await sharp(coverPath).resize(width).webp({quality:92,smartSubsample:true}).toBuffer())
}
// Reuse individual frames from the same sheets as the game.
for(const [name,sheet,i] of [['donut','court',6],['kick','strikes',6],['goblin','gang',6]]){
  const art=JSON.parse(await readFile('.cache/'+sheet+'.json','utf8'))
  const [left,top,width,height]=art.frames[i]
  const sprite=sharp(Buffer.from(art.src.split(',')[1],'base64')).extract({left,top,width,height})
  if(name==='donut')files.set('icon.png',await sprite.clone().resize(96,96,{fit:'contain',background:'#100d21'}).png().toBuffer())
  files.set(name+'.webp',await sprite.webp({lossless:true}).toBuffer())
}
for(const [name,body] of files){
  if(body.length>25*1024**2||body.includes('NGROK_AUTHTOKEN')||body.includes('.env.dev')||body.includes('ngrok-free.dev')
    ||body.includes(password)||body.includes('window.ART='))
    throw Error('Unsafe or oversized output in '+name)
}
for(const dir of ['dist','dist/play']){
  await mkdir(dir,{recursive:true})
  const stat=await lstat(dir)
  if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('Unsafe build location')
  for(const entry of await readdir(dir,{withFileTypes:true})){
    if(dir==='dist'&&entry.name==='play'&&entry.isDirectory())continue
    const path=(dir==='dist'?'':'play/')+entry.name
    if(!entry.isFile()||!files.has(path)||(await lstat('dist/'+path)).nlink!==1)throw Error('Unexpected output '+path)
  }
}
for(const [name,body] of files)await writeFile('dist/'+name,body)
console.log('Published files staged locally:',files.size,'• game SHA-256',metadata.sha256)
