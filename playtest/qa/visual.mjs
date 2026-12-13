import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'
import sharp from 'sharp'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('console',msg=>console.log(msg.text().slice(0,200)))
page.on('pageerror',e=>console.error(e.message,e.stack?.slice(0,240)))
await page.goto(pathToFileURL(resolve('.cache/test.html')).href)
await page.waitForFunction(()=>window.cabinet?.run!=null,null,{timeout:9000})
await page.evaluate(()=>{cabinet.manual=true;cabinet.run.pageTime=1})
await mkdir('.cache/screens',{recursive:true})
async function snap(name,fn=()=>{},arg){
  await page.evaluate(fn,arg)
  const data=await page.evaluate(()=>{
    const c=window.cabinet
    c.redraw()
    return c.paint.c.canvas.toDataURL().split(',')[1]
  })
  const buffer=Buffer.from(data,'base64')
  await sharp(buffer).png().toFile('.cache/screens/'+name+'.png')
}
await snap('title')
await snap('help',()=>cabinet.run.page('help'))
await snap('select',()=>cabinet.run.page('select'))
for(const [sc,n,t] of [['snow',0,1.32],['snow',1,1.93],['snow',2,1.4],['snow',3,.72],['snow',4,1.4],['snow',5,1.2],['guild',0,1],['guild',4,1.1],['chopper',1,.7],['meadow',0,1],['stockpile',0,1.1],['stockpile',1,1.2],['stockpile',2,1.8],['gym',0,1.2],['gym',1,1.5],['gym',2,.3],['mercy',0,1],['finish',0,2.5],['finish',1,1.4],['finish',2,1.6]]){
 await snap(sc+n,([scene,num,time])=>{
    const r=cabinet.run;r.playScene(scene,()=>{});r.shot=num;r.beginShot()
    r.local=time;r.pageTime=num*2.7+time
 },[sc,n,t])
}
for(const [stage,index,dt] of [[0,0,2.75],[0,2,5],[1,1,3.33],[1,2,5],[1,5,4],[1,5,5.2],[2,0,3.65],[2,2,3.56],[2,4,4.5],[2,6,4],[3,4,6],[3,5,3.6],[3,5,6.5]]){
 await snap('fight'+stage+'-'+index+'-'+dt,([n,j,t])=>{
   const r=cabinet.run
   r.reset();r.stage=n;r.fight(j)
   for(let frame=0;frame<t*60;frame++)r.step(1/60,{x:frame<t*23&&!r.battle.room.chase?1:0,y:0,pressed:new Set()})
 },[stage,index,dt])
}
for(const name of ['pause','defeat','result','awards']){
 await snap(name,n=>cabinet.run.page(n),name)
}
await snap('trophies',()=>{
  const r=cabinet.run
  for(const name of ['STILL BREATHING','GROUP THERAPY','EXPRESS DELIVERY','GOBLIN BOWLING','UNPAID OVERTIME','PEDESTRIAN RIGHT OF WAY','READ THE ROOM','PERCUSSIVE MAINTENANCE','NOT TODAY, BACON'])
    r.achievement(name)
  r.page('awards')
})
console.log('complete')
} finally {await browser.close()}
