import {circuit,driver,step} from '../src/sim.mjs'
import assert from 'node:assert/strict'
const track=circuit(0),dt=1/120
const flat={...track,at:()=>({slope:0,k:0,ideal:0})}
function run(car,seconds,actions={},road=flat){
 for(let i=0;i<Math.round(seconds*120);i++)step(car,road,{steer:0,assist:true,gas:0,brake:0,...actions},dt)
 return car
}
let car=driver(),t100,t200
for(let i=1;i<=1200;i++){
 run(car,dt,{gas:1})
 if(car.v>=100/3.6)t100??=i*dt
 if(car.v>=200/3.6){t200=i*dt;break}
}
let stop=run({...driver(),v:200/3.6,gear:4},5,{brake:1})
let turn=run({...driver(),v:160/3.6,gear:3},.3,{gas:1,steer:1,analog:false})
console.log({t100,t200,stop200:stop.s,turn160:turn.d,lat:turn.lat})
let min=Infinity
for(let id=0;id<3;id++){
 let road=circuit(id),count=0
 for(let i=0;i<100;i++){
  let c=run({...driver(),s:i*road.L/100,d:10},2,{gas:1},road)
  min=Math.min(c.v,min);if(c.v<.1)count++
 }
 console.log(road.name,'stationary after 2s of full throttle off road',count,'/100')
}
if(!process.argv.includes('--baseline')){
 assert(t100<1.9&&t200<4&&stop.s<60&&stop.v===0)
 assert(turn.d>.52&&min>3)
 for(let analog of [true,false])for(let steer of [-1,1])for(let assist of [true,false]){
  let c=run({...driver(),v:160/3.6,gear:3},.3,{gas:1,steer,analog,assist})
  assert(c.d*steer>.5)
  run(c,.14,{gas:1,steer:-steer,analog,assist});assert(c.lat*steer<0)
 }
}
