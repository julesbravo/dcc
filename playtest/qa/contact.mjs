// Play the same arc from either side, advance a single tick at a time and
// tile actual pixels from the game before, during and after the first hit.
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true})
try{
  const page=await browser.newPage()
  await page.goto(pathToFileURL(resolve('.cache/test.html')).href)
  await page.waitForFunction(()=>!!window.cabinet)
  await mkdir('.cache/screens',{recursive:true})
  for(const [name,target,action,dir,early] of [
    ['dropkick','g','jump',1,false],['reverse','g','jump',-1,true],['mouth','hoarder','jump',1,false],
    ['jacketLow','s','kick',1,true],['low','s','jab',1,false],['lowkick','s','kick',-1,false],['chain','g','jab',1,false],['chainJacket','g','jab',-1,true],['kick','g','kick',1,false]
  ]){
    const {shot,hit}=await page.evaluate(({target,action,dir,early})=>{
      const c=cabinet,r=c.run
      c.manual=true;c.game.loop.sleep()
      r.reset();r.stage=early?0:1
      r.fight(target==='hoarder'?5:0)
      const b=r.battle,p=b.player
      b.gate=0;b.timer=60;b.boxes=[];b.banner=0;b.clock=4;b.wall=4
      const air=action==='jump',high=!!b.boss
      Object.assign(p,{x:320-dir*44,y:267,dir})
      const e=b.boss||b.spawn(target,p.x+dir*(action==='kick'?94:52),p.y,'foe')
      e.dir=-dir;e.x=high?p.x+dir*91:e.x;e.y=p.y
      b.enter(e,high?'spew':'recover',1.5)
      const out=document.createElement('canvas')
      const w=370,h=air?352:244
      out.width=w*4;out.height=h*3
      const ctx=out.getContext('2d')
      let hit,frame=0
      for(let i=0;i<64;i++){
        const input={pressed:new Set(),x:!air&&action==='kick'?dir:0,y:0}
        if(air&&i===0)input.pressed.add('jump')
        if(i===(air?(high?4:23):0))input.pressed.add('attack')
        if(!air&&action==='jab')input.attack=true
        r.step(1/60,input)
        if(e.hp<e.max&&!hit)hit={tick:i,x:p.x,y:p.y,z:p.z,foe:e.state,hp:e.hp}
        const f=air?high?i-3:i-20:i
        if(frame<12&&f>=0&&f%(air?2:3)===0){
          c.redraw()
          ctx.drawImage(c.paint.c.canvas,640-w/2,570-h,w,h,frame%4*w,Math.floor(frame/4)*h,w,h)
          frame++
        }
      }
      return {shot:out.toDataURL().split(',')[1],hit}
    },{target,action,dir,early})
    await writeFile('.cache/screens/'+name+'.png',Buffer.from(shot,'base64'))
    console.log(name,hit)
    assert.ok(hit)
  }
}finally{await browser.close()}
