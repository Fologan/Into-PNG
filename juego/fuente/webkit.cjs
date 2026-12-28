// A functional WebKit check. This port on Windows is not a phone FPS benchmark.
const assert=require('node:assert/strict'),path=require('path')
;(async()=>{
 const browser=await require('playwright').webkit.launch({headless:true})
 try{
 const page=await browser.newPage({viewport:{width:414,height:896},deviceScaleFactor:2,isMobile:true,hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,300))}})
 await page.goto(require('url').pathToFileURL(path.resolve('test.html')).href)
 await page.waitForFunction(()=>!!window.qa,null,{timeout:70000})
 await page.evaluate(()=>qa.hold=true)
 await page.tap('#play')
 let advance=n=>page.evaluate(n=>{
  const {game:g}=qa
  for(let i=0;i<n;i++)qa.render(1/12)
  return [g.s.phase,g.s.score,g.steer.lane,qa.c.inside,qa.c.fx.wreck.chunks,qa.c.fx.wreck.chips,qa.c.gl.domElement.width,qa.c.gl.domElement.height]
 },n)
 console.log(await advance(10))
 await page.touchscreen.tap(56,715)
 let first=await advance(14)
 console.log(first)
 assert.ok(first[1]>0&&first[2]===2&&first[4]>0&&first[5]>0)
 await page.tap('#switch');await page.touchscreen.tap(118,157)
 let second=await advance(16)
 console.log(second);assert.ok(second[2]===0&&second[3])
 await page.screenshot({path:'webkit.jpg',quality:92})
 await page.tap('#pause');assert.equal(await page.evaluate(()=>qa.state),'pause')
 await page.tap('#stats');assert.equal(await page.locator('#meter').isVisible(),true)
 await page.tap('#again');assert.equal(await page.evaluate(()=>qa.state),'play')
 assert.equal(errors.length,0)
 }finally{await browser.close()}
})()
