// Run after node build.mjs --test. Simulate the device at the browser boundary
// so Phaser still handles discovery, button values, axes and connection events.
import {chromium,webkit} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser=process.env.BROWSER==='webkit'?await webkit.launch():await chromium.launch({channel:process.env.BROWSER||'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
  const errors=[]
  page.setDefaultTimeout(5000)
  page.on('pageerror',e=>errors.push(e.message))
  await mkdir('.cache/screens',{recursive:true})
  await page.addInitScript(()=>{
    if(location.search==='?blocked'){
      Object.defineProperty(navigator,'getGamepads',{value(){throw new DOMException('Blocked','SecurityError')}})
      return
    }
    function device(){
      return {id:'Test controller',mapping:'standard',index:1,connected:true,axes:[0,0,0,0],
        buttons:Array.from({length:17},()=>({value:0,pressed:false})),timestamp:performance.now()}
    }
    let pad=device()
    Object.defineProperty(navigator,'getGamepads',{value:()=>[null,pad,null,null]})
    window.inputPad=(buttons,x,y)=>{
      pad.timestamp=performance.now()
      pad.axes=[x,y,0,0]
      pad.buttons.forEach((b,i)=>{b.pressed=buttons.includes(i);b.value=Number(b.pressed)})
    }
    window.connectPad=connected=>{
      const gamepad=connected?device():pad
      gamepad.connected=connected
      pad=connected?gamepad:null
      const event=new Event(connected?'gamepadconnected':'gamepaddisconnected')
      window.dispatchEvent(Object.assign(event,{gamepad}))
    }
  })
  const load=async(query='')=>{
    await page.goto(pathToFileURL('.cache/test.html').href+query)
    await page.waitForFunction(()=>window.cabinet?.run.screen==='title')
  }
  const screen=name=>page.waitForFunction(n=>cabinet.run.screen===n,name)
  const shot=name=>page.screenshot({path:'.cache/screens/controller-'+name+'.png'})
  const send=async(buttons=[],x=0,y=0)=>{
    const time=await page.evaluate(args=>{
      inputPad(...args)
      return cabinet.run.time
    },[buttons,x,y])
    await page.waitForFunction(t=>cabinet.run.time>t,time)
  }
  const tap=async button=>{await send([button]);await send()}
  await load()
  assert.ok(await page.evaluate(()=>cabinet.input.gamepad.getPad(1) instanceof Phaser.Input.Gamepad.Gamepad))
  await send([],0,.8)
  await page.waitForFunction(()=>cabinet.run.pageTime>.4)
  assert.equal(await page.evaluate(()=>cabinet.run.cursor),1)
  await send()
  await shot('title')
  await tap(0);await screen('select')
  await tap(1);await screen('title')
  await tap(12);await tap(0);await screen('help')
  await shot('help')
  await tap(1);await tap(13);await tap(9);await screen('story')
  await page.waitForFunction(()=>cabinet.run.local>.25)
  await tap(0)
  assert.equal(await page.evaluate(()=>cabinet.run.shot),1)
  await shot('story')
  await page.waitForFunction(()=>cabinet.run.local>.25)
  await page.touchscreen.tap(640,360)
  await page.waitForFunction(()=>cabinet.run.shot===2&&cabinet.paint.touch)
  await send([1]);await screen('play')
  await page.waitForFunction(()=>cabinet.run.battle.clock>.35)
  assert.equal(await page.evaluate(()=>cabinet.run.battle.player.bombs),3)
  assert.ok(await page.evaluate(()=>cabinet.paint.pad&&document.getElementById('touch').hidden))
  await send()
  await send([2],.8,-.6)
  await page.waitForFunction(()=>cabinet.run.battle.player.move?.kind==='kick')
  await shot('kick')
  await send()
  await page.waitForFunction(()=>!cabinet.run.battle.player.move)
  await send([1])
  await page.waitForFunction(()=>cabinet.run.battle.player.aim?.time>.3)
  assert.equal(await page.evaluate(()=>cabinet.run.battle.player.bombs),3)
  await shot('aim')
  await send()
  await page.waitForFunction(()=>cabinet.run.battle.player.bombs===2)
  await tap(9);await screen('pause')
  await shot('pause')
  await tap(9);await screen('play')
  await send([15,2])
  await page.evaluate(()=>connectPad(false))
  await screen('pause')
  assert.ok(await page.evaluate(()=>!cabinet.keys.held.size&&!cabinet.paint.pad))
  await page.evaluate(()=>connectPad(true))
  await tap(0);await screen('play')
  await page.keyboard.press('Escape');await screen('pause')
  assert.equal(await page.evaluate(()=>cabinet.paint.pad),false)

  // If the browser denies gamepad access, the game must still start.
  await load('?blocked')
  assert.ok(await page.evaluate(()=>!cabinet.input.gamepad))
  await page.keyboard.press('Enter');await screen('story')
  assert.deepEqual(errors,[])
  console.log('Controller checks passed',browser.browserType().name(),browser.version())
}finally{await browser.close()}
