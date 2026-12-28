import * as T from 'three'
// This mesh encloses the nonzero part of the flame exactly; no expensive
// turbulence samples in the transparent corners of a full square.
const sides=20,plane=new T.CircleGeometry(.5/Math.cos(Math.PI/sides),sides)
const v=plane.attributes.position
for(let j=0;j<v.count;j++)plane.attributes.uv.setXY(j,v.getX(j)+.5,v.getY(j)+.5)
const flameShader=`
varying vec2 v;
uniform sampler2D turb;varying float seed,age;
float fbm(vec2 p){
 vec2 t=vec2(age*.13,-age*.06);
 mat2 r=mat2(1.64,1.23,-1.23,1.64);
 float k=.51*texture2D(turb,p+t).r;p=r*p;
 k+=.26*texture2D(turb,p-t).r;p=r*p;
 k+=.134*texture2D(turb,p+t).r;p=r*p;
 k+=.067*texture2D(turb,p-t).r;
 k+=.038*texture2D(turb,r*p+t).r;
 return k;
}
void main(){
 vec2 uv=(v-.5)*2.;float d=length(uv);
 vec2 p=uv*(.46-.17*age)+seed;
 float n=fbm(p);
 float n2=fbm(p*.97+vec2(n*.18,-n*.15));
 float h=1.21-d+(n2-.54)*1.6+(n-.5)*.68;
 float burn=h*1.2-age*1.4;
 vec3 col=mix(vec3(.036,.032,.039),vec3(.19,.036,.008),smoothstep(-.16,.04,burn));
 col=mix(col,vec3(1.,.092,.001),smoothstep(.015,.29,burn));
 col=mix(col,vec3(1.,.48,.025),smoothstep(.28,.55,burn));
 col=mix(col,vec3(1.,.955,.66),smoothstep(.51,.93,burn));
 float alpha=smoothstep(.0,.32,h-.25)*(1.-smoothstep(.68,1.,d))*(1.-smoothstep(.59,1.,age));
 gl_FragColor=vec4(col,alpha);
 #include <colorspace_fragment>
}`
export function fireballs(scene){
 let data=new Uint8Array(24*24)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*256
 let turb=new T.DataTexture(data,24,24,T.RedFormat)
 turb.wrapS=turb.wrapT=T.RepeatWrapping;turb.magFilter=turb.minFilter=T.LinearFilter;turb.needsUpdate=true
 const mat=new T.ShaderMaterial({uniforms:{turb:{value:turb}},transparent:true,depthWrite:false,
  vertexShader:`varying vec2 v;varying float seed,age;
  void main(){
   v=uv;seed=instanceColor.r;age=instanceColor.g;
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
  }`,fragmentShader:flameShader})
 const limit=48,cloud=new T.InstancedMesh(plane,mat,limit)
 const dummy=new T.Object3D,attr=new T.Color()
 cloud.renderOrder=1;cloud.frustumCulled=false;cloud.visible=false
 cloud.setColorAt(0,attr)
 cloud.instanceMatrix.setUsage(T.DynamicDrawUsage);cloud.instanceColor.setUsage(T.DynamicDrawUsage)
 scene.add(cloud)
 const spare=Array.from({length:limit},()=>({p:new T.Vector3()})),balls=[]
 function ignite(p,r){
  const a=spare.pop()||balls.shift()
  a.p.copy(p);a.seed=Math.random();a.rot=Math.random()*6.28
  a.age=0;a.r=r;a.duration=r>4?1.26:.89
  balls.push(a)
 }
 const farFirst=(a,b)=>a.p.z-b.p.z
 function update(dt){
  for(let i=balls.length-1;i>=0;i--){
   const b=balls[i]
   b.age+=dt/b.duration
   if(b.age>=1){spare.push(b);balls.splice(i,1);continue}
   b.rot+=dt*.23;b.p.z+=dt*b.r*1.9
  }
  cloud.count=balls.length;cloud.visible=cloud.count>0
  if(!cloud.visible)return
  balls.sort(farFirst)
  for(let i=0;i<balls.length;i++){
   const b=balls[i]
   dummy.position.copy(b.p);dummy.scale.setScalar((.36+Math.sqrt(b.age)*6.08)*b.r)
   dummy.rotation.z=b.rot;dummy.updateMatrix()
   cloud.setMatrixAt(i,dummy.matrix)
   cloud.setColorAt(i,attr.setRGB(b.seed,b.age,0))
  }
  cloud.instanceMatrix.needsUpdate=cloud.instanceColor.needsUpdate=true
 }
 return {ignite,update}
}
