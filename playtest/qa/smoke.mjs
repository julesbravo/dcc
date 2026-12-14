import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,185))})
  page.on('request',r=>{if(!['file','data','blob'].includes(r.url().split(':')[0]))errors.push('Remote dependency')})
  await mkdir('.cache/screens',{recursive:true})
  const storage='dcc.floorOne.v1'
  async function wait(name,timeout=5000){
    await page.waitForFunction(n=>document.getElementById('status').textContent===n,name,{timeout})
    await page.waitForTimeout(110)
  }
  const key=async k=>{await page.keyboard.press(k);await page.waitForTimeout(64)}
  const shot=async name=>page.screenshot({path:'.cache/screens/real-'+name+'.png'})
  await page.goto(pathToFileURL(resolve('../Dungeon Crawler Carl.html')).href)
  await wait('title')
  await page.waitForTimeout(320)
  await shot('title')
  assert.equal(await page.evaluate(()=>typeof window.cabinet),'undefined')
  assert.equal(await page.locator('canvas').count(),1)
  await key('f')
  await page.waitForFunction(()=>!!document.fullscreenElement,null,{timeout:3500})
  await key('f')
  await page.waitForFunction(()=>!document.fullscreenElement,null,{timeout:3500})
  await key('ArrowDown');await key('Enter');await wait('select')
  await key('ArrowDown');await key('Enter');await wait('select')
  await key('Escape');await key('c');await wait('help')
  await key('Escape');await key('ArrowDown');await key('Enter')
  await wait('Seattle • 2:23 AM I cracked the window for a smoke.')
  await key('Enter');await wait('Da Tutorial Guild')
  await key('m')
  await page.keyboard.down('d');await page.waitForTimeout(1280)
  await shot('run')
  await page.keyboard.down('j');await page.waitForTimeout(369)
  await page.keyboard.up('d');await key('Space')
  await page.waitForTimeout(230);await shot('jump')
  await page.keyboard.up('j')
  await page.waitForTimeout(600);await key('k');await page.waitForTimeout(280);await shot('bomb')
  await key('Escape');await wait('pause');await shot('pause')
  await key('ArrowDown');await key('ArrowDown');await key('Enter');await wait('awards')
  await key('Escape');await wait('pause')
  await key('ArrowUp');await key('Enter');await wait('help')
  await key('Escape');await wait('pause')
  await key('Escape');await wait('Da Tutorial Guild')
  await key('Escape');await key('ArrowUp');await key('Enter');await wait('confirm')
  await key('Escape');await wait('pause')
  await key('ArrowUp');await key('Enter');await key('Enter');await wait('title')
  await page.reload();await wait('title')
  assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).muted,storage),true)
  await page.setViewportSize({width:1109,height:800});await page.waitForTimeout(310)
  const box=await page.locator('canvas').boundingBox()
  await page.mouse.click(box.x+box.width*.22,box.y+box.height*.735)
  await wait('Seattle • 2:23 AM I cracked the window for a smoke.')
  await page.mouse.click(435,425)
  await wait('Da Tutorial Guild')
  assert.deepEqual(errors,[])
  console.log('Browser passed',browser.version(),box)
}finally{await browser.close()}
