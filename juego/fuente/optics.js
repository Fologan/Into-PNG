import * as T from 'three'
export const reflectedView={value:null},screenScale={value:new T.Vector2()},capture={value:null},flare={value:0},heat={value:0},solar={value:new T.Vector3},spectrum={value:new T.Color}
const reflection=`
uniform samplerCube probe;uniform sampler2D reflectedView;uniform vec2 screenScale;uniform float laser,blast;uniform vec3 solar,spectrum;
vec3 bounce(vec3 norm,vec3 dir,float blur){
 vec3 r=inverseTransformDirection(reflect(-dir,norm),viewMatrix);
 vec3 env=textureLod(probe,r,blur).rgb;
 // The previous frame contains the forward reflection, including enemy flashes.
 if(r.z<-.3&&screenScale.y>0.&&length(vViewPosition)<21.){
  vec2 uv=.5-r.xy/r.z*screenScale;
  vec2 blend=smoothstep(vec2(0.),vec2(.12),min(uv,1.-uv));
  env=mix(env,min(vec3(4.),texture2D(reflectedView,uv).rgb),blend.x*blend.y*.83);
 }
 float band=pow(max(0.,dot(r,normalize(vec3(-.7,.43,-.46)))),14.);
 env+=vec3(.31,.62,1.)*(.115+.34*band)*smoothstep(-.06,.09,r.y);
 env+=spectrum*(.011/(.0018+pow(length(r-solar),2.)));
 env+=vec3(.012,.13,.36)*pow(max(0.,dot(r,vec3(0.,-.8,.6))),2.);
 env+=vec3(.01,.57,1.8)*laser*(.063+.75*pow(max(0.,-r.z),8.))*step(length(vViewPosition),21.);
 env+=vec3(1.74,.29,.01)*blast*(.073+.94*pow(max(0.,-r.z),4.))*step(length(vViewPosition),21.);
 return env;
}`
// A point light beyond its existing radius contributes exactly zero. Skip
// attenuation, normal and BRDF calculations for the rest of the fleet.
const localLights=T.ShaderChunk.lights_fragment_begin.replace(
 /(getPointLightInfo\([\s\S]*?RE_Direct\([^;]+;)/,
 `{
  vec3 d=pointLight.position-geometryPosition;
  if(pointLight.distance<=0.0||dot(d,d)<pointLight.distance*pointLight.distance){
   $1
  }
 }`
)
function link(shader){
 Object.assign(shader.uniforms,{probe:capture,reflectedView,screenScale,laser:flare,blast:heat,solar,spectrum})
 shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',localLights).replace('void main() {',reflection+'\nvoid main() {')
}
export function plating(mat){
 mat.metalness=.76;mat.roughness=.31
 mat.onBeforeCompile=shader=>{
  link(shader)
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 pattern=texture2D(map,vMapUv).rgb;
   float metal=pattern.r;
   float paint=smoothstep(.18,.68,max(diffuseColor.r,diffuseColor.g));
   float alloy=smoothstep(.02,.11,diffuseColor.b);
   float wear=smoothstep(.89,1.,metal);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.46,.47),wear);
   diffuseColor.rgb*=mix(.04,1.24,metal*metal*.36+metal*.64);
   diffuseColor.rgb*=mix(.66,1.,pattern.b);
  `).replace('#include <roughnessmap_fragment>',`
   float roughnessFactor=clamp(.09+pattern.g*.39+paint*.047,.135,.65);
  `).replace('#include <metalnessmap_fragment>',`
   float metalnessFactor=clamp(.88-paint*.45+wear*.32,.24,1.);
  `).replace('#include <opaque_fragment>',`
   float fres=pow(1.-max(.0,dot(normal,geometryViewDir)),4.);
   vec3 env=bounce(normal,geometryViewDir,roughnessFactor*6.8);
   outgoingLight+=env*(mix(.11,.76,fres)+diffuseColor.rgb*metalnessFactor*.84)*(.23+.77*metal);
   #include <opaque_fragment>
  `)
 }
}
export function canopy(){
 let m=new T.MeshPhysicalMaterial({color:0x092236,metalness:.55,roughness:.085,clearcoat:1,clearcoatRoughness:.04})
 m.onBeforeCompile=sh=>{
  link(sh)
  sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
    float facing=max(0.,dot(normal,geometryViewDir));
    vec3 reflected=bounce(normal,geometryViewDir,.61);
    vec3 layer=bounce(normalize(normal+vec3(.047,.08,0.)),geometryViewDir,1.7);
    vec3 film=mix(vec3(.005,.017,.035),vec3(.023,.133,.16),1.-facing);
    outgoingLight=outgoingLight+film+reflected*(.42+1.23*pow(1.-facing,2.3))+layer*vec3(.18,.083,.032);
    outgoingLight+=vec3(.002,.046,.094)*pow(max(0.,normal.y),7.);
    #include <opaque_fragment>
  `)
 }
 return m
}
export function reflectionRig(gl,scene,ship,sun,sky){
 const hdr=gl.extensions.has('EXT_color_buffer_float')
 const probe=new T.CubeCamera(.12,3300,new T.WebGLCubeRenderTarget(144,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter,type:hdr?T.HalfFloatType:T.UnsignedByteType}))
 let side=0,wait=0,region=-1,shadow=0
 gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 sun.shadow.autoUpdate=false
 Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:38})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00012;sun.shadow.normalBias=.008
 scene.add(sun.target)
 ship.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}})
 const leds=[-1,1].map(s=>{
  let light=new T.PointLight(0x00baff,1,3)
  scene.add(light)
  let cap=new T.PointLight(0x3ad7ff,.06,1.7)
  scene.add(cap)
  return [light,cap,s]
 })
 return function(dt,t,zone){
  sun.position.copy(ship.position).add(new T.Vector3(zone===1?-10:10,5.6,-9.6))
  sun.target.position.copy(ship.position)
  solar.value.copy(sun.position).sub(ship.position).normalize()
  spectrum.value.copy(sun.color)
  // Keep the light count constant across camera changes and damage flicker.
  ship.updateMatrix()
  for(let [engine,l,s] of leds){
   engine.position.set(s*.92,.34,2.63).applyMatrix4(ship.matrix)
   l.position.set(s*.48,.95,-.03).applyMatrix4(ship.matrix)
   engine.intensity=ship.visible?(.84+.12*Math.sin(t*42))*ship.scale.x**2:0
   l.intensity=ship.visible?(.047+.18*flare.value)*ship.scale.x**2:0
  }
  wait-=dt;shadow-=dt
  if(region!==zone||wait<=0){
   probe.position.copy(ship.position);probe.position.y+=ship.scale.x*.74
   if(region!==zone){
    probe.update(gl,sky);capture.value=probe.renderTarget.texture
    region=zone
   }else{
    // Refresh one direction at a time. The opaque hull is excluded from the capture.
    probe.updateMatrixWorld()
    gl.setRenderTarget(probe.renderTarget,side)
    gl.render(sky,probe.children[side]);gl.setRenderTarget(null)
    side=(side+1)%6
   }
   wait=ship.visible?.049:.16
  }
  sun.shadow.needsUpdate=ship.visible&&shadow<=0
  if(sun.shadow.needsUpdate)shadow=.026
  heat.value*=Math.exp(-5*dt);flare.value*=Math.exp(-15*dt)
 }
}
