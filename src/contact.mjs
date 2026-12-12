// Cars occupy oriented 5.33 m x 2.10 m footprints, including the front wing.
// The projected correction is converted back to arc length and lateral offset.
function footprint(car,t){
 const p=t.at(car.s,car.d),yaw=p.yaw+(car.heading||0)+(car.slide||0)
 const x=Math.sin(yaw),z=-Math.cos(yaw)
 return {p,x,z,cx:p.x+.192*x,cz:p.z+.192*z}
}
function radius(f,x,z){return 2.665*Math.abs(f.x*x+f.z*z)+1.05*Math.abs(f.x*z-f.z*x)}
export function overlap(a,b,t){
 const A=footprint(a,t),B=footprint(b,t)
 let depth=Infinity,nx,nz
 for(const [x,z] of [[A.x,A.z],[-A.z,A.x],[B.x,B.z],[-B.z,B.x]]){
  const delta=(A.cx-B.cx)*x+(A.cz-B.cz)*z
  const gap=radius(A,x,z)+radius(B,x,z)-Math.abs(delta)
  if(gap<=0)return null
  if(gap<depth){depth=gap;nx=x*(Math.sign(delta)||1);nz=z*(Math.sign(delta)||1)}
 }
 return {A,B,depth,nx,nz}
}
function correct(car,p,x,z,amt){
 const along=Math.sin(p.yaw)*x-Math.cos(p.yaw)*z
 const side=Math.cos(p.yaw)*x+Math.sin(p.yaw)*z
 car.d=Math.max(-11.56,Math.min(11.56,car.d+side*amt))
 car.s+=Math.min(0,along*amt/Math.max(.45,1-p.k*car.d))
}
export function resolve(field,player,t){
 if(field.length<2)return
 for(let pass=0;pass<5;pass++){
  let hit=false
  for(let i=1;i<field.length;i++)for(let j=0;j<i;j++){
   const a=field[i],b=field[j]
   if(a.finished||b.finished)continue
   const ds=a.s-b.s
   if(Math.abs(ds-t.L*Math.round(ds/t.L))>10||Math.abs(a.d-b.d)>5)continue
   const clash=overlap(a,b,t)
   if(!clash)continue
   hit=true
   const {A,B,depth,nx,nz}=clash
   const along=nx*B.x+nz*B.z
   const rear=Math.abs(along)>.68,move=depth+.012
   const gapSpeed=Math.abs(a.v-b.v)
   if(rear){
    const follower=along<0?a:b,lead=follower===a?b:a
    follower.v=Math.min(follower.v,lead.v*.972)
   }
   correct(a,A.p,nx,nz,move*(rear?1:.51))
   correct(b,B.p,-nx,-nz,move*(rear?1:.51))
   if(a===player||b===player){
    const bot=a===player?b:a
    bot.yieldSide=Math.sign(bot.d-player.d)||1
    const sign=player===a?1:-1
    player.impact=Math.max(player.impact,Math.min(1,.2+gapSpeed*.027+depth*.24))
    if(!rear)player.heading+=sign*(nx*Math.cos(A.p.yaw)+nz*Math.sin(A.p.yaw))*Math.min(.034,depth*.04)
   }
  }
  if(!hit)break
 }
}
