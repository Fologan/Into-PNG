import {clamp} from './space'
import {tau,pi} from './models'
import {lanes,speedFor,tuning} from './battle'
export const pad=(n,l=2)=>String(n).padStart(l,'0')
export function instruments(game,touch){
 let {s,ship,shots,notes,target}=game
 const can=document.getElementById('hud'),ctx=can.getContext('2d'),cyan='#69eaff',amber='#ff934b',danger='#ff5946',white='#f7fcff',muted='#aec9db'
 let w,h,u,padding,X=x=>w*.5*(1+x),Y=y=>h*.5*(1-y)
 function resize(){
  w=innerWidth;h=innerHeight;padding=Math.max(13,Number.parseFloat(getComputedStyle(document.getElementById("top")).top)||0)
  let dpi=Math.min(2,devicePixelRatio);can.width=w*dpi;can.height=h*dpi;ctx.setTransform(dpi,0,0,dpi,0,0)
  u=w<=h?clamp(Math.min(w/466,h/882),.67,1.25):Math.max(.65,Math.min(w/1440,h/810))
 }
 resize()
 function label(t,x,y,z=18,c=white,align='center',type='Raj',tracking=1.4){
  ctx.fillStyle=c;ctx.textAlign=align;ctx.font=z*u+'px '+type;ctx.textBaseline='middle';ctx.letterSpacing=tracking*u+'px'
  ctx.shadowColor='#01050f';ctx.shadowBlur=6;ctx.shadowOffsetY=1
  ctx.fillText(t,x,y);ctx.shadowBlur=ctx.shadowOffsetY=0
 }
 function line(x1,y1,x2,y2,c,width=1.5){
  ctx.lineWidth=width*u;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
 }
 function arc(x,y,r,c,a=0,b=tau,width=1.5){
  ctx.lineWidth=width*u;ctx.strokeStyle=c;ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.stroke()
 }
 function rect(x,y,w,h,c){
  ctx.fillStyle=c;ctx.fillRect(x,y,w,h)
 }
 function plate(x,y,w,h,c){
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x+3*u,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w-3*u,y+h);ctx.lineTo(x,y+h);ctx.fill()
 }
 function marker(t){
  let {hp,maxhp,type}=t,a=game.view.sight(t);if(!a)return;let radius=a.radius
  let x=X(a.x),y=Y(a.y),r=radius*h/2,isBoss=!t.o,warning=t.dive||type==='rock'
  if(!isBoss&&!warning&&hp===maxhp)return
  let color=isBoss?amber:warning?danger:cyan
  if(isBoss){
   r+=9*u
   for(let j=0;j<4;j++){
    let k=j*pi/2
    arc(x,y,r,'#000814b0',k-.31,k+.31,4.2);arc(x,y,r,color,k-.31,k+.31,2.3)
   }
   label(type==='core'?'NÚCLEO':t.x<0?'TURBINA  01':'TURBINA  02',clamp(x,54*u,w-54*u),y-r-28*u,17,white)
  }else if(warning){
   r=Math.min(72*u,r+6*u)
   for(let j=0;j<3;j++)arc(x,y,r,amber,j*tau/3+s.clock,j*tau/3+s.clock+.62,2)
   label('!',x,y-r-31*u,21,amber)
  }
  let W=isBoss?(game.vertical()?83:134):44,H=isBoss?6:4
  rect(x-W*u/2-1,y-(r+14*u)-1,W*u+2,H*u+2,'#000916d9')
  rect(x-W*u/2,y-r-14*u,W*u*hp/maxhp,H*u,t.blast>0?white:color)
 }
 // Tap zones are equal thirds of the viewport even when the deck is visible.
 function altitude(){
  for(let i=1;i<3;i++){
   let y=h*i/3
   line(0,y,w*.117,y,'#a1e2ff60');line(w*.883,y,w,y,'#a1e2ff60')
  }
  let idx=game.steer.lane
  for(let j=0;j<3;j++){
   let y=Y(lanes[j]),lit=idx===j
   for(let side of [-1,1]){
    let x=side<0?9*u:w-9*u
    const c=lit?cyan:'#c2ebff88'
    line(x,y-(lit?20:6)*u,x,y+(lit?20:6)*u,c,lit?3:2)
    if(lit){
     line(x,y-9*u,x-7*u*side,y,c,2.35)
     line(x,y+9*u,x-7*u*side,y,c,2.35)
    }
   }
  }
 }
 function warning(a,inside,portrait){
  const x=inside?X((a.x-ship.x)*.63):X(a.x),y=inside?Y((a.y-ship.y)*.63):Y(a.y)
  const r=(13+30*(1-a.t))*u,dangerous=Math.hypot((ship.x-a.x)*game.view.camera.aspect,ship.y-a.y)<(a.dive?.267:.178)
  const c=dangerous?'#ff5741':'#ff9b4d',sign=a.side
  if(dangerous&&!portrait&&a.dive)label('¡EMBESTIDA!',x,y-52*u,19,danger)
  if(portrait){
   const yy=Y(a.y),sideX=sign<0?0:w
   const fog=ctx.createLinearGradient(sideX,0,sideX-sign*w*.34,0)
   fog.addColorStop(0,dangerous?'#ff30125c':'#ff6a1a29');fog.addColorStop(1,'#e53d1100')
   rect(sign<0?0:w*.66,yy-h*.072,w*.34,h*.144,fog)
   const px=sideX-sign*u*(24+14*a.t)
   for(let j=0;j<2;j++){
    const xx=px-sign*j*10*u
    for(let d of [-1,1])line(xx,yy+d*9*u,xx-sign*7*u,yy,c,3.5)
   }
   if(dangerous){
    const width=68*u
    label(a.dive?'¡EMBESTIDA!':'ESQUIVA',w/2,yy-61*u,17,'#ffe6cb','center','Raj',2.5)
    rect(w/2-width*.5,yy-49*u,width,3*u,'#52180e')
    rect(w/2-width*(1-a.t)*.5,yy-49*u,width*(1-a.t),3*u,c)
   }
  }
  if(a.t>.04&&x>=0&&x<=w&&y>=0&&y<=h){
   const spin=s.clock*2
   for(let j=0;j<2;j++){
    let begin=spin+j*pi
    arc(x,y,r,'#2b0904b0',begin,begin+pi*.8,5)
    arc(x,y,r,c,begin,begin+pi*.8,2.5)
   }
  }
 }
 function hud(){
  ctx.clearRect(0,0,w,h)
  let phase=s.phase,left=w*.027,top=h*.039,x=X(target.x),y=Y(target.y)
  if(phase==='dead')return
  const inside=game.view.inside,portrait=game.vertical()
  if(portrait)altitude()
  if(inside){left=w*.036;top=h*.048}
  if(!s.trick){
  if(inside){for(let b of game.targets()){let v=game.view.sight(b);if(v&&v.y<-.41)label("▼",X(clamp(v.x,-.78,.78)),h*.683,19,amber)}}
  if(s.pulse>0){
   let f=1-s.pulse/.68
   ctx.globalAlpha=1-f;arc(X(ship.x),Y(ship.y),f*w,cyan,0,tau,8);ctx.globalAlpha=1
  }
  for(let a of game.targets())marker(a)
  if(!inside&&!portrait)for(let n of notes){
   ctx.globalAlpha=Math.min(1,n.t*3);label(n.text,X(n.x),Y(n.y)-u*(30+58*(.82-n.t)),19,white,'center','Orbit',.3)
  }
  ctx.globalAlpha=1
  for(let a of shots)warning(a,inside,portrait)
  for(const a of game.foes)if(a.hp>0&&a.dive)warning({...a.end,side:a.side,t:a.dive,dive:true},inside,portrait)
  const lock=game.lock(),aim=lock&&game.view.sight(lock)
  if(aim){
   x=X(aim.x);y=Y(aim.y)
   let color=s.hit?white:lock?'#ffb657':cyan,r=(lock.type==='rock'?20:16)*u+s.arming*45*u
   ctx.shadowColor='#020617';ctx.shadowBlur=4
   for(let j=0;j<4;j++){
    let a=j*pi/2
    arc(x,y,r,color,a+.25,a+1.32,2.15)
    line(x+r*.68*Math.cos(a),y+r*.68*Math.sin(a),x+r*1.28*Math.cos(a),y+r*1.28*Math.sin(a),color,1.62)
    if(s.hit>0){a+=pi*.25;line(x+6*u*Math.cos(a),y+6*u*Math.sin(a),x+13*u*Math.cos(a),y+13*u*Math.sin(a),white,2.6)}
   }
   rect(x-2*u,y-2*u,4*u,4*u,'#fff');ctx.shadowBlur=0

  }
  }
  // Narrow, open sightlines around all navigation and combat indicators
  if(portrait){
   let inset=padding
   const x=w*.044
   label(pad(s.score,7),x,inset+11,18,white,'left','Orbit',1)
   for(let j=0;j<6;j++)plate(x+j*18*u,inset+26,16*u,6*u,j<s.hp?(s.hp<=2?danger:cyan):'#375064')
   if(s.multi>1)label('×'+s.multi,x+126*u,inset+11,18,amber,'left','Orbit')
  }else if(!inside){label('ESCUDO',left,top+9*u,16,cyan,'left','Raj',2.6)
  label(Math.round(100*s.hp/tuning.shield)+'%',left+194*u,top+9*u,16,white,'right','Orbit')
  for(let j=0;j<tuning.shield;j++){
   let a=left+j*33*u
   plate(a-1,top+24*u-1,31*u+2,10*u+2,'#05091aaf')
   plate(a,top+24*u,31*u,10*u,j<s.hp?(s.hp<=2?danger:cyan):'#384553')
  }
  }
  else {label('PUNTOS',left,top+6*u,15,muted,'left');label(pad(s.score,7)+(s.multi>1?'   ×'+s.multi:''),left,top+32*u,20,white,'left','Orbit',1)}
  if(!portrait)label('OLEADA  '+pad(s.wave),w*.5,top+12*u,21,white,'center','Orbit',3)
  let obj={fleet:'ELIMINA LA ESCOLTA    '+pad(s.destroyed)+' / '+pad(s.total),rotors:'DESTRUYE LAS TURBINAS',core:'DISPARA AL NÚCLEO',open:'ABRIENDO EL NÚCLEO',close:'ESCUDO DESACTIVADO',finale:'NODRIZA DESTRUIDA'}[phase]
  if(portrait){
   let y=Math.max(70,h*.088,padding+58*u)
   const task=phase==='fleet'?'ESCOLTA  '+pad(s.destroyed)+' / '+pad(s.total):obj
   label('OLEADA '+pad(s.wave)+'   /   '+task,w*.5,y,16,amber,'center','Raj',1.25)
  }else label(obj,w*.5,top+41*u,17,amber,'center','Raj',2.2)
  let right=w-left,bottom=h-.055*h
  if(!inside&&!portrait){label('PUNTOS',right,bottom-30*u,15,muted,'right','Raj',2.4)
  label(pad(s.score,7),right,bottom,27,white,'right','Orbit',2)
  if(s.multi>1){
   label('×'+s.multi,right-187*u,bottom,24,amber,'right','Orbit',1)
   rect(right-225*u,bottom+17*u,39*u*s.streak/2.9,2.5*u,amber)
  }
  let ready=s.energy>=100
  label('NOVA',left,bottom-22*u,18,ready?amber:cyan,'left','Raj',2)
  label(ready?(touch?'LISTA':'LISTA  [ SHIFT ]'):Math.floor(s.energy)+'%',left+195*u,bottom-22*u,16,white,'right','Raj')
  plate(left,bottom-5*u,195*u,8*u,'#1b354c')
  if(s.energy>2)plate(left,bottom-5*u,195*u*s.energy*.01,8*u,ready?amber:cyan)
  }
  if(s.trick)label(s.trick.dir===0?'LOOPING  360°':s.trick.dir<0?'TONEL  IZQUIERDO':'TONEL  DERECHO',w/2,h*.59,18,cyan,'center','Orbit',2)
  if(phase==='close'&&!s.trick&&s.age<1.85)label('RUMBO A LA NODRIZA',w/2,h*.62,portrait?18:25,white,'center','Orbit',portrait?2:4)
  if(phase==='finale'&&s.age>2.44){
   label('SECTOR  SUPERADO',w/2,h*.37,portrait?23:34,white,'center','Orbit',4)
   label('ESCUDO +2     /     VELOCIDAD ×'+speedFor(s.wave+1).toFixed(2),w/2,h*.437,portrait?15:19,cyan)
  }
  if(s.phase==='fleet'&&s.wave>1&&s.age<1.29)label(['ÓRBITA AZUL','LOS ANILLOS','MAR DE MAGMA'][(s.wave-1)%3],w*.5,h*.69,20,white,'center','Orbit',3)
 }
 return {resize,hud,clear(){ctx.clearRect(0,0,w,h)}}
}
