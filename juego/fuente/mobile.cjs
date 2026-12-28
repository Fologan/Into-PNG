// Same simulated input cadence and fixed rendering resolution for both builds.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const variant=process.argv[2]||'test',engine=process.argv[3]||'chromium'
;(async()=>{
 const browser=await require('playwright')[engine].launch(engine==='chromium'?{channel:'chrome',headless:true}:{headless:true})
 try{
 const page=await browser.newPage({viewport:{width:414,height:896},deviceScaleFactor:2,isMobile:true,hasTouch:true})
 const errors=[]
 page.on('pageerror',m=>{console.error(m.message);errors.push(m.message)})
 page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,500));errors.push(m.text())}})
 await page.addInitScript(()=>{window.seed=n=>{Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)};seed(3849)})
 const started=Date.now()
 await page.goto(require('url').pathToFileURL(path.resolve(variant+'.html')).href)
 await page.waitForFunction(()=>window.qa||/No se pudo/.test(document.getElementById('boot')?.textContent||''),null,{timeout:70000})
 const first=await page.evaluate(()=>{if(!window.qa)return document.getElementById('boot').textContent
  qa.hold=true
  const gl=qa.c.gl.getContext()
  return [gl.drawingBufferWidth,gl.drawingBufferHeight,gl.getParameter(gl.RENDERER)]
 })
 console.log(variant,engine,'loaded',Date.now()-started,first)
 assert.ok(Array.isArray(first))
 await page.evaluate(()=>{qa.game.start();qa.mode('play')})
 await page.evaluate(()=>{
 const {c,game:g}=qa,{s,ship,steer}=g,gl=c.gl,stat=gl.info
 stat.autoReset=false
 const raf=()=>new Promise(r=>requestAnimationFrame(r))
 const flush=()=>gl.getContext().readPixels(0,0,1,1,6408,5121,new Uint8Array(4))
 window.runScene=async(mode,count)=>{
  seed(8842);g.start()
  if(c.inside!==(mode!=='outside'))qa.camera()
  if(mode==='finale'){
   g.foes.forEach(a=>a.o.visible=false)
   s.phase='finale';s.chain=0;s.bang=false;s.age=0
  }
  let calls=[],tris=[],frames=[],maxShards=0,maxChunks=0
  flush();await raf()
  const start=performance.now()
  let last=start
  for(let i=0;i<count;i++){
   if(i>0)await raf()
   let now=performance.now()
   if(i>0)frames.push(now-last)
   last=now
   if(i===99||i===192)g.lane(i===99?2:0)
   stat.reset()
   qa.render(1/60)
   calls.push(stat.render.calls);tris.push(stat.render.triangles)
   const wreck=qa.c.fx.wreck
   if(wreck){maxShards=Math.max(maxShards,wreck.chips);maxChunks=Math.max(maxChunks,wreck.chunks)}
  }
  flush()
  const duration=performance.now()-start
  frames.sort((a,b)=>a-b)
  const mean=a=>Math.round(a.reduce((v,w)=>v+w)/a.length)
  return {mode,count,ms:+(duration/count).toFixed(2),p95:+frames[Math.floor(frames.length*.95)].toFixed(1),slow:frames.filter(t=>t>25).length,draws:mean(calls),triangles:mean(tris),programs:stat.programs.length,maxShards,maxChunks}
 }
 })
 const results=[]
 for(const mode of ['outside','pilot','finale']){
  await page.evaluate(m=>runScene(m,38),mode)
  const r=await page.evaluate(m=>runScene(m,m==='finale'?174:240),mode)
  console.log(JSON.stringify(r));results.push(r)
  await page.screenshot({path:variant+'-'+mode+'.jpg',quality:96})
 }
 fs.writeFileSync(variant+'-'+engine+'.json',JSON.stringify({engine,viewport:first,results},null,2))
 assert.equal(errors.length,0)
 }finally{await browser.close()}
})()
