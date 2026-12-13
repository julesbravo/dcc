// Render actor contact sheets from the same animation selectors the game runs.
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFile,mkdir} from 'node:fs/promises'
await mkdir('.cache/screens',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage()
  await page.goto(pathToFileURL(resolve('.cache/test.html')).href)
  await page.waitForFunction(()=>!!window.cabinet)
  const helpers=await build({stdin:{contents:"import {drawCarl,drawCat} from './src/world.js';window.actors={drawCarl,drawCat}",resolveDir:process.cwd()},write:false,bundle:true})
  await page.addScriptTag({content:helpers.outputFiles[0].text})
  for(const early of [false,true]){
    const shot=await page.evaluate(early=>{
      const c=cabinet
      c.manual=true
      c.game.loop.sleep()
      const d=c.paint,ctx=d.c
      ctx.setTransform(1,0,0,1,0,0)
      d.rect(0,0,1280,720,'#443c57')
      const poses=[
        ...Array.from({length:8},(_,step)=>({walk:true,step})),
        ...['jab','cross','upper','toss'].flatMap(kind=>[.032,kind==='toss'?.17:.15].map(t=>({move:{kind,t}}))),
        ...[.05,.091,.18,.284,.315].map(t=>({move:{kind:'kick',t}})),
        {air:true,vz:239},{air:true,z:10,move:{kind:'fly',t:.14}},{air:true,vz:-300},
        ...[0,1,2,3].map(frame=>({time:frame/4.9})),{stun:.22},{stun:.06},{ko:.32},{ko:.69}
      ]
      poses.forEach((part,i)=>{
        const x=i%8*160+72,y=133+Math.floor(i/8)*149
        d.rect(x,y-120,1,124,'#897a94')
        d.rect(x-67,y,148,1,'#897a94')
        d.rect(x-67,y-58,148,1,'#594973')
        actors.drawCarl(d,{x,y,z:0,dir:1,...part},part.time||0,early)
      })
      for(let i=0;i<8;i++){
        const x=i*160+72,y=660
        d.rect(x,y-52,1,54,'#adaa99')
        d.rect(x-67,y,148,1,'#adaa99')
        actors.drawCat(d,{x,y,z:0,dir:1,step:i,walk:i<4,still:[.05,.8,2,4][i-4]},.21,!early,i===7,1.5)
      }
      return ctx.canvas.toDataURL().split(',')[1]
    },early)
    await writeFile('.cache/screens/poses'+Number(early)+'.png',Buffer.from(shot,'base64'))
  }
}finally{await browser.close()}
