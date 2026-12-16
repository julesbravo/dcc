// Exercise the actual release over HTTP without any game test hooks.
import {chromium,webkit} from 'playwright-core'
import {createHash} from 'node:crypto'
import {readFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const base=new URL(process.argv[2]||'http://127.0.0.1:8787/').origin
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const gameHash=sha(await readFile('../Dungeon Crawler Carl.html'))
const invite='https://discord.gg/ydv2H4cYEg'
const safari=process.env.BROWSER==='webkit'
const browser=safari?await webkit.launch():await chromium.launch({channel:'chrome'})
try{
  await mkdir('.cache/screens',{recursive:true})
  const visit=await browser.newContext({baseURL:base})
  for(const path of [
    '/.env','/playtest/.env','/.env.dev','/playtest/.env.dev','/.cache/preview-password',
    '/src/main.js','/wrangler.jsonc','/_headers','/play/missing','/Dungeon%20Crawler%20Carl.html',
    '/play/game.bin','/play/unlock.js','/play/crypto.js'
  ]){
    const result=await visit.request.get(path)
    assert.equal(result.status(),404,path)
    assert.ok((await result.text()).includes('Wrong turn'),path)
  }
  const release=await visit.request.get('/play')
  assert.equal(release.url(),base+'/play/')
  assert.equal(release.status(),200)
  assert.equal(sha(await release.body()),gameHash)
  assert.match(release.headers()['cache-control'],/no-store/)
  assert.match(release.headers()['content-security-policy'],/frame-ancestors 'none'/)
  await visit.close()
  for(const mobile of [false,true]){
    const kind=mobile?'mobile':'desktop'
    const viewport=mobile?{width:390,height:844}:{width:1440,height:900}
    const page=await browser.newPage({baseURL:base,viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
    page.setDefaultTimeout(12500)
    const errors=[],urls=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error'){console.error(e.text().slice(0,175));errors.push(e.text().slice(0,175))}})
    page.on('request',r=>{if(/^https?:/.test(r.url()))urls.push(new URL(r.url()))})
    const shot=(what,fullPage=false)=>page.screenshot({path:'.cache/screens/site-'+browser.browserType().name()+'-'+kind+'-'+what+'.png',fullPage})
    await page.goto('/')
    await page.evaluate(()=>document.fonts.ready)
    assert.equal(await page.locator('.links a[href="https://github.com/julesbravo/dcc/issues"]').count(),1)
    assert.doesNotMatch(await page.locator('meta[name=viewport]').getAttribute('content'),/maximum-scale|user-scalable/)
    const control=page.locator('.controls')
    assert.equal(await control.getAttribute('data-mode'),mobile?'touch':'keys')
    for(const width of (mobile?[320,375,430,760]:[768,1024,1366,1920])){
      await page.setViewportSize({...viewport,width})
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at '+width)
    }
    await page.setViewportSize(viewport)
    await page.evaluate(()=>Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()})))
    await shot('home',true)
    await page.locator('nav a[href="#how-to-play"]').click()
    for(const mode of ['touch','pad','keys']){
      await page.locator('button[data-mode='+mode+']').click()
      assert.equal(await control.getAttribute('data-mode'),mode)
      assert.equal(await page.locator('dd:visible').count(),9)
      const button={keys:'K',pad:'B',touch:'Bomb'}[mode]
      const bomb=await page.locator('dd:visible').nth(6).innerText()
      assert.equal(bomb.replace(/\s+/g,' '),'Hold '+button+' to aim. Release to throw.')
      if(mode==='pad'){
        assert.equal(await page.locator('dd:visible').nth(1).innerText(),'Left stick or D-pad')
        await control.screenshot({path:'.cache/screens/site-'+kind+'-controller.png'})
      }
    }
    assert.ok(!urls.some(u=>u.pathname.startsWith('/play')))
    const launch=page.locator('.launch')
    const play=launch.getByRole('link',{name:'Play Now',exact:true})
    const discord=launch.getByRole('link',{name:'Join the Discord'})
    assert.equal(await launch.locator('a').first().getAttribute('href'),'/play/')
    assert.equal(await discord.getAttribute('href'),invite)
    assert.ok(await discord.isVisible())
    assert.equal(await page.locator('.again').getAttribute('href'),'/play/')
    assert.doesNotMatch(await page.locator('body').innerText(),/early access|\?playtest|password/i)
    if(mobile)await play.tap()
    else await play.click()
    await page.waitForURL(base+'/play/')
    const waitStatus=pattern=>page.waitForFunction(p=>new RegExp(p,'i').test(document.getElementById('status')?.textContent),pattern)
    await waitStatus('^title$')
    assert.equal(await page.evaluate(()=>typeof window.cabinet),'undefined')
    await page.reload()
    await waitStatus('^title$')
    if(mobile){
      await page.setViewportSize({width:844,height:390})
      const b=await page.locator('canvas').boundingBox()
      await page.touchscreen.tap(b.x+b.width*.22,b.y+b.height*.73)
      await waitStatus('Seattle')
      await page.locator('.tools [data-action=accept]').tap()
      await waitStatus('Da Tutorial Guild')
      assert.ok(await page.locator('#pad').isVisible())
      for(const action of ['jump','attack','attack','special'])await page.locator('#actions [data-action='+action+']').tap()
      assert.equal(await page.evaluate(()=>visualViewport.scale),1)
      await shot('fight')
      await page.locator('.tools [data-action=back]').tap()
    }else{
      await page.keyboard.press('Enter')
      await waitStatus('Seattle')
      await page.keyboard.press('Enter')
      await waitStatus('Da Tutorial Guild')
      await page.keyboard.press('j')
      await shot('fight')
      await page.keyboard.press('Escape')
    }
    await waitStatus('^pause$')
    await page.goBack()
    await page.locator('nav').waitFor()
    if(!mobile){
      // Legacy invites should launch directly without keeping a code in the address bar.
      await page.goto('/play/?pw=ignored&from=dm#pw=expired&section=intro')
      await waitStatus('^title$')
      assert.equal(page.url(),base+'/play/?from=dm#section=intro')
      await page.goto('/play/?from=dm#pw=expired')
      await page.waitForURL(base+'/play/?from=dm')
    }
    assert.ok(urls.every(u=>u.origin===base))
    assert.deepEqual(errors,[])
    await page.close()
    console.log(browser.browserType().name(),kind,'passed')
  }
  console.log('Verified site, 404 handling and public game',gameHash)
}finally{await browser.close()}
