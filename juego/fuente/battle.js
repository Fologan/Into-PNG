import * as T from 'three'
import {V,glow,group,mesh,rand,pi} from './models'
import {clamp,mix,smooth} from './space'
export const speedFor=n=>1+2.4*(1-1/(1+.058*(n-1)))
export const tuning={step:1/120,move:2.14,follow:21,vertical:3.16,followY:24,rollTime:.69,loopTime:1.31,recharge:1.7,fire:.134,iframes:1.12,shield:6}
export const lanes=[.532,-.025,-.608]
const {sin,cos,abs,max,min,hypot}=Math
export function battle(c,sound){
 const {boss,player,ships,stones,fx,at,xy,scene}=c
 const target={x:0,y:0},steer={x:0,y:-.35,lane:1},ship={x:0,y:-.35,roll:0,tilt:0}
 const vertical=()=>c.camera.aspect<=1
 function layout(){
  steer.lane=ship.y>.28?0:ship.y<-.316?2:1
  steer.x=vertical()?0:clamp(ship.x,-.77,.77)
  steer.y=vertical()?lanes[steer.lane]:clamp(ship.y,-.775,.635)
 }
 function lane(i){
  steer.lane=clamp(i,0,2)
  steer.x=0;steer.y=lanes[steer.lane]
 }
 // Capture the attack destination at launch, never follow a dodge.
 function destination(){
  return vertical()?{x:0,y:lanes[steer.lane]}:{x:ship.x,y:ship.y}
 }
 let s={},foes=[],debris=[],shots=[],notes=[],bullets=[]
 const dist=(a,b)=>hypot((a.x-b.x)*c.camera.aspect,a.y-b.y)
 for(let i=0;i<36;i++){
  let g=group(scene);glow(g,0xff1300,0,0,0,4,4,1.4);glow(g,0xff6324,0,0,.1,5,.56,1.4)
  mesh(g,new T.SphereGeometry(.26,10,8),new T.MeshBasicMaterial({color:0xffefbc}));g.visible=false;bullets.push(g)
 }
 function clear(scope=true){
  shots.forEach(b=>b.o.visible=false);shots.length=0
  if(scope){
   ships.concat(stones).forEach(o=>o.visible=false)
   foes.length=debris.length=notes.length=0
   fx.clear()
  }
 }
 function start(){
  Object.assign(s,{focus:null,arming:0,fired:0,trick:null,boost:0,recharge:tuning.recharge,evade:0,bufferMove:null,phase:'fleet',wave:1,hp:tuning.shield,score:0,energy:0,combo:0,multi:1,streak:0,
   grace:0,shock:0,flash:0,kick:0,buffer:0,cool:0,warp:0,hit:0,clock:0,asteroids:0,kills:0,elapsed:0,shake:0,pulse:0})
  Object.assign(ship,{x:0,y:-.35,roll:0,tilt:0,spin:0,pitch:0,vy:0})
  if(vertical())ship.y=lanes[1]
  layout();Object.assign(target,{x:0,y:0})
  clear();wave()
 }
 function wave(){
  foes.length=0;ships.forEach(o=>o.visible=false)
  let n=s.wave,v=speedFor(n)
  Object.assign(s,{phase:'fleet',age:0,speed:v,gun:.92/min(v,1.7),rock:1.38,attack:0,focus:null,arming:0,destroyed:0,warp:0})
  // Formation fans into the flight path, then sends single interceptors
  let cols=n>=4?7:6,rows=n%3===0||n>=5?3:2
  for(let i=0;i<cols*rows;i++){
   let o=ships[i],row=Math.floor(i/cols),j=i%cols-(cols-1)*.5
   let hp=3+(row===0&&n>2?1:0)+(n>6&&row===1?1:0)
   o.visible=true
   foes.push({o,coord:{x:0,y:0},hp,maxhp:hp,i,row,j,cols,rows,type:'ship',t:0,dive:0,blast:0})
  }
  s.total=foes.length
  for(let a of boss.parts){
   a.hp=a.maxhp=(a.x?15:24)+min(21,2*(n-1));a.type=a.x?'rotor':'core';a.blast=0
   a.rotor.visible=a.flare.visible=!!a.x
  }
  boss.door.visible=true;boss.door.scale.setScalar(1);boss.p.visible=true
  poseBoss();formation(0)
 }
 function poseBoss(){
  let f=s.phase==='fleet'?0:s.phase==='close'?smooth(clamp(s.age/2.95,0,1)):1
  const aspect=c.camera.aspect
  const fit=clamp(aspect*.835,.255,1.15)
  let scale=mix(min(1,aspect*1.19),vertical()?fit:clamp(aspect/1.78,.68,1.45),f)
  let d=mix(245,69,f),y=mix(.45+.012*sin(s.clock*.5),.138+.075*sin(s.clock*.78),f),x=f*.074*sin(s.clock*.53)
  if(vertical()){y=mix(.552,.268+.035*sin(s.clock*.78),f);x*=.51}
  if(s.phase==='finale'){
   d+=s.age*s.age*3
   boss.p.visible=s.age<2.2
  }
  boss.p.rotation.set(-.063+.046*sin(s.clock*.46),.114*sin(s.clock*.46),.046*cos(s.clock*.59))
  c.fleet(d,y,s.phase==='fleet'?1:s.phase==='close'?max(0,1-s.age*2.3):0,scale,x)
  for(let a of boss.parts){
   a.pos=(a.pos??V()).set(a.x,0,13.4).applyQuaternion(boss.p.quaternion).multiplyScalar(scale).add(boss.p.position)
   a.coord=xy(a.pos,a.coord);a.radius=scale*(a.x?14:16)/-a.pos.z;a.blast=max(0,a.blast-tuning.step)
  }
 }
 function formation(dt){
  for(let a of foes){
   if(a.hp<=0)continue
   let {j,i,row,o,cols,rows}=a
   a.t+=dt*s.speed;a.blast=max(0,a.blast-dt)
   if(a.dive){
    a.dive+=dt/a.runTime
    let f=min(1,a.dive),q=f**1.64,d=mix(a.origin.d,12,q)
    a.coord.x=mix(a.origin.x,a.end.x,q)+.105*sin(f*6.283);a.coord.y=mix(a.origin.y,a.end.y,q)
    a.pos=at(a.coord.x,a.coord.y,d,o.position)
    const r=vertical()?clamp(c.camera.aspect*1.41,.44,.88):1.09
    a.radius=4.05*r/d;o.scale.setScalar(r);o.rotation.z=sin(f*6.28)*1.24
    if(f>=1){
     if(dist(a.coord,ship)<.267)hurt()
     a.dive=0;a.t=0
    }
   }else{
    let f=1-Math.exp(-.17*a.t),d=99-row*13-f*36+sin(a.t+i)*3
    let x=(j/(cols-1))*(1.02+row*.13+.24*f)+.105*sin(a.t*.97+s.wave*1.3)
    let y=.14+.024*abs(j)-row*.202+.062*sin(a.t*1.4+i*.55)+.023*cos(j+a.t)-.09*f
    if(s.wave%3===2)y-=.072*abs(j)-.08
    if(vertical()){
     let col=i%4,line=Math.floor(i/4)
     x=(col-1.5)*.386+.116*sin(a.t*.94+line*.65)
     y=.319-line*(rows*cols>14?.101:.139)+.031*sin(a.t*1.34+col*.84)-.054*f
    }
    a.coord.x=x;a.coord.y=y;a.pos=at(x,y,d,o.position)
    o.rotation.set(.15*sin(i+a.t),-.21*cos(i-a.t),.21*sin(a.t*1.7+j*.76))
    let scale=vertical()?clamp(c.camera.aspect*1.92,.64,1.28):1.47-.11*row
    o.scale.setScalar(scale);a.radius=3.65*scale/d
   }
  }
 }
 function hurt(){
  if(s.grace>0||s.evade>0||!['fleet','rotors','core'].includes(s.phase))return
  s.hp--;s.shock=.65;s.grace=tuning.iframes;s.shake=.166;s.combo=s.streak=0;s.multi=1
  sound.play('ouch');fx.burst(player.position,.64,true,48)
  if(s.hp<=0){
   s.phase='dead';s.age=0;player.visible=false
   fx.burst(player.position,1.67,false,220);sound.play('boom')
  }
 }
 function enemyRound(a,spread=0){
  let o=bullets.find(o=>!o.visible);if(!o)return
  let origin=a.pos.clone(),p=xy(origin),dest=destination(),x=dest.x+spread,y=dest.y
  o.visible=true;o.position.copy(origin)
  shots.push({o,p,x,y,side:Math.sign(p.x)||1,d:-origin.z,t:0,duration:1.03/min(s.speed**.6,1.74)+.255})
 }
 function rock(){
  let o=stones.find(o=>!o.visible);if(!o)return
  let dir=Math.sign(rand(-1,1))||1
  let a={o,type:'rock',hp:3,maxhp:3,t:0,x:rand(.67,.9)*dir,y:rand(-.12,.47),end:destination(),blast:0}
  o.visible=true;debris.push(a)
 }
 function hazards(dt){
  for(let i=debris.length-1;i>=0;i--){
   let a=debris[i],o=a.o;a.t+=dt*min(s.speed**.62,2.15)/5.5
   let q=a.t**1.6,d=mix(94,13,q)
   a.coord??={};a.coord.x=mix(a.x,a.end.x,q);a.coord.y=mix(a.y,a.end.y,q)
   a.pos=at(a.coord.x,a.coord.y,d,o.position);o.scale.setScalar(3.14-q*1.28)
   o.rotation.x+=dt*.57;o.rotation.z+=dt*.41
   a.radius=2*o.scale.x/d;a.blast=max(0,a.blast-dt)
   if(a.t>=1||a.hp<=0){
    if(a.hp>0&&dist(a.coord,ship)<.34)hurt()
    o.visible=false;debris.splice(i,1)
   }
  }
  for(let i=shots.length-1;i>=0;i--){
   let a=shots[i];a.t+=dt/a.duration
   let f=a.t**1.3,d=mix(a.d,12,f)
   a.coord??={};a.coord.x=mix(a.p.x,a.x,f);a.coord.y=mix(a.p.y,a.y,f)
   at(a.coord.x,a.coord.y,d,a.o.position);a.o.scale.setScalar(max(.92,d*.031))
   if(a.t>=1){
    if(dist(a,ship)<.178)hurt()
    a.o.visible=false;shots.splice(i,1)
   }
  }
 }
 function score(p,a){
  s.combo++;s.multi=min(8,1+Math.floor(s.combo/3));s.streak=2.9
  let n=p*s.multi;s.score+=n
  notes.push({x:a.coord.x,y:a.coord.y,text:'+'+n,t:.82})
 }
 function charge(n){s.energy=min(100,s.energy+n)}
 function damage(a,n,nova=false){
  if(!a||a.hp<=0)return
  a.hp-=n;a.blast=.086;s.hit=.092
  if(!nova)charge(a.type==='rock'?7:a.type==='ship'?3:1.28)
  let r=a.type==='ship'?1.84:a.type==='rock'?2.65:5.3
  if(a.hp>0){
   if(!nova){
    sound.play('hit')
    let p=a.pos.clone().add(V(rand(-.6,.6),rand(-.43,.43),r*.7))
    fx.flash(p,r*.32,0x29dfff,false)
    for(let j=0;j<13;j++)fx.point(p,V().randomDirection().multiplyScalar(rand(4,18)),0xffc465,rand(.09,.34),rand(.1,.48))
   }
   return
  }
  a.hp=0;fx.burst(a.pos,r,false,r>4?255:105,a);sound.play(r>4?'boom':'blast')
  s.shake=max(s.shake,r>4?.13:.041)
  if(a.o){
   a.o.visible=false
   if(a.type==='ship'){s.destroyed++;s.kills++;score(150,a)}
   else{s.asteroids++;score(95,a)}
   if(!nova)charge(3)
  }else{
   a.rotor.visible=a.flare.visible=false
   if(a.x){
    score(650,a)
    if(boss.parts.slice(0,2).every(a=>!a.hp)){
     s.phase='open';s.age=0;clear(false);sound.play('start')
    }
   }else{
    score(2500,a);s.phase='finale';s.age=0;clear(false);s.chain=0;s.bang=false
   }
  }
 }
 function targets(){
  if(s.phase==='fleet')return foes.concat(debris).filter(a=>a.hp>0&&a.coord)
  if(s.phase==='rotors')return boss.parts.filter(a=>a.x&&a.hp>0)
  return s.phase==='core'?[boss.parts[2]]:[]
 }
 function lock(){
  return s.focus?.hp>0?s.focus:null
 }
 function track(dt){
  if(!['fleet','rotors','core'].includes(s.phase)){s.focus=null;return}
  const list=targets()
  let a=null,best=Infinity
  // A small lock bonus prevents flipping between similar targets mid-burst.
  for(const b of list){
   // Incoming interceptors cross the forward guns late in their run.
   let danger=b.dive?(b.dive<.78?-8:7):b.type==='rock'?3+b.t*3:0
   const cost=dist(b.coord,ship)*.54+dist(b.coord,target)*.35-danger-(b===s.focus?2.2:0)
   if(cost<best){best=cost;a=b}
  }
  if(!a){s.focus=null;return}
  if(s.focus!==a){
   s.focus=a
   s.arming=s.age<.08?.31:.155
  }
  target.x=a.coord.x;target.y=a.coord.y
  s.arming=max(0,s.arming-dt)
  if(!s.trick&&s.cool<=0&&s.arming<=0)fire(a)
 }
 function fire(a){
  s.cool=tuning.fire;s.kick=.078;s.fired++;sound.play('laser')
  const p=a.pos.clone().add(V(rand(-.34,.34),rand(-.29,.29),.37))
  for(let side of [-1,1]){
   let from=c.inside?c.muzzle(side):V(side*2.14,.01,-1.14).multiplyScalar(player.scale.x).applyQuaternion(player.quaternion).add(player.position)
   fx.ray(from,p,c.inside?.033:vertical()?.044:.064,0x00acff,.078)
   fx.flash(from,.116,0x12cfff,false)
  }
  damage(a,1)
 }
 function nova(){
  if(s.energy<100||!['fleet','rotors','core'].includes(s.phase))return
  s.energy=0;s.pulse=.68;s.shake=.16;s.grace=1.24;s.flash=.22
  clear(false);sound.play('nova');fx.burst(at(ship.x,ship.y,24),6,true,185)
  for(let a of targets())damage(a,a.o?3:6,true)
 }
 function maneuver(dir){
  if(s.phase==='dead')return
  if(s.boost>0||s.trick){
   if(s.boost<.19)s.bufferMove=dir
   return
  }
  let loop=dir===0,life=loop?tuning.loopTime:tuning.rollTime
  s.trick={dir,life,t:0,x:ship.x,y:ship.y,sign:ship.y>.03?-1:1}
  s.evade=life+.095;s.boost=life+tuning.recharge;s.bufferMove=null
  sound.play('roll')
 }
 function movement(dt,keys){
  let {x,y}=keys
  if(s.boost<=0&&s.bufferMove!==null)maneuver(s.bufferMove)
  let f=1-Math.exp(-dt*tuning.follow),fy=1-Math.exp(-dt*tuning.followY)
  let n=max(1,hypot(x,y))
  if(!vertical()){
   steer.x=clamp(steer.x+x*tuning.move*dt/n,-.77,.77)
   steer.y=clamp(steer.y+y*tuning.vertical*dt/n,-.775,.635)
  }
  const x1=steer.x,y1=steer.y
  let oldY=ship.y,z=12
  ship.spin=0;ship.pitch=0
  ship.roll=mix(ship.roll,clamp((ship.x-x1)*4,-.76,.76)-x1*.123,1-Math.exp(-dt*12))
  ship.tilt=mix(ship.tilt,clamp((y1-ship.y)*1.77,-.21,.21),f)
  if(s.trick){
   let a=s.trick;a.t+=dt
   let t=min(1,a.t/a.life),u=t*t*(3-2*t),angle=pi*2*u
   if(a.dir){
    ship.spin=-a.dir*angle
    let dx=clamp(a.x+a.dir*(vertical()?.28:.52),-.8,.8)-a.x
    ship.x=a.x+dx*smooth(min(1,t*1.6))
    ship.y=a.y+a.sign*(vertical()?.128:.236)*sin(t*pi)**2
   }else{
    // Vertical circle in world coordinates. The tangent drives the pilot camera.
    let radius=2.72
    ship.pitch=a.sign*angle
    z=12+radius*sin(angle)
    ship.x=a.x*12/z
    ship.y=(a.y*6+a.sign*radius*(1-cos(angle)))*2/z
   }
   if(t>=1)s.trick=null
  }else{
   ship.x=mix(ship.x,x1,f);ship.y=mix(ship.y,y1,vertical()?1-Math.exp(-dt*16):fy)
  }
  ship.vy=mix(ship.vy,clamp((ship.y-oldY)/dt,-6,6),f)
  at(ship.x,ship.y+.005*sin(s.clock*3),z-s.kick,player.position)
  player.scale.setScalar(vertical()?clamp(c.camera.aspect*.658,.18,.49):.592*clamp(c.camera.aspect/1.78,.74,1.18))
  player.rotation.set(.387+ship.tilt+ship.pitch,-.15*x1,ship.roll+ship.spin)
  player.visible=!c.inside&&s.phase!=='dead'&&(s.grace<=0||s.grace% .163<.139)
  c.seat(ship,s)
 }
 function tick(dt,keys){
  s.clock+=dt;s.age+=dt;s.elapsed+=dt
  for(let k of ['boost','evade','grace','hit','kick','buffer','pulse','locked','cool','streak'])s[k]=max(0,(s[k]||0)-dt)
  for(let k of ['shake','shock','flash'])s[k]*=Math.exp(-dt*(k==='shock'?4.5:8))
  if(!s.streak){s.combo=0;s.multi=1}
  for(let i=notes.length-1;i>=0;i--)if((notes[i].t-=dt)<=0)notes.splice(i,1)
  if(s.phase==='dead')return
  movement(dt,keys)
  poseBoss()
  if(s.phase==='fleet'){
   let speed=s.speed
   formation(dt)
   let free=foes.filter(a=>a.hp&&!a.dive)
   if(s.phase==='dead')return
   if(!free.length&&s.destroyed===s.total){
    s.phase='close';s.age=0;clear(false)
    for(let a of debris){if(a.hp)fx.burst(a.pos,1.5);a.o.visible=false}
    debris.length=0;s.flash=.21;s.shake=.054;fx.burst(boss.p.position,23,true,168);sound.play('boom')
    return
   }
   if((s.gun-=dt)<=0&&free.length){
    const rush=++s.attack%3===2&&free.length>=3
    if(rush){
     let side=s.attack%2===0?-1:1
     const a=free.filter(b=>b!==s.focus).sort((a,b)=>side*(b.coord.x-a.coord.x))[0]
     a.dive=.001;a.origin={...a.coord,d:-a.pos.z};a.end=destination()
     a.side=Math.sign(a.coord.x)||side;a.runTime=1.25/min(speed**.58,1.75)+.26
     s.gun=a.runTime+.12;sound.play('warn')
    }else{
     const a=free[Math.floor(Math.random()*free.length)]
     enemyRound(a);s.gun=rand(1.29,1.57)/min(speed,2.28);sound.play('enemy')
    }
   }
   if((s.rock-=dt)<=0){rock();s.rock=rand(2.72,3.73)/speed}
  }else if(s.phase==='close'){
   s.warp=sin(pi*min(1,s.age/3))*.82
   if(s.age>3){s.phase='rotors';s.age=0;s.gun=.52;s.warp=0;sound.play('warn')}
  }else if(s.phase==='open'){
   boss.door.scale.setScalar(max(.001,1-smooth(min(1,s.age/1.18))))
   if(s.age>1.18){boss.door.visible=false;let a=boss.parts[2];a.rotor.visible=a.flare.visible=true;s.phase='core';s.gun=.32;s.age=0;s.flash=.23;sound.play('warn')}
  }else if(s.phase==='rotors'||s.phase==='core'){
   for(let a of boss.parts.slice(0,2))if(a.hp<=0&&Math.random()<.32)fx.point(a.pos.clone().add(V(rand(-4,4),rand(-3,3),.3)),V(rand(-3,3),rand(-2,6),rand(0,9)),0xff4408,rand(.36,1.96),rand(.4,1.38))
   if((s.gun-=dt)<=0){
    let a=targets(),core=s.phase==='core'
    if(vertical())enemyRound(a[Math.floor(s.clock*2)%a.length])
    else if(core){for(let spread of [-.245,0,.245])enemyRound(a[0],spread)}
    else for(let q of a)enemyRound(q,(q.x>0&&a.length>1)?.18:0)
    sound.play('enemy');s.gun=(core?1.04:1.29)/min(s.speed,2.04)
   }
  }else if(s.phase==='finale'){
   let p=boss.parts[2].pos
   if(s.age<2.15&&(s.chain-=dt)<=0){
    let v=p.clone().add(V(rand(-43,43),rand(-9,9),rand(-1,8)))
    fx.burst(v,rand(2.1,7.8),false,149);s.chain=rand(.068,.175);s.shake=.13
    sound.play('blast')
   }
   if(!s.bang&&s.age>=2.1){
    s.bang=true;s.shake=.36;s.flash=.93;fx.burst(p,28,false,1250);sound.play('boom')
    s.hp=min(tuning.shield,s.hp+2)
   }
   s.warp=smooth(clamp((s.age-3.31)/1.2,0,1))
   if(s.age>4.76){s.wave++;wave();s.flash=.75;sound.play('start')}
  }
  hazards(dt)
  if(s.phase!=='dead')track(dt)
 }
 return {start,steer,layout,lane,vertical,view:c,maneuver,tick,clear,lock,targets,nova,s,foes,shots,debris,ship,target,notes}
}
