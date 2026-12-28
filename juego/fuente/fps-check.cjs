const {webkit}=require('playwright')
;(async()=>{
 const b=await webkit.launch({headless:true})
 try{
 const p=await b.newPage({viewport:{width:414,height:896},deviceScaleFactor:2,isMobile:true,hasTouch:true,offline:true})
 p.on('pageerror',e=>console.log(e.message))
 await p.goto(require('url').pathToFileURL(require('path').resolve('dist/index.html')).href)
 await p.waitForSelector('#boot',{state:'hidden',timeout:60000})
 console.log(await p.evaluate(()=>{
 let g=document.querySelector('#game').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info')
 return [e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'hidden',g.getParameter(g.VERSION),g.getParameter(g.RENDERER),navigator.userAgent]
 }))
 await p.tap('#play');await p.tap('#pause');await p.tap('#stats');await p.tap('#again')
 let lane=0
 for(let i=0;i<10;i++){
  await p.waitForTimeout(870)
  console.log(i,await p.locator('#meter').textContent())
  if(i===4||i===8)await p.tap('#switch')
  await p.touchscreen.tap(95,[180,474,714][lane++%3])
 }
 }finally{await b.close()}
})()
