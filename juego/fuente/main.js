import {cosmos,clamp} from './space'
import {battle,tuning} from './battle'
import {soundSystem} from './fx'
import {instruments,pad} from './hud'
const $=id=>document.getElementById(id)
const touch=matchMedia('(pointer: coarse)').matches
async function boot(){
 await Promise.all([document.fonts.load('16px Raj'),document.fonts.load('22px Orbit')])
 // Warm up the in-flight controls behind the loading cover.
 $('flight').hidden=false
 $('flight').classList.add('recharging')
 $('rollL').classList.add('engaged')
 $('flight').style.setProperty('--fuel','50%')
 const c=cosmos()
 await c.prepare()
 $('rollL').classList.remove('engaged')
 $('flight').classList.remove('recharging')
 const sound=soundSystem(),game=battle(c,sound),ui=instruments(game,touch),{s,steer,ship}=game
 let state='menu',last=performance.now(),acc=0,clock=0,keys=new Set,prevPad=[],best=0,pointer=null
 let preferred=false,stickY=0
 const moves=[['rollL',-1],['loop',0],['rollR',1]]
 function camera(){
  preferred=!preferred
  $('switch').classList.toggle('engaged',preferred)
  $('switch').title=preferred?'Vista exterior (C)':'Vista de cabina (C)'
  $('launch').classList.toggle('fromSeat',preferred)
  if(state==='menu'){$('switch').setAttribute('aria-pressed',String(preferred));return}
  setView()
 }
 function setView(){
  let inside=preferred&&state!=='menu'
  c.mode(inside)
  document.body.classList.toggle('aboard',inside)
  $('switch').setAttribute('aria-pressed',String(preferred))
  c.player.visible=!inside&&s.phase!=='dead'
  if(inside)c.seat(ship,s)
  if(state==='pause'){c.draw(0,game);ui.hud()}
 }
 $('switch').onclick=camera
 for(let [name,dir] of moves)$(name).onclick=()=>{if(state==='play')game.maneuver(dir)}
 let perf=0,samples=0,quality=1,stable=0,settle=0,slow=0
 let previousBoost,previousMove,previousNova,menuTick=0
 const meter=$('meter'),surface=$('game')
 let stamp=0,frames=0
 function showStats(){
  meter.hidden=!meter.hidden
  $('stats').textContent=meter.hidden?'Mostrar FPS':'Ocultar FPS'
  $('stats').setAttribute('aria-pressed',String(!meter.hidden))
  meter.textContent='FPS ···'
  stamp=frames=0
 }
 try{best=Number(localStorage.getItem('intoPngBest'))||0}catch{}
 function instructions(pad=false){
  const portrait=game.vertical()
  const guide=pad?[['L','Esquivar'],['LB / RB','Tonel'],['Y','Looping'],['R3','Cámara'],['X','Nova'],['Menú','Pausa']]:portrait?
   [[touch?'Un dedo':'Ratón o ↑ ↓',touch?'Toca o desliza entre tres alturas':'Cambia entre tres alturas']]:
   touch?[['Arrastra','Esquivar'],['Nova','Pulso de energía']]:[['Ratón / WASD / Flechas','Esquivar'],['Q / E','Tonel'],['R','Looping'],['C','Cámara'],['Shift','Nova'],['P','Pausa']]
  document.querySelectorAll('.controls').forEach(el=>el.innerHTML='<strong>Apuntado y disparo automáticos</strong>'+guide.map(([a,b])=>'<span><kbd>'+a+'</kbd>'+b+'</span>').join(''))
 }
 instructions()
 function reset(){keys.clear();stickY=0;pointer=null;acc=0;last=performance.now();perf=samples=slow=stable=0;settle=.33;menuTick=0}
 function mode(m){
  reset();state=m;setView();$('flight').hidden=state!=='play'
  let active=m==='play',menu=m==='menu',pause=m==='pause'
  $('stats').hidden=!pause
  document.body.style.cursor=active?'none':'auto'
  $('menu').hidden=!menu;$('overlay').hidden=active||menu
  $('pause').hidden=!active;$('nova').hidden=!touch||!active
  if(!active&&!menu){
   $('overline').textContent='OLEADA  '+pad(s.wave)+'   /   '+pad(s.score,7)+' PTS'
   $('title').textContent=pause?'Pausa':'Nave destruida'
   $('info').textContent=pause?'Sal de la zona roja antes del impacto. La nave apunta y dispara sola.':s.kills+' cazas   ·   '+s.asteroids+' asteroides   ·   Récord  '+pad(best,7)
   $('again').textContent=pause?'Continuar':'Reintentar'
  }
  if(menu){
   $('best').textContent=pad(best,7);ui.clear();game.clear()
   c.player.visible=c.boss.p.visible=c.boss.door.visible=true;c.boss.door.scale.setScalar(1)
   $('veil').style.opacity=$('damage').style.opacity=0
  }
  sound.sync(active)
 }
 function play(){
  sound.init()
  if(state!=='pause'){game.start();if($('music').currentTime>0)$('music').currentTime=0;sound.play('start')}
  mode('play')
 }
 function pause(){if(state==='play'&&s.phase!=='dead')mode('pause');else if(state==='pause')play()}
 function mute(){sound.init();let muted=sound.toggle(state==='play');$('waves').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8 M19 5q7 7 0 14')}
 function full(){(document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.())?.catch(()=>{})}
 $('screen').hidden=!document.fullscreenEnabled
 $('stats').onclick=showStats
 $('play').onclick=$('again').onclick=play;$('pause').onclick=pause;$('exit').onclick=()=>mode('menu')
 $('sound').onclick=mute;$('screen').onclick=full;$('nova').onpointerdown=()=>game.nova()
 document.addEventListener('click',e=>e.target.closest('button')?.blur())
 addEventListener('blur',()=>{if(state==='play')pause();reset()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()})
 addEventListener('resize',()=>{
  const before=game.vertical()
  c.resize();ui.resize();instructions(!!prevPad.length)
  if(before!==game.vertical()&&state!=='menu')game.layout()
  if(state==='pause'||state==='end'){c.draw(0,game);ui.hud()}
 })
 addEventListener('contextmenu',e=>e.preventDefault())
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  let k=e.code
  if(e.target.closest('button')&&['Enter','Space'].includes(k))return
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault()
  if(e.repeat)return
  if(k==='KeyC')camera()
  else if(k==='KeyI')showStats()
  else if(k==='KeyF')full()
  else if(k==='KeyM')mute()
  else if(['Escape','KeyP'].includes(k))pause()
  else if(state!=='play'&&['Space','Enter'].includes(k))play()
  else if(state==='play'){
   keys.add(k)
   if(k.startsWith('Shift'))game.nova()
   if(k==='KeyQ'||k==='KeyE'||k==='KeyR')game.maneuver(k==='KeyQ'?-1:k==='KeyE'?1:0)
   if(game.vertical()){
    if(k==='ArrowUp'||k==='KeyW')game.lane(steer.lane-1)
    if(k==='ArrowDown'||k==='KeyS')game.lane(steer.lane+1)
   }
  }
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 function pilot(e){
  if(state!=='play'||e.target.closest('button'))return
  if(e.pointerType==='touch'&&e.pointerId!==pointer)return
  if(e.pointerType!=='touch'&&pointer!==null&&e.pointerId!==pointer)return
  const y=clamp(e.clientY/innerHeight,0,1)
  if(game.vertical()){
   const lane=clamp(Math.floor(y*3),0,2)
   if(e.type==='pointerdown'||Math.abs(y-(steer.lane+.5)/3)>.176)game.lane(lane)
  }else{
   steer.x=clamp(e.clientX/innerWidth*2-1,-.77,.77)
   steer.y=clamp(1-y*2+(e.pointerType==='touch'?.16:0),-.775,.635)
  }
 }
 addEventListener('pointermove',pilot)
 addEventListener('pointerdown',e=>{
  if(state!=='play'||e.target.closest('button'))return
  if(e.button===2){game.nova();return}
  if(e.button!==0||pointer!==null)return
  pointer=e.pointerId
  document.body.setPointerCapture?.(pointer)
  pilot(e)
 })
 const release=e=>{if(e.pointerId===pointer)pointer=null}
 for(let event of ['pointerup','pointercancel','lostpointercapture'])addEventListener(event,release)
 addEventListener('gamepadconnected',()=>instructions(true));addEventListener('pointermove',()=>{if(prevPad.length&&state==='menu')instructions()});addEventListener('gamepaddisconnected',()=>instructions())
 function controls(){
  let pad=navigator.getGamepads?.()?.find?.(p=>p?.connected)
  let btn=i=>pad?.buttons[i]?.pressed,axis=i=>Math.abs(pad?.axes[i])>.16?pad.axes[i]:0
  let pressed=i=>btn(i)&&!prevPad[i]
  if(pressed(11))camera()
  if(state==='play'&&(pressed(4)||pressed(5)||pressed(3)))game.maneuver(pressed(4)?-1:pressed(5)?1:0)
  if(pressed(9))state==='pause'||state==='play'?pause():play()
  if(pressed(0)&&state!=='play')play()
  if(pressed(2)&&state==='play')game.nova()
  prevPad=pad?.buttons.map(b=>b.pressed)||[]
  const has=(k,d)=>Number(keys.has('Key'+k)||keys.has('Arrow'+d))
  const dy=axis(1),dir=Math.abs(dy)>.57?Math.sign(dy):0
  if(state==='play'&&game.vertical()&&dir&&dir!==stickY)game.lane(steer.lane+dir)
  stickY=dir
  return {x:has('D','Right')-has('A','Left')+axis(0),y:has('W','Up')-has('S','Down')-dy}
 }
 mode('menu')
 function render(dt,manual=false){
  let action=controls()
  if(state==='pause'||state==='end')return
  let menu=state==='menu'
  clock+=dt
  if(menu){c.home(clock);c.backdrop(dt,clock,true,.26*Math.sin(clock*.3),0,0,0,0)}
  else{
   acc+=dt
   while(acc>=tuning.step){game.tick(tuning.step,action);acc-=tuning.step}
   if(s.score>best){
    best=s.score;try{localStorage.setItem('intoPngBest',String(best))}catch{}
   }
   c.backdrop(dt,clock,false,ship.x,ship.y,24*s.speed+s.warp*135,s.warp,s.shake,s.wave)
   ui.hud()
   if(previousBoost!==s.boost){
    $('flight').classList.toggle('recharging',s.boost>0)
    $('flight').style.setProperty('--fuel',100*Math.max(0,1-s.boost/tuning.recharge)+'%')
    previousBoost=s.boost
   }
   if(previousMove!==s.trick){
    for(let [name,dir] of moves)$(name).classList.toggle('engaged',s.trick?.dir===dir)
    previousMove=s.trick
   }
   $('veil').style.opacity=s.flash<.003?0:Math.min(.78,s.flash);$('damage').style.opacity=s.shock<.003?0:s.shock
   if(touch&&previousNova!==s.energy){$('nova').disabled=s.energy<100;$('nova').textContent=s.energy<100?'Nova '+Math.floor(s.energy)+'%':'¡Nova!';previousNova=s.energy}
   if(s.phase==='dead'&&s.age>1.21)mode('end')
  }
  c.draw(dt,game)
  if(!$('boot').hidden)$('boot').hidden=true
 }
 let hold=false
 function frame(now){
  requestAnimationFrame(frame)
  if(hold||document.hidden){last=now;return}
  if(state==='menu'){
   if(now<menuTick-.75)return
   menuTick=Math.max(now,menuTick)+1000/60
  }
  let dt=clamp((now-last)*.001,0,.084);last=now
  render(dt)
  if(!meter.hidden){
   if(!stamp||state==='pause'||state==='end'||dt>=.084&&now-stamp>1500){stamp=now;frames=0}
   else frames++
   if(now-stamp>=700){
    const fps=Math.round(1000*frames/(now-stamp))
    meter.textContent=fps+' FPS  ·  '+surface.width+' × '+surface.height
    stamp=now;frames=0
   }
  }
  if(state==='play'&&dt>0){
   if(settle>0){settle-=dt;return}
   perf+=dt;samples++;slow+=dt>.022?1:0
   if(perf>=.78){
    const fps=samples/perf
    let q=quality
    if(fps<49&&slow>samples*.18){
     q=Math.max(.56,quality*(fps<33?.79:.89));stable=0
    }else if(fps>57&&slow<samples*.06){
     if(++stable>=5){q=Math.min(1,quality+.065);stable=0}
    }else stable=0
    if(Math.abs(q-quality)>.01){quality=q;c.resize(q);settle=.32}
    if(TESTING)console.log('fps',fps.toFixed(1),'scale',quality)
    perf=samples=slow=0
   }
  }
 }
 if(TESTING)window.qa={camera,game,c,render,play,mode,pause,get state(){return state},set hold(v){hold=v},step(n){for(let i=0;i<n;i++)render(1/60,true)}}
 requestAnimationFrame(frame)
}
boot().catch(e=>{console.error(e);$('boot').innerText='No se pudo iniciar WebGL 2. Activa la aceleración gráfica en Chrome o Edge y vuelve a abrir el juego.'})
