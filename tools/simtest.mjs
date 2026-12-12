import {circuit,driver,step,grid,bots} from '../src/sim.mjs'
for(let i=0;i<3;i++)for(let pedal of [true,false]){
 const t=circuit(i),ai=grid(),c=driver()
 let contacts=0,bad=0,j=0,lit=0,stuck=0,peak=0
 for(;j<72000&&c.s<3*t.L;j++){
  let b=pedal&&c.v>t.at(c.s+c.v*.21).limit*.95
  step(c,t,{gas:+!b,brake:+b,steer:0,assist:true,boost:c.v>55&&!b&&c.ers>7},1/120)
  bots(ai,c,t,1/120,j/120)

  if(c.impact>.19){contacts++;lit++;if(lit>stuck)stuck=lit}else lit=0
  if(c.dirty)bad++
  peak=Math.max(c.v,peak)
 }
 console.log(i,pedal,'time',Math.round(j/120),'peak',Math.round(peak*3.6),'contact',contacts/120,'stuck',stuck/120,'off',bad/120,'rank',1+ai.filter(a=>a.finished).length)
}
