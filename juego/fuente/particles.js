import * as T from 'three'
import {haloTexture,V,rand} from './models'
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
const Y=V(0,1,0)
// Circular buffer of spawn data with a repeated index sequence, so even
// a wrapped range needs just one draw. Only new particles cross the bus.
export function sparks(scene){
 const capacity=5500,stride=14
 const g=new T.BufferGeometry(),indices=new Uint16Array(capacity*2)
 for(let i=0;i<indices.length;i++)indices[i]=i%capacity
 g.setIndex(new T.BufferAttribute(indices,1))
 const data=new Float32Array(capacity*stride),buf=new T.InterleavedBuffer(data,stride).setUsage(T.DynamicDrawUsage)
 let offset=0
 for(const [key,n] of [['position',3],['velocity',3],['tint',3],['timing',2],['shape',3]]){
  g.setAttribute(key,new T.InterleavedBufferAttribute(buf,n,offset));offset+=n
 }
 const uniforms={height:{value:900},clock:{value:0}}
 const m=new T.ShaderMaterial({...additive,uniforms,vertexShader:`
 uniform float height,clock;
 attribute vec3 velocity,tint,shape;attribute vec2 timing;
 varying vec3 col;varying float age;
 void main(){
  float t=clock-timing.x,q=1.-t/timing.y;
  col=tint;age=clamp(q*1.42,0.,1.);
  if(q<=0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
  vec3 at=position+velocity*((1.-exp(-shape.y*t))/shape.y);
  vec4 p=modelViewMatrix*vec4(at,1.);
  gl_Position=projectionMatrix*p;
  gl_PointSize=clamp(shape.x*(.58+.42*q+shape.z*(1.-q))*height/max(.01,-p.z),1.,480.);
 }`,fragmentShader:`varying vec3 col;varying float age;
 void main(){vec2 uv=gl_PointCoord*2.-1.;float d=dot(uv,uv);if(d>1.)discard;float b=1.-d;
 gl_FragColor=vec4(col*(.7+age*.56)+vec3(.4,.15,.035)*pow(b,7.),age*b*b);}`})
 const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=3;o.visible=false;scene.add(o)
 let begin=0,count=0,next=0,written=0,time=0
 const palette=new Map()
 function point(p,v,c,s,t,drag=1.7,grow=0){
  if(count===capacity)return
  let color=palette.get(c)
  if(!color){color=new T.Color(c).convertLinearToSRGB();palette.set(c,color)}
  const k=next*stride
  p.toArray(data,k);v.toArray(data,k+3);color.toArray(data,k+6)
  data[k+9]=time;data[k+10]=t;data[k+11]=s;data[k+12]=drag;data[k+13]=grow
  next=(next+1)%capacity;written++;count++
 }
 function advance(dt,height){
  if(dt>1)time=begin=count=next=written=0
  time+=dt
  while(count>0&&time>=data[begin*stride+9]+data[begin*stride+10]){
   begin=(begin+1)%capacity;count--
  }
  o.visible=count>0
  if(written){
   const k=next-written
   if(k<0)buf.addUpdateRange((capacity+k)*stride,-k*stride)
   if(next>0)buf.addUpdateRange(Math.max(k,0)*stride,Math.min(next,written)*stride)
   buf.needsUpdate=true;written=0
  }
  g.setDrawRange(begin,count);uniforms.clock.value=time;uniforms.height.value=height
 }
 return {point,advance}
}
// Lasers, optical flares and shock fronts use permanent instance buffers.
export function flashes(scene){
 const dummy=new T.Object3D(),col=new T.Color(),dir=V()
 const basic=new T.MeshBasicMaterial(additive)
 const halos=new T.ShaderMaterial({...additive,uniforms:{disc:{value:haloTexture()}},
  vertexShader:`varying vec3 rgb;varying vec2 v;
   void main(){
    vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
    p.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    gl_Position=projectionMatrix*p;v=uv;rgb=instanceColor;
   }`,fragmentShader:`uniform sampler2D disc;varying vec2 v;varying vec3 rgb;
   void main(){gl_FragColor=vec4(rgb,texture2D(disc,v).a);}`})
 function batch(g,mat,n,order){
  const o=new T.InstancedMesh(g,mat,n)
  o.renderOrder=order;o.count=0;o.frustumCulled=false;o.visible=false
  o.setColorAt(0,col);o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.instanceColor.setUsage(T.DynamicDrawUsage)
  scene.add(o);return o
 }
 const glows=batch(new T.PlaneGeometry(),halos,192,2)
 const rings=batch(new T.TorusGeometry(1,.012,4,80),basic,64,2)
 const rays=batch(new T.CylinderGeometry(1,1,1,6),basic,36,0)
 const pulses=Array.from({length:64},()=>({p:V(),q:new T.Quaternion(),t:0,d:0}))
 const beams=Array.from({length:12},()=>({p:V(),q:new T.Quaternion(),t:0,d:0}))
 let pulseIndex=0,rayIndex=0
 function flash(p,r,c,ring){
  const a=pulses[pulseIndex++%pulses.length]
  a.p.copy(p);a.t=0;a.d=ring?.62:.19;a.r=r;a.c=c;a.ring=ring
  if(ring){dummy.rotation.set(rand(-1.15,1.15),rand(-.6,.6),0);a.q.copy(dummy.quaternion)}
 }
 function ray(a,b,w,c,d){
  const l=beams[rayIndex++%beams.length]
  dir.subVectors(b,a);l.p.copy(a).lerp(b,.5);l.h=dir.length()
  l.q.setFromUnitVectors(Y,dir.normalize());l.w=w;l.c=c;l.t=0;l.d=d
 }
 function add(o,c,intensity,x,y,z){
  dummy.scale.set(x,y,z);dummy.updateMatrix()
  o.setMatrixAt(o.count,dummy.matrix);o.setColorAt(o.count++,col.setHex(c).multiplyScalar(intensity))
 }
 function update(o){
  o.visible=o.count>0
  if(o.visible){
   for(const a of [o.instanceMatrix,o.instanceColor]){
    a.clearUpdateRanges();a.addUpdateRange(0,o.count*a.itemSize);a.needsUpdate=true
   }
  }
 }
 function advance(dt){
  glows.count=rings.count=rays.count=0
  for(const l of beams)if(l.t<l.d&&(l.t+=dt)<l.d){
   dummy.position.copy(l.p);dummy.quaternion.copy(l.q)
   const r=l.w*(1-l.t/l.d)
   add(rays,0xf5ffff,1,r*.48,l.h,r*.48)
   add(rays,l.c,.57,r*1.35,l.h,r*1.35)
   add(rays,l.c,.11,r*3.5,l.h,r*3.5)
  }
  for(const a of pulses)if(a.t<a.d&&(a.t+=dt)<a.d){
   const f=a.t/a.d,k=a.r*(.61+f*.92),b=1.32*(1-f)**4
   dummy.position.copy(a.p);dummy.quaternion.identity()
   dummy.position.z=a.p.z+k*.2;add(glows,a.c,b,k*9,k*8,1)
   dummy.position.z=a.p.z+k*.28;add(glows,0xffedd0,b,k*3.3,k*3.3,1)
   dummy.position.z=a.p.z+k*.5;add(glows,a.c,b,k*23,k*.46,1)
   if(a.ring){
    const r=k*5.85*Math.sqrt(f)
    dummy.position.copy(a.p);dummy.quaternion.copy(a.q)
    add(rings,a.c,.68*(1-f)**2,r,r,r)
   }
  }
  update(rays);update(rings);update(glows)
 }
 return {flash,ray,advance}
}
