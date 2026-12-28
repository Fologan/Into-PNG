const assert = require('node:assert/strict')
module.exports = async page => {
 const results = await page.evaluate(() => {
  qa.hold=true
  qa.play()
  const {game:g,c}=qa,{fx}=c
  g.clear()
  const fighter={type:'ship',o:c.ships[0]}
  const pos=c.at(0,0,84)
  const state=()=>[fx.wreck.chunks,fx.wreck.chips]
  fx.burst(pos,1.84,false,105,fighter)
  for(let i=0;i<180;i++)fx.advance(1/60,800)
  const lingering=state()
  for(let i=0;i<600;i++)fx.advance(1/60,800)
  const expired=state()
  for(let i=0;i<32;i++)fx.wreck.shatter(pos,1.84,fighter)
  for(let i=0;i<10;i++)fx.wreck.shatter(pos,10,{type:'core'})
  fx.advance(1/60,800)
  const saturated=state()
  g.clear()
  return {lingering,expired,saturated,cleared:state()}
 })
 console.log(results)
 assert.deepEqual(results,{lingering:[12,32],expired:[0,0],saturated:[236,640],cleared:[0,0]})
}
