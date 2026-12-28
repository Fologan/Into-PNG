import {flare,heat} from './optics'
import {fireballs} from './fire'
import {wreckage} from './wreckage'
import * as T from 'three'
import {V,rand} from './models'
import {flashes,sparks} from './particles'
export function effects(scene,enemy){
 const wreck=wreckage(scene,enemy)
 const flames=fireballs(scene)
 const blasts=[],lights=[],dust=sparks(scene),traces=flashes(scene)
 const point=dust.point,vector=V()
 for(let i=0;i<4;i++){let l=new T.PointLight(0xff7b29,0,80);scene.add(l);lights.push(l)}
 let lastLight=0
 function flash(p,r,c=0xff590c,ring=true){
  traces.flash(p,r,c,ring)
  let l=lights[lastLight++%4];l.position.copy(p);l.position.z+=r;l.color.set(c);l.intensity=68*r*r;l.distance=9*r
 }
 function burst(p,r,blue=false,num=105,hit=null){
  blasts.push({p:p.clone(),r,blue,t:0})
  if(!blue){flames.ignite(p,r);wreck.shatter(p,r,hit);heat.value=Math.min(2,heat.value+.21*r)}
  flash(p,r,blue?0x03cfff:0xff5508)
  for(let i=0;i<num;i++){
   let v=vector.randomDirection(),f=i/num,c=blue?(i%3?0x41dfff:0xdeffff):[0xff4803,0xff910a,0xffd047,0xfff6cc,0xff3105][i%5]
   if(f<.032&&r<14)point(p,v.multiplyScalar(rand(.9,5)*r),blue?0x168cff:0xff4905,r*rand(.52,1.23),rand(.32,.84),2.3,.88)
   else point(p,v.multiplyScalar(rand(1.4,13)*r),c,r*rand(.031,.147),rand(.3,1.39),1.7)
  }
 }
 function ray(a,b,w,c,ttl=.1){flare.value=1;traces.ray(a,b,w,c,ttl)}
 function advance(dt,height,warp=0){
  wreck.update(dt,warp)
  if(dt>1)heat.value=flare.value=0
  for(let i=blasts.length-1;i>=0;i--)if((blasts[i].t+=dt)>1.25)blasts.splice(i,1)
  flames.update(dt)
  for(let l of lights)l.intensity*=Math.exp(-9*dt)
  traces.advance(dt);dust.advance(dt,height)
 }
 return {wreck,blasts,advance,point,flash,burst,ray,clear(){advance(4,900)}}
}
export function soundSystem(){
 let a,master,noise,music=document.getElementById("music"),mute=false
 function init(){
  if(!a){
   const Context=window.AudioContext||window.webkitAudioContext
   if(!Context)return
   try{a=new Context}catch{return}
   master=a.createGain();master.gain.value=.46;let limiter=a.createDynamicsCompressor();master.connect(limiter);limiter.connect(a.destination)
   noise=a.createBuffer(1,a.sampleRate*3,a.sampleRate);let b=noise.getChannelData(0)
   for(let i=0;i<b.length;i++)b[i]=rand(-1,1)
  }
  if(a.state==='suspended')a.resume()
 }
 function tone(start,end,duration,vol,kind='sine',wait=0){
  if(!a||mute)return
  let t=a.currentTime+wait,g=a.createGain(),o,f
  if(kind==='noise'){o=a.createBufferSource();o.buffer=noise;f=a.createBiquadFilter();f.type="lowpass";o.connect(f);f.connect(g)}
  else{o=a.createOscillator();o.type=kind;o.connect(g);f=o}
  f.frequency.setValueAtTime(start,t);f.frequency.exponentialRampToValueAtTime(end,t+duration)
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
  g.connect(master);if(kind==='noise')o.start(t,rand(0,.39));else o.start(t);o.stop(t+duration+.01)
 }
 function play(name){
  switch(name){
   case 'laser':tone(760,91,.121,.114,'triangle');tone(5100,370,.12,.128,'noise');tone(180,55,.126,.145);break
   case 'blast':case 'boom':{
    let big=name==='boom',r=big?2.4:.88;tone(123,26,r*.74,.62);tone(3940,83,r,.46,'noise');tone(630,52,r,.67,'noise',.061);break}
   case 'hit':tone(1750,296,.074,.097,'square');break
   case 'ouch':tone(283,45,.57,.33,'sawtooth');tone(3800,70,.5,.61,'noise');break
   case 'enemy':tone(430,70,.52,.18,'triangle');break
   case 'nova':tone(95,1230,.75,.23,'triangle');tone(196,37,1.3,.66);tone(8888,460,1,.42,'noise');break
   case 'roll':tone(50,520,.69,.27,'triangle');tone(470,7100,.86,.56,'noise');tone(165,42,.72,.48,'sine',.22);break
   case 'start':tone(80,580,.63,.27,'triangle');tone(3300,210,.85,.3,'noise');break
   case 'warn':tone(520,470,.23,.19,'triangle');tone(520,470,.27,.2,'triangle',.25);break
  }
 }
 function sync(active){music.muted=mute;music.volume=.32;if(active&&!mute)music.play().catch(()=>{});else music.pause()}
 return {play,init,sync,toggle(active){mute=!mute;sync(active);if(a)master.gain.value=mute?0:.46;return mute}}
}
