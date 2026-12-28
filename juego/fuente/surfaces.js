import {plating} from './optics'
import * as T from 'three'
export function alloy(mat){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024
 const pen=canvas.getContext('2d')
 let seed=47091
 function r(){seed=(seed*16807)%2147483647;return seed/2147483647}
 function rect(x,y,w,h,g){
  pen.fillStyle='rgb('+g+','+g+','+g+')'
  pen.fillRect(x,y,w,h)
 }
 rect(0,0,1024,1024,42)
 function panel(x,y,w,h){
  let k=146+r()*93
  if((w>=128||h>=128)&&r()>.27){
   if((w>h||w===h&&r()<.5)&&w>=128){panel(x,y,w/2,h);panel(x+w/2,y,w/2,h)}
   else{panel(x,y,w,h/2);panel(x,y+h/2,w,h/2)}
   return
  }
  rect(x,y,w-3,h-3,31);rect(x,y,w-5,h-5,253)
  rect(x+3,y+3,w-9,h-9,k)
  if(r()<.36){
   let ww=w*.32,hh=h*.32
   rect(x+5,y+6,ww,hh,72);rect(x+6,y+7,ww-2,hh-2,k*.74)
   for(let j=0;j<ww-7;j+=5)rect(x+9+j,y+8,2,hh-5,k*.24)
  }
  for(let xx of [6,w-9])for(let yy of [6,h-9]){rect(xx+x,y+yy,2,3,k*.49);rect(xx+x,y+yy+3,2,1,255)}
  if(r()<.6){
   let n=Math.floor(1+r()*4)
   for(let j=0;j<n;j++)rect(x+w-13-j*6,y+h-12,4,4,65)
  }
  if(r()<.7)rect(x+w*.63,y+3,3,h-8,k*.72)
 }
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)panel(i*256,j*256,256,256)
 for(let j=0;j<9500;j++){
  let x=r()*1024,y=r()*1024
  pen.strokeStyle=r()>.68?'#ffffffe2':'#121212bd';pen.lineWidth=.38+r()*.68
  pen.beginPath();pen.moveTo(x,y);pen.lineTo(x+r()*4-2,y+r()**4*37);pen.stroke()
 }
 let im=pen.getImageData(0,0,1024,1024)
 for(let k=0;k<im.data.length;k+=4){
  let x=(k/4)%1024,y=k>>12,lum=im.data[k],z=lum+(r()+r()-1)*47
  im.data[k]=z
  im.data[k+1]=Math.min(254,lum*.54+r()*29+Math.sin(x*.02+y*.015)*27)
  im.data[k+2]=Math.min(228,lum*.725+30)+(r()-.5)*12
 }
 pen.putImageData(im,0,0)
 const map=new T.CanvasTexture(canvas);map.anisotropy=4;map.wrapS=map.wrapT=T.RepeatWrapping
 mat.map=mat.bumpMap=map;mat.bumpScale=.082;plating(mat)
}
export function uvProject(g){
 g.computeBoundingBox()
 let scale=g.boundingBox.max.x>6?.046:.221,a=g.attributes.position,n=g.attributes.normal,u=new Float32Array(a.count*2)
 for(let i=0;i<a.count;i++){
  let x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i))
  u[2*i]=(x>y&&x>z?a.getZ(i):a.getX(i))*scale
  u[2*i+1]=(y>z&&y>x?a.getZ(i):a.getY(i))*scale
 }
 g.setAttribute('uv',new T.BufferAttribute(u,2))
}
