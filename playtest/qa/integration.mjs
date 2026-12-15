// Accelerated browser playthrough. The pilot drives the same action structure
// as the keyboard. Only the test build exposes the fixed simulation clock.
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const ready=()=>page.waitForFunction(()=>!!window.cabinet,undefined,{timeout:12000})
  await page.goto(pathToFileURL(resolve('.cache/test.html')).href)
  await ready()
  const helper=await build({stdin:{contents:"import {pilot} from './qa/pilot.js';window.pilot=pilot",resolveDir:process.cwd()},bundle:true,write:false})
  await page.addScriptTag({content:helper.outputFiles[0].text})
  await page.evaluate(()=>{
    const c=window.cabinet
    c.manual=true
    c.game.loop.sleep()
    window.log={screens:new Set(),rooms:[],scenes:new Set(),foes:new Set(),steps:0,draws:0,seen:new Set(),travel:0}
  })
  const report=await page.evaluate(()=>{
    const c=window.cabinet,r=c.run
    let current,i,previous=''
    for(let f=0;f<60*1800;f++){
      const b=r.battle
      if(r.screen==='play'){
        if(current!==b){
          current=b
          log.rooms.push([b.stage,b.index,b.room.name])
          log.seen.add(b.id)
        }
        const p=b.player
        if(![p.x,p.y,p.z,p.hp,p.bombs,b.cat.x,b.cat.y,b.cat.z,b.scroll,...b.mobs.flatMap(a=>[a.x,a.y,a.z,a.hp])].every(Number.isFinite))throw Error('Invalid actor position in '+b.room.name)
        if(p.bombs<0||p.bombs>3||p.hp<0||p.hp>120)throw Error('Invalid HUD')
        for(const e of b.mobs)log.foes.add(e.kind)
        if(b.travel)log.travel++
      }else if(r.screen==='story')log.scenes.add(r.scene)
      log.screens.add(r.screen)
      const state=r.screen+'-'+r.scene+'-'+r.shot+'-'+r.stage+'-'+r.index
      if(f%14===0||previous!==state){c.redraw();log.draws++}
      previous=state
      if(r.screen==='result')break
      if(f%10===0||!i||r.screen!=='play')i=pilot(r,{kicks:true})
      else i.pressed.clear()
      r.step(1/60,i)
      log.steps++
    }
    c.redraw()
    return {steps:log.steps,draws:log.draws,rooms:log.seen.size,attempts:log.rooms.length,seconds:Math.round(r.elapsed),
      travel:log.travel,scenes:[...log.scenes],foes:[...log.foes],retries:r.retries,screen:r.screen,score:r.points,save:r.data}
  })
  console.log(report)
  assert.equal(report.screen,'result')
  assert.equal(report.rooms,22)
  assert.deepEqual(report.scenes,['snow','guild','stockpile','mercy','pass','chopper','gym','meadow','finish'])
  assert.equal(report.foes.length,11)
  assert.ok(report.travel>0)
  assert.equal(report.save.unlocked,3)
  assert.equal(report.save.best,report.score)
  assert.equal(report.save.records.reduce((a,b)=>a+b),report.score)
  assert.ok(report.save.records.every(n=>n>0))
  await mkdir('.cache/screens',{recursive:true})
  const png=await page.evaluate(()=>cabinet.paint.c.canvas.toDataURL().split(',')[1])
  await writeFile('.cache/screens/verified-result.png',Buffer.from(png,'base64'))
  // Follow both ending links without leaving the test or selecting Play Again.
  await page.evaluate(()=>{
    window.destinations=[]
    window.open=url=>destinations.push(url)
  })
  await page.mouse.click(312,612)
  await page.mouse.click(312,660)
  assert.deepEqual(await page.evaluate(()=>destinations),['https://discord.gg/ydv2H4cYEg','https://dcc.julesbravo.com'])
  assert.deepEqual(await page.evaluate(()=>[cabinet.run.cursor,...cabinet.keys.edges]),[0])
  await page.reload()
  await ready()
  await page.keyboard.press('ArrowDown')
  await page.waitForFunction(()=>cabinet.run.cursor===1)
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>cabinet.run.screen==='select')
  assert.equal(await page.evaluate(()=>cabinet.run.cursor),3)
  assert.equal(await page.evaluate(()=>cabinet.run.data.best),report.score)
  await page.waitForTimeout(130)
  await page.screenshot({path:'.cache/screens/unlocked.png'})
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>cabinet.run.screen==='story'&&cabinet.run.scene==='meadow')
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>cabinet.run.screen==='play'&&cabinet.run.single&&cabinet.run.stage===3)
  assert.deepEqual(errors,[])
  console.log('Passed reload, stage select and replay')
}finally{await browser.close()}
