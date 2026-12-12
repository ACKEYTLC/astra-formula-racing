// Offline director for fixed-timestep captures. Reuses the playable scene and all car rigs.
let plan,elapsedShot,previousClip,frameInShot,fieldStart
const telemetryFrames=[]
window.setupShot=async function(s){
 plan=s
 const {map,sky,paintId,view,at,pace,pack}=s
 config.weather=sky;config.line=false;config.blur=2
 if(index!==map||t.weather!==sky){
  load(map)
  for(let n=0;n<150&&(!scene.environment||!scene.children.length);n++)await new Promise(r=>setTimeout(r,25))
  await new Promise(r=>setTimeout(r,320))
 }
 paint(paintId);type(!pack);start();mode='race';count=0;cam=typeof view==='number'?view:0
 scene.userData.subject=null
 const speed=pace||0
 c.s=at;c.v=speed;c.d=s.offset||0;c.gear=Math.min(8,Math.max(1,Math.round((speed-13)/10)))
 c.rpm=speed?11900:5200
 if(pack){
  ai=grid(1).slice(0,pack.length)
  ai.forEach((a,i)=>{a.d=pack[i][1];a.s=at+pack[i][0];a.v=speed*(pack[i][2]||1);a.delay=0})
 }
 fieldStart=at
 frameInShot=0
 previousClip=plan.start/60+90
 hero.wheels.forEach(w=>w.tire.rotation.x=0)
}
function direct(){
 const {view}=plan, k=elapsedShot
 scene.userData.subject=null
 if(plan.cover&&plan.pack?.length>=3){camera.rotateX(-.133);camera.fov-=6;camera.rotateZ(-.024)}
 if(typeof view==='number')return
 const b=hero.root.position,rot=hero.root.quaternion
 const local=(x,y,z)=>V(x,y,z).applyQuaternion(rot).add(b)
 let eye,aim=local(0,.491,-.18),fov=38,tilt=0
 const point=(s,d,height)=>{let p=t.at(s,d);return V(p.x,p.y+height,p.z)}
 switch(view){
 case 'pit':
  eye=local(-5.6+.62*k,.718+.31*k,-5.7-1.71*k);fov=27.1-2.7*k;tilt=-.011;break
 case 'wheel':
  eye=local(-2.31,.415+.135*k,-2.445+k*.427);aim=local(-.91,.378,-1.68+.31*k);fov=35;break
 case 'wing':
  eye=local(1.22-.31*k,.55,3.88+.42*k);aim=local(.014,.762,2.12);fov=29;break
 case 'helmet':
  eye=local(-1.19,.891+.24*k,-1.217+k*.6);aim=local(0,.803,.124);fov=23.5;break
 case 'line':
  eye=point(fieldStart+54,-8.4,1.95);aim=local(0,.46,-8.1+6*k);fov=12+12*k*k;break
 case 'side':
  eye=local(-5.86,.61+.58*k,-4.35+5.13*k);fov=29.7+5.9*k;tilt=.027;break
 case 'skid':
  eye=local(4.45,.42+.34*k,5.85-2.14*k);fov=29.5+3*k;tilt=-.018;break
 case 'close':
  eye=local(-1.362,.541,.981);aim=local(-.58,.334,-1.26);fov=66+5*k;break
 case 'bridge':
  eye=point(c.s+14+7*k,-5+11*k,10+9*k);aim=local(0,.64,1.72);fov=47;tilt=-.046+.082*k;break
 case 'long':
  eye=point(fieldStart+plan.reach,plan.lane||-9,plan.height||1.22)
  fov=2*Math.atan((5.45+1.55*Math.cos(k*6.283))/Math.max(6,eye.distanceTo(aim)))*57.3;break
 case 'chopper':
  eye=point(c.s-19,-10+21*k,14+8*k);aim=point(c.s+10,0,0);fov=43;tilt=.061-.142*k;break
 case 'fly':
  eye=point(c.s+14-27*k,6.35-2.1*k,3.96+5*Math.sin(Math.PI*k));aim=local(0,.413,-.28);fov=32.6;tilt=-.04+.11*k;break
 case 'front':
  eye=local(1.22-2.68*k,.623+.206*k,-7.97+.96*k);aim=local(0,.573,0);fov=25.6;break
 case 'look':
  eye=local(-.26,.947,1.35);aim=local(.53,.687,8.9);fov=55;break
 case 'pitExit':
  eye=point(fieldStart-11.4,5.7,.647);aim=local(0,.472,0);fov=21-14*k;break
 }
 camera.position.copy(eye);camera.lookAt(aim);camera.fov=fov;camera.rotateZ(tilt)
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const center=aim.clone().project(camera)
 scene.userData.subject=V(.5+.5*center.x,.5+.5*center.y,eye.distanceTo(aim))
}
window.drawFrame=function(n,skip,storeAudio){
 const {view,pace,length,slow}=plan
 const total=n-frameInShot+1
 let u={steer:0,gas:1,brake:0,analog:true,assist:true,boost:false}
 for(let f=0;f<total;f++){
  if(pace===0&&!plan.launch){
   c.rpm=5150+2200*Math.sin((frameInShot+f)/14)**4
   c.throttle=.2;c.brake=.67
  }else{
   for(let sub=0;sub<2;sub++){
    let diff=t.at(c.s+c.v*.24).limit*.962-c.v
    u.gas=clamp(.34+diff*.33);u.brake=clamp(-diff*.37);u.boost=c.v>45&&diff>12
    tick((slow||1)/120,u)
   }
  }
 }
 frameInShot=n+1;elapsedShot=n/(length-1)
 hud()
 picture(Math.min(.045,total/60)*(slow||1),u,previousClip+n/60)
 if(storeAudio)telemetryFrames.push([{...c},cam,near,t.wet,t.rain,view,elapsedShot])
 c.shift=0
 if(skip)return
 let alt
 if(plan.cover){
  const crop=document.createElement('canvas'),view=$('view')
  crop.height=view.height;crop.width=Math.round(view.height*4/3)
  crop.getContext('2d').drawImage(view,(view.width-crop.width)/2,0,crop.width,crop.height,0,0,crop.width,crop.height)
  alt=crop.toDataURL('image/jpeg',.963).split(',')[1]
 }
 return [$('view').toDataURL('image/jpeg',.966).split(',')[1],Math.round(c.v*3.6),Math.round(c.s),alt]
}
window.captureSound=async function(){
 const ctx=new OfflineAudioContext(1,telemetryFrames.length*800,48000),rig=new AudioRig()
 const saved=window.AudioContext
 window.AudioContext=function(){return ctx};rig.init();window.AudioContext=saved
 for(let i=0;i<telemetryFrames.length;i++){
  ctx.suspend(i/60).then(()=>{
   const [state,view,close,wet,rain,kind,k]=telemetryFrames[i]
   if(kind==='long'||kind==='pitExit')state.rpm*=1.1-.24*k
   rig.run(state,true,false,close,view,wet,rain)
   ctx.resume()
  })
 }
 const audio=await ctx.startRendering(),bytes=new Uint8Array(audio.getChannelData(0).buffer)
 let data=''
 for(let i=0;i<bytes.length;i+=8192)data+=String.fromCharCode(...bytes.subarray(i,i+8192))
 telemetryFrames.length=0;return btoa(data)
}
