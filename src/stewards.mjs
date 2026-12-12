import {limits,mod,bots} from './sim.mjs'
// Each run beyond the white line is a single incident even when it spans the timing line.
export function officials(strict,solo,notify,invalidate){
 const state={warnings:0,penalty:0,yellow:0,grace:0,incident:false,passed:new Set()}
 let order=[],cooldown=0
 const penalise=cause=>{state.penalty+=5;notify(cause+'  ·  加罚 5 秒',2.6)}
 state.monitor=(c,field,t,dt)=>{
  const margin=strict?7.164+1.015*Math.abs(Math.cos(c.heading))+1.68*Math.abs(Math.sin(c.heading)):limits.edge+limits.halfTrack
  state.grace=Math.abs(c.d)>margin?state.grace+dt:0
  if(!state.grace)state.incident=false
  if(!state.incident&&state.grace>=(strict?1/120:limits.grace)){
   state.incident=true
   invalidate(strict?'四轮出白线':'持续越界')
   if(strict&&!solo){
    state.warnings++
    if(state.warnings%4===0)penalise('累计越界 '+state.warnings+' 次')
    else notify((state.warnings%4===3?'黑白旗 · 再犯加罚':'赛道边界警告')+'  '+state.warnings%4+' / 3 · 本圈不计最佳',2.6)
   }
  }
  if(solo)return
  cooldown=Math.max(0,cooldown-dt)
  const was=state.yellow>0
  state.yellow=Math.max(0,state.yellow-dt)
  if(c.impact>.55&&!cooldown){
   state.yellow=3;cooldown=7
   state.passed.clear()
   order=field.filter(a=>!a.finished&&a.s>c.s&&a.v>9&&mod(a.s-c.s,t.L)<130)
  }
  if(strict&&state.yellow){
   for(const a of order)if(!state.passed.has(a)&&!a.finished&&c.s>a.s+4.9&&a.v>9){
    state.passed.add(a);penalise('黄旗区超车')
   }
  }
  if(was&&!state.yellow)notify('绿旗  ·  恢复比赛',1.2)
 }
 return state
}
export function classify(c,ai,t,elapsed,penalty){
 // Resolve remaining finishes during a time penalty using the same AI driving model.
 const other=ai.map(a=>({...a})),ghost={...c,finished:true,s:-10000,d:100}
 for(let i=1;i<=penalty*120&&other.some(a=>!a.finished);i++)
  bots(other,ghost,t,1/120,elapsed+i/120)
 return 1+other.filter(a=>a.finished&&a.finished<=elapsed+penalty).length
}
