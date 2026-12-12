import {driver,grid,bots,step,circuit} from '../src/sim.mjs'
import {overlap,resolve} from '../src/contact.mjs'
import {officials,classify} from '../src/stewards.mjs'
import assert from 'node:assert/strict'
const dt=1/120
let warnings=[],cancelled=0
const flags=officials(true,false,m=>warnings.push(m),()=>cancelled++)
const c=driver(),t=circuit(0)
for(let n=1;n<=4;n++){
 c.d=-8.26
 for(let i=0;i<60;i++)flags.monitor(c,[],t,dt)
 c.d=7.8;flags.monitor(c,[],t,dt)
 assert.equal(n,cancelled)
}
assert.equal(flags.penalty,5)
const a=grid()[0]
a.s=6;a.v=40;c.impact=.8;flags.monitor(c,[a],t,dt);assert(flags.yellow>0)
c.s=12;flags.monitor(c,[a],t,dt);assert.equal(flags.penalty,10)
Object.assign(a,{s:3*t.L-60,v:65})
assert.equal(classify(c,[a],t,160,0),1)
assert.equal(classify(c,[a],t,160,5),2)
console.log('session notices',warnings)
for(let angle of [0,.05,-.32,.55])for(let d of [0,1.9,-2.02])for(let point of [27,691,t.L-1]){
 let p=Object.assign(driver(),{heading:angle,d,s:point,v:74})
 let b=Object.assign(grid()[1],{s:(point+4.7)%t.L,v:23,d:0})
 resolve([b,p],p,t)
 assert((overlap(p,b,t)?.depth||0)<.018)
}
console.log('36 close contact cases passed')
for(let i=0;i<3;i++)for(let weather=1;weather<=5;weather++){
 const track=circuit(i,weather),p=driver(),ai=grid(1)
 let max=0,peak=0,contacts=0
 for(let f=1;f<20000&&p.s<track.L;f++){
  const b=p.v>track.at(p.s+p.v*.21).limit*.95
  step(p,track,{gas:+!b,brake:+b,steer:0,assist:true,boost:p.v>55&&!b&&p.ers>7},dt)
  bots(ai,p,track,dt,f*dt)
  max=Math.max(max,Math.abs(p.d));peak=Math.max(peak,p.v)
  if(p.impact>.3)contacts++
  assert(ai.every(b=>Number.isFinite(b.s+b.d+b.v)))
 }
 assert(p.s>=track.L&&peak>53&&max<10.25)
 console.log(track.name,track.sky,'peak',Math.round(peak*3.6),'max offset',max.toFixed(2),'contact frames',contacts)
}
