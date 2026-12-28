const {chromium}=require('playwright'),path=require('path')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--allow-file-access-from-files','--enable-unsafe-swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1440,height:810}})
page.on('console',m=>console.log(m.text().slice(0,1500)))
page.on('pageerror',m=>console.error(m))
await page.goto(require('url').pathToFileURL(path.resolve(process.env.FINAL?'dist/index.html':'test.html')).href)
await page.waitForSelector('#boot',{state:'hidden',timeout:45000})
console.log(await page.evaluate(()=>{let g=document.querySelector('canvas').getContext('webgl2');return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}))
let shot=async(name)=>{await page.screenshot({path:name+'.jpg',quality:92})}
await page.waitForTimeout(500)
await shot('home')
if(process.argv[2]) await require('./'+process.argv[2])(page,shot)
}finally{await browser.close()}
})()
