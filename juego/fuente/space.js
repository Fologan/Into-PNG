import {cockpit} from './cockpit'
import {asteroid,rockLight,gravel} from './belt'
import {reflectionRig} from './optics'
import {universe} from './cosmos'
import {compositor} from './tone'
import * as T from 'three'
import {group,V,glow,mesh,fighter,drone,flagship,pi,tau,rand} from './models'
import {effects} from './fx'
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,f)=>a+(b-a)*f,smooth=t=>t*t*(3-2*t)
function batch(scene,mesh,n){
 const b=new T.InstancedMesh(mesh.geometry,mesh.material,n)
 b.instanceMatrix.setUsage(T.DynamicDrawUsage);b.frustumCulled=false
 b.count=0;scene.add(b);return b
}
// Retain independent transforms for gameplay, submit four draws for the fleet.
function squadron(scene,drone,ships){
 const layers=drone.children.map(o=>{
  if(!o.isSprite)return batch(scene,o,ships.length)
  const material=new T.ShaderMaterial({
   uniforms:{sprite:{value:o.material.map},color:{value:o.material.color},strength:{value:o.material.opacity}},
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 v;
    void main(){
     v=uv;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
     p.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
     gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`varying vec2 v;uniform sampler2D sprite;uniform vec3 color;uniform float strength;
    void main(){gl_FragColor=vec4(color,strength*texture2D(sprite,v).a);}`
  })
  return batch(scene,{geometry:new T.PlaneGeometry(1,1),material},ships.length)
 })
 drone.updateMatrixWorld()
 const m=new T.Matrix4()
 return ()=>{
  let i=0
  for(const o of ships)if(o.visible){
   o.updateMatrix()
   for(let j=0;j<layers.length;j++)layers[j].setMatrixAt(i,m.multiplyMatrices(o.matrix,drone.children[j].matrix))
   i++
  }
  for(const b of layers){b.visible=i>0;b.count=i;b.instanceMatrix.needsUpdate=i>0}
 }
}
export function cosmos(){
 const $=id=>document.getElementById(id)
 const gl=new T.WebGLRenderer({canvas:$('game'),antialias:false,powerPreference:"high-performance",alpha:false})
 const post=compositor(gl)
 const scene=new T.Scene,camera=new T.PerspectiveCamera(53.13,1,.23,3300)
 let w,h,aspect,quality=1
 const world=universe(scene,gl)
 const sun=new T.DirectionalLight(0xffcf86,5.4);sun.position.set(6,4,-6);scene.add(sun)
 const fill=new T.DirectionalLight(0x71beff,2.02);fill.position.set(-4,5,4);scene.add(fill)
 const rim=new T.DirectionalLight(0x68aaff,1.32);rim.position.set(-.7,-2,1);scene.add(rim)
 const hemi=new T.HemisphereLight(0xc7d8ff,0x5b82b5,.23);scene.add(hemi)
 function resize(q=quality){
  quality=q;w=innerWidth;h=innerHeight;aspect=w/h
  camera.aspect=aspect;camera.updateProjectionMatrix()
  const mobile=matchMedia('(pointer: coarse)').matches
  const budget=mobile?1300000:2488320
  const ratio=Math.min(devicePixelRatio,Math.sqrt(budget/(w*h)),2304/Math.max(w,h))
  gl.setDrawingBufferSize(w,h,ratio*Math.max(quality,Math.min(1,440/(h*ratio))))
 }
 resize()
 function at(x,y,d,out=V()){return out.set(x*.5*d*aspect,y*.5*d,-d)}
 function xy(v,out={}){out.x=2*v.x/(-v.z*aspect);out.y=2*v.y/-v.z;return out}
 const player=fighter(),boss=flagship(),rocks=[],ships=[],stones=[]
 scene.add(player,boss.p)
 for(const a of boss.parts)scene.add(a.lamp)
 const reflect=reflectionRig(gl,scene,player,sun,world.root)
 const belt=gravel(scene),stone=asteroid(true,21)
 const fields=Array.from({length:5},()=>batch(scene,asteroid(false,5),24))
 for(let i=0;i<96;i++){
  let o=new T.Object3D()
  rocks.push({o,b:fields[i%5],x:rand(-1.16,1.16),y:rand(-1.1,1.1),d:rand(91,365),size:rand(.13,2.58),spin:rand(-1,1)})
 }
 for(let [x,y,d,r] of [[-.9,-.39,50,4.95],[.94,.20,72,6.45],[-.71,.22,92,3.9],[.72,-.54,73,2.1],[.63,.56,112,2.9],[-.59,-.68,67,2.89],[.85,-.64,55,4.6]]){
  let o=asteroid(false,20);scene.add(o);rocks.push({o,b:fields[rocks.length%5],x,y,d,hero:{x,y,d,size:r},size:r,spin:rand(.16,.4)})
 }
 const enemy=drone(),fx=effects(scene,enemy)
 for(let i=0;i<25;i++){let o=new T.Object3D();ships.push(o);o.visible=false}
 const syncFleet=squadron(scene,enemy,ships)
 for(let i=0;i<10;i++){let o=stone.clone();scene.add(o);o.visible=false;stones.push(o)}
 let data=new Float32Array(380*6),lines=new T.BufferGeometry,drift=[]
 for(let i=0;i<380;i++)drift.push({v:V(rand(-55,55),rand(-36,36),rand(-92,-2)),len:rand(.1,1.63)})
 lines.setAttribute('position',new T.BufferAttribute(data,3))
 let speedLines=new T.LineSegments(lines,new T.LineBasicMaterial({color:0x92deff,opacity:.35,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 speedLines.frustumCulled=false;scene.add(speedLines)
 const shield=mesh(boss.p,new T.SphereGeometry(1,64,32),new T.ShaderMaterial({
  uniforms:{t:{value:0},power:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec3 v,n;void main(){v=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`,
  fragmentShader:`varying vec3 v,n;uniform float t,power;void main(){
  float edge=pow(1.-abs(normalize(n).z),2.5);vec2 p=vec2(v.x*29.,v.y*8.);vec2 h=vec2(1.,1.73205);
  vec2 a=mod(p,h)-h*.5,b=mod(p+h*.5,h)-h*.5;
  vec2 g=abs(dot(a,a)<dot(b,b)?a:b);float hex=smoothstep(.43,.5,max(g.x,dot(g,vec2(.5,.866))));
  float scan=pow(.5+.5*sin(7.*v.x+t*1.6),14.);
  gl_FragColor=vec4(.09,.52,1.,power*(.019+edge*.63+hex*(.052+.094*scan)+.026*scan));}`
 }))
 const clip=new T.Matrix4(),frustum=new T.Frustum(),bounds=new T.Sphere()
 function backdrop(dt,t,menu,px,py,velocity,warp,shake,wave=1){
  let index=(wave-1)%3
  if(menu){px+=view.x*.9;py+=view.y*.61}
  world.update(dt,t,index,px,py,velocity,aspect)
  rockLight.value.set(index===1?-1:1,.58,-.46).normalize()
  belt.position.set(-px*12+Math.sin(t*.012)*34,-py*9,Math.sin(t*.046)*37);belt.rotation.z=-.087+.064*Math.sin(t*.061)
  sun.color.setHex([0xffcd89,0xffb2bc,0xff7840][index])
  fill.color.setHex([0x87bdff,0x95aaff,0x63f2ed][index])
  
  camera.position.set(rand(-1,1)*shake,rand(-1,1)*shake,0)
  camera.rotation.z=rand(-.009,.009)*shake
  const eye=aboard?pilot:camera
  eye.updateMatrixWorld()
  clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
  frustum.setFromProjectionMatrix(clip)
  belt.select(clip)
  for(let b of fields)b.count=0
  for(let a of rocks){
   let {o,spin,b}=a
   if(menu&&a.hero)Object.assign(a,a.hero)
   if(!menu){
    a.d-=velocity*dt
    if(a.d<5){a.d=325;a.x=rand(-.96,.96);a.y=rand(-.98,.98);a.size=rand(.3,3.65);a.recycled=true}
   }
   let {x,y,size}=a
   if(menu&&a.hero)a.recycled=false
   if(menu&&(aspect<=1&&y>.32||Math.abs(x)<.54&&y<.99&&y>-.76||x<-.37&&Math.abs(y)<.43)){o.visible=false;continue}
   o.visible=!!a.hero&&!a.recycled
   let near=menu?0:Math.max(0,(120-a.d)/98)
   at(x*(1+near)+(x<0?-1:1)*near*.56-px*.073,y*(1+near*.3)-py*.045,a.d,o.position)
   o.scale.setScalar(size*(menu?1:Math.min(1,Math.max(0,(a.d-9)/49))))
   o.rotation.set(t*.38*spin+x*17,t*spin+y*4,t*spin*.65)
   if(!o.visible&&o.scale.x>.01){
    bounds.set(o.position,o.scale.x*1.94+.14)
    if(!frustum.intersectsSphere(bounds))continue
    o.updateMatrix();b.setMatrixAt(b.count++,o.matrix)
   }
  }
  for(const b of fields){b.visible=b.count>0;b.instanceMatrix.needsUpdate=b.visible}
  speedLines.material.opacity=menu?.23:.29+warp*.66
  for(let i=0;i<drift.length;i++){
   let {v,len}=drift[i]
   v.z+=dt*(menu?5:velocity*1.47);if(v.z>=-2)v.z=-92
   v.toArray(data,i*6);v.toArray(data,i*6+3);data[i*6+5]-=len*(menu?.4:1+warp*15)
  }
  lines.attributes.position.needsUpdate=true
  shield.material.uniforms.t.value=t
  boss.p.updateMatrix()
  for(let a of boss.parts){
   a.rotor.rotation.z+=dt*(a.x===0?-1.08:2.02)*Math.sign(a.x||1)
   a.aura.material.opacity=.79+.15*Math.sin(t*7)
   a.lamp.position.set(a.x,0,16).applyMatrix4(boss.p.matrix)
   a.lamp.intensity=boss.p.visible&&a.rotor.visible?(147+52*Math.sin(t*7+a.x))*boss.p.scale.x**2:0
  }
  player.userData.clock.value=t
  for(let j of player.userData.jets)j.scale.z=.99+.053*Math.sin(33*t)+warp*1.56
 }
 function fleet(d,y,power,scale=1,x=0){
  at(x,y,d,boss.p.position);boss.p.scale.setScalar(scale)
  shield.scale.set(84,23,33);shield.visible=power>.01;shield.material.uniforms.power.value=power
 }
 const mouse=new T.Vector2(),view=new T.Vector2()
 addEventListener('pointermove',e=>{mouse.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)})
 function home(t){
  view.lerp(mouse,.051)
  let ax=view.x,ay=view.y,fit=clamp(aspect/1.74,.59,1.23)
  if(aspect<=1)fit=clamp(aspect*.91,.23,.79)
  for(let i=0;i<ships.length;i++){
   let o=ships[i];o.visible=i<7
   if(!o.visible)continue
   let j=i-3,d=88+13*Math.abs(j)
   o.position.copy(at(.22+j*.181-ax*.04,.32+.058*Math.abs(j)+.021*Math.sin(t*1.41+i*.7)-ay*.03,d))
   o.rotation.set(.12,Math.sin(t*.5+i)*.18,.18*Math.sin(t*1.15+i))
   if(aspect<=1)o.position.copy(at((i-3)*.29,.288+.033*Math.abs(j)+.018*Math.sin(t*1.15+i),d))
   o.scale.setScalar(aspect<=1?fit*1.91:1.55)
  }
  player.position.copy(at(.366+.044*Math.sin(t*.29)+ax*.032,-.176+.027*Math.sin(t*.85)+ay*.031,9.24))
  if(aspect<=1)player.position.copy(at(-.024+.017*Math.sin(t*.29)+ax*.021,-.108+.024*Math.sin(t*.85)+ay*.04,9.24))
  player.rotation.set(.425+ay*.25+.06*Math.sin(.32*t),.65+.19*Math.sin(.32*t)+ax*.39,-.164+.096*Math.sin(.6*t)+.16*ax)
  player.scale.setScalar(1.18*fit)
  boss.p.rotation.set(-.08,.14*Math.sin(t*.4),-.053)
  if(aspect<=1)fleet(251,.411+.016*Math.sin(t*.54)-ay*.026,1,fit*1.15,-ax*.024)
  else fleet(313,.608+.016*Math.sin(t*.54)-ay*.026,1,fit,.18-ax*.024)
  boss.door.visible=true;boss.parts.forEach(a=>a.flare.visible=a.rotor.visible=a.x!==0)
 }
 const pilot=new T.PerspectiveCamera(68,1,.23,3300)
 let aboard=false,deck=null
 function mode(value){
  aboard=value
  if(aboard&&!deck)deck=cockpit()
 }
 function seat(ship,s){
  if(!aboard)return
  pilot.position.copy(player.position);pilot.position.y+=.41
  pilot.position.z-=.13
  pilot.rotation.set((aspect<=1?-.036:-.047)+ship.tilt*.22+ship.pitch,-ship.x*.014,ship.roll*.24+ship.spin,'YXZ')
  pilot.aspect=camera.aspect;pilot.updateProjectionMatrix();pilot.updateMatrixWorld()
 }
 function sight(a){
  if(!aboard)return {...a.coord,radius:a.radius}
  if(!a.pos)return null
  const v=a.pos.clone().applyMatrix4(pilot.matrixWorldInverse)
  if(v.z>-.28)return null
  const radius=a.radius*(-a.pos.z)/(-v.z)*.5/Math.tan(34*pi/180)
  v.applyMatrix4(pilot.projectionMatrix)
  return {x:v.x,y:v.y,radius}
 }
 function aimRay(x,y,d){
  let dir=V(x,y,.2).unproject(pilot).sub(pilot.position).normalize()
  return pilot.position.clone().addScaledVector(dir,Math.max(1,(d+pilot.position.z)/Math.max(.3,-dir.z)))
 }
 function muzzle(side){return V(side*(aspect<=1?aspect*.95:1.97),aspect<=1?-.69:-.88,-1.16).applyQuaternion(pilot.quaternion).add(pilot.position)}
 function draw(dt,g){
  syncFleet()
  fx.advance(dt,gl.domElement.height,g?.s.warp||0)
  reflect(dt,world.u.time.value,world.u.zone.value)
  if(aboard&&g){
   seat(g.ship,g.s)
   pilot.position.addScaledVector(camera.position,.28);pilot.updateMatrixWorld()
   deck.update(g,pilot,world.u.time.value)
  }
  post(scene,aboard?pilot:camera,world,aboard?deck:null)
 }
 async function prepare(){
  // Compile with the same color space, light count and instance attributes as combat.
  deck=cockpit()
  home(0);backdrop(0,0,true,0,0,0,0,0)
  syncFleet()
  const p=V(0,0,-48),o=stones[0]
  o.visible=true;o.position.copy(p)
  fx.burst(p,1.5,false,4,{type:'ship',o:enemy})
  fx.wreck.shatter(p,5.3,{type:'rotor'})
  fx.ray(V(1,0,-10),p,.064,0x00acff)
  fx.advance(.016,128)
  const rt=new T.WebGLRenderTarget(64,36,{type:gl.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
  gl.setRenderTarget(rt)
  await Promise.all([gl.compileAsync(scene,camera),gl.compileAsync(deck.scene,deck.eye)])
  gl.render(scene,camera);gl.render(deck.scene,deck.eye)
  gl.setRenderTarget(null);rt.dispose()
  fx.clear();o.visible=false
 }
 return {get inside(){return aboard},prepare,mode,seat,sight,aimRay,muzzle,pilot,world,gl,scene,camera,at,xy,player,boss,ships,stones,backdrop,home,fleet,draw,resize,fx}
}
