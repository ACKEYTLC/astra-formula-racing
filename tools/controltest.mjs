import {circuit,driver,step,grid,bots} from '../src/sim.mjs'
import assert from 'node:assert/strict'
const dt=1/120,t=circuit(0)
function run(c,duration,opts={}){
 for(let i=0;i<duration*120;i++)step(c,t,{gas:0,brake:0,steer:0,assist:true,...opts},dt)
}
let c=driver()
run(c,4,{gas:1,manual:true})
assert(c.gear===1&&c.v>27&&c.v<30)
c.request=1;run(c,2,{gas:1,manual:true});assert(c.gear===2&&c.v>36)
c.request=-1;run(c,.17,{gas:1,manual:true});assert.equal(c.gear,2)
run(c,.71,{manual:true,brake:1});c.request=-1;run(c,.18,{manual:true});assert.equal(c.gear,1)
console.log('Manual shift, limiter and downshift protection OK')
for(let analog of [true,false]){
 const c=driver();run(c,3,{gas:1});let v=c.v,initial=c.d
 run(c,.26,{gas:1,steer:analog?.31:1,analog});let right=c.d-initial
 run(c,.31,{gas:1,steer:analog?-.41:-1,analog});assert(c.steer<0&&c.lat<0&&right>.01)
 run(c,2,{gas:1,boost:true,analog})
 assert(c.v>v&&c.ers<99&&Math.abs(c.d)<4)
 let s=c.s,ms=c.v
 run(c,5,{brake:1,analog});assert(c.v<.1)
 console.log(analog?'stick':'keyboard','offset',right.toFixed(3),'braking from',Math.round(ms*3.6),'km/h',(c.s-s).toFixed(2),'m')
}
for(let i=0;i<3;i++){
 let road=circuit(i)
 let c=driver()
 run(c,1,{gas:1})
 let ai=grid()
 for(let j=0;j<60000&&c.s<road.L*3;j++){
  let brake=c.v>road.at(c.s+c.v*.21).limit*.95
  step(c,road,{steer:0,assist:true,gas:+!brake,brake:+brake,boost:c.v>55&&!brake&&c.ers>7},dt)
  bots(ai,c,road,dt,j*dt)
  assert(Number.isFinite(c.s)&&Number.isFinite(c.d)&&Math.abs(c.d)<12.5)
 }
 assert(c.s>=road.L*3)
}
console.log('3 circuits complete')
