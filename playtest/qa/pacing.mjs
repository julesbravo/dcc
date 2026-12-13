// Real wall-clock playback. No fixed-clock fast-forward or manual frame draws.
// Report timings for diagnosis, not a pass threshold tied to this machine.
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(resolve('.cache/test.html')).href)
  await page.waitForFunction(()=>!!window.cabinet)
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>cabinet.run.screen==='story')
  await page.evaluate(()=>{
    const c=cabinet
    window.stalls=[]
    window.intervals=[]
    let last=performance.now(),state='',tints=0
    window.started={time:performance.now(),elapsed:c.run.elapsed}
    function frame(t){
      const dt=t-last
      last=t
      const b=c.run.battle
      if(dt>0)intervals.push(dt)
      const count=Object.keys(c.paint.tints).length
      const action=b?b.player.move?.kind||'-':c.run.beat[1]
      if(dt>=40)stalls.push([Math.round(dt),(b?b.clock:c.run.local).toFixed(2),state,action,tints,count])
      tints=count
      state=action
      window.raf=requestAnimationFrame(frame)
    }
    window.raf=requestAnimationFrame(frame)
  })
  const kb=page.keyboard
  if(!process.argv.includes('--intro')){
    await page.waitForTimeout(350)
    await kb.press('Enter')
  }
  await page.waitForFunction(()=>cabinet.run.screen==='play',undefined,{timeout:22000})
  await kb.down('d')
  await page.waitForTimeout(1100)
  await kb.down('j');await kb.press('Space')
  await page.waitForTimeout(1200)
  await kb.up('d')
  await page.waitForTimeout(620)
  await kb.press('k')
  await page.waitForTimeout(1200)
  await kb.down('s')
  await page.waitForTimeout(380)
  await kb.up('s');await kb.down('a')
  await page.waitForTimeout(990)
  await kb.up('a');await kb.up('j')
  await page.waitForTimeout(710)
  const metrics=await page.evaluate(()=>{
    cancelAnimationFrame(raf)
    const g=intervals.sort((a,b)=>a-b)
    return {frames:g.length,seconds:(performance.now()-started.time)/1000,
      gameSeconds:cabinet.run.elapsed-started.elapsed,
      p95ms:g[Math.floor(g.length*.95)].toFixed(1),maxMs:Math.round(g.at(-1)),stalls}
  })
  console.log(browser.version(),metrics)
  assert.ok(metrics.gameSeconds>0)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
