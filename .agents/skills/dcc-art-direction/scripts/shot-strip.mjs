// Run from playtest/ so this uses the game's installed Playwright and QA build.
import {createRequire} from 'node:module'
import {access, mkdir, writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const [scene, shotArg, tickArg, ...extra] = process.argv.slice(2)
const index = Number(shotArg)
const start = tickArg === undefined ? null : Number(tickArg)
const isIndex = n => Number.isSafeInteger(n) && n >= 0
if (!/^[a-z][a-z0-9]*$/.test(scene || '') || !isIndex(index) || (start !== null && !isIndex(start)) || extra.length) {
  throw Error('Usage from playtest/: node <path>/shot-strip.mjs <scene> <shot index> [first tick at 60 Hz]')
}

const {scenes} = await import(pathToFileURL(resolve('src/story.js')))
const beat = Object.hasOwn(scenes,scene) && scenes[scene][index]
if (!beat) throw Error('Unknown scene or shot. See the zero-based entries in src/story.js.')
const last = Math.ceil(beat[0]*60 - 1e-8) - 1
if (start !== null && start > last) throw Error('Last tick for this shot is ' + last)
const count = Math.min(12, last - (start ?? 0) + 1)
const ticks = Array.from({length:count}, (_,i) =>
  start === null ? Math.round(i*last/Math.max(1,count-1)) : start+i)

const html = resolve('.cache/test.html')
try { await access(html) } catch { throw Error('First run node build.mjs --test in playtest/.') }
const {chromium} = createRequire(resolve('package.json'))('playwright-core')
const browser = await chromium.launch({channel:'chrome',headless:true})
try {
  const page = await browser.newPage({viewport:{width:1280,height:720}})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(pathToFileURL(html).href)
  await page.waitForFunction(() => !!window.cabinet?.run,null,{timeout:12000})
  const png = await page.evaluate(({scene,index,ticks,beat}) => {
    const c = window.cabinet, r = c.run
    c.manual = true
    c.game.loop.sleep()
    r.reset()
    let done = false
    r.playScene(scene,() => {done=true})
    const input = {x:0,y:0,pressed:new Set(),released:new Set()}
    const advance = () => r.step(1/60,input)
    // Play earlier shots too, preserving the scene clock and transition timing.
    for (let n=0; !done && r.shot<index && n<60*300; n++) advance()
    if (done || r.shot!==index || JSON.stringify(r.beat)!==JSON.stringify(beat))
      throw Error('Source and QA build disagree. Run node build.mjs --test again.')
    const out = document.createElement('canvas')
    out.width = Math.min(ticks.length,3)*640
    out.height = Math.ceil(ticks.length/3)*384
    const ctx = out.getContext('2d')
    ctx.fillStyle = '#0e0b22'
    ctx.fillRect(0,0,out.width,out.height)
    ctx.font = '15px monospace'
    ctx.fillStyle = '#fff5cc'
    let frame = 0
    for (const [i,tick] of ticks.entries()) {
      while (frame<tick) { advance(); frame++ }
      if (done || r.shot!==index) throw Error('Shot ended before tick ' + tick)
      c.redraw()
      const x = (i%3)*640, y = Math.floor(i/3)*384
      ctx.drawImage(c.paint.c.canvas,x,y,640,360)
      ctx.fillText(scene+' / '+index+' / '+beat[1]+'    '+tick+'f    '+r.local.toFixed(3)+'s',x+12,y+377)
    }
    return out.toDataURL('image/png').split(',')[1]
  },{scene,index,ticks,beat})
  if (errors.length) throw Error(errors.join('\n'))
  const dir = resolve('.cache/screens')
  await mkdir(dir,{recursive:true})
  const file = resolve(dir,scene+'-'+index+'-'+(start ?? 'overview')+'-'+Date.now()+'.png')
  await writeFile(file,Buffer.from(png,'base64'),{flag:'wx'})
  console.log(file)
} finally {
  await browser.close()
}
