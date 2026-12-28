import * as T from 'three'
import {ImprovedNoise} from 'three/addons/math/ImprovedNoise.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
const N=new ImprovedNoise()
function stone(detail){
 let g=new T.IcosahedronGeometry(1,detail)
 g.deleteAttribute('normal');g.deleteAttribute('uv');g=mergeVertices(g)
 let p=g.attributes.position,seed=Math.random()*90
 let pits=Array.from({length:29},()=>({c:new T.Vector3().randomDirection(),r:.038+Math.random()**3*.22}))
 let v=new T.Vector3(),shade=[]
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i)
  let {x,y,z}=v,a=1.09,b=.36,d=0
  for(let j=0;j<6;j++){
   d+=b*N.noise(a*x+seed,a*y,a*z);a*=2.23;b*=.51
  }
  let hole=0
  for(let m of pits){
   let f=v.distanceTo(m.c)/m.r
   if(f<1.2)hole+=m.r*(-.42*Math.max(0,1-f*f)+.11*Math.exp(-100*(f-.89)**2))
  }
  let k=1+d+hole
  p.setXYZ(i,x*k*1.16,y*k*.87,z*k)
  shade.push(.93+hole*4+d*.68)
 }
 g.computeVertexNormals()
 g.setAttribute('cavity',new T.Float32BufferAttribute(shade,1))
 return g
}
export const rockLight={value:new T.Vector3(1,.4,-.5).normalize()}
let materials=[]
export function asteroid(lava,detail=16){
 let mat=materials[+lava]??=new T.ShaderMaterial({uniforms:{lava:{value:+lava},sun:rockLight},vertexShader:`
 attribute float cavity;varying vec3 local,n,viewpos;varying float ambient;
 void main(){
 vec4 p=vec4(position,1.);
 vec3 norm=normal;
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;
 norm=mat3(instanceMatrix)*norm;
 #endif
 vec4 vp=modelViewMatrix*p;local=position;ambient=cavity;n=normalMatrix*norm;viewpos=-vp.xyz;gl_Position=projectionMatrix*vp;}`,
 fragmentShader:`
 uniform float lava;uniform vec3 sun;
 varying vec3 local,n,viewpos;varying float ambient;
 float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
 float noise(vec3 p){
 vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);vec2 b=vec2(0,1);
 return mix(mix(mix(h(i),h(i+b.yxx),u.x),mix(h(i+b.xyx),h(i+b.yyx),u.x),u.y),mix(mix(h(i+b.xxy),h(i+b.yxy),u.x),mix(h(i+b.xyy),h(i+1.),u.x),u.y),u.z);
 }
 float rough(vec3 p){
 float z=0.,s=.51;
 for(int i=0;i<5;i++){
 z+=abs(noise(p)-.48)*s;
 p=p*2.13+13.;s*=.6;
 }
 return z;
 }
 void main(){
 vec3 norm=normalize(n),e=normalize(viewpos);
 float f=rough(local*6.),q=noise(local*183.),b=rough(local*28.);
 float height=.72*f+.26*b+.02*q;
 vec3 dx=dFdx(local),dy=dFdy(local);
 vec3 t=normalize(dFdx(-viewpos)),v=normalize(dFdy(-viewpos));
 vec3 pert=dFdx(height)*t/max(.016,length(dx))+dFdy(height)*v/max(.016,length(dy));
 norm=normalize(norm*.91+normalize(cross(t,v))*.17-pert*.152);
 float l=max(0.,dot(norm,sun));
 float fr=pow(1.-max(0.,dot(norm,e)),4.);
 float ao=ambient*ambient*(.27+2.2*height);
 vec3 col=(vec3(.024,.04,.066)*(.4+.6*norm.y)+vec3(.51,.34,.22)*l)*ao*(.47+.5*q);
 col+=fr*vec3(.062,.084,.133)*ao;
 if(lava>.0){
  float fissure=abs(noise(local*3.7)+f*.43+.11*b-.603);
  col+=vec3(1.,.073,.002)*(.047+.35*exp(-fissure*20.)+5.*exp(-fissure*153.));
  col+=vec3(1.,.47,.09)*2.*exp(-fissure*220.);
 }
 gl_FragColor=vec4(col,1.);
 }`})
 return new T.Mesh(stone(detail),mat)
}
export function gravel(scene){
 const count=2300,m=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:0x756356,flatShading:true,metalness:.25,roughness:.94}),count)
 // Sort the belt into spatial cells once. The visible cells still share
 // a single draw call, with the original transforms at all distances.
 const o=new T.Object3D(),cells=new Map(),v=new T.Vector3()
 for(let i=0;i<count;i++){
  let x=(Math.random()-.5)*1450
  let arm=i%2?1:-1
  o.position.set(x,arm*(139+(Math.random()+Math.random()+Math.random()-1.5)*42)+x*.23,-180-330*Math.random())
  o.rotation.set(Math.random()*7,Math.random()*7,Math.random()*7)
  let size=.25+Math.random()**6*2.65
  o.scale.set(size*1.32,size,size*.72)
  o.updateMatrix()
  const id=100*Math.floor((x+730)/80)+10*Math.floor(-o.position.z/80)+(arm+1)
  let cell=cells.get(id)
  if(!cell){cell={data:[],bounds:new T.Box3(),active:false};cells.set(id,cell)}
  o.matrix.toArray(cell.data,cell.data.length)
  cell.bounds.expandByPoint(v.copy(o.position).addScalar(size*1.33))
  cell.bounds.expandByPoint(v.copy(o.position).addScalar(-size*1.33))
 }
 for(const c of cells.values())c.data=new Float32Array(c.data)
 m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0
 const clip=new T.Matrix4(),frustum=new T.Frustum()
 m.select=(vp)=>{
  m.updateMatrix();frustum.setFromProjectionMatrix(clip.multiplyMatrices(vp,m.matrix))
  let changed=false
  for(const c of cells.values()){
   const visible=frustum.intersectsBox(c.bounds)
   if(visible!==c.active){changed=true;c.active=visible}
  }
  if(!changed)return
  let i=0
  for(const c of cells.values())if(c.active){
   m.instanceMatrix.array.set(c.data,i);i+=c.data.length
  }
  m.count=i/16;m.visible=i>0
  m.instanceMatrix.clearUpdateRanges()
  if(i){m.instanceMatrix.addUpdateRange(0,i);m.instanceMatrix.needsUpdate=true}
 }
 scene.add(m)
 return m
}
