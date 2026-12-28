import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {instrument} from './avionics'
import {V,mesh,group,pi} from './models'
import {flare,heat} from './optics'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function glass(scene){
 let uniform={front:{value:null},radar:{value:null},laser:flare,fire:{value:0},side:{value:0},t:{value:0},bank:{value:0}}
 let material=new T.ShaderMaterial({uniforms:uniform,transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 v;uniform sampler2D front,radar;
 uniform float laser,fire,side,t,bank;
 float h(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
 vec2 q=v*2.-1.;float r=length(q);float rim=smoothstep(.42,1.25,r);
 float bottom=smoothstep(.212,.42,v.y);
 float glass=smoothstep(.326,.432,v.y)*(1.-smoothstep(.91,.99,v.y));
 vec2 bend=vec2(.5+.485*q.x,.48+.525*q.y)+vec2(q.x*q.y*.046,.068*q.x*q.x);
 vec3 a=texture2D(front,bend).rgb;
 vec2 ghost=vec2(.5-.52*q.x,.53+.51*q.y)+vec2(.038*q.y,.095*q.x*q.x-.014);
 vec3 b=texture2D(front,ghost).rgb;
 vec3 col=min(a,vec3(4.))*(.058+rim*.12);
 col+=max(min(b,vec3(4.))-.26,vec3(0.))*rim*.24;
 float grain=h(floor(v*vec2(1750.,900.)));
 float scratch=smoothstep(.984,1.,h(floor(vec2(142.*q.x+42.*q.y,1270.*q.y-310.*q.x))));
 float halo=pow(max(0.,1.-length((q-vec2(side*.55,.08))*vec2(.86,.92))),2.);
 col+=vec3(1.,.27,.048)*fire*(rim*.085+halo*.26)*(grain*.53+.58+scratch*1.8);
 col+=vec3(.02,.34,.82)*laser*.098*rim;
 col+=vec3(.013,.041,.066)*rim*(.7+.43*grain+.8*scratch);
 float rimline=abs(length(vec2(q.x*.85,q.y*.42))-.84);
 col+=vec3(.038,.122,.18)*exp(-rimline*120.);
 vec2 uv=vec2(.5+q.x*1.38+bank*.022,1.-(q.y+.4+q.x*q.x*.29)*2.);
 if(uv.x>0.&&uv.y>0.&&uv.x<1.&&uv.y<1.)col+=texture2D(radar,uv).rgb*.039;
 gl_FragColor=vec4(col*glass,1.);
 }`})
 let pane=mesh(scene,new T.PlaneGeometry(2,2),material);pane.frustumCulled=false;pane.renderOrder=-1
 return uniform
}
export function cockpit(){
 const scene=new T.Scene,eye=new T.PerspectiveCamera(53.13,1.77778,.23,3300)
 const seat=group(scene),shell=group(seat),dash=group(seat),vis=glass(scene)
 const metal=(color,m=.55,r=.38)=>new T.MeshStandardMaterial({color,metalness:m,roughness:r})
 const lit=(c,power=1)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(power)})
 const hull=metal(0x394657),matte=metal(0x182230,.31,.45),black=metal(0x070d18,.12,.6),steel=metal(0x92a7b6,.68,.31),tip=metal(0xc76223),titanium=metal(0x566173,.71,.26)
 const amber=lit(0xff6512,1.76),cyan=lit(0x28d4ff,1.48),blue=lit(0x0a557c),ivory=lit(0xffffff,1.28),red=lit(0xff1803,1.65)
 const shapes=new Map
 function box(p,m,x,y,z,w,h,d,b=0,roll=0){
  const k=[w,h,d,b].join()
  if(!shapes.has(k))shapes.set(k,b?new RoundedBoxGeometry(w,h,d,1,b):new T.BoxGeometry(w,h,d))
  let o=mesh(p,shapes.get(k),m,x,y,z);o.rotation.z=roll;return o
 }
 function bolt(p,x,y,z,r=.017){
  let o=mesh(p,new T.CylinderGeometry(r,r,.013,8),steel,x,y,z);o.rotation.x=pi/2
  box(p,black,x,y,z+.0068,r*1.46,.004,.002,0,x*17+y)
 }
 function rail(a,b,m,w,z,depth){
  const [x,y]=a,[u,v]=b
  box(shell,m,(x+u)/2,(y+v)/2,z,Math.hypot(x-u,y-v)+.024,w,depth,Math.min(w*.28,.023),Math.atan2(v-y,u-x))
 }
 // Tapered windshield posts, overhead rails, optical fibres and fittings
 for(let s of [-1,1]){
  let points=[[1.65,-.88],[1.508,-.31],[1.398,.38],[1.121,.815],[.73,1.019],[.14,1.087]].map(([x,y])=>[x*s,y])
  for(let i=1;i<points.length;i++){
   let a=points[i-1],b=points[i]
   rail(a,b,black,.138,-2.13,.166);rail(a,b,hull,.105,-2.04,.118)
   rail(a,b,matte,.077,-1.982,.048)
   let dir=Math.atan2(b[1]-a[1],b[0]-a[0])
   function shift(l,t){return [a[0]+(b[0]-a[0])*t-l*s*Math.sin(dir),a[1]+(b[1]-a[1])*t+l*s*Math.cos(dir)]}
   rail(shift(.049,.05),shift(.049,.95),titanium,.013,-1.977,.016)
   rail(shift(-.019,.08),shift(-.019,.92),blue,.005,-1.953,.006)
   for(let j of [.12,.85])bolt(shell,...shift(.014,j),-1.953,.012)
   rail(shift(-.018,.22),shift(-.018,.37),cyan,.006,-1.946,.006)
   if(i===2)for(let j=0;j<5;j++)rail(shift(.004,.41+.038*j),shift(.004,.422+.038*j),j===0?amber:steel,.056,-1.943,.012)
  }
  rail([s*1.4,-.51],[s*2.11,.18],hull,.116,-2.07,.125)
  rail([s*1.43,-.48],[s*2.13,.22],black,.055,-1.991,.072)
  rail([s*.76,1.012],[s*.52,.924],titanium,.062,-2.05,.058)
  rail([s*.52,.924],[s*.24,.911],matte,.081,-2.041,.126)
  rail([s*1.73,-.38],[s*1.24,-.78],black,.297,-2.01,.272)
  rail([s*1.71,-.35],[s*1.22,-.725],titanium,.047,-1.85,.026)
  rail([s*1.69,-.39],[s*1.24,-.699],cyan,.009,-1.822,.012)
  let col=group(dash,1.422*s,-.746,-1.996)
  col.rotation.y=-s*.34;col.rotation.z=s*.15
  box(col,matte,0,0,-.12,.672,.46,.201,.053)
  box(col,black,0,.152,.01,.538,.117,.075,.022)
  for(let j=0;j<10;j++){
   box(col,titanium,-.217+.048*j,.153,.053,.021,.089,.016,.003,-s*.38)
  }
  for(let j=0;j<5;j++){
   let x=-.2+j*.102
   box(col,hull,x,-.014,.038,.085,.143,.089,.012)
   box(col,j===4?red:j%3?cyan:amber,x,.017,.084,.051,.019,.005)
   box(col,j===0?tip:steel,x,-.048,.103,.042,.049,.04,.008)
   box(col,black,x,-.123,.04,.079,.044,.075,.01)
   box(col,amber,x,-.121,.078,.044,.009,.012)
  }
 }
 box(dash,black,0,-.981,-2.36,4.62,.694,.39,.092)
 box(dash,black,0,-1.68,-2.11,4.96,1.52,.44,.055)
 box(dash,hull,0,-.949,-2.35,3.54,.52,.29,.069)
 box(dash,matte,0,-.74,-2.44,2.47,.276,.28,.067)
 // Three multi-function displays with solid bezels, selectors and glare shields
 const displays=[]
 for(let slot=0;slot<3;slot++){
  let s=slot-1,main=!s,W=main?.764:.546,H=main?.365:.291
  let p=group(dash,s*.826,main?-.646:-.675,main?-2.12:-2.047)
  p.rotation.y=-s*.245;p.rotation.x=-.11;p.rotation.z=.071*s
  box(p,matte,0,0,-.129,W+.219,H+.264,.35,.058)
  box(p,titanium,0,0,.014,W+.16,H+.149,.115,.035)
  box(p,black,0,0,.058,W+.127,H+.118,.081,.023)
  box(p,hull,0,0,.085,W+.052,H+.056,.043,.016)
  box(p,black,0,0,.102,W+.019,H+.017,.023,.008)
  box(p,matte,0,H*.5+.091,.025,W+.24,.061,.257,.017)
  box(p,hull,0,H*.5+.09,.154,W+.205,.032,.023,.007)
  let screen=instrument(slot);displays.push(screen)
  mesh(p,new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({map:screen.tex}),0,0,.116)
  for(let d of [-1,1]){
   for(let j of [-1,1])bolt(p,(W/2+.043)*d,j*(H/2+.038),.104,.014)
   for(let j=0;j<4;j++){
    let y=(j-1.5)*.068
    box(p,j===1?steel:matte,d*(W/2+.045),y,.121,.036,.052,.036,.006)
    box(p,j===1?amber:blue,d*(W/2+.045),y,.14,.019,.006,.004)
   }
  }
  for(let j=0;j<9;j++){
   let x=(j-4)*W*.105
   box(p,titanium,x,-H/2-.041,.128,W*.076,.039,.042,.005)
   box(p,j===2?amber:ivory,x,-H/2-.04,.151,W*.044,.006,.005)
  }
  for(let j=0;j<7;j++)box(p,j===5?amber:j===3?ivory:cyan,(j-3)*.047,H/2+.046,.107,.026,.008,.009)
 }
 for(let s of [-1,1]){
  for(let j=0;j<7;j++){
   let x=s*(.519+j*.084)
   box(dash,j===2?tip:matte,x,-.381,-1.813,.059,.032,.036,.009)
   box(dash,j>4?amber:cyan,x,-.377,-1.79,.032,.008,.01)
  }
  for(let j=0;j<8;j++)box(dash,j%2?black:tip,s*(1.18+j*.044),-.6+j*.023,-1.836,.043,.052,.035,0,.46*s)
 }
 // Batch static meshes by finish
 for(const assembly of [shell,dash]){
 assembly.updateMatrixWorld(true)
 const batches=new Map()
 assembly.traverse(o=>{if(o.isMesh){
  let a=batches.get(o.material)||[]
  let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  a.push(g.applyMatrix4(o.matrixWorld));batches.set(o.material,a)
 }})
 assembly.clear()
 for(let [m,geos] of batches){mesh(assembly,mergeGeometries(geos),m);for(let g of geos)g.dispose()}
 }
 vis.radar.value=displays[1].tex
 const amb=new T.HemisphereLight(0x92caff,0x4c5b90,1.46)
 const key=new T.DirectionalLight(0xffd597,1.96)
 const flood=new T.PointLight(0xff621a,0,5,1.7)
 const bounce=new T.DirectionalLight(0xff823f,0)
 const gun=new T.PointLight(0x28caff,0,4,1.8)
 const cabin=new T.PointLight(0x4aa8ff,.63,4,1.74)
 scene.add(amb,key,flood,bounce,gun,cabin)
 cabin.position.set(0,.12,-1.01);gun.position.set(0,.28,-.65)
 let last=-1,next=0
 function update(g,cam,t){
  const {s,ship,view}=g
  const tall=cam.aspect<=1,ratio=cam.aspect/(16/9)
  shell.scale.x=ratio*(tall?1.19:1)
  dash.scale.set(tall?cam.aspect*.77:ratio,tall?cam.aspect*.77:1,1)
  dash.position.y=tall?-.715+.646*dash.scale.y:0
  seat.rotation.z=-.021*ship.roll+.012*Math.sin(ship.spin)
  seat.position.set(-ship.roll*.039*ratio,-ship.tilt*.063-.009*Math.sin(ship.pitch)+s.kick*.035+.003*Math.sin(t*5.1),s.kick*.063)
  eye.aspect=cam.aspect;eye.updateProjectionMatrix()
  if(last<0||last>t||t-last>.12){
   for(let screen of displays)screen.draw(g)
   last=t
  }else if(t-last>=.014){
   displays[next].draw(g);next=(next+1)%3;last=t
  }
  const sun=view.world.u.lightDir.value.clone().applyQuaternion(cam.quaternion.clone().invert())
  key.position.set(sun.x*5,1+sun.y*2,1.2)
  key.intensity=1.6+.6*sun.x
  gun.intensity=flare.value*2.6+1.2*s.pulse
  let amount=0,x=0,y=0,plasma=0
  for(let f of view.fx.blasts){
   let coord=f.p.clone().project(cam)
   let q=(.92+.13*Math.min(f.r,8))*Math.exp(-f.t*(f.r>4?2.65:4.55))*(.87+.13*Math.sin(51*f.t))
   if(!f.blue){amount+=q;x+=clamp(coord.x,-1,1)*q;y+=clamp(coord.y,-1,1)*q}
   else plasma+=q
  }
  gun.intensity+=plasma*5.9
  const cx=x/(amount+.001),cy=y/(amount+.001)
  let gain=Math.min(2.65,amount)
  flood.position.set(cx*1.61,.091+cy*.52,-.66)
  flood.intensity=gain*16+s.shock*19
  bounce.position.set(cx*2,1,2.3);bounce.intensity=gain*5.8+s.shock*6.4
  vis.t.value=t;vis.fire.value=gain;vis.side.value=cx;vis.bank.value=ship.roll
 }
 return {scene,eye,vis,update}
}
