const fs=require("fs"),esbuild=require("esbuild")
const read=f=>fs.readFileSync(f,"utf8"), b64=f=>fs.readFileSync(f).toString("base64")
let html=read("shell.html").replace(/@font\((\w+),(\d+)\)/g,(_,f,w)=>b64("node_modules/@fontsource/"+f+"/files/"+f+"-latin-"+w+"-normal.woff2"))
let code=esbuild.buildSync({entryPoints:["main.js"],bundle:true,write:false,minify:true,legalComments:"inline",define:{TESTING:JSON.stringify(!!process.argv.includes('--test'))}}).outputFiles[0].text
const packed=require('node:zlib').gzipSync(Buffer.from(code),{level:9})
if(require('fflate').strFromU8(require('fflate').gunzipSync(packed))!==code)throw Error('Error en la verificación del código comprimido')
const loader=esbuild.buildSync({entryPoints:['unpack.js'],bundle:true,minify:true,write:false}).outputFiles[0].text
let licenses=['three','@fontsource/rajdhani','@fontsource/orbitron','fflate'].map(d=>read('node_modules/'+d+'/LICENSE')).join('\n')
let out=html.replace('#CODE#',()=>packed.toString('base64')).replace('#BUNDLE#',()=>loader.replaceAll("</script","<\\/script")).replace("#MUSIC#",()=>b64('score.mp3')).replace("#LICENSES#",()=>licenses)
if(Buffer.byteLength(out)>2500000)throw Error('El juego supera los 2,5 MB')
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync(process.argv.includes('--test')?"test.html":"dist/index.html",out)
console.log('HTML',Buffer.byteLength(out),'bytes. JS',code.length,'->',packed.byteLength)

