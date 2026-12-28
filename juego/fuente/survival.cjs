const assert=require('node:assert/strict')
module.exports=async page=>{
 await page.evaluate(()=>qa.hold=true);await page.click('#play')
 await page.evaluate(()=>{
  const g=qa.game,{s,ship,steer}=g
  window.waveTest=(idle=false)=>{
   const n=s.wave,phases=new Set()
   let fired=s.fired,i=0
   for(;i<14000&&s.wave===n&&s.phase!=='dead';i++){
    phases.add(s.phase)
    if(!idle&&i%12===0){
     const danger=g.shots.map(b=>({t:b.t,y:b.y})).concat(g.foes.filter(a=>a.hp&&a.dive).map(a=>({t:a.dive,y:a.end.y})))
     const near=danger.find(d=>d.t>.31&&Math.abs(d.y-steer.y)<.26)
     if(near){
      if(g.vertical())g.lane(steer.lane===2?0:2)
      else steer.y=steer.y>0?-.68:.52
     }
    }
    g.tick(1/120,{x:0,y:0})
    if(i%12===0)qa.c.fx.advance(.1,800)
   }
   return {n,next:s.wave,hp:s.hp,score:s.score,fired:s.fired-fired,phases:[...phases],sec:Math.round(i/120)}
  }
 })
 let dead=await page.evaluate(()=>waveTest(true))
 console.log('Idle',dead);assert.equal(dead.hp,0)
 await page.evaluate(()=>qa.game.start())
 for(const mode of ['desktop','phone']){
  if(mode==='phone'){
   await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>qa.game.vertical())
   await page.evaluate(()=>qa.game.start())
  }
  for(let i=0;i<10;i++){
   const r=await page.evaluate(()=>waveTest())
   console.log(mode,r.n,r.sec,r.hp,r.fired,r.score)
   assert.ok(r.next===r.n+1&&r.hp>0&&r.fired>0)
   assert.deepEqual(r.phases,['fleet','close','rotors','open','core','finale'])
  }
 }
}
