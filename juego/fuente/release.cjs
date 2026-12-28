const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  for(const phone of [false,true]){
   const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:810},deviceScaleFactor:phone?1.5:1,isMobile:phone,hasTouch:phone,offline:true})
   let errors=[]
   await page.addInitScript(()=>{
    for(const name of ['play','playing','pause','error','stalled','waiting','loadedmetadata'])document.addEventListener(name,e=>{
      if(e.target.tagName==='AUDIO')console.log('audio',name,e.target.currentTime,e.target.duration,e.target.readyState,e.target.error?.message)
    },true)
   })
   page.on('pageerror',e=>{console.log(e);errors.push(e)})
   page.on('console',m=>console.log(m.text().slice(0,200)))
   await page.goto(require('url').pathToFileURL(path.resolve('dist/index.html')).href)
   await page.waitForSelector('#boot',{state:'hidden',timeout:60000})
   const shot=(name)=>page.screenshot({path:'live'+name+'.jpg',quality:94})
   assert.equal(await page.evaluate(()=>!!window.qa),false)
   assert.equal(await page.title(),'Into PNG')
   assert.equal(await page.locator('#brand').getAttribute('aria-label'),'Into PNG')
   await shot(phone?'HangarVertical':'Hangar')
   assert.equal(await page.locator('#turn').count(),0)
   await page.waitForTimeout(210)
   if(phone){
    await page.tap('#play')
    await page.waitForTimeout(1290)
    await shot('alert')
    await page.touchscreen.tap(68,670)
    await page.waitForTimeout(349)
    await shot('low')
    await page.tap('#switch');await page.waitForTimeout(360);await shot('seat')
    await page.touchscreen.tap(250,190)
    await page.tap('#pause')
   }else{
    await page.keyboard.press('Enter')
    await page.keyboard.press('KeyI')
    await page.waitForFunction(()=>/^\d+ FPS/.test(document.getElementById('meter').textContent))
    console.log('meter',await page.locator('#meter').innerText())
    await page.mouse.move(410,573);await page.waitForTimeout(430)
    await page.keyboard.down('ArrowUp');await page.waitForTimeout(150);await page.keyboard.up('ArrowUp')
    await shot('pc')
    await page.keyboard.press('KeyP')
   }
   const data=await page.locator('#overline').innerText();console.log('portrait',phone,data)
   assert.ok(Number(data.match(/(\d+) PTS/)[1])>0)
   assert.ok(await page.evaluate(()=>!performance.getEntriesByType('resource').some(e=>e.name.startsWith('http'))))
   console.log('audio check',await page.evaluate(()=>{const a=document.querySelector('audio');return [a.currentTime,a.readyState,a.paused,a.muted,a.duration]}))
   assert.ok(await page.evaluate(()=>document.querySelector('audio').currentTime>0))
   await page.click('#exit')
   assert.ok(Number(await page.locator('#best').innerText())>0)
   assert.equal(errors.length,0)
   await page.close()
  }
 }finally{await browser.close()}
})()
