// Run after node build.mjs --test. Inspect the landing, the catch and the
// foreground overlap at native game resolution, including in-between poses.
import {chromium,webkit} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {descent,pursuit} from '../src/motion.js'
import {scenes} from '../src/story.js'

const safari=process.env.BROWSER==='webkit'
const browser=await (safari?webkit:chromium).launch(safari?{headless:true}:{channel:'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(resolve('.cache/test.html')).href)
  await page.waitForFunction(()=>!!window.cabinet)
  await page.evaluate(()=>{
    const c=cabinet
    c.manual=true
    c.game.loop.sleep()
    c.run.playScene('snow',()=>{})
    c.paint.c.setTransform(2,0,0,2,0,0)
    c.paint.winter(2)
    window.plate=c.paint.c.getImageData(0,0,1280,720)
  })
  await mkdir('.cache/screens',{recursive:true})
  const shot=(n,t,x,y)=>({n,t,x,y,clock:scenes.snow.slice(0,n).reduce((sum,[span])=>sum+span,t)})
  async function sheet(name,frames,w,h,cols){
    const data=await page.evaluate(({frames,w,h,cols})=>{
      const out=document.createElement('canvas')
      out.width=w*cols
      out.height=h*Math.ceil(frames.length/cols)
      const ctx=out.getContext('2d'),c=cabinet,r=c.run
      for(const [i,{n,t,x,y,clock}] of frames.entries()){
        r.shot=n;r.beginShot();r.local=t;r.pageTime=clock
        c.redraw()
        ctx.drawImage(c.paint.c.canvas,Math.round(x*2-w/2),Math.round(y*2-h/2),
          w,h,i%cols*w,Math.floor(i/cols)*h,w,h)
      }
      return out.toDataURL().split(',')[1]
    },{frames,w,h,cols})
    await writeFile('.cache/screens/'+name+'.png',Buffer.from(data,'base64'))
  }
  const sprint=Array.from({length:8},(_,i)=>{
    const t=1.12+i*.051
    return shot(1,t,pursuit(t).x,253)
  })
  await sheet('rescue',[...sprint,...[.72,.81,.86,.88].map(t=>shot(2,t,351,248))],218,222,4)
  const descend=t=>{
    const {x,y}=descent(t/scenes.snow[5][0])
    return shot(5,t,x-6,y-14)
  }
  await sheet('descent',Array.from({length:20},(_,i)=>descend(i*.113)),248,260,5)
  await sheet('footfalls',Array.from({length:20},(_,i)=>{
    const frame=descend(1.17+i/60)
    return {...frame,y:frame.y+32}
  }),174,134,5)
  const masks=await page.evaluate(()=>{
    const c=cabinet,r=c.run
    function compare(t,x,y,w,h){
      r.shot=5;r.beginShot();r.local=t;r.pageTime=t+12.65
      c.redraw()
      const now=c.paint.c.getImageData(x,y,w,h).data
      let matching=0
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const a=4*(j*w+i),b=4*((j+y)*1280+i+x)
        if([0,1,2].every(k=>Math.abs(now[a+k]-plate.data[b+k])<4))matching++
      }
      return matching/(w*h)
    }
    return {
      rail:compare(0,1014,237,27,5),
      post:compare(.83,844,318,29,89),
      opening:compare(0,1018,280,69,77)
    }
  })
  console.log(safari?'WebKit':'Chrome',masks)
  assert.ok(masks.rail>.94&&masks.post>.94,'The near rail and post must cover Carl')
  assert.ok(masks.opening<.97,'Carl should be visible between the bars')
  // Compare with and without the discarded shoes. Their resting position
  // must leave Donut fully visible whether Carl waits or runs immediately.
  for(const x of [0,1]){
    const visible=await page.evaluate(x=>{
      const c=cabinet,r=c.run,d=c.paint
      r.reset();r.stage=0;r.fight(0)
      for(let frame=0;frame<60;frame++)r.step(1/60,{x,y:0,pressed:new Set()})
      const cat=r.battle.cat
      const aroundCat=()=>d.c.getImageData(2*cat.x-46,2*cat.y-74,92,82).data
      c.redraw()
      const before=aroundCat(),prop=d.prop
      let landed=false
      d.prop=function(i,...args){
        if(i===9){landed=true;return}
        prop.call(this,i,...args)
      }
      c.redraw()
      d.prop=prop
      const after=aroundCat()
      return landed&&before.every((value,i)=>value===after[i])
    },x)
    assert.ok(visible,'The clogs should land clear of Donut')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
