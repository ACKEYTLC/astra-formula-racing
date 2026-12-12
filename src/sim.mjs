import {Vector3,CatmullRomCurve3} from 'three'
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mod=(x,n)=>((x%n)+n)%n
export const ease=(a,b,t)=>a+(b-a)*clamp(t)
const wrap=a=>mod(a+Math.PI,Math.PI*2)-Math.PI
export const tracks=[
 {name:'澄海湾',en:'AZURE BAY',env:'kloofendal_48d_partly_cloudy_puresky',sky:'晴朗',temp:26,mu:1,h:4,
 points:[[0,0],[0,-240],[34,-321],[148,-360],[318,-351],[393,-296],[400,-232],[322,-180],[279,-109],[332,-29],[519,30],[584,108],[556,203],[427,276],[314,272],[253,199],[197,180],[145,211],[122,353],[54,395],[0,329],[0,202]]},
 {name:'赤岩峡谷',en:'EMBER CANYON',env:'qwantani_sunset_puresky',sky:'日落',temp:34,mu:.96,h:17,
 points:[[0,0],[0,-305],[-41,-411],[-175,-469],[-299,-431],[-345,-326],[-476,-296],[-539,-354],[-572,-443],[-618,-451],[-679,-378],[-624,-189],[-432,-114],[-389,-46],[-431,52],[-591,123],[-657,237],[-589,352],[-481,381],[-386,312],[-328,111],[-231,82],[-168,177],[-191,351],[-123,423],[-26,393],[0,280]]},
 {name:'雾松高地',en:'PINE RIDGE',env:'kloppenheim_06_puresky',sky:'雨后',temp:16,mu:.83,h:25,
 points:[[0,0],[0,-201],[57,-291],[210,-337],[340,-468],[460,-444],[506,-321],[391,-207],[234,-197],[167,-140],[181,-76],[351,-18],[473,-112],[602,-156],[674,-78],[620,31],[682,136],[626,244],[467,281],[420,194],[334,148],[235,189],[210,336],[137,409],[35,352],[0,228]]}
]
export function circuit(id){
 const spec=tracks[id],curve=new CatmullRomCurve3(spec.points.map(([x,z])=>new Vector3(x,0,z)),true)
 curve.arcLengthDivisions=5000
 const L=curve.getLength(), N=Math.round(L/2),ds=L/N,pts=[]
 for(let i=0;i<N;i++){
  let t=i/N,p=curve.getPointAt(t)
  pts.push({x:p.x,z:p.z,y:spec.h*(Math.sin(t*12.566)+.46*Math.sin(t*25.133+1))*(1-Math.pow(.5+.5*Math.cos(t*6.283),7))})
 }
 const get=i=>pts[mod(i,N)]
 for(let i=0;i<N;i++){
  let a=get(i-1),b=get(i+1)
  Object.assign(pts[i],{yaw:Math.atan2(b.x-a.x,a.z-b.z),slope:(b.y-a.y)/(2*ds)})
 }
 for(let i=0;i<N;i++){
  let k=wrap(get(i+3).yaw-get(i-3).yaw)/(6*ds)
  Object.assign(pts[i],{k,limit:Math.min(94,Math.sqrt(15.5*spec.mu/Math.max(.001,Math.abs(k)-.0026*spec.mu))),line:clamp(k*400,-3.4,3.4)})
 }
 for(let i=N*2-1;i>=0;i--)get(i).limit=Math.min(get(i).limit,Math.sqrt(get(i+1).limit**2+ds*43))
 for(let i=0;i<N;i++){
  let q=0
  for(let j=-15;j<=15;j++)q+=get(i+j).line/31
  get(i).ideal=q-1.1*get(i+24).line*(1-Math.min(1,Math.abs(q)/3))
 }
 function at(s,d=0){
  let f=s/ds,i=Math.floor(f),a=get(i),b=get(i+1),t=f-i,yaw=a.yaw+t*wrap(b.yaw-a.yaw)
  return {yaw,x:ease(a.x,b.x,t)+Math.cos(yaw)*d,z:ease(a.z,b.z,t)+Math.sin(yaw)*d,y:ease(a.y,b.y,t),slope:a.slope,k:ease(a.k,b.k,t),limit:ease(a.limit,b.limit,t),ideal:a.ideal}
 }
 return {id,L,N,ds,pts,get,at,...spec}
}
export const ratios=[0,29,39,49,59,69,79,88,99]
// The outer painted edge is 9.42 m from the centre, wheel centres are ~0.83 m apart from the car centre.
export const limits={edge:9.42,halfTrack:.83,grace:.40}
export function outsideTime(seconds,d,dt){
 return Math.abs(d)>limits.edge+limits.halfTrack?seconds+dt:0
}
export function driver(){
 return {s:0,d:0,v:0,steer:0,heading:0,yawRate:0,throttle:0,brake:0,lat:0,acc:0,slip:0,gear:1,rpm:4200,cut:0,ers:100,boost:false,kerb:0,impact:0,dirty:false,tyre:82,shift:0,wake:0,angle:0,weight:0,spin:0,slide:0,load:0,request:0,revLimit:false}
}
export function step(c,t,u,dt){
 const road=t.at(c.s),off=Math.abs(c.d),v=c.v
 c.kerb=off>6.55&&off<9.25?clamp(v/26):0
 const grass=off>limits.edge
 c.dirty=grass
 const reversing=c.steer*u.steer<0
 const rate=reversing?36:!u.steer?29:u.analog?27:19-5*clamp(v/86)
 c.steer=ease(c.steer,u.steer,dt*rate)
 c.throttle=ease(c.throttle,u.gas,dt*(u.gas>c.throttle?30:41))
 c.brake=ease(c.brake,u.brake,dt*42)
 c.boost=u.boost&&c.ers>.3&&c.throttle>.55&&v>14&&c.brake<.1
 c.ers=clamp(c.ers+dt*(c.boost?-15:1+c.brake*12),0,100)
 c.cut=Math.max(0,c.cut-dt)
 if(!c.cut){
  const g=c.gear
  if(u.manual){
   if(c.request>0&&g<8)c.gear++
   if(c.request<0&&g>1&&v<ratios[g-1])c.gear--
   c.request=0
  }else{
   if(v>ratios[g]*.965&&g<8)c.gear++
   if(g>1&&v<ratios[g-1]*.855)c.gear--
  }
  if(c.gear!==g){c.cut=.044;c.shift=c.gear-g}
 }
 c.rpm=ease(c.rpm,Math.max(3800+c.throttle*2850,Math.min(15100,v/ratios[c.gear]*15100))+(c.shift<0&&c.cut?700:0),dt*30)
 // Combined traction envelope, with quadratic downforce and a temperature window.
 c.weight=ease(c.weight,clamp(-c.acc/30,-.55,1),dt*9.6)
 const grip=(21.2+.00445*v*v*(1-.13*c.wake))*t.mu*(grass?.51:c.kerb?.94:1)*clamp(1-Math.abs(c.tyre-91)*.0023,.78,1)
 const engine=Math.min(17.45,(1080-178*clamp((v-58)/34))/(v+5))*(c.cut?.31:1)*(c.boost?1.34:1)
 c.revLimit=v>ratios[c.gear]&&!!u.manual
 const torque=c.revLimit?0:clamp((v/ratios[c.gear])**.65*1.45,.29,1)
 const clutch=c.revLimit?0:u.manual&&c.gear>1?torque:1
 const drive=engine*clutch*c.throttle*(1-c.brake*.85)
 const gripRear=grip*clamp(.836-c.weight*.096-.23*Math.abs(c.lat)/grip,.52,.91)
 c.spin=ease(c.spin,clamp((drive-gripRear)*.25),dt*13)
 const demand=Math.min(drive,gripRear)-c.brake*grip*1.16
 // Rolling resistance builds with speed so a stationary car can always pull out of the runoff.
 const drag=.00109*v*v*(1-.23*c.wake)+(.44+(1-c.throttle)*2.85)*clamp(v/5)+(grass?Math.min(6,.31*v)+v*.17:0)
 let long=clamp(demand,-grip*1.055,grip*.88)
 let maxLat=Math.sqrt(Math.max(0,grip*grip-long*long*(long<0?.62:.55)))
 let angle=c.steer*Math.min(.49,3.55*(grip*1.24)/(v*v+34))
 let target=v*Math.tan(angle)/3.55
 // Optional steering assistance follows bend curvature. Steering input always takes priority.
 if(u.assist){
  let ahead=t.at(c.s+v*.16)
  let guide=(road.k*.72+ahead.k*.28)*v-c.heading*4.25+(ahead.ideal-c.d)*.066
  // Blend into a bend, but release the guide early when the driver countersteers.
  const authority=guide*target>=0?1-Math.abs(c.steer):(1-clamp(Math.abs(c.steer)*2.5))**2
  target+=clamp(guide,-v*.12,v*.12)*authority
 }
 let wanted=target*v*(1+.046*c.weight)
 c.load=ease(c.load,clamp(Math.hypot(c.lat,long)/grip),dt*11)
 c.slip=ease(c.slip,clamp((Math.hypot(wanted,demand)-grip*.88)/grip*3.4),dt*8)
 let actual=clamp(wanted,-maxLat,maxLat)*(1-c.slip*.045)
 // Short-lived rear slip develops under power and decays on lift.
 c.slide=ease(c.slide,clamp(.051*(c.spin+.56*c.slip)*c.throttle*actual/grip,-.072,.072),dt*(c.throttle>.54?7:12))
 c.yawRate=ease(c.yawRate,actual/Math.max(1,v)+c.slide*.47,dt*(grass?13:23))
 c.lat=c.yawRate*v
 c.angle=ease(c.angle,Math.atan(3.55*target/Math.max(2,v)),dt*20)
 c.acc=long-drag-road.slope*9.81-c.slip*Math.abs(c.lat)*.082
 c.v=clamp(v+dt*c.acc,0,98)
 c.heading=clamp(c.heading+dt*(c.yawRate-road.k*v*Math.cos(c.heading)/(1-road.k*c.d)),-1.12,1.12)
 c.d+=Math.sin(c.heading)*v*dt
 c.s+=Math.cos(c.heading)*v*dt/(1-road.k*c.d)
 c.tyre+=dt*(Math.abs(c.lat)*.045+c.slip*2+c.brake*.72-(c.tyre-(t.temp+44))*.035)
 c.impact=Math.max(0,c.impact-dt*3)
 if(Math.abs(c.d)>12.15){let side=Math.sign(c.d);c.impact=clamp(.23+Math.abs(Math.sin(c.heading)*v)/18);c.d=side*12.12;c.heading=-side*.115;c.v*=.83-c.impact*.33;c.yawRate=0}
}

export function grid(){
 return ['V. KATO','L. COSTA','S. PARK','M. VEGA','N. FISCHER','T. CHEN','A. ROSSI'].map((name,i)=>({name,s:i<5?35-i*7:28-i*7,d:(i<5?i:i+1)%2?-2.6:2.6,v:0,pace:.975-.022*i,delay:.22+i*.039,finished:0,yieldSide:0}))
}
export function bots(ai,c,t,dt,time){
 let wake=0
 for(let a of ai){
  if(time<a.delay)continue
  let p=t.at(a.s),speed=p.limit*a.pace,goal=p.ideal
  for(let b of [...ai,c]){
   let gap=mod(b.s-a.s+t.L/2,t.L)-t.L/2
   if(a===b||gap<=0||gap>28)continue
   if(Math.abs(goal-b.d)<2.65)goal=clamp(b.d+(a.d>b.d?3.4:-3.4),-5,5)
   if(gap<10&&Math.abs(a.d-b.d)<2.25)speed=Math.min(speed,b.v*(gap<6?.86:1))
  }
  // Hold a line while alongside. Stay clear after an impact until the cars separate.
  let rel=mod(c.s-a.s+t.L/2,t.L)-t.L/2
  if(Math.abs(rel)>12)a.yieldSide=0
  if(Math.abs(rel)<5.6&&Math.abs(a.d-c.d)>1.8&&!a.yieldSide)a.yieldSide=Math.sign(a.d-c.d)
  if(a.yieldSide&&Math.abs(rel)<12){
   let pass=c.d+a.yieldSide*3.42
   goal=clamp(a.yieldSide>0?Math.max(goal,pass):Math.min(goal,pass),-5.95,5.95)
  }
  a.d+=clamp((goal-a.d)*dt*1.55*clamp(time/3),-5.4*dt,5.4*dt)
  a.v+=clamp(speed-a.v,-26*dt,dt*(Math.min(13.3,820/(5+a.v))*a.pace-.00107*a.v**2))
  a.s+=dt*a.v
  let dist=mod(c.s-a.s+t.L/2,t.L)-t.L/2,side=c.d-a.d
  if(dist<0&&dist>-49)wake=Math.max(wake,clamp((dist+49)/34)*clamp(1-Math.abs(side)/2.9)*clamp((c.v-27)/38))
  if(Math.abs(dist)<5.05&&Math.abs(side)<2.06){
   a.yieldSide=Math.sign(-side)||1
   if(Math.abs(dist)>4.5){
    if(dist<0){c.s-=5.12+dist;c.v=Math.min(c.v,a.v*.935)}
    else{a.s-=5.12-dist;a.v=Math.min(a.v,c.v*.926)}
   }else{
    let push=(2.16-Math.abs(side))*Math.sign(side||1)
    c.d+=push*.52;a.d-=push*.48;c.heading+=push*.067
   }
   c.impact=Math.max(c.impact,clamp(.24+Math.abs(c.v-a.v)*.029))
  }
  if(!a.finished&&a.s>=t.L*3)a.finished=time
 }
 c.wake=ease(c.wake,wake,dt*5)
}
