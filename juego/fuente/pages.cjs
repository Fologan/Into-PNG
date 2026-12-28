// Serve the final HTML as a local Playwright fixture at a project subpath.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
;(async()=>{
 const file=path.resolve(process.argv[2]||'dist/index.html')
 const html=fs.readFileSync(file)
 assert.ok(html.length<=2500000)
 const url='https://example.invalid/into-png/'
 for(const engine of ['chromium','webkit']){
  const b=await require('playwright')[engine].launch({headless:true,...(engine==='chromium'?{channel:'chrome'}:{})})
  try{
   const p=await b.newPage({viewport:{width:414,height:896},deviceScaleFactor:2,isMobile:true,hasTouch:true})
   const extra=[],errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/*',route=>{
    const target=route.request().url()
    if(target===url)return route.fulfill({contentType:'text/html; charset=utf-8',body:html})
    extra.push(target)
    return route.abort()
   })
   await p.goto(url)
   await p.waitForSelector('#boot',{state:'hidden',timeout:60000})
   assert.equal(await p.title(),'Into PNG')
   assert.equal(await p.locator('#brand').getAttribute('aria-label'),'Into PNG')
   await p.context().setOffline(true)
   await p.tap('#play')
   await p.touchscreen.tap(70,718)
   await p.tap('#switch')
   await p.touchscreen.tap(33,148)
   await p.waitForTimeout(1150)
   await p.tap('#pause')
   const score=await p.locator('#overline').innerText()
   console.log(engine,score,'extra resources',extra,'errors',errors)
   assert.ok(Number(score.match(/(\d+) PTS/)[1])>0)
   assert.equal(extra.length,0)
   assert.equal(errors.length,0)
  }finally{await b.close()}
 }
})()
