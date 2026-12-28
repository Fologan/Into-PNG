import * as T from 'three'
let seed=112909
function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function field(){
 const n=96,src=new Uint8Array(n**3)
 for(let i=0;i<src.length;i++)src[i]=rng()*256
 let map=new T.Data3DTexture(src,n,n,n)
 map.format=T.RedFormat;map.minFilter=map.magFilter=T.LinearFilter;map.wrapS=map.wrapT=map.wrapR=T.RepeatWrapping;map.needsUpdate=true
 return map
}
const common=`
uniform highp sampler3D grain;uniform float time;uniform int zone;uniform vec3 lightDir,ice,ember;
varying vec3 xyz,wp;
float N(vec3 p){return texture(grain,(p+.5)/96.).r;}
const mat3 spin=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float fb(vec3 p){
 float t=0.,w=.52;
 for(int i=0;i<7;i++){t+=N(p)*w;p=spin*p*2.067;w*=.506;}
 return t;
}
float ridges(vec3 p){
 float t=0.,w=.55;
 for(int i=0;i<8;i++){t+=abs(.51-N(p))*w;p=spin*p*2.08;w*=.54;}
 return t;
}
float sat(float v){return clamp(v,0.,1.);}
`
const vert=`varying vec3 xyz,wp;void main(){
 xyz=position;vec4 world=modelMatrix*vec4(position,1.);
 wp=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`
const cloudsField=`
void main(){
 vec3 q=normalize(xyz);
 float arc=q.y-.37*q.x-.115-.15*sin(q.x*5.+.42);
 vec3 p=q*3.7+vec3(0.,0.,37.);
 float a=fb(p),b=fb(p+17.5);
 vec3 warp=p+vec3(a,b,fb(p-28.3))*2.8;
 float n=fb(warp*1.7);
 float dust=ridges(warp*3.5);
 float bow=abs(arc+.29*(b-.45)+.45*(a-.5));
 float band=exp(-bow*3.2);
 float curl=max(.0,1.-abs(arc+.5*(b-.46)+.29*(a-.46)) * 2.3);
 float fibers=pow(sat(1.22-dust*2.75),3.);
 float v=pow(sat((n-.17)*1.57),2.6);
 float haze= (.66*v+fibers*.6+.13*n)*band;
 float w=.55+smoothstep(.19,.79,dust*1.6+a*.43);
 float hue=smoothstep(.12,.84,.42+.28*sin(7.*q.x)+a-.49);
 float fire=haze*.235*curl+pow(v,3.)*.055;
 float glint=pow(haze*1.4,3.)*w;
 float snow=(.018*a+.025*haze+(1.-hue)*fire)*w+.07*pow(a,5.);
 gl_FragColor=vec4(sqrt(max(vec3(snow,hue*fire*w,glint*.125),vec3(0.))),w*.5);
}`
const deep=`
uniform samplerCube gas;
void main(){
 vec3 ray=normalize(wp-cameraPosition);
 vec4 gasSample=textureCube(gas,xyz);
 vec3 neb=gasSample.rgb*gasSample.rgb;
 vec3 col=vec3(.0015,.0035,.009)*(gasSample.a*2.)+ice*neb.x+ember*neb.y+vec3(.6,1.12,2.48)*neb.z;
 float d=length(ray-lightDir);
 col+=ember*(.00069/(.00021+d*d)+.09*exp(-d*7.));
 col+=vec3(5.,3.8,3.0)*(1.-smoothstep(.012,.016,d));
 gl_FragColor=vec4(col,1.);
}`
const relief=`
float weather(vec3 p){
 vec3 w=p*4.;float u=fb(w),v=fb(w+19.);
 w+=1.46*vec3(u,v,0.);
 return fb(3.1*w+vec3(time*.006,0.,0.))*.7+.35*fb(w*18.);
}
void main(){
 vec3 n=normalize(xyz);
 gl_FragColor=vec4(fb(n*5.8),fb(n*116.),ridges(n*72.),weather(n*1.4));
}`
const surface=`
uniform mat3 attitude;
uniform vec3 planeNormal;
uniform samplerCube terrain;
void main(){
 vec3 n=normalize(xyz),world=normalize(attitude*n);
 vec3 eye=normalize(cameraPosition-wp);
 float l=dot(world,lightDir),f=1.-sat(dot(world,eye)),day=smoothstep(-.11,.24,l);
 vec4 landform=textureCube(terrain,n);
 float h=landform.r;
 vec3 ocean=vec3(.006,.068,.153),air=ice;
 float clouds=textureCube(terrain,n+vec3(.032*sin(time*.021),0.,.038*sin(time*.016))).a;
 vec3 raw=vec3(0.);
 float shine=pow(sat(dot(reflect(-lightDir,world),eye)),86.);
 float wisp=landform.g;
 float lava=0.;
 if(zone==0){
  float land=smoothstep(.51,.553,h+.14*wisp-.06);
  float wave=pow(sat(1.2-landform.b*2.5),3.);
  vec3 continent=vec3(.12,.155,.128)*(.37+wave*1.8+wisp*.67);
  raw=mix(ocean,continent,land);
  raw+=vec3(.95,.73,.4)*shine*(1.-land);
  float c=smoothstep(.516,.715,clouds+wave*.029);
  raw=mix(raw,vec3(.78,.87,.95)*(.42+.85*wisp),c);
  float lights=smoothstep(.631,.79,N(n*371.)*.55+.225)*smoothstep(.52,.71,h)*(1.-day)*(1.-c);
  raw=raw*(.012+day*(.14+max(l,0.)*1.33));
  raw+=vec3(1.,.42,.082)*lights*.43;
 }else if(zone==1){
  vec3 u=n*vec3(3.,31.,3.)+h*.43;
  float mist=fb(u*2.2);
  float layer=.5+.5*sin(130.*(n.y+mist*.018+h*.038)+clouds*3.);
  float b=pow(.5+.5*sin(n.y*29.+mist+clouds*2.),3.);
  raw=mix(vec3(.048,.056,.176),vec3(.55,.41,.76),mist*.7+layer*.32);
  raw=mix(raw,vec3(.137,.54,.72),b*.64)*(.45+mist);
  raw*=day*(.24+max(0.,l))+.016;
 }else{
  float cracks=abs(h-.5+.11*(wisp-.49));
  lava=(.13*exp(-cracks*35.)+exp(-cracks*370.))*smoothstep(.39,.64,clouds);
  raw=vec3(.11,.046,.032)*ridges(n*42.)*(day+.028)+vec3(2.8,.29,.009)*lava;
  air=vec3(.99,.148,.02);
 }
 float k=-dot(planeNormal,world)/dot(planeNormal,lightDir);
 float rho=length(world+lightDir*k);
 if(k>0.&&rho>1.19&&rho<1.96)raw*=.36+.36*step(1.61,rho);
 raw+=air*(.033*day+.032*pow(f,3.)+.53*pow(f,6.)*(day+.06));
 raw+=mix(air,ember,day*.68)*pow(f,19.)*(.36+day*1.77);
 gl_FragColor=vec4(raw,1.);
}`
const atmosphere=`
uniform mat4 modelMatrix;
void main(){
 vec3 v=normalize(wp-cameraPosition),c=modelMatrix[3].xyz-cameraPosition;
 float r=length(cross(v,c))/length(modelMatrix[0].xyz)*1.099;
 float l=dot(normalize(v*dot(v,c)-c),lightDir);
 float halo=exp(-max(0.,r-1.)*89.)*.58+exp(-max(0.,r-1.)*34.)*.09;
 vec3 air=zone==2?vec3(.99,.15,.02):ice;
 gl_FragColor=vec4(mix(air,ember,smoothstep(.32,.83,l))*(.23+smoothstep(-.1,.7,l)*.77)*halo*smoothstep(1.095,1.07,r),1.);
}`.replace('smoothstep(1.095,1.07,r)','(1.-smoothstep(1.07,1.095,r))')
const rings=`
uniform vec3 center;
void main(){
 float d=length(xyz);
 float t=(d-1.19)/.77;
 float s=N(vec3(d*540.,.3,10.));
 float w=N(vec3(d*39.,1.2,5.));
 float bands=.3+.35*s+.35*w;
 bands*=smoothstep(0.,.09,t)*(1.-smoothstep(.91,1.,t));
 bands*=.27+.73*smoothstep(.0,.01,abs(t-.57)-.018);
 bands*=.35+.65*step(.0035,abs(t-.71));
 vec3 p=wp-center;
 float shadow=dot(p,lightDir)<0.?smoothstep(358.,363.,length(cross(p,lightDir))):1.;
 vec3 shade=mix(ice,vec3(1.,.92,.81),w)*(.068+shadow*.46)*bands;
 gl_FragColor=vec4(shade,bands*(zone==1?.39:.225));
}`
const moon=`
uniform mat3 tilt;
void main(){
 vec3 p=normalize(xyz),n=tilt*p;
 vec3 e=normalize(cameraPosition-wp);
 float f=ridges(17.*p),rock=fb(p*6.5)+.8*f;
 vec3 dp1=dFdx(wp),dp2=dFdy(wp);
 vec3 r1=cross(dp2,n),r2=cross(n,dp1);
 float det=dot(dp1,r1);
 n=normalize(abs(det)*n-sign(det)*(dFdx(rock)*r1+dFdy(rock)*r2)*.33);
 float l=dot(n,normalize(vec3(-.63,-.4,-.62)));
 float rim=pow(1.-sat(dot(e,tilt*p)),5.);
 vec3 col=(vec3(.012,.02,.036)+vec3(.79,.62,.49)*max(0.,l))*rock*rock+rim*max(0.,l)*ember;
 gl_FragColor=vec4(col,1.);
}`
export function universe(scene,gl){
 const root=new T.Group;scene.add(root)
 const u={grain:{value:field()},time:{value:0},zone:{value:0},lightDir:{value:new T.Vector3},ice:{value:new T.Color},ember:{value:new T.Color},attitude:{value:new T.Matrix3},planeNormal:{value:new T.Vector3},center:{value:new T.Vector3},tilt:{value:new T.Matrix3}}
 function layer(g,fragment,options={}){
  let mat=new T.ShaderMaterial({uniforms:u,vertexShader:vert,fragmentShader:common+fragment,...options})
  let m=new T.Mesh(g,mat);root.add(m);return m
 }
 // Cache procedural scalar fields on the GPU. The view, sunlight, clouds and
 // planetary shading are still evaluated in world space as the pilot moves.
 const compact=Math.min(innerWidth,innerHeight)<600
 function fieldMap(source,res){
  const rt=new T.WebGLCubeRenderTarget(res,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false})
  const camera=new T.CubeCamera(.1,4,rt)
  const material=new T.ShaderMaterial({vertexShader:vert,fragmentShader:common+source,uniforms:u,side:T.BackSide})
  const hull=new T.Mesh(new T.BoxGeometry(2,2,2),material)
  camera.update(gl,hull)
  material.dispose();hull.geometry.dispose()
  return {value:rt.texture}
 }
 u.gas=fieldMap(cloudsField,compact?384:640)
 u.terrain=fieldMap(relief,compact?512:896)
 let sphere=new T.SphereGeometry(1,104,72)
 let sky=layer(new T.BoxGeometry(1,1,1),deep,{side:T.BackSide,depthWrite:false})
 // Resolve near opaque surfaces before shading the distant sky.
 sky.scale.setScalar(3100);sky.renderOrder=100
 let planet=layer(sphere,surface),air=layer(sphere,atmosphere,{side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 let ring=layer(new T.RingGeometry(1.19,1.96,384),rings,{side:T.DoubleSide,transparent:true,depthWrite:false})
 let satellite=layer(sphere,moon)
 planet.scale.setScalar(360);air.scale.setScalar(360*1.099);ring.scale.setScalar(360)
 let count=38500,pts=[],color=[],sz=[]
 for(let i=0;i<count;i++){
  let y=2*rng()-1,x=rng()*6.283,rad=Math.sqrt(1-y*y),p=new T.Vector3(rad*Math.cos(x),y,rad*Math.sin(x))
  if(i<count*.35){p.set(rng()*2-1,(rng()+rng()+rng()-1.5)*.26,-1);p.y+=p.x*.37+.12+.14*Math.sin(p.x*5.);p.normalize()}
  pts.push(...p.multiplyScalar(1280+920*rng()).toArray())
  let r=rng()**8
  let tint=new T.Color([0xd0e9ff,0x96bbff,0xffe4bd,0x6591c9][i%4]).multiplyScalar(.07+r*1.5)
  color.push(...tint.toArray());sz.push(.84+2.12*rng()**6+r*1.9)
 }
 const g=new T.BufferGeometry()
 for(let [name,data,k] of [['position',pts,3],['tint',color,3],['sz',sz,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,k))
 let stars=new T.Points(g,new T.ShaderMaterial({uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexShader:`attribute vec3 tint;attribute float sz;uniform float time;varying vec3 c;void main(){c=tint*(.83+.17*sin(time*1.7+position.x));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=sz;}`,fragmentShader:`varying vec3 c;void main(){vec2 v=gl_PointCoord-.5;gl_FragColor=vec4(c,exp(-18.*dot(v,v)));}`}))
 stars.renderOrder=-3;root.add(stars)
 let dust=new T.BufferGeometry,loc=[],br=[]
 for(let i=0;i<5200;i++){loc.push((rng()-.5)*153,(rng()-.5)*99,rng()*115);br.push(rng()**3)}
 dust.setAttribute('position',new T.Float32BufferAttribute(loc,3));dust.setAttribute('br',new T.Float32BufferAttribute(br,1))
 u.flow={value:0}
 let motes=new T.Points(dust,new T.ShaderMaterial({uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexShader:`
 attribute float br;uniform float flow,time;varying float a,soft;varying vec3 col;uniform vec3 ice,ember;
 void main(){
 vec3 p=position;p.z=mod(p.z+flow,115.)-117.;
 p.xy+=vec2(sin(p.y+time*.22),cos(p.x+time*.24))*.23;
 float d=-p.z;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 soft=1.-smoothstep(1.,15.,d);
 a=smoothstep(2.,13.,d)*(1.-smoothstep(80.,115.,d))*(.35+.68*br);
 col=mix(ice,ember,step(.63,br));
 gl_PointSize=clamp((73.+116.*br)/d+soft*10.,1.,33.);
 }`,fragmentShader:`varying float a,soft;varying vec3 col;void main(){vec2 x=gl_PointCoord-.5;gl_FragColor=vec4(col,a*exp(-dot(x,x)*18.)*(1.-soft*.86));}`}))
 motes.frustumCulled=false;scene.add(motes)
 let eyeX=0,eyeY=0
 function update(dt,t,index,x,y,velocity,aspect){
  u.time.value=t;u.zone.value=index;u.flow.value+=dt*(velocity||3.3)
  eyeX+=(x-eyeX)*(1-Math.exp(-dt*4));eyeY+=(y-eyeY)*(1-Math.exp(-dt*4))
  let dx=-eyeX,dy=-eyeY
  u.ice.value.setHex([0x489efc,0xaf85ff,0x35d7ca][index])
  u.ember.value.setHex([0xff9951,0xff8bd0,0xff5120][index])
  let sign=index===1?-1:1
  u.lightDir.value.set(sign*(.342*aspect+dx*.028),-.133+.056*Math.sin(t*.061)+dy*.026,-1).normalize()
  let big=index===2
  planet.position.set(sign*(big?-202:-347)+dx*44+11*Math.sin(t*.067), (big?-359:-176)+dy*28+15*Math.sin(t*.106),-538)
  u.center.value.copy(planet.position)
  planet.rotation.set(.31,t*.006,.41*sign)
  planet.updateMatrix();u.attitude.value.setFromMatrix4(planet.matrix).multiplyScalar(1/360)
  air.position.copy(planet.position)
  ring.position.copy(planet.position);ring.rotation.set(index===1?1.26:1.79,.14,0)
  ring.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),.32*sign+dx*.056+.05*Math.sin(t*.094)))
  u.planeNormal.value.set(0,0,1).applyQuaternion(ring.quaternion)
  satellite.scale.setScalar(74)
  satellite.position.set(sign*(542+dx*32),248+dy*16+11*Math.sin(t*.25),-814);satellite.rotation.y=.024*t
  satellite.updateMatrix();u.tilt.value.setFromMatrix4(satellite.matrix).multiplyScalar(1/74)
  sky.rotation.set(dy*.013,dx*.03+.031*Math.sin(t*.047),.012*Math.sin(t*.1));stars.rotation.copy(sky.rotation)
  motes.position.set(dx*4,dy*2,0)
 }
 return {root,update,u}
}
