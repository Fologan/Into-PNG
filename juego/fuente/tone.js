import {reflectedView,screenScale} from './optics'
import * as T from 'three'
export function compositor(gl){
 const scene=new T.Scene,camera=new T.Camera(),quad=new T.Mesh(new T.PlaneGeometry(2,2))
 quad.frustumCulled=false;scene.add(quad)
 const type=gl.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
 let original=new T.WebGLRenderTarget(8,8,{samples:0,type,depthTexture:new T.DepthTexture(8,8,T.UnsignedIntType)}),pyramid=Array.from({length:5},()=>new T.WebGLRenderTarget(4,4,{depthBuffer:false,type}))
 function pass(uniforms,fragmentShader){return new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;'+fragmentShader})}
 let blur=pass({img:{value:null},delta:{value:new T.Vector2},threshold:{value:1}},`
 uniform sampler2D img;uniform vec2 delta;uniform float threshold;
 vec3 brightness(vec2 uv){
  vec3 c=min(texture2D(img,uv).rgb,vec3(5.));float m=max(c.r,max(c.b,c.g));return c*mix(1.,smoothstep(.44,1.,m),threshold);
 }
 void main(){vec2 x=vec2(delta.x,0.),y=vec2(0.,delta.y);
 x*=.68;y*=.68;
 vec3 c=brightness(v+x+y)+brightness(v+x-y)+brightness(v-x+y)+brightness(v-x-y);
 gl_FragColor=vec4(c*.25,1.);
 }`)
 let composite=pass({deckMode:{value:0},img:{value:original.texture},depth:{value:original.depthTexture},wh:{value:new T.Vector2},sun:{value:new T.Vector2},tint:{value:new T.Color},g1:{value:pyramid[1].texture},g2:{value:pyramid[2].texture},g3:{value:pyramid[3].texture},g4:{value:pyramid[4].texture}},`
 uniform sampler2D img,depth,g1,g2,g3,g4;
 uniform int deckMode;
 // Fold the two screen-space gradients into the output instead of blending
 // an extra full-screen DOM layer over the mobile drawing buffer.
 vec3 shade(vec3 src){
  float y=v.y;
  if(deckMode==2){
   vec3 low=mix(src,vec3(2.,8.,18.)/255.,201./255.*clamp((.14-y)/.08,0.,1.));
   low=mix(low,vec3(1.,8.,21.)/255.,max(0.,1.-y/.06));
   return mix(low,vec3(2.,8.,25.)/255.,130./255.*max(0.,(y-.92)/.08));
  }
  float rim=clamp((length(v-.5)*1.41421356-.46)/.54,0.,1.);
  vec3 a=mix(src,vec3(2.,5.,14.)/255.,rim*94./255.);
  a=mix(a,vec3(2.,7.,18.)/255.,222./255.*max(0.,1.-y/.26));
  a=mix(a,vec3(0.,5.,16.)/255.,101./255.*max(0.,(y-.79)/.21));
  return mix(src,a,deckMode==0?.67:.18);
 }
 uniform vec2 wh,sun;uniform vec3 tint;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 float Z(vec2 p){return .23/(1.0000697-textureLod(depth,p,0.).x);}
 float contact(float z){
  if(z>128.)return 1.;
  float occlusion=0.;
  vec2 radius=vec2(.009*wh.y)/wh;
  float phi=hash(gl_FragCoord.xy)*3.14;
  vec2 dir=vec2(cos(phi),sin(phi));
  for(int i=0;i<4;i++){
   vec2 u=dir*radius*(.33+.36*float(i));
   float a=(z-Z(v+u))/z,b=(z-Z(v-u))/z;
   vec2 d=vec2(a,b);
   vec2 f=smoothstep(.001,.012,d)*(1.-smoothstep(.015,.128,d));
   occlusion+=max(f.x+f.y-.45,0.);
   dir=mat2(-.737,.676,-.676,-.737)*dir;
  }
  return max(.34,1.-.208*occlusion);
 }
 vec3 solar(vec2 p){
  float a=wh.x/wh.y;
  vec2 q=(p-sun)*vec2(a,1.);
  float d=length(q),ray=exp(-abs(q.y)*443.-abs(q.x)*6.);
  vec3 light=tint*(ray*.89+.00055/(.0007+d*d)+.13*exp(-d*6.));
  vec2 u=(p-.5+(sun-.5)*.49)*vec2(a,1.);
  light+=vec3(.065,.11,.19)*exp(-length(u)*17.);
  u=(p-.5+(sun-.5)*.92)*vec2(a,1.);
  light+=vec3(.012,.026,.024)*exp(-abs(length(u)-.042)*157.);
  u=(p-.5-(sun-.5)*.55)*vec2(a,1.);
  light+=tint*.047*exp(-dot(u,u)*670.);
  return light;
 }
 vec3 film(vec3 c){
  vec3 f=max(vec3(0.),c-.002);
  vec3 y=(f*(2.51*f+.065))/(f*(2.43*f+.59)+.145);
  return mix(y,1.-exp(-f*1.26),.29);
 }
 // Filter only high-contrast edges in the final pass instead of multisampling
 // the HDR color and depth buffers at every intermediate step.
 float luma(vec2 uv){return dot(min(texture2D(img,uv).rgb,vec3(1.)),vec3(.25,.58,.17));}
 vec3 edge(vec3 src){
  vec2 p=vec2(.62)/wh;
  float a=luma(v-p),b=luma(v+vec2(p.x,-p.y)),c=luma(v+vec2(-p.x,p.y)),d=luma(v+p);
  vec2 t=vec2(c+d-a-b,a+c-b-d);
  float k=max(abs(t.x),abs(t.y));
  if(k<.056)return src;
  t*=.68/(wh*k);
  vec3 q=(texture2D(img,v+t).rgb+texture2D(img,v-t).rgb)*.5;
  return mix(src,q,smoothstep(.056,.38,k)*.53);
 }
 void main(){
 vec2 c=v-.5;vec3 src=edge(texture2D(img,v).rgb);
 vec3 bloom=texture2D(g1,v).rgb*.129+texture2D(g2,v).rgb*.122+texture2D(g3,v).rgb*.132+texture2D(g4,v).rgb*.136;
 float vis=smoothstep(.45,2.4,texture2D(g2,sun).r);
 vec3 rgb=src*contact(Z(v))+bloom+solar(v)*vis;
 rgb=film(rgb*(1.04-.6*dot(c,c)));
 rgb+=.002*(hash(v*wh)-.5);
 gl_FragColor=vec4(rgb,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb=shade(gl_FragColor.rgb);
 }`)
 const reflection=new T.WebGLRenderTarget(700,394,{type,depthBuffer:false})
 return (world,cam,universe,deck)=>{
  let {width:w,height:h}=gl.domElement;original.setSize(w,h)
  screenScale.value.set(1/cam.aspect,deck||!reflectedView.value?0:1)
  gl.setRenderTarget(original);gl.render(world,cam)
  if(deck){
   blur.uniforms.img.value=original.texture;blur.uniforms.threshold.value=0
   blur.uniforms.delta.value.set(1.6/w,1.6/h)
   gl.setRenderTarget(reflection);quad.material=blur;gl.render(scene,camera)
   deck.vis.front.value=reflection.texture
   gl.setRenderTarget(original);gl.autoClear=false;gl.clearDepth()
   gl.render(deck.scene,deck.eye);gl.autoClear=true
  }
  let prev=original
  for(let p of pyramid){
   let first=prev===original
   p.setSize(Math.max(1,prev.width>>1),Math.max(1,prev.height>>1));blur.uniforms.img.value=prev.texture
   blur.uniforms.threshold.value=first?1:0;blur.uniforms.delta.value.set(1.29/prev.width,1.29/prev.height)
   gl.setRenderTarget(p);quad.material=blur;gl.render(scene,camera);prev=p
  }
  reflectedView.value=deck?null:pyramid[1].texture
  const un=composite.uniforms,s=universe.u.lightDir.value.clone().applyQuaternion(cam.quaternion.clone().invert())
  un.deckMode.value=deck?(cam.aspect<=1?2:1):0;un.wh.value.set(w,h)
  let lens=cam.projectionMatrix.elements[5]*.5
  if(s.z>=-.1)un.sun.value.set(10,10)
  else un.sun.value.set(.5-lens*s.x/s.z*h/w,.5-lens*s.y/s.z)
  un.tint.value.copy(universe.u.ember.value)
  gl.setRenderTarget(null);quad.material=composite;gl.render(scene,camera)
 }
}
