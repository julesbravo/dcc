// Run after node build.mjs --test. Exercise browser hit testing and pointer
// capture with real touch events, including more than one simultaneous contact.
import {chromium,webkit} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const safari=process.env.BROWSER==='webkit'
const browser=safari?await webkit.launch():await chromium.launch({channel:process.env.BROWSER||'chrome'})
try{
  await mkdir('.cache/screens',{recursive:true})
  const wide={width:844,height:390},tall={width:390,height:844}
  const page=await browser.newPage({viewport:wide,hasTouch:true,isMobile:true,deviceScaleFactor:2})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const screen=name=>page.waitForFunction(n=>document.querySelector('#touch').dataset.screen===n,name)
  const box=selector=>page.locator(selector).boundingBox()
  const point=async(selector,x=.5,y=.5)=>{
    const b=await box(selector)
    assert.ok(b,selector+' should be visible')
    return {x:b.x+x*b.width,y:b.y+y*b.height}
  }
  const tap=async(selector,x,y)=>{
    const p=await point(selector,x,y)
    await page.touchscreen.tap(p.x,p.y)
  }
  const tool=action=>tap('.tools [data-action='+action+']')
  const button=action=>'#actions [data-action='+action+']'
  const shot=name=>page.screenshot({path:'.cache/screens/mobile-'+name+'.png'})
  const state=()=>page.evaluate(()=>{
    const c=cabinet,b=c.run.battle
    return {held:[...c.keys.held.values()].sort(),pointers:c.touch.fingers.size,move:b.player.move?.kind,bombs:b.player.bombs,
      pressed:document.querySelectorAll('#touch .pressed').length}
  })
  await page.goto(pathToFileURL(resolve('.cache/test.html')).href)
  await screen('title')
  const checkScale=async()=>assert.equal(await page.evaluate(()=>visualViewport.scale),1)
  const viewport=await page.locator('meta[name=viewport]').getAttribute('content')
  assert.match(viewport,/maximum-scale=1\b/)
  assert.match(viewport,/user-scalable=no\b/)
  await checkScale()
  assert.equal(await box('#actions'),null)
  await tap('canvas',.22,.92);await screen('help')
  await tap('canvas');await screen('title')
  await tap('canvas',.22,.83);await screen('select')
  await tap('canvas',.27,.83);await screen('title')
  await tap('canvas',.22,.73);await screen('story')
  await page.waitForFunction(()=>cabinet.run.local>.21)
  await tap('canvas')
  await page.waitForFunction(()=>cabinet.run.shot===1)
  await tool('accept');await screen('play')
  await page.waitForFunction(()=>cabinet.run.battle.clock>.25)
  await tap(button('special'))
  await page.waitForFunction(()=>cabinet.run.battle.player.bombs===2)
  await tool('back');await screen('pause')
  assert.equal(await box('#actions'),null)
  await tool('mute');await page.waitForFunction(()=>cabinet.run.audio.muted)
  await tap('canvas',.5,.71);await screen('confirm')
  await tap('canvas',.61,.66);await screen('pause')
  await tap('canvas',.5,.39);await screen('play')

  // Stop the game clock only, so input edges and move timings can be inspected exactly.
  await page.evaluate(()=>{cabinet.manual=true;cabinet.game.loop.sleep()})
  const step=async(frames=1)=>page.evaluate(n=>{
    for(let f=0;f<n;f++)cabinet.run.step(1/60,cabinet.keys.frame())
    cabinet.redraw()
  },frames)
  const fight=async(stage=0,index=0,frames=18)=>page.evaluate(([stage,index,frames])=>{
    const c=cabinet
    c.run.stage=stage;c.run.fight(index)
    for(let f=0;f<frames;f++)c.run.step(1/60,c.keys.frame())
    c.redraw()
  },[stage,index,frames])
  await fight()
  // Fast taps must still reach the game once each, without starting browser zoom.
  await page.evaluate(()=>{
    window.zoomClicks=0
    document.querySelector('#actions').addEventListener('click',()=>window.zoomClicks++)
    for(const type of ['gesturestart','gesturechange','dblclick']){
      const e=new Event(type,{bubbles:true,cancelable:true})
      if(document.querySelector('canvas').dispatchEvent(e))throw Error(type+' not canceled')
    }
  })
  for(let n=0;n<5;n++){
    await tap(button('attack'))
    assert.ok(await page.evaluate(()=>cabinet.keys.edges.has('attack')))
    await step()
  }
  for(const surface of ['#pad','canvas','body']){
    const {x,y}=surface==='body'?{x:3,y:120}:await point(surface)
    await page.touchscreen.tap(x,y)
    await page.touchscreen.tap(x,y)
  }
  await checkScale()
  assert.equal(await page.evaluate(()=>window.zoomClicks),0)
  await fight()
  await tap(button('attack'));await step()
  assert.equal((await state()).move,'jab')
  await fight()
  await tap(button('jump'));await step(5)
  await tap(button('attack'));await step()
  assert.equal((await state()).move,'fly')
  if(!safari){
    const cdp=await page.context().newCDPSession(page)
    const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    const finger=async(id,...args)=>({id,...await point(...args)})
    const right=await finger(1,'#pad',.85,.5),upRight=await finger(1,'#pad',.82,.16)
    const hit=await finger(2,button('attack')),jump=await finger(2,button('jump'))
    const bomb=await finger(2,button('special'))
    const clear=async()=>{
      const s=await state()
      assert.deepEqual(s.held,[])
      assert.equal(s.pointers+s.pressed,0)
    }
    await send('touchStart',{id:1,x:392,y:180},{id:2,x:452,y:180})
    for(const spread of [60,100,150,210]){
      await send('touchMove',{id:1,x:422-spread,y:180},{id:2,x:422+spread,y:180})
    }
    await send('touchEnd')
    await checkScale()
    await fight()
    await send('touchStart',bomb)
    await step(30)
    assert.equal((await state()).bombs,3)
    await send('touchCancel')
    await step(15)
    await clear()
    assert.equal(await page.evaluate(()=>cabinet.run.battle.player.aim),null)
    assert.equal((await state()).bombs,3)
    await send('touchStart',right,bomb)
    await step(24)
    const target=await page.evaluate(()=>cabinet.run.battle.player.aim.target)
    await shot('aim')
    await send('touchEnd',bomb)
    await step(10)
    assert.deepEqual((await state()).held,['right'])
    assert.equal((await state()).bombs,2)
    assert.equal(await page.evaluate(()=>cabinet.run.battle.shots[0].tx),target.tx)
    await send('touchEnd')
    await clear()
    // If the browser loses capture without a cancel, a subsequent pointer
    // event with no buttons must cancel that contact, not arm a bomb throw.
    await fight()
    await send('touchStart',right,bomb)
    await step(21)
    await page.evaluate(()=>{
      for(const id of cabinet.touch.fingers.keys())document.body.dispatchEvent(new PointerEvent('pointermove',{
        pointerId:id,pointerType:'touch',bubbles:true,buttons:0
      }))
    })
    await step(15)
    await clear()
    assert.equal((await state()).bombs,3)
    assert.equal(await page.evaluate(()=>cabinet.run.battle.player.aim),null)
    await send('touchEnd')
    await fight()
    await send('touchStart',right)
    await step(39)
    await send('touchStart',right,hit)
    await step(5)
    assert.equal((await state()).move,'kick')
    assert.deepEqual((await state()).held,['attack','right'])
    await shot('kick')
    await send('touchEnd',hit)
    assert.deepEqual((await state()).held,['right'])
    await send('touchMove',upRight)
    assert.deepEqual((await state()).held,['right','up'])
    await send('touchMove',{...right,x:right.x+150})
    assert.deepEqual((await state()).held,['right'])
    await send('touchCancel')
    await clear()
    // A release at the edge of the game can reach the document instead of
    // the pad when pointer capture is interrupted by the browser.
    await fight()
    await page.evaluate(()=>{
      const b=cabinet.run.battle
      b.scroll=b.gate
      b.player.x=612
    })
    await send('touchStart',right)
    await step(2)
    assert.deepEqual((await state()).held,['right'])
    await page.evaluate(()=>{
      const [id]=cabinet.touch.fingers.keys()
      document.body.dispatchEvent(new PointerEvent('pointerup',{pointerId:id,pointerType:'touch',bubbles:true,buttons:0}))
    })
    await clear()
    await send('touchEnd')
    const left=await finger(1,'#pad',.15,.5)
    await send('touchStart',left)
    await step(3)
    assert.ok(await page.evaluate(()=>cabinet.run.battle.player.x<612),'reverse away from the wall without pausing')
    await send('touchEnd')
    await clear()
    await fight()
    await send('touchStart',right,jump)
    await step(8)
    await send('touchMove',right,hit)
    await step(3)
    assert.equal((await state()).move,'fly')
    await send('touchEnd')
    await clear()
    await fight()
    await send('touchStart',hit)
    await step(34)
    assert.equal((await state()).move,'upper')
    await page.setViewportSize(tall)
    await page.waitForFunction(()=>!cabinet.touch.fingers.size)
    await clear()
    await send('touchEnd')
  }else await page.setViewportSize(tall)
  await fight()
  assert.ok((await box('canvas')).y+(await box('canvas')).height < (await box('#pad')).y)
  await checkScale()
  await shot('portrait')
  await tool('back');await step();await screen('pause')
  await tap('#pad',.5,.83);await step()
  await tap('#menu-keys [data-action=accept]');await step();await screen('help')
  await tap('#menu-keys [data-action=accept]');await step();await screen('pause')
  await tap('#menu-keys [data-action=back]');await step();await screen('play')
  for(const viewport of [wide,{width:568,height:320},{width:320,height:568},{width:1024,height:768}]){
    await page.setViewportSize(viewport)
    await fight(1,5,205)
    for(const selector of ['#pad',button('attack'),button('jump'),button('special'),'.tools [data-action=back]']){
      const b=await box(selector)
      assert.ok(b.width>=44&&b.height>=44,selector+' size')
      assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=viewport.width+1&&b.y+b.height<=viewport.height+1,selector+' fits')
    }
    await fight(0,2)
    assert.equal(await box(button('special')),null)
  }
  await page.setViewportSize(wide)
  await fight()
  await page.evaluate(()=>{
    const c=cabinet
    for(let f=0;f<142;f++)c.run.step(1/60,{x:f<55?1:0,y:0,pressed:new Set()})
    c.redraw()
  })
  await shot('landscape')
  assert.deepEqual(errors,[])
  console.log('Touch controls passed',browser.browserType().name(),browser.version())
}finally{await browser.close()}
