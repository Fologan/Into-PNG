// Reutiliza los píxeles de la portada. El juego vive en un iTXt estándar.
const fs=require('node:fs'),z=require('node:zlib'),crypto=require('node:crypto')
const assert=require('node:assert/strict')
const html=fs.readFileSync('dist/index.html')
const source=html.toString('utf8')
const cover=fs.readFileSync(process.argv[2]||'../../Into-PNG.png')
const header=cover.subarray(0,8)
assert.equal(header.toString('hex'),'89504e470d0a1a0a')
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
const prefix=Buffer.from('markdown\0\x01\0\0\0')
const pieces=[header]
let embedded=false,ended=false
for(let at=8;at+12<=cover.length;){
 const length=cover.readUInt32BE(at),end=at+length+12
 assert.ok(end<=cover.length,'Portada truncada')
 const type=cover.toString('ascii',at+4,at+8)
 const data=cover.subarray(at+8,end-4)
 assert.equal(z.crc32(cover.subarray(at+4,end-4)),cover.readUInt32BE(end-4),'CRC de '+type)
 if(type!=='iTXt'||data.toString('ascii',0,9)!=='markdown\0')pieces.push(cover.subarray(at,end))
 if(type==='IHDR'){
  assert.equal(at,8)
  const width=data.readUInt32BE(),height=data.readUInt32BE(4)
  const note=fs.readFileSync('nota.md','utf8').replace(/\r\n/g,'\n')
   .replace(/#xywh=0,0,\d+,\d+/,'#xywh=0,0,'+width+','+height)
   .replace('{{HTML}}\n\n',()=>source+'\n')
  const compressed=z.deflateSync(Buffer.from(note),{level:9})
  const block=Buffer.concat([Buffer.from('iTXt'),prefix,compressed])
  const extracted=z.inflateSync(block.subarray(4+prefix.length)).toString('utf8')
    .match(/^`{3}html #xywh=[\d,]+\n([\s\S]*?)\n`{3}$/m)
  assert.ok(extracted&&html.equals(Buffer.from(extracted[1])),'HTML incompleto')
  pieces.push(u32(block.length-4),block,u32(z.crc32(block)))
  embedded=true
 }
 at=end
 if(type==='IEND'){ended=true;break}
}
assert.ok(embedded&&ended,'PNG incompleto')
const png=Buffer.concat(pieces)
assert.ok(png.length<=2500000,'La portada con el juego supera 2,5 MB')
const hash=crypto.createHash('sha256').update(html).digest('hex')
const logo=source.match(/<div id="brand"[^>]+>\s*(<svg[\s\S]*?<\/svg>)/)[1]
const reader=fs.readFileSync('lector.html','utf8').replace('#HASH#',hash).replace('#SIZE#',String(html.length)).replace('#LOGO#',()=>logo)
fs.writeFileSync('dist/Into-PNG.png',png)
fs.writeFileSync('dist/extraer.html',reader)
console.log('PNG',png.length,'bytes. HTML verificado.')

