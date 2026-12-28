import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {capture,solar,spectrum} from './optics'

// Debris has its own deterministic entropy stream. A burst cannot change the
// sequence of attacks, the spawn cadence or the pilot's hitbox.
let state=152577
const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
const range=(a,b)=>a+(b-a)*random()
const zero=new T.Quaternion()
const vertex=`
uniform float now,travel;
attribute vec4 spawn,velocity,orientation,life;
attribute vec4 pivot;
attribute vec3 paint;
varying vec3 norm,eye,tint;
varying vec2 tex;
varying float ember;
vec3 rotate(vec3 p,vec3 axis,float a){
 float s=sin(a),c=cos(a);
 return p*c+cross(axis,p)*s+axis*dot(axis,p)*(1.-c);
}
vec3 transformDir(vec3 p){
 return p+2.*cross(orientation.xyz,cross(orientation.xyz,p)+orientation.w*p);
}
void main(){
 float t=max(0.,now-spawn.w);
 float k=pivot.w+life.z;
 vec3 hash=fract(k*vec3(.75488,.56984,.38196)+vec3(.13,.42,.7));
 vec3 axis=normalize(hash*2.-1.+vec3(.01));
 vec3 center=spawn.xyz+t*velocity.xyz;
 center.z+=travel-life.w;
 vec3 v=position-pivot.xyz;
 float spin=life.y*t;
 #ifdef FIGHTER
  // All vertices of one component share a pivot, trajectory and angular momentum.
  vec3 push=normalize(vec3(pivot.xy*.78,0.)+axis*1.58);
  center+=transformDir(pivot.xyz*velocity.w+push*(3.6+hash.y*7.)*(t*.62+.48*(1.-exp(-2.9*t))));
  spin*=.42+hash.z*1.37;
 #endif
 // Keep a clear buffer in front of the pilot as a wreck passes the windshield.
 float visibility=(1.-smoothstep(life.x*.81,life.x,t))*smoothstep(5.,18.,cameraPosition.z-center.z);
 vec3 P=center+transformDir(rotate(v,axis,spin))*velocity.w*visibility;
 norm=transformDir(rotate(normal,axis,spin));eye=cameraPosition-P;
 tex=uv;tint=paint;
 ember=exp(-t*(.75+hash.x*.94))*(.77+.23*sin(spin*2.+k));
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const fragment=`
uniform samplerCube probe;
uniform sampler2D panels;
uniform vec3 solar,spectrum;
varying vec3 norm,eye,tint;
varying vec2 tex;
varying float ember;
void main(){
 vec3 n=normalize(norm),e=normalize(eye);
 vec3 r=reflect(-e,n);
 float rim=1.-clamp(dot(e,n),0.,1.);
 vec3 reflected=textureLod(probe,r,1.7).rgb;
 float key=max(0.,dot(n,solar)),lobe=max(0.,dot(r,solar));
 float glint=pow(lobe,38.);
 vec3 base=tint;
 #ifdef FIGHTER
  base*=.34+.9*texture2D(panels,tex).r;
 #endif
 vec3 rgb=base*(vec3(.24,.37,.63)+spectrum*key*1.65);
 rgb+=reflected*(.25+.53*rim)+spectrum*(glint*2.7+key*.08);
 rgb+=vec3(.055,.122,.24)*rim*rim;
 float seam=.075+rim*.35+smoothstep(.67,1.25,tint.r)*1.15;
 #ifdef FIGHTER
  float tear=abs(fract(17.*tex.x+6.*tex.y+.046*sin(tex.y*243.)+.08*sin(tex.x*78.))-.5);
  float cut=1.-smoothstep(.003,.038,tear);
  rgb*=1.-cut*.72;
  seam+=cut*2.75;
 #endif
 #ifdef SHAVING
  seam+=.43+.72*smoothstep(.52,.98,tex.x);
 #endif
 rgb+=vec3(1.,.188,.014)*(seam*3.3+glint*2.)*ember;
 gl_FragColor=vec4(rgb,1.);
}`
// Every actual plate on the drone has a section index from the shipyard.
// Retain the original UVs and alloy colours, including the broken engine rings.
function dissect(drone){
 const source=drone.children.filter(o=>o.isMesh)
 const g=mergeGeometries(source.map(o=>o.geometry))
 const a=g.attributes,centers=Array.from({length:12},()=>new T.Box3())
 const v=new T.Vector3()
 for(let i=0;i<a.position.count;i++)centers[a.section.getX(i)].expandByPoint(v.fromBufferAttribute(a.position,i))
 const positions=centers.map(b=>b.getCenter(new T.Vector3()))
 const pivots=new Float32Array(a.position.count*4)
 for(let i=0;i<a.position.count;i++){
  const id=a.section.getX(i)
  positions[id].toArray(pivots,i*4);pivots[i*4+3]=id+1
 }
 g.setAttribute('pivot',new T.BufferAttribute(pivots,4))
 g.setAttribute('paint',a.color);g.deleteAttribute('color');g.deleteAttribute('section')
 return g
}
function scrap(){
 // A bent, sheared strip with a bright fracture edge.
 const g=new T.BoxGeometry(1,1,1,2,1,1).toNonIndexed(),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  p.setXYZ(i,x*1.56+y*.17,y*(.33-x*.22),z*.095+x*x*.54+x*y*.49)
 }
 g.computeVertexNormals()
 return decorate(g,[.44,.51,.62])
}
function segment(){
 const wheel=new T.TorusGeometry(1,.127,5,6,1.28).toNonIndexed()
 wheel.rotateZ(-.64);wheel.translate(-.89,0,0)
 const pieces=[decorate(wheel,[.21,.24,.32])]
 for(let j=-2;j<=2;j++){
  const a=j*.224
  const plate=new T.BoxGeometry(.44,.106,.24).toNonIndexed()
  plate.rotateZ(a+.24);plate.translate(.795*Math.cos(a)-.89,.795*Math.sin(a),-.018)
  pieces.push(decorate(plate,j===1?[.91,.112,.018]:[.31,.33,.37]))
 }
 return mergeGeometries(pieces)
}
function decorate(g,col){
 const n=g.attributes.position.count,paint=new Float32Array(3*n)
 for(let i=0;i<n;i++)paint.set(col,i*3)
 g.setAttribute('paint',new T.BufferAttribute(paint,3))
 g.setAttribute('pivot',new T.BufferAttribute(new Float32Array(4*n),4))
 return g
}
function pool(scene,source,limit,kind,uniforms){
 const geom=new T.InstancedBufferGeometry()
 for(const [key,a] of Object.entries(source.attributes))geom.setAttribute(key,a)
 const stride=16,data=new Float32Array(stride*limit)
 const buffer=new T.InstancedInterleavedBuffer(data,stride).setUsage(T.DynamicDrawUsage)
 for(const [j,key] of ['spawn','velocity','orientation','life'].entries())geom.setAttribute(key,new T.InterleavedBufferAttribute(buffer,4,4*j))
 const mat=new T.ShaderMaterial({uniforms,defines:{[kind]:1},vertexShader:vertex,fragmentShader:fragment})
 const object=new T.Mesh(geom,mat)
 object.frustumCulled=false;object.visible=false;object.name=kind
 scene.add(object)
 let count=0,cursor=0,dirty=false
 function add(p,x,y,z,scale,q,life,spin){
  const i=(count<limit?count++:(cursor++%limit))*stride
  data[i]=p.x;data[i+1]=p.y;data[i+2]=p.z;data[i+3]=uniforms.now.value
  data[i+4]=x;data[i+5]=y;data[i+6]=z;data[i+7]=scale
  q.toArray(data,i+8)
  data[i+12]=life;data[i+13]=spin;data[i+14]=random()*108;data[i+15]=uniforms.travel.value
  dirty=true
 }
 function update(clear){
  if(clear){count=cursor=0;dirty=false}
  for(let n=count-1;n>=0;n--){
   const i=n*stride,t=uniforms.now.value-data[i+3]
   if(t>=data[i+12]||data[i+2]+data[i+6]*t+uniforms.travel.value-data[i+15]>15){
    --count
    if(n<count){data.copyWithin(i,count*stride,(count+1)*stride);dirty=true}
   }
  }
  geom.instanceCount=count;object.visible=count>0
  if(count&&dirty){
   buffer.clearUpdateRanges();buffer.addUpdateRange(0,count*stride)
   buffer.needsUpdate=true;dirty=false
  }
 }
 return {add,update,get count(){return count}}
}
export function wreckage(scene,drone){
 const uniforms={now:{value:0},travel:{value:0},probe:capture,solar,spectrum,panels:{value:drone.children[0].material.map}}
 const hulls=pool(scene,dissect(drone),16,'FIGHTER',uniforms)
 const chips=pool(scene,scrap(),640,'SHAVING',uniforms)
 const rims=pool(scene,segment(),44,'TURBINE',uniforms)
 const q=new T.Quaternion(),axis=new T.Vector3()
 function shatter(p,r,hit){
  const fighter=hit?.type==='ship',boss=hit?.type==='core'||hit?.type==='rotor',huge=r>12
  if(fighter){
   hulls.add(p,range(-1.6,1.6),range(-1.2,1.2),range(7.7,11.2),hit.o.scale.x,hit.o.quaternion,range(7.4,9.1),range(2.4,5.8))
  }
  const ringCount=huge?18:boss?10:!hit&&r>4.6?2:0
  const n=huge?186:boss?92:fighter?32:r>4?28:19
  for(let i=0;i<n+ringCount;i++){
   const angle=range(0,6.2832),a=Math.sin(angle),b=Math.cos(angle),s=range(-1,1)
   const big=i<ringCount
   const vel=range(2.2,12.5)*(huge?2.5:boss?1.58:1)
   const reach=big?range(.85,2.33):range(.085,.39)*(boss||huge?1.62:1)
   axis.set(a,b,s).normalize();q.setFromAxisAngle(axis,range(-3.14,3.14))
   const target=big?rims:chips
   target.add(p,b*vel,a*vel,range(2.5,19.5)*(huge?1.46:1),reach,q,big?range(5.9,9):range(3.3,7.4),range(2,10)*(s<0?-1:1))
  }
 }
 return {shatter,update(dt,warp=0){
  const clear=dt>1
  uniforms.now.value=clear?0:uniforms.now.value+dt
  uniforms.travel.value=clear?0:uniforms.travel.value+dt*warp*41
  hulls.update(clear);chips.update(clear);rims.update(clear)
 },get chunks(){return hulls.count*12+rims.count},get chips(){return chips.count}}
}
