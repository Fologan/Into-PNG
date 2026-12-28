const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true})
 let errors=[]
 page.on('pageerror',e=>{console.log(e);errors.push(e)})
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,400))})
 await page.goto(require('url').pathToFileURL(path.resolve('test.html')).href)
 await page.waitForSelector('#boot',{state:'hidden'})
 let shot=name=>page.screenshot({path:name+'.jpg',quality:95})
 await page.waitForTimeout(260)
 await shot('phome')
 await page.evaluate(()=>qa.hold=true)
 await page.tap('#play')
 const go=(t=0)=>page.evaluate(t=>{
   for(let i=0;i<Math.round(t*30);i++)qa.render(1/30)
   let {ship,steer,s,shots,view}=qa.game
   return [s.phase,+s.age.toFixed(2),s.fired,s.score,s.hp,steer.lane,+ship.y.toFixed(3),s.wave,shots.length,view.inside,qa.state]
 },t)
 console.log(await go(.69));await shot('pstart')
 console.log(await go(.79));await shot('palert')
 const tap=async(y,l)=>{
  await page.touchscreen.tap(77,y)
  let st=await go(.34);console.log(st);assert.equal(st[5],l);assert.ok(Math.abs(st[6]-[.532,-.025,-.608][l])<.02)
 }
 await tap(180,0);await shot('pup')
 await tap(648,2);await shot('pdown')
 await tap(370,1);await shot('pmid')
 await page.tap('#switch');console.log(await go(.38));await shot('pseat')
 await page.tap('#switch')
 let phases=new Set()
 for(let i=0;i<90;i++){
  let a=await go(.33)
  if(!phases.has(a[0])){
   phases.add(a[0]);console.log(a);await shot('p'+a[0])
   if(a[0]==='rotors'){
    console.log(await page.evaluate(()=>qa.game.targets().map(a=>a.coord)))
    await page.tap('#switch');await go(.12);await shot('ppilot');await page.tap('#switch')
   }
  }
  if(a[8])await page.touchscreen.tap(99,a[5]===2?175:668)
  if(a[7]>1){console.log(a);break}
  if(a[0]==='dead')throw Error('lost ship')
 }
 assert.ok(phases.has('core')&&phases.has('rotors')&&phases.has('finale'))
 assert.equal((await go())[7],2)
 await page.setViewportSize({width:844,height:390})
 await go(.3);await shot('wide')
 assert.equal((await go())[10],'play')
 await page.setViewportSize({width:320,height:568});await go(.21);await shot('small')
 assert.equal((await go())[10],'play')
 await page.tap('#pause');await shot('ppause');await page.tap('#exit');await page.evaluate(()=>qa.render(.1));await shot('psmallhome')
 assert.equal(errors.length,0)
 }finally{await browser.close()}
})()
