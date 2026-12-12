import {resolve} from './contact.mjs'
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
export const weatherNames=['自动','晴天','日落','雨后','小雨','暴雨']
export const skillNames=['运动','专业','极限']
export function circuit(id,weather=0){
 const w=weather||id+1,skyId=Math.min(2,w-1),rain=w===5?1:w===4?.48:0
 const spec={...tracks[id],weather:w,sky:weatherNames[w],skyId,env:tracks[skyId].env,
  temp:[0,26,30,16,15,12][w],mu:[0,1,.96,.83,.775,.68][w],wet:w>=3,rain,
  compound:w===5?'WET':w>=3?'INTER':'SLICK'}
 const curve=new CatmullRomCurve3(spec.points.map(([x,z])=>new Vector3(x,0,z)),true)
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
 return {s:0,d:0,v:0,steer:0,heading:0,yawRate:0,throttle:0,brake:0,lat:0,acc:0,slip:0,gear:1,rpm:4200,cut:0,ers:100,boost:false,kerb:0,impact:0,recovery:0,dirty:false,tyre:82,shift:0,wake:0,angle:0,weight:0,spin:0,slide:0,load:0,request:0,revLimit:false}
}
export function step(c,t,u,dt){
 const road=t.at(c.s),off=Math.abs(c.d),v=c.v
 c.kerb=off>6.55&&off<9.25?clamp(v/26):0
 const grass=off>limits.edge
 c.dirty=grass
 const reversing=c.steer*u.steer<0
 const rate=reversing?36:!u.steer?29:u.analog?27:19-5*clamp(v/86)
 c.steer=ease(c.steer,u.steer,dt*rate)
 c.recovery=Math.max(0,c.recovery-dt)
 c.throttle=ease(c.throttle,c.recovery&&v>8?0:u.gas,dt*(u.gas>c.throttle?30:41))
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
 const drag=.00109*v*v*(1-.23*c.wake)+(.44+(1-c.throttle)*2.85)*clamp(v/5)+(grass?Math.min(6,.31*v)+v*.17+Math.max(0,v-17)*1.25:0)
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
 const envelope=1.055*Math.abs(Math.cos(c.heading+c.slide))+2.84*Math.abs(Math.sin(c.heading+c.slide))
 if(Math.abs(c.d)>12.89-envelope){
  const side=Math.sign(c.d)
  c.d=side*(12.88-envelope)
  // Once pointing inwards, let the rear slide clear of the wall without another impact.
  if(c.heading*side>=0){
   c.impact=clamp(.23+Math.abs(Math.sin(c.heading)*v)/18)
   c.d=side*Math.min(Math.abs(c.d),11.18);c.heading=-side*.134
   if(c.impact>.45)c.recovery=2
   c.v=Math.min(8,c.v*(.64-c.impact*.33));c.yawRate=c.slide=0
  }
 }
}

export function grid(skill=1){
 return ['V. KATO','L. COSTA','S. PARK','M. VEGA','N. FISCHER','T. CHEN','A. ROSSI'].map((name,i)=>({
  name,s:i<5?35-i*7:28-i*7,d:(i<5?i:i+1)%2?-2.6:2.6,v:0,
  pace:[.927,.991,1.063][skill]-[0,.012,.028,.019,.036,.061,.047][i],
  skill,delay:[.26,.158,.117][skill]+.017*(i*3%7),finished:0,yieldSide:0,ers:100,
  lane:0,commit:0,attack:false,braking:false,defend:i%2===0?1:-1
 }))
}
export function bots(ai,c,t,dt,time,yellow=false){
 let wake=0
 const field=[...ai,c]
 for(let a of ai){
  if(time<a.delay)continue
  let p=t.at(a.s),speed=Math.min(94,p.limit*a.pace),goal=p.ideal
  let closest=Infinity,rival=null,tow=0,threat=false
  for(let b of field){
   let gap=mod(b.s-a.s+t.L/2,t.L)-t.L/2
   if(a===b||b.finished)continue
   if(gap<0&&gap>-24&&gap<-7&&b.v>a.v+1.5)threat=true
   if(gap<=0||gap>58)continue
   if(gap<closest){closest=gap;rival=b}
   tow=Math.max(tow,clamp(1-Math.abs(a.d-b.d)/3)*clamp((58-gap)/36))
   if(gap<9.5&&Math.abs(a.d-b.d)<2.3)speed=Math.min(speed,b.v*(gap<6?.82:.99))
   if(yellow&&gap<26&&b.v>9)speed=Math.min(speed,b.v*.96)
  }
  // Pick an open lane once per pass, instead of weaving across the car in front.
  a.commit=Math.max(0,a.commit-dt)
  if(!yellow&&rival&&closest<24&&Math.abs(a.d-rival.d)<2.7&&!a.commit&&time>.65){
   const inside=Math.sign(t.at(a.s+Math.max(25,a.v*.84)).k)||a.defend
   let best=-Infinity
   for(const side of [-1,1]){
    const lane=clamp(rival.d+side*3.25,-5.7,5.7)
    if(Math.abs(lane-rival.d)<2.55)continue
    let score=(inside===side?.95:0)-.38*Math.abs(a.d-lane)
    for(const b of field)if(b!==a&&b!==rival&&Math.abs(b.d-lane)<2.55&&Math.abs(mod(b.s-a.s+t.L/2,t.L)-t.L/2)<13)score-=8
    if(score>best){best=score;a.lane=lane}
   }
   if(best>-6)a.commit=.96+.14*a.skill
  }
  if(a.commit&&!yellow)goal=a.lane
  else if(threat&&a.skill&&!yellow&&Math.abs(p.k)<.007)goal=clamp(goal+a.defend*1.4,-4,4)
  if(yellow){speed=Math.min(speed,42);goal=a.d}
  // Hold a line while alongside. Stay clear after an impact until the cars separate.
  let rel=c.finished?Infinity:mod(c.s-a.s+t.L/2,t.L)-t.L/2
  if(Math.abs(rel)>12)a.yieldSide=0
  if(Math.abs(rel)<5.6&&Math.abs(a.d-c.d)>1.8&&!a.yieldSide)a.yieldSide=Math.sign(a.d-c.d)
  if(a.yieldSide&&Math.abs(rel)<12){
   let pass=c.d+a.yieldSide*3.42
   goal=clamp(a.yieldSide>0?Math.max(goal,pass):Math.min(goal,pass),-5.95,5.95)
  }
  for(const b of ai)if(b!==a&&Math.abs(mod(b.s-a.s+t.L/2,t.L)-t.L/2)<5.4){
   goal=a.d>b.d?Math.max(goal,b.d+2.4):Math.min(goal,b.d-2.4)
  }
  a.d+=clamp((clamp(goal,-6,6)-a.d)*dt*2.37*clamp(time/1.55),-6*dt,6*dt)
  a.braking=speed<a.v-.6
  a.attack=!!(a.skill&&!yellow&&a.ers>5&&a.v>36&&speed>a.v+5&&(closest<48||threat||a.ers>75))
  a.ers=clamp(a.ers+dt*(a.attack?-15:a.braking?11:1),0,100)
  const drive=Math.min(18.2*t.mu,Math.min(17.3,1005/(5+a.v))*a.pace*(a.attack?1.31:1))-.0011*a.v**2*(1-.2*tow)-.5
  a.v+=clamp(speed-a.v,-(23+.0033*a.v*a.v)*t.mu*dt,dt*drive)
  a.s+=dt*a.v
  let dist=mod(c.s-a.s+t.L/2,t.L)-t.L/2,side=c.d-a.d
  if(dist<0&&dist>-49)wake=Math.max(wake,clamp((dist+49)/34)*clamp(1-Math.abs(side)/2.9)*clamp((c.v-27)/38))
 }
 resolve(field,c,t)
 for(const a of ai)if(!a.finished&&a.s>=t.L*3)a.finished=time
 c.wake=ease(c.wake,wake,dt*5)
}
