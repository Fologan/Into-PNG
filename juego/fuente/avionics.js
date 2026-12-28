import * as T from 'three'
const cyan='#73f1ff',teal='#217e9e',amber='#ff9c46',red='#ff4929',muted='#5597ac',white='#dcfbff',pi=Math.PI
export function instrument(id){
 const panel=document.createElement('canvas')
 panel.width=450;panel.height=223
 const d=panel.getContext('2d',{willReadFrequently:true});d.scale(panel.width/720,panel.height/356)
 const tex=new T.CanvasTexture(panel);tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.anisotropy=1;tex.minFilter=T.LinearFilter
 function text(s,x,y,size,color=cyan,align='center',font='Raj'){
  d.fillStyle=color;d.font=size+'px '+font;d.textAlign=align;d.textBaseline='middle';d.fillText(s,x,y)
 }
 function rect(x,y,w,h,c){d.fillStyle=c;d.fillRect(x,y,w,h)}
 function line(x,y,a,b,c=teal,w=2){d.strokeStyle=c;d.lineWidth=w;d.beginPath();d.moveTo(x,y);d.lineTo(a,b);d.stroke()}
 function ring(x,y,r,c=teal,w=2,a=0,b=2*pi){d.beginPath();d.arc(x,y,r,a,b);d.lineWidth=w;d.strokeStyle=c;d.stroke()}
 function bar(x,y,n,f,c){
  for(let j=0;j<n;j++)rect(x+j*352/n,y,352/n-6,28,j/n<f?c:'#133747')
 }
 function draw(g){
  let {s,ship,target}=g,t=s.clock||0
  rect(0,0,720,356,'#02111b')
  for(let x=0;x<720;x+=30)line(x,0,x,356,'#072331')
  for(let y=0;y<356;y+=30)line(0,y,720,y,'#072331')
  if(id===0){
   let hp=s.hp/6,c=hp<=.34?red:cyan
   for(let i=0;i<44;i++){
    let a=pi*(.73+i*.035)
    line(162+104*Math.cos(a),178+104*Math.sin(a),162+126*Math.cos(a),178+126*Math.sin(a),i<44*hp?c:'#13435a',8)
   }
   text('ESCUDO',162,141,33,muted)
   text(Math.round(100*hp)+'%',162,199,48,c,'center','Orbit')
   text('K–07',162,294,29,white)
   text('NOVA',327,63,39,amber,'left');text(Math.floor(s.energy)+'%',680,63,40,white,'right')
   bar(327,97,16,s.energy/100,amber)
   text('EVASIÓN',327,174,36,cyan,'left');text(s.boost>0?s.boost.toFixed(1)+' s':'LISTA',680,174,34,s.boost>0?amber:cyan,'right')
   bar(327,204,16,1-Math.min(1,s.boost/s.recharge),cyan)
   for(let k=0;k<6;k++)rect(326+k*60,277,52,18,k<s.hp?c:'#234350')
  }else if(id===1){
   let a=g.targets()
   d.save();d.translate(360,176)
   for(let j=0;j<4;j++)ring(0,0,36+j*38,j===3?cyan:teal,j===3?3:2)
   for(let i=0;i<48;i++){let q=i*pi/24;line(155*Math.cos(q),155*Math.sin(q),(i%4===0?168:161)*Math.cos(q),(i%4===0?168:161)*Math.sin(q),muted,3)}
   for(let i=0;i<8;i++){d.rotate(pi/4);line(0,0,145,0,teal,1.6)}
   d.save();d.rotate(t*2.45);for(let j=0;j<45;j++){line(0,0,147,0,'rgba(48,215,255,'+(.36-j*.008)+')',3);d.rotate(-.018)}d.restore()
   for(let e of a){
    let x=e.coord.x*144,y=-e.coord.y*109-15
    let f=e.type==='rock'?amber:'#ff5e33'
    rect(x-6,y-6,12,12,f);if(!e.o)ring(x,y,17,f,4)
   }
   let x=ship.x*144,y=-ship.y*109-15
   line(x-11,y+10,x,y-12,white,5);line(x+11,y+10,x,y-12,white,5);d.restore()
   text('RADAR',87,62,35,cyan)
   text(String(a.length).padStart(2,'0'),87,121,54,amber,'center','Orbit')
   text('OLEADA',618,60,35,cyan)
   text(String(s.wave).padStart(2,'0'),618,119,51,white,'center','Orbit')
   text('ARM',86,259,32,muted);text('LÁSER',86,293,32,s.kick?white:cyan)
   text('FCS',621,256,30,muted);text(g.lock()?'FIJO':'LIBRE',621,294,34,g.lock()?amber:cyan)
  }else{
   d.save();d.translate(177,177)
   ring(0,0,136,teal,6);ring(0,0,128,cyan,3)
   d.beginPath();d.arc(0,0,122,0,2*pi);d.clip()
   let pitch=ship.pitch+ship.tilt
   d.rotate(ship.roll+ship.spin);d.translate(0,Math.sin(pitch)*155)
   if(Math.cos(pitch)<0)d.rotate(pi)
   rect(-300,-310,600,310,'#09557a');rect(-300,0,600,310,'#4b2817')
   line(-160,0,160,0,white,5)
   for(let j=-6;j<=6;j++)line(j%2?-27:-47,j*33,j%2?27:47,j*33,white,3)
   d.restore();line(95,177,150,177,amber,9);line(204,177,259,177,amber,9);ring(177,177,11,amber,6)
   text('VELOCIDAD',350,52,32,muted,'left')
   text(Math.round(380*s.speed+870*s.warp+Math.abs(ship.vy)*9+(s.trick?109:0)),350,113,59,white,'left','Orbit')
   text('M/S',654,119,29,cyan)
   line(350,169,680,169)
   text('COTA',350,215,34,muted,'left')
   let alt=Math.round((ship.y+.35)*100)
   text((alt>=0?'+':'')+alt,350,281,54,cyan,'left','Orbit')
   for(let j=0;j<13;j++)rect(615,286-j*18,46,13,j/12<(ship.y+.84)/1.48?cyan:'#143947')
   text(ship.vy>.15?'▲':ship.vy<-.15?'▼':'–',682,178,35,amber)
  }
  for(let j=0;j<356;j+=5)rect(0,j,720,1,'#00101f75')
  tex.needsUpdate=true
 }
 return {tex,draw}
}
