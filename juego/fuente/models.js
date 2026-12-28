import {canopy} from './optics'
import {alloy,uvProject} from './surfaces'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const pi=Math.PI,tau=2*pi, rand=(a,b)=>a+Math.random()*(b-a), V=(...a)=>new T.Vector3(...a)
export function group(p,x=0,y=0,z=0){let g=new T.Group;g.position.set(x,y,z);if(p)p.add(g);return g}
export function mesh(p,g,m,x=0,y=0,z=0){let o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
const dark=0x182032,carbon=0x0b101c,slate=0x38475d,steel=0x6e8296,ivory=0xb7c4c9,orange=0xff5a12,red=0xb11d20,ice=0x27cfff,hot=0xff3010,white=0xfff5d6
const hullMat=new T.MeshStandardMaterial({vertexColors:true,metalness:.46,roughness:.49,flatShading:true}),litMat=new T.MeshBasicMaterial({vertexColors:true})
alloy(hullMat)
const cube=new T.BoxGeometry(),cyls={},toruses={}
class Yard {
 constructor(){this.parts=[[],[]]}
 add(geo,c,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,l=false){
  let g=geo.index?geo.toNonIndexed():geo.clone()
  g.scale(sx,sy,sz).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,"ZYX"))).translate(x,y,z)
  g.deleteAttribute('uv');g.deleteAttribute('normal')
  let pos=g.attributes.position,n=pos.count,a=new Float32Array(n*3),col=new T.Color(c).multiplyScalar(l?2.26:1)
  for(let i=0;i<n;i++)col.toArray(a,i*3)
  if(this.section!==undefined)g.setAttribute('section',new T.BufferAttribute(new Uint8Array(n).fill(this.section),1))
  g.setAttribute('color',new T.BufferAttribute(a,3));this.parts[+l].push(g)
 }
 box(c,x,y,z,w,h,d,rz=0,ry=0,rx=0,l=false){this.add(cube,c,x,y,z,w,h,d,rx,ry,rz,l)}
 bar(...a){this.box(...a,...Array(10-a.length).fill(0),true)}
 tube(c,x,y,z,r,len,ratio=1,n=16,l=false){
  let key=ratio+":"+n;this.add(cyls[key]??=new T.CylinderGeometry(ratio,1,1,n),c,x,y,z,r,len,r,pi/2,0,0,l)
 }
 ring(c,x,y,z,r,t,l=true,n=40,arc=tau,rz=0){
  let key=[t/r,n,arc].join();this.add(toruses[key]??=new T.TorusGeometry(1,t/r,6,n,arc),c,x,y,z,r,r,r,0,0,rz,l)
 }
 plate(c,pts,y,thick,front=false,l=false){
  let s=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,front?z:-z)))
  let bevel=Math.min(.055,thick*.16)
  let g=new T.ExtrudeGeometry(s,{depth:thick-2*bevel,bevelEnabled:true,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel})
  this.add(g,c,0,front?0:y-thick/2+bevel,front?y-thick/2+bevel:0,1,1,1,front?0:-pi/2,0,0,l)
 }
 // octagonal fuselage sections, from nose to tail
 loft(c,rows,x=0){let verts=[],prev
  for(let [z,w,h,y] of rows){
   let row=Array.from({length:8},(_,i)=>{let a=tau*(i+.5)/8;return [x+Math.cos(a)*w,y+Math.sin(a)*h,z]})
   if(prev)for(let i=0;i<8;i++){let j=(i+1)%8;verts.push(...prev[i],...prev[j],...row[j],...prev[i],...row[j],...row[i])}
   prev=row
  }
  let g=new T.BufferGeometry;g.setAttribute("position",new T.Float32BufferAttribute(verts,3));this.add(g,c,0,0,0)
 }
 build(p){
  for(let i=0;i<2;i++)if(this.parts[i].length){
   let g=mergeGeometries(this.parts[i]);g.computeVertexNormals();uvProject(g)
   mesh(p,g,i?litMat:hullMat)
  }
  return p
 }
}
let glowMap
export const haloTexture=()=>glowMap??=radial()
function radial(){
 const c=document.createElement('canvas');c.width=c.height=128
 const x=c.getContext('2d'),grad=x.createRadialGradient(64,64,0,64,64,64)
 for(let [s,a] of [[0,1],[.07,.94],[.16,.52],[.31,.21],[.56,.065],[1,0]])grad.addColorStop(s,'rgba(255,255,255,'+a+')')
 x.fillStyle=grad;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)
}
export function glow(p,c,x,y,z,w,h=w,a=1){
 let o=new T.Sprite(new T.SpriteMaterial({map:glowMap??=radial(),color:c,opacity:a,depthWrite:false,blending:T.AdditiveBlending,transparent:true}))
 o.position.set(x,y,z);o.scale.set(w,h,1);p.add(o);return o
}
const clock={value:0}
function exhaust(jet){
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock},
 vertexShader:`varying vec2 v;varying vec3 n,e;void main(){v=uv;vec4 vp=modelViewMatrix*vec4(position,1.);e=-vp.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*vp;}`,
 fragmentShader:`uniform float clock;varying vec2 v;varying vec3 n,e;
 void main(){
 float angle=dot(normalize(e),normalize(n));
 float rim=smoothstep(.025,.82,angle);
 float h=v.y;
 float striation=.87+.08*cos(100.53*v.x+2.3*sin(h*17.-clock*5.))+.05*sin(144.5*v.x+h*27.+clock*13.);
 float plume=pow(max(0.,1.-h),1.7);
 float rings=pow(.5+.5*cos(52.*h-clock*6.),4.);
 float flame=pow(rim,1.12)*plume*striation*(.77+.11*rings);
 vec3 col=mix(vec3(.01,.21,1.2),vec3(.48,1.45,2.),pow(max(0.,1.-h),4.));
 gl_FragColor=vec4(col,flame);
 }`})
 let f=mesh(jet,new T.CylinderGeometry(.13,.34,2.66,48,1,true),m,0,0,1.29)
 f.rotation.x=pi/2
 for(let k=0;k<6;k++)glow(jet,k===0?0x22faff:0x006bfe,0,0,k*.31+.26,1.38-k*.117,1.42-k*.118,.41-.061*k)
}
function stencil(p,s){
 let c=document.createElement('canvas');c.width=384;c.height=152
 let pen=c.getContext('2d')
 pen.fillStyle='#0a1321';pen.font='900 116px Arial';pen.fillText('07',14,120)
 pen.fillRect(161,38,5,86);pen.fillRect(179,42,180,10)
 pen.font='900 32px Arial';pen.fillText('KEPLER',181,90)
 for(let i=0;i<9;i++)pen.fillRect(181+i*20,103,11,17)
 let g=new T.PlaneGeometry(.74,.29),q=g.attributes.position
 for(let i=0;i<q.count;i++){
  let z=.789-s*q.getX(i),y=.628+q.getY(i)
  q.setXYZ(i,s*(1.389+.65*y),y,z)
 }
 g.computeVertexNormals()
 let map=new T.CanvasTexture(c);map.anisotropy=8
 mesh(p,g,new T.MeshStandardMaterial({map,alphaTest:.44,side:T.DoubleSide,roughness:.32,metalness:.29}))
}
export function fighter(){
 let p=group(),b=new Yard
 b.loft(slate,[[-3.92,.03,.04,0],[-1.6,.48,.37,0],[.3,.71,.49,0],[1.7,.46,.33,0],[1.9,.02,.02,0]])
 b.loft(ivory,[[-3.84,.025,.03,.01],[-1.45,.44,.32,.115],[.46,.65,.48,.13],[1.46,.42,.31,.11],[1.7,.01,.02,.1]])
 // Raised panoramic glazing and its pressure frame
 const sphere=new T.SphereGeometry(1,68,40)
 const glass=mesh(p,sphere,canopy(),0,.539,-.509)
 glass.scale.set(.539,.673,1.497);glass.rotation.x=-.075
 let darkframe=mesh(p,sphere,new T.MeshStandardMaterial({color:0x263444,metalness:.83,roughness:.31}),0,.398,-.53)
 darkframe.scale.set(.61,.42,1.612)
 for(let [z,w] of [[-1.55,.035],[-1.39,.029],[.37,.034],[.48,.027]]){
  let circ=Math.sqrt(1-((z+.51)/1.497)**2)
  let frame=mesh(p,new T.TorusGeometry(1,w,8,56),new T.MeshStandardMaterial({color:0x515764,metalness:.69,roughness:.25}),0,.55+(z+.51)*.075,z)
  frame.scale.set(.546*circ,.69*circ,.786)
 }
 for(let s of [-1,1]){
  b.box(steel,s*.53,.572,-.53,.048,.042,2.15,0,0,-.075)
  b.bar(ice,s*.55,.614,-.31,.027,.014,.89)
  b.box(dark,s*.347,.47,-1.962,.11,.11,.74,s*.26,.11*s,.21)
  b.bar(ice,s*.36,.498,-1.99,.031,.021,.56,0,.11*s,.21)
 }
 b.loft(orange,[[.32,.305,.21,.57],[.48,.29,.216,.54],[1.43,.25,.14,.305],[1.61,.12,.05,.26]])
 for(let i=0;i<6;i++)b.box(carbon,0,.685-.042*i,.75+i*.115,.36,.025,.068,0,0,.31)
 b.tube(dark,0,0,1.66,.36,.42,.84,10)
 b.tube(steel,0,0,1.88,.25,.09)
 b.tube(carbon,0,0,1.95,.224,.09)
 b.bar(ice,0,0,2,.31,.055,.04)
 for(let s of [-1,1]){
  let wing=(c,pts,y,h)=>b.plate(c,pts.map(([x,z])=>[x*s,z]),y,h)
  wing(dark,[[.22,-1.95],[1.48,-.92],[3.95,1.21],[3.92,1.52],[1.18,1.29],[.29,.85]],-.035,.23)
  wing(ivory,[[1.16,-1.12],[3.84,1.19],[3.65,1.35],[2.3,1.15],[1.05,.5]],.079,.123)
  wing(orange,[[2.68,.19],[3.15,.56],[3.53,1.36],[3.02,1.28]],.155,.032)
  wing(slate,[[2.43,-.005],[2.54,.096],[2.91,1.28],[2.76,1.24]],.15,.03)
  wing(steel,[[1.44,.82],[2.23,1.22],[2.42,1.41],[1.47,1.34]],.069,.115)
  wing(orange,[[3.38,.77],[3.99,1.22],[3.95,1.52],[3.71,1.48]],.112,.12)
  for(let i=0;i<7;i++)b.box(carbon,s*(1.65+.073*i),.158,.32+.042*i,.039,.02,.63-i*.037,0,.36*s)
  for(let i of [0,1]){
   let x=s*(i?3.69:2.16),z=i?.89:.07
   b.tube(dark,x,0,z,.111,1.4,.8,8);b.tube(steel,x,0,z-.81,.066,.57)
   b.tube(carbon,x,0,z-1.17,.04,.58);b.tube(orange,x,0,z-.8,.075,.16)
   b.bar(ice,x,0,z+.72,.082,.077,.03)
   b.box(ivory,x,.052,z+.04,.165,.13,.68,0,0,-.06)
  }
  b.bar(ice,3.9*s,0,1.44,.19,.12,.14);glow(p,ice,3.91*s,0,1.55,.62,.44)
  let x=s*1.01
  b.loft(dark,[[-2.04,.17,.21,0],[-.68,.59,.55,0],[.79,.62,.57,0],[1.88,.51,.5,0]],x)
  b.loft(ivory,[[-1.94,.13,.13,.12],[-.74,.48,.36,.22],[.44,.58,.45,.16],[1.24,.48,.38,.125],[1.31,.38,.27,.1]],x)
  // Split compressor shrouds
  for(let j=0;j<12;j++){
   let a=tau*j/12,dx=Math.cos(a),dy=Math.sin(a)
   b.box(j%3?slate:steel,x+dx*.535,dy*.535,1.015,.08,.239,.44,a)
   b.box(carbon,x+dx*.574,dy*.574,.948,.022,.081,.26,a)
   b.bar(ice,x+dx*.587,dy*.587,1.01,.018,.029,.085,a)
   b.box(steel,x+dx*.544,dy*.544,1.36,.051,.196,.112,a)
  }
  for(let j=0;j<7;j++){
   b.box(0x2f3846,x,.567+j*.006,-.407+.088*j,.44,.091,.057,0,0,-.11)
   b.box(carbon,x,.61+j*.006,-.398+.088*j,.315,.012,.029)
  }
  for(let k of [-1,1]){
   b.box(steel,x+k*.312,.467,-.403,.045,.078,1.7)
   b.box(orange,x+k*.308,.508,-.29,.038,.066,1.02)
  }
  for(let j=0;j<5;j++){
   let xx=s*(2.62+j*.142)
   b.box(slate,xx,.003,1.36+j*.018,.119,.142,.24,0,-.14*s)
   b.bar(j===3?0xff2f01:ice,xx,0,1.48+j*.018,.084,.038,.025)
  }
  b.tube(steel,x,0,1.28,.517,.32,.98,12)
  b.tube(dark,x,0,1.51,.53,.29,.91,16)
  b.ring(orange,x,0,1.48,.509,.032,false)
  b.tube(carbon,x,0,1.88,.485,.55,.81)
  for(let k=0;k<16;k++){
   let t=k*tau/16
   b.box(k%2?steel:slate,x+Math.cos(t)*.457,Math.sin(t)*.457,1.875,.074,.153,.47,t,.18)
  }
  b.ring(steel,x,0,2.14,.385,.038,false,16)
  b.ring(ice,x,0,2.16,.321,.037)
  b.ring(0x0398ff,x,0,2.18,.259,.025)
  b.ring(white,x,0,2.18,.173,.028)
  b.tube(0x99ffff,x,0,2.16,.161,.04,1,32,true)
  for(let k=0;k<32;k++){
   let a=tau*k/32
   b.box(k%2?slate:carbon,x+.365*Math.cos(a),.365*Math.sin(a),2.196,.056,.049,.215,a,.2)
   if(k%2)b.bar(ice,x+.344*Math.cos(a),.344*Math.sin(a),2.29,.04,.027,.053,a)
  }
  b.box(orange,x+s*.394,.369,.21,.106,.132,1.52,-s*.44)
  // Canted swept rudders with separate ceramic tiles and luminescent navigation rails
  let fin=(c,pts,depth=.08,offset=0)=>{
   let shp=new T.Shape(pts.map(([z,y])=>new T.Vector2(-s*z,y)))
   let g=new T.ExtrudeGeometry(shp,{depth,bevelSize:.012,bevelThickness:.012,bevelSegments:2})
   b.add(g,c,s*(1.32+offset-depth*.5),0,0,1,1,1,0,s*pi/2,0)
   let pos=b.parts[0].at(-1).attributes.position
   for(let i=0;i<pos.count;i++)pos.setX(i,pos.getX(i)+s*.65*pos.getY(i))
  }
  fin(carbon,[[-.65,.21],[.76,1.25],[1.28,1.25],[1.36,.15]])
  fin(ivory,[[-.37,.345],[.78,1.175],[1.2,1.175],[1.25,.353]],.107)
  fin(orange,[[.5,.951],[.795,1.18],[1.207,1.18],[1.21,.953]],.126)
  fin(dark,[[.39,.86],[.44,.9],[1.21,.91],[1.21,.87]],.126)
  for(let j=0;j<4;j++)b.bar(ice,s*(1.32+.65*(.58+j*.15)),.58+j*.15,1.33,.081,.042,.07,-s*.55)
  b.box(steel,s*2.92,.05,1.53,.8,.063,.22,0,-.11*s)
  let jet=group(p,x,0,2.22)
  glow(jet,0x008cff,0,0,0,2.64,2.43,.74)
  glow(jet,0x37eaff,0,0,.08,3.72,.22,.92)
  glow(jet,0xb5ffff,0,0,.19,.63)
  stencil(p,s)
  exhaust(jet);p.userData.clock=clock
  p.userData.jets??=[];p.userData.jets.push(jet)
 }
 return b.build(p)
}
export function drone(){
 let p=group(),b=new Yard
 b.section=0
 b.loft(slate,[[-1.65,.05,.1,0],[-.71,.55,.47,0],[.71,.56,.45,.11],[1.48,.04,.07,0]])
 b.section=1
 for(let k=0;k<8;k++){
  let r=k*pi/4;b.box(steel,.42*Math.cos(r),.42*Math.sin(r),1.12,.22,.191,.27,r+.29)
 }
 b.ring(0xe85117,0,0,1.28,.39,.028,true,16)
 b.tube(carbon,0,0,1,.49,.27,.66,8)
 b.tube(hot,0,0,1.16,.261,.11,1,10,true)
 b.bar(white,0,0,1.24,.35,.095,.09)
 for(let s of [-1,1]){
  function wing(c,pts,z,d){b.plate(c,pts.map(([x,y])=>[x*s,y]),z,d,true)}
  const id=s<0?2:7
  b.section=id
  wing(dark,[[.15,.35],[1.98,.97],[1.53,.21],[1.86,-.84],[.86,-.26],[.15,-.12]],-.08,1.03)
  b.section=id+1
  wing(red,[[.44,.31],[1.94,.97],[1.56,.33],[.75,.08]],.51,.19)
  b.section=id+2
  wing(steel,[[.53,-.05],[1.34,-.02],[1.81,-.82],[.92,-.38]],.5,.19)
  for(let k=0;k<6;k++){
   b.box(k%2?slate:dark,s*(.64+.123*k),-.083-.048*k,.67,.097,.344,.28,-s*.21)
   b.bar(hot,s*(.64+.123*k),-.126-.048*k,.82,.067,.115,.015,-s*.21)
  }
  b.section=id+3
  wing(steel,[[.68,.56],[2.14,1.05],[1.81,.72],[.93,.41]],.44,.12)
  b.section=id+4
  b.tube(steel,s*1.39,.078,1.13,.171,.32,.69,8)
  b.tube(hot,s*1.39,.078,1.31,.084,.042,1,12,true)
  b.box(0x621727,s*1.36,.08,.26,.32,.26,1.76,-s*.34)
  b.bar(hot,s*.955,.17,.67,.82,.067,.043,.32*s)
  b.bar(0xff4824,s*1.36,.08,1.165,.24,.13,.05)
 }
 b.build(p);glow(p,0xff1704,0,0,1.38,3.37,1.91,.88);glow(p,0xff3708,0,0,1.4,6,.28);return p
}
export function flagship(){
 let p=group(),b=new Yard,parts=[]
 for(let s of [-1,1]){
  let slab=(c,pts,z,d)=>b.plate(c,pts.map(([x,y])=>[x*s,y]),z,d,true)
  slab(dark,[[0,13],[14,10],[32,10],[48,6],[72,3],[81,0],[51,-5],[28,-9],[10,-10],[0,-16]],-3,14)
  slab(slate,[[0,14],[10,14],[20,10],[45,9],[66,5],[79,2],[61,2],[28,5],[0,6]],1,8)
  slab(steel,[[0,14.5],[10,14.5],[19,10.3],[10,10],[0,12]],1,9)
  slab(slate,[[1,-17],[15,-10],[31,-9],[44,-6],[71,-4],[58,-2],[21,-2],[0,-9]],1,10)
  slab(carbon,[[1,8],[14,10],[30,7],[59,3],[68,0],[34,-4],[4,-8]],5,4)
  slab(slate,[[4,8],[12,6],[18,1],[15,-7],[5,-9]],6,6)
  slab(slate,[[29,7],[45,5],[56,3],[42,3],[30,1]],6,6)
  slab(slate,[[27,-6],[48,-4],[56,-2],[34,-1]],6,6)
  slab(steel,[[31,7],[45,5.5],[57,3],[40,5]],9.1,.2)
  slab(red,[[33,5],[37,4.7],[40,3],[36,3.2]],9.1,.24)
  slab(slate,[[31,8],[36,15],[39,15],[41,8]],-2,4)
  slab(dark,[[18,-6],[23,-14],[25,-13],[31,-6]],-2,6)
  for(let side of [-1,1]){
   for(let i=0;i<29;i++){
    let x=(.45+i*1.43)*s,abs=Math.abs(x),y=side*(abs<13?11.46-abs*.16:8.65-abs*.065)
    let w=rand(.47,1.24),z=abs<13?6.05:6.64
    b.box(i%3?dark:slate,x,y,z,w,rand(.37,1.05),rand(.54,1.54))
    b.bar(i%5?0x82cdff:0xff7129,x,y,z+.83,w*.61,.085,.08)
    if(i%3===0)b.bar(0xff6622,x,y-.22,z+.79,w*.75,.09,.16)
   }
  }
  for(let i=0;i<10;i++){
   let x=s*(.48+i*.93)
   b.box(i%3?slate:dark,x,13.55,6,.82,1.15,2)
   b.bar(i%3?0xffae63:0xcceeff,x,13.46,7.05,.68,.125,.16)
   b.box(dark,x,-11.37,6,.76,1.85,1.3)
   b.bar(0xff3615,x,-11.47,6.87,.55,.11,.1)
  }
  for(let i=0;i<13;i++){
   let x=rand(1,15),y=12+(15-x)*.19
   b.box(i%3?dark:steel,x*s,y,0,rand(.3,1.4),rand(1,4),rand(.6,4))
   if(i%3===0){b.box(steel,x*s,y+2,0,.13,4,.15);b.bar(hot,x*s,y+4,0,.22,.34,.22)}
  }
  for(let k=0;k<60;k++){
   let x=rand(3,65),y=(Math.random()<.5?1:-1)*((68-x)*.14+rand(.3,3))
   b.box(k%2?slate:dark,x*s,y,rand(1,4),rand(.27,2.9),rand(.4,2.3),rand(2,4))
  }
  for(let k=0;k<145;k++){
   let x=rand(2,52),y=rand(-1,1)*(60-x)*.15
   b.box([dark,carbon,slate,steel][k%4],x*s,y,rand(7,9),rand(.07,1.55),rand(.06,.67),rand(.14,.83))
  }
  for(let k=0;k<19;k++){
   let x=rand(3,53),y=rand(-1,1)*(57-x)*.15
   for(let j=0;j<rand(2,10);j++)b.bar(k%4?0xa7dfff:0xff7c32,(x+j*.4)*s,y,9.55,rand(.09,.26),.078,.08)
  }
  for(let k=0;k<15;k++){
   let x=31+k*1.57
   b.box(steel,x*s,.02,8,1,1.95,2.21,-s*.3)
   b.bar(hot,x*s,0,9.2,.38,1.33,.06,-s*.3)
  }
  b.bar(hot,s*12,0,9.33,9,.32,.21)
  b.bar(0xff6622,s*12,.7,9.33,8,.11,.24)
  b.bar(hot,s*56,1,6.6,14,.2,.25)
  glow(p,hot,s*42,0,9.7,43,4,.56)
  glow(p,hot,s*12,0,9.7,12,3,.8)
  for(let x of [13,36,66]){
   let y=x===13?14:x===36?15:3
   glow(p,hot,s*x,y,5,4,4,.83)
  }
 }
 // Trusses, receiver stations and stacked carrier decks
 for(let side of [-1,1]){
  for(let i=0;i<72;i++){
   let x=rand(1.1,49),s=i%2?-1:1,y=s*(x<9?12.6:x<31?9.63:7.8)-s*.06*x
   let z=rand(1,7.7),w=rand(.38,2.37)
   b.box(i%3?slate:steel,x*side,y,z,w,rand(.54,1.83),rand(.82,3.97))
   b.box(dark,x*side,y+.16,z+1.98,w*.9,.29,.28)
   for(let m=0;m<4;m++)b.bar(i%2?0x73cafd:0xffb458,x*side+w*(.2*m-.3),y+.17,z+2.14,w*.106,.06,.08)
  }
  for(let y of [-1,1]){
   for(let i=0;i<14;i++){
    let x=11.28+i*.27
    b.box(i%3?dark:steel,x*side,4.73*y,10.02,.152,3.96-.105*i,.76,side*y*.23)
    b.bar(i%3?0xff4314:0xff9d30,x*side,4.86*y,10.41,.085,.74,.05,side*y*.23)
   }
   for(let i=0;i<10;i++){
    b.box(i%2?slate:dark,side*(34.6+i*1.46),y*(3.73-.054*i),9.19,1.21,2.9-.16*i,1.55,side*y*.45)
    b.box(steel,side*(34.52+i*1.46),y*(3.68-.054*i),10.04,.21,2.81-.16*i,.31,side*y*.45)
    b.bar(0x8bd9ff,side*(34.57+i*1.46),y*(3.68-.054*i),10.29,.091,1.56-.088*i,.14,side*y*.45)
   }
  }
  for(let k=0;k<21;k++){
   let r=k*.49
   b.box(slate,side*(.46+r),14.22-r*.065,4.6,.38,rand(.47,1.45),rand(1.5,3.7))
   if(k%2===0)b.box(dark,side*(.46+r),14.36-r*.06,5.7,.19,rand(1,3.17),.38)
  }
  b.box(steel,4.62*side,15.04,5.21,8.76,.43,1.41)
  b.box(dark,4.9*side,14.75,5.49,9.71,.52,1.61)
  b.bar(0x62caff,4.9*side,14.73,6.32,9.49,.122,.21)
 }
 b.tube(slate,0,0,3,12,8,.96,10)
 b.ring(steel,0,0,7,11,.38,false,10)
 for(let x of [-23,23,0]){
  let core=x===0,r=core?8.5:7.65
  b.tube(dark,x,0,5,r*1.21,9,1,16)
  b.tube(steel,x,0,9,r*1.16,3,.91,16)
  b.tube(carbon,x,0,10,r,2,1,32)
  b.ring(slate,x,0,11,r,.49,false)
  for(let j=0;j<24;j++){
   let a=j*tau/24
   b.box(j%3?slate:steel,x+r*1.064*Math.cos(a),r*1.064*Math.sin(a),11,j%3?1.18:2.06,1.65,2,a)
   b.bar(j%3?0xff4918:0xffcc98,x+r*1.065*Math.cos(a),r*1.065*Math.sin(a),12.1,.075,.68,.12,a)
   b.box(0x311d20,x+r*.58*Math.cos(a),r*.58*Math.sin(a),11.2,r*.76,.49,.3,a+.33)
  }
  b.ring(carbon,x,0,12.07,r*1.195,.225,false,48)
  b.ring(steel,x,0,12.33,r*1.185,.125,false,64)
  b.ring(0xff4400,x,0,12.35,r*.946,.068,true,64)
  for(let j=0;j<48;j++){
   let a=j*tau/48
   b.box(j%3?steel:carbon,x+r*1.16*Math.cos(a),r*1.16*Math.sin(a),12.29,.74,.29,.54,a+.18)
   b.box(j%3?carbon:slate,x+r*.99*Math.cos(a),r*.99*Math.sin(a),12.23,.39,.22,.56,a)
   if(j%4===0)b.bar(0xffd090,x+r*1.15*Math.cos(a),r*1.15*Math.sin(a),12.58,.3,.073,.11,a)
  }
  let rotor=group(p,x,0,11.65),v=new Yard
  v.tube(0x2d0a12,0,0,0,r*.95,.6,1,40)
  for(let j=0;j<24;j++){
   let a=j*tau/24
   v.box(j%3?steel:slate,r*.64*Math.cos(a),r*.64*Math.sin(a),.51,r*.59,.74,.39,a+.39)
   v.bar(core?0xff253a:0xff6108,r*.7*Math.cos(a),r*.7*Math.sin(a),.76,r*.51,.125,.12,a+.39)
  }
  for(let j=0;j<8;j++)v.ring(hot,0,0,.67,r*.91,.18,true,10,.66,j*pi/4)
  v.ring(0xffb65a,0,0,.83,r*.86,.077)
  v.ring(steel,0,0,.86,r*.56,.256,false,48)
  for(let i=0;i<24;i++){
   let a=i*tau/24
   v.box(carbon,r*.55*Math.cos(a),r*.55*Math.sin(a),1.03,.95,.41,.33,a+.28)
   v.bar(0xff5d02,r*.55*Math.cos(a),r*.55*Math.sin(a),1.22,.61,.052,.071,a+.28)
  }
  v.ring(hot,0,0,.85,r*.505,.27)
  v.ring(white,0,0,.94,r*.43,.1)
  v.tube(hot,0,0,.5,r*.408,1,1,40,true)
  v.tube(white,0,0,1.04,r*.236,.2,1,32,true)
  v.build(rotor)
  let aura=glow(rotor,core?0xff0820:0xff4503,0,0,1.38,r*3.7,r*3.7,1.15)
  glow(rotor,0xff9828,0,0,1.47,r*1.82)
  let flare=glow(p,core?0xff1720:0xff5704,x,0,13.49,43,1.3,1)
  let lamp=new T.PointLight(core?0xff2211:0xff4c10,216,19);lamp.position.set(x,0,16);p.add(lamp)
  parts.push({x,lamp,rotor,aura,flare})
 }
 b.build(p)
 let door=group(p),d=new Yard
 d.tube(carbon,0,0,13,8,.7,1,12)
 d.ring(slate,0,0,13.5,7.46,.32,false,12)
 for(let j=0;j<12;j++){
  let a=j*pi/6
  d.box(slate,4.99*Math.cos(a),4.99*Math.sin(a),13.62,4.13,1.48,.32,a+.31)
  d.bar(hot,5.5*Math.cos(a),5.5*Math.sin(a),13.8,1.69,.15,.05,a+.31)
 }
 d.ring(hot,0,0,14,2.89,.16,true,12);d.bar(0xff1703,0,0,14.1,4,.56,.32)
 d.build(door);glow(door,hot,0,0,14.5,14,6,.98)
 return {p,parts,door}
}


