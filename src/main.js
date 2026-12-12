import {officials,classify} from './stewards.mjs'
import {cameraRig} from './rig.js'
import {telemetry} from './display.js'
import {trails} from './trails.js'
import {mirrorSystem} from './finish.js'
import {optics,reflections} from './optics.js'
import * as T from 'three'
import {car,paints,V} from './model.js'
import {circuit,driver,step,grid,bots,clamp,ease,mod,weatherNames,skillNames} from './sim.mjs'
import {world,environment} from './world.js'
import {AudioRig,rumble} from './sound.js'
const $=id=>document.getElementById(id)
const render=new T.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'})
render.shadowMap.enabled=true;render.shadowMap.type=T.PCFSoftShadowMap
render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.09
const camera=new T.PerspectiveCamera(55,1,.045,2700)
const mirrors=mirrorSystem(render),post=optics(render,camera),probe=reflections(render)
let rig=cameraRig()
let scene,t,light,line,effects,mode='menu',trial=false,index=0,tint=6,cam=0,angle=0,drag=null
let config={assist:true,line:true,rumble:true,mouse:false,mute:false,manual:false,quality:2,blur:2,weather:0,skill:1,strict:false,...JSON.parse(localStorage.astraSettings||'{}')}
let officialsState,hold=0,recordKey
let c,ai=[],raceTime=0,count=0,lapStart=0,laps=[],pb,reason='',outside=0,toast='',until=0,near=0
let pad,keys={},lastButtons=[],lastPulse=0,mx=0,mouseGas=false,mouseBrake=false,selection=-1
const hero=car(0,true),others=Array.from({length:7},(_,i)=>car(i+1)),sound=new AudioRig()
const fmt=x=>x?Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0')+'.'+String(Math.floor(x*1000)%1000).padStart(3,'0'):'–:––.–––'
const msg=(s,d=1.55)=>{toast=s;until=raceTime+d}
function resize(){
 let w=innerWidth,h=innerHeight
 render.setPixelRatio(Math.min(devicePixelRatio,[1280,1600,2048][config.quality]/w))
 render.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
}
window.onresize=resize;resize()
function load(i){
 if(scene){
  scene.userData.dead=true;scene.userData.target?.dispose()
  for(let v of [hero,...others])scene.remove(v.root)
  scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.material?.map?.isCanvasTexture||o.material?.userData?.disposeMap)o.material.map.dispose();if(o.isInstancedMesh)o.dispose();o.shadow?.dispose()})
 }
 index=mod(i,3);t=circuit(index,config.weather);scene=new T.Scene()
 recordKey='best06-'+index+'-'+t.weather+'-'+Number(config.strict)
 for(const model of [hero,...others])model.conditions(t)
 updateSetup()
 light=environment(scene,t);line=world(scene,t);effects=trails(scene)
 for(let v of [hero,...others])scene.add(v.root)
 $('idx').textContent='0'+(index+1);$('marks').innerHTML=[0,1,2].map(i=>'<i class="'+(index===i?'on':'')+'"></i>').join('')
 $('venue').textContent=t.name;$('en').textContent=t.en
 $('facts').innerHTML='单圈里程<b>'+(t.L/1000).toFixed(2)+' KM</b><br>天气<b>'+t.sky+'　'+t.temp+'°C</b><br>最佳圈速<b>'+fmt(+localStorage[recordKey])+'</b>'
 map($('route'),false)
 angle=0
}
function updateSetup(){
 const options=[['weather','天气',config.weather?t.sky:'自动','T','Y'],['skill','对手',trial?'单人':skillNames[config.skill],'F','X'],['rules','判罚',config.strict?'严格':'标准','G','RS']]
 for(const [id,name,value,key,button] of options){
  $(id).querySelector('small').textContent=name+'  /  '+(pad?button:key)
  $(id).querySelector('b').textContent=value
 }
 $('skill').disabled=trial
}
function changeSetup(key){
 if(key==='weather')config.weather=mod(config.weather+1,weatherNames.length)
 if(key==='skill'&&!trial)config.skill=mod(config.skill+1,skillNames.length)
 if(key==='rules')config.strict=!config.strict
 localStorage.astraSettings=JSON.stringify(config)
 if(key==='weather')load(index)
 else{
  recordKey='best06-'+index+'-'+t.weather+'-'+Number(config.strict)
  $('facts').lastChild.textContent=fmt(+localStorage[recordKey])
  updateSetup()
 }
}
for(const key of ['weather','skill','rules'])$(key).onclick=()=>changeSetup(key)
function map(el,live){
 const ctx=el.getContext('2d'),w=el.width,h=el.height
 const xy=t.pts.filter((p,i)=>i%5===0)
 let x=xy.map(p=>p.x),z=xy.map(p=>p.z),x0=Math.min(...x),x1=Math.max(...x),z0=Math.min(...z),z1=Math.max(...z)
 let k=Math.min((w-50)/(x1-x0),(h-41)/(z1-z0))
 const yaw=live?0:-.32
 ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);ctx.rotate(yaw)
 const pt=p=>[(p.x-(x0+x1)/2)*k,(p.z-(z0+z1)/2)*k]
 ctx.beginPath();for(let p of xy)ctx.lineTo(...pt(p));ctx.closePath();ctx.lineJoin='round'
 ctx.strokeStyle='#0c131fbc';ctx.lineWidth=live?17:11;ctx.stroke()
 ctx.strokeStyle='#f7f8fb';ctx.lineWidth=live?8:6.5;ctx.stroke()
 function dot(p,r,color){ctx.beginPath();ctx.arc(...pt(p),r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#10121a';ctx.lineWidth=3;ctx.stroke()}
 if(live){for(let a of ai)dot(t.at(a.s),9,'#82ffe6');dot(t.at(c.s),14,'#ff4b21')}
 else dot(t.at(0),9,'#ff4b21')
 ctx.restore()
}
function prefs(){
 localStorage.astraSettings=JSON.stringify(config)
 sound.mute=config.mute
 $('sound').innerHTML='<svg width="55%" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M3 9v6h4l5 4V5L7 9z"/><path d="'+(config.mute?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14')+'"/></svg>'
 resize()
}
function paint(i){
 tint=mod(i,7);hero.paint.color.set(paints[tint]);hero.paint.userData.pattern.value=tint
 $('paintName').textContent=['SOLAR FLARE','ION MINT','POLAR ICE','ULTRAVIOLET','HOT PULSE','ACID LIME','MIDNIGHT GOLD'][tint]
 Array.from($('colors').children).forEach((b,i)=>b.classList.toggle('on',i===tint))
}
function type(solo){
 trial=solo;updateSetup();$('race').classList.toggle('active',!trial);$('trial').classList.toggle('active',trial)
 $('start').firstChild.nodeValue=trial?'开始计时 ':'开始比赛 '
}
function menu(){
 clearInput()
 mode='menu';$('menu').hidden=false;$('hud').hidden=$('overlay').hidden=true
 $('facts').lastChild.textContent=fmt(+localStorage[recordKey]);angle=0
}
function start(){
 clearInput();officialsState=officials(config.strict,trial,msg,invalidate);hold=.24+Math.random()*.72;rig=cameraRig();effects(0,null);sound.init();mode='lights';c=driver();ai=trial?[]:grid(config.skill);count=4.1;raceTime=lapStart=until=outside=0;reason='';laps=[];pb=+localStorage[recordKey]||0
 $('menu').hidden=$('overlay').hidden=true;$('hud').hidden=false;$('message').textContent=''
 $('lamps').innerHTML='<i></i>'.repeat(5)
 $('help').textContent=pad?'☰　暂停　　 Y / △　视角　　 X / □　回正　　 A / ×　超车':'ESC　暂停　　 C　视角　　 R　回正　　 SHIFT　超车'
}
let back,paused
function overlay(cap,title,actions,info=''){
 $('overlay').hidden=false;$('cap').textContent=cap;$('heading').textContent=title
 $('panel').innerHTML=info?'<p>'+info+'</p>':''
 actions.forEach(([name,fn,status],i)=>{
  let b=document.createElement('button');b.innerHTML=name+'<span>'+(status||'›')+'</span>'
  if(i===0)b.classList.add('primary')
  b.onclick=fn;$('panel').appendChild(b)
 })
 selection=-1
}
function pause(){
 if(!['lights','race'].includes(mode))return
 clearInput(true)
 paused=mode;mode='paused'
 back=()=>{clearInput(true);mode=paused;$('overlay').hidden=true;sound.init()}
 overlay('SESSION   /   PAUSED','比赛暂停',[['继续驾驶',back],['重新开始',start],['驾驶设置',settings],['返回主菜单',menu]])
}
function settings(){
 let isMenu=mode==='menu'||mode==='options'&&!$('menu').hidden
 mode='options';back=isMenu?menu:()=>{mode=paused;pause()}
 const opt=(name,key)=>[name,()=>{let n=selection;config[key]=!config[key];prefs();settings();if(n>=0)select(n)},config[key]?'开启':'关闭']
 overlay('DRIVER   /   SETUP','驾驶设置',[
 ['完成',back],opt('辅助转向','assist'),opt('动态走线','line'),opt('手柄震动','rumble'),opt('鼠标转向','mouse'),
 ['渲染精度',()=>{config.quality=(config.quality+1)%3;prefs();settings();select(5)},['性能','均衡','精细'][config.quality]],
 ['周边运动模糊',()=>{config.blur=(config.blur+1)%3;prefs();settings();select(6)},['关闭','标准','强'][config.blur]],
 opt('静音','mute'),opt('手动换挡　Q 降 / E 升','manual')], 'W / S　油门 / 制动　　A / D　转向　　F11　全屏\n鼠标左右键　油门 / 制动　　B 回看　 H 简洁界面\n手柄　左摇杆转向　 RT / LT 油门与制动\nA / × 超车　 Y / △ 视角　 X / □ 回正　 B / ○ 回看\n手动模式　LB / RB 降挡与升挡\n辅助转向会引导入弯，仍需按红色走线减速。')
}
function select(i){
 let buttons=$('panel').querySelectorAll('button');selection=mod(i,buttons.length)
 buttons.forEach((b,j)=>b.classList.toggle('sel',j===selection))
}
function done(){
 mode='finish';back=menu
 let penalty=officialsState.penalty,rank=classify(c,ai,t,raceTime,penalty)
 overlay('CHEQUERED FLAG   /   '+t.en,trial?'计时成绩':'第 '+rank+' 名　/　8',[['再跑一次',start],['返回主菜单',menu]],
 (penalty?'含罚时 +'+penalty+' s　':'全程　 ')+fmt(raceTime+penalty)+'　　 最佳　'+fmt(pb)+'\n'+laps.slice(-6).map((p,i)=>'LAP '+(Math.max(0,laps.length-6)+i+1)+'　　 '+fmt(p.time)+(p.valid?'':'　不计最佳 · '+p.reason)).join('\n'))
}
function invalidate(why){
 if(reason)return
 reason=why
 msg('第 '+(laps.length+1)+' 圈 · '+why+' · 不计最佳圈速',2.6)
}
function reset(){
 c.recovery=c.d=c.heading=c.yawRate=c.steer=c.angle=c.lat=c.slide=c.brake=c.cut=c.request=mx=outside=0
 c.v=Math.min(c.v,14);c.gear=1
 if(reason)msg('已回正 · 本圈不计最佳')
 else invalidate('使用回正')
}
function action(k){
 if(k==='KeyH'){config.clean=!config.clean;document.body.classList.toggle('clean',config.clean);prefs();return}
 if(k==='KeyM'){config.mute=!config.mute;prefs();return}
 if(k==='F11'){if(!navigator.userAgent.includes('Electron')){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}return}
 if(!$('overlay').hidden){
  if(k==='Escape')back()
  if(k==='ArrowDown'||k==='KeyS')select(selection+1)
  if(k==='ArrowUp'||k==='KeyW')select(selection<0?-1:selection-1)
  if(k==='Enter'||k==='Space')$('panel').querySelectorAll('button')[Math.max(0,selection)].click()
  return
 }
 if(mode==='menu'){
  if(k==='Enter'||k==='Space')start()
  if(k==='KeyA'||k==='ArrowLeft')load(index-1)
  if(k==='KeyD'||k==='ArrowRight')load(index+1)
  if(k==='KeyT')changeSetup('weather')
  if(k==='KeyF')changeSetup('skill')
  if(k==='KeyG')changeSetup('rules')
  if(k==='KeyQ')paint(tint-1)
  if(k==='KeyE')paint(tint+1)
  if(['ArrowUp','ArrowDown','KeyW','KeyS'].includes(k))type(!trial)
  if(k==='F2'||k==='Escape')settings()
 }else{
  if(config.manual&&mode==='race'&&['KeyE','KeyQ'].includes(k))c.request=k==='KeyE'?1:-1
  if(k==='KeyC')cam=(cam+1)%4
  if(k==='KeyR'&&mode==='race')reset()
  if(k==='Escape'||k==='KeyP')pause()
  if(k==='KeyT'&&mode==='race'&&trial)done()
 }
}
for(let i=0;i<7;i++){
 let b=document.createElement('button');b.style.background=paints[i];b.onclick=()=>paint(i);$('colors').appendChild(b)
}
$('prev').onclick=()=>load(index-1);$('next').onclick=()=>load(index+1)
$('race').onclick=()=>type(false);$('trial').onclick=()=>type(true)
$('start').onclick=start;$('prefs').onclick=settings;$('sound').onclick=()=>action('KeyM');$('quit').onclick=()=>window.close()
const driving=()=>mode==='race'||mode==='lights'
function clearInput(keepGas=false){
 keys=keepGas?{KeyW:keys.KeyW,ArrowUp:keys.ArrowUp}:{}
 mouseGas=mouseBrake=false;drag=null;mx=0
 if(c)c.brake=c.request=0
}
window.onkeydown=e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 e.preventDefault()
 // A key used for menu navigation (especially Space) must not also apply a pedal.
 if(driving()&&(!e.repeat||e.code==='KeyW'||e.code==='ArrowUp'))keys[e.code]=true
 if(!e.repeat)action(e.code)
}
window.onkeyup=e=>keys[e.code]=false
window.onblur=()=>{clearInput();pause()}
window.onpointercancel=()=>clearInput()
window.oncontextmenu=e=>e.preventDefault()
window.onmousedown=e=>{
 if(e.target!==$('view'))return
 if(mode==='menu')drag=e.clientX
 else if(driving()){mouseGas=!!(e.buttons&1);mouseBrake=!!(e.buttons&2)}
}
window.onmousemove=e=>{
 if(!(e.buttons&1))mouseGas=false
 if(!(e.buttons&2))mouseBrake=false
 if(mode==='menu'&&drag!==null){angle+=(e.clientX-drag)*.008;drag=e.clientX}
 if(config.mouse&&mode==='race')mx=clamp((e.clientX/innerWidth-.5)*3,-1,1)
}
window.onmouseup=e=>{drag=null;if(e.button===0)mouseGas=false;if(e.button===2)mouseBrake=false}
const btn=i=>pad?.buttons[i]?.value||0
function input(){
 let old=pad;pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean)
 if(!pad&&old)pause()
 if(old?.index!==pad?.index||!$('device').textContent){
  $('device').textContent=pad?'手柄已连接':'键盘 / 鼠标';$('enter').textContent=pad?'A / ×':'ENTER'
  updateSetup();$('legend').textContent=pad?'← →　赛道　　　 ↑ ↓　模式　　　 LB / RB　涂装　　　 ☰　设置':'← →　赛道　　 ↑ ↓　模式　　 Q / E　涂装　　 拖动　环视　　 F2　设置'
 }
 let active=mode==='menu'||!$('overlay').hidden
 const codes=active?{3:'KeyT',2:'KeyF',11:'KeyG',0:'Enter',1:'Escape',4:'KeyQ',5:'KeyE',9:'Escape',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'}:{12:'KeyH',4:'KeyQ',5:'KeyE',2:'KeyR',3:'KeyC',9:'Escape',8:'KeyT'}
 for(let j=0;j<16;j++){if(codes[j]&&btn(j)>.5&&!lastButtons[j])action(codes[j]);lastButtons[j]=btn(j)>.5}
 let a=pad?.axes[0]||0
 a=Math.sign(a)*Math.pow(clamp((Math.abs(a)-.055)/.945),1.15)
 let steer=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))
 const gas=!!(keys.KeyW||keys.ArrowUp||mouseGas),brake=!!(keys.KeyS||keys.ArrowDown||keys.Space||mouseBrake)
 const pedal=i=>clamp((btn(i)-.045)/.955)
 return {steer:steer||a||(config.mouse?mx:0),analog:!steer,assist:config.assist,manual:config.manual,gas:gas||brake?+gas:pedal(7),brake:gas||brake?+brake:pedal(6),boost:!!(keys.ShiftLeft||keys.ShiftRight||btn(0)),look:keys.KeyB||btn(1)||(!config.manual&&btn(5))}
}
function tick(dt,u){
 if(mode==='lights'){
  let old=Math.floor(count/.69)
  if(old===0&&hold>0)hold-=dt
  else count-=dt
  if(Math.floor(count/.69)<old){
   if(count<=0){mode='race';$('lamps').innerHTML='';sound.beep(1310,.52);msg('起跑',.8)}
   else{sound.beep(540,.19);$('lamps').children[4-Math.floor(count/.69)]?.classList.add('lit')}
  }
  c.rpm=ease(c.rpm,3900+u.gas*7650,dt*12);return
 }
 if(mode!=='race')return
 raceTime+=dt
 let prev=c.s
 step(c,t,u,dt);bots(ai,c,t,dt,raceTime,officialsState.yellow>0)
 officialsState.monitor(c,ai,t,dt)
 outside=officialsState.grace
 if(c.s>=(laps.length+1)*t.L){
  let crossing=raceTime-dt*clamp((c.s-(laps.length+1)*t.L)/Math.max(.001,c.s-prev))
  let time=crossing-lapStart,valid=!reason;laps.push({time,valid,reason});lapStart=crossing
  if(valid&&(!pb||time<pb)){localStorage[recordKey]=pb=time;msg('个人最佳　'+fmt(time),3)}
  else msg(valid?'单圈　'+fmt(time):'第 '+laps.length+' 圈 · '+reason+' · 不计最佳圈速',3)
  reason='';outside=officialsState.grace=0;officialsState.incident=false
  if(laps.length===3&&!trial)done()
 }
}
$('lights').innerHTML=Array.from({length:16},(_,i)=>'<i style="--led:'+(i<6?'#46ffb5':i<12?'#ff3e15':'#9969ff')+'"></i>').join('')
function hud(){
 let order=[...ai,c].sort((a,b)=>b.s-a.s),rank=order.indexOf(c),i=clamp(rank-1,0,5)
 $('pos').innerHTML=trial?'TIME TRIAL':'P <b>'+(rank+1)+'</b> <small>/ 8</small>'
 $('running').innerHTML=trial?'<div>T / BACK　结束计时</div>':order.slice(i,i+3).map((a,j)=>'<div class="'+(a===c?'me':'')+'">'+(i+j+1)+'　'+(a===c?'YOU':a.name)+'<span>'+(a===c?'':Math.round(Math.abs(a.s-c.s))+' M')+'</span></div>').join('')
 $('lap').textContent='LAP　'+(laps.length+1)+(trial?'':' / 3')+(reason?'　'+reason+' · 不计最佳':'')
 $('timer').textContent=raceTime===0?'0:00.000':fmt(raceTime-lapStart);$('best').textContent='BEST　'+fmt(pb)
 $('gear').textContent=c.gear;$('gear').style.color=c.revLimit?'#fffb70':'';$('speed').textContent=Math.round(c.v*3.6)
 $('bar').style.width=c.ers+'%';$('charge').textContent=Math.round(c.ers)+'%'
 $('br').style.width=c.brake*49+'%';$('th').style.width=c.throttle*49+'%'
 $('temp').textContent=Math.round(c.tyre)+'°C　'+t.compound+'　　'+(Math.abs(c.lat)/9.81).toFixed(1)+' G　　'+(c.revLimit?'升挡 ↑':c.boost?'超车中':c.wake>.24?'尾流':config.manual?'手动':config.assist?'辅助开':'辅助关')
 for(let i=0;i<16;i++)$('lights').children[i].classList.toggle('lit',c.rpm>7800+411*i)
 $('flag').textContent=officialsState.yellow?'黄旗  ·  减速  禁止超车':c.recovery?'碰撞恢复  ·  '+c.recovery.toFixed(1)+' s':officialsState.penalty?'罚时  +'+officialsState.penalty+' s':''
 $('message').textContent=until>raceTime?toast:outside>0?'驶出外沿　·　请返回赛道':c.dirty?'缓冲区　·　低抓地力':c.v>t.at(c.s+c.v*.22).limit+3&&config.line?'制动　▼':''
 $('help').hidden=raceTime>10
 map($('map'),true)
 if(cam===2){
  telemetry(hero.dash,c,laps.length+1)
  hero.lamps.forEach((m,i)=>m.color.setRGB(...(c.rpm<7000+i*430?[.03,.034,.04]:i<7?[.08,3,.74]:i<13?[4,.05,.018]:[.37,.43,5])))
 }
}
function place(model,s,d,v,heading,dt){
 let p=t.at(s,d)
 model.root.position.set(p.x,p.y+.012,p.z)
 model.root.rotation.set(p.slope,-p.yaw-heading,0,'YXZ')
 for(let a of model.wheels){
  a.tire.rotation.x-=dt*(v+(model===hero&&c&&!a.front?c.spin*9:0))/.36
  if(a.front)a.pivot.rotation.y=model===hero&&!$('hud').hidden?-c.angle:-p.k*3
 }
 return p
}
function picture(dt,u,time){
 let menuView=!$('menu').hidden
 hero.head.visible=menuView||cam!==2||!!u.look;hero.o.position.y=0;hero.o.rotation.set(0,0,0);hero.wheel.rotation.z=0
 for(let v of others)v.root.visible=false
 if(menuView){
  let p=place(hero,t.wet?12:[204,313,605][index],-.6,0,0,0)
  let a=angle+(t.wet?1.03:[.68,.84,2.31][index])+.112*Math.sin(time*.24)-p.yaw,r=8.21
  camera.position.copy(hero.root.position).add(V(-Math.sin(a)*r,(t.wet?.85:1.32)+Math.sin(time*.33)*.1+p.slope*6,-Math.cos(a)*r))
  camera.lookAt(hero.root.position.clone().add(V(0,.49,-.19)))
  camera.fov=2*Math.atan(4.98/camera.aspect/r)*180/Math.PI
  camera.setViewOffset(innerWidth,innerHeight,-innerWidth*.166,-innerHeight*.045,innerWidth,innerHeight)
  line(null,false);if(c){effects(0,null);c=null}
 }else{
  camera.clearViewOffset()
  let p=place(hero,c.s,c.d,c.v,c.heading+c.slide,dt),base=hero.root.position
  
  hero.wheel.rotation.z=-clamp(c.angle*9.3,-1.22,1.22)
  hero.lamp.color.setRGB(c.brake>.16||c.ers<20&&time%1<.5?7:.35,.014,.007)
  near=0
  ai.forEach((a,i)=>{
   let dist=Math.abs(mod(a.s-c.s+t.L/2,t.L)-t.L/2)
   if(dist>315||a.finished&&a.s>3*t.L+230)return
   let v=others[i];v.root.visible=true
   v.lamp.color.setRGB(a.braking?4:.25,.01,.01)
   near=Math.max(near,clamp(1-dist/39));place(v,a.s,a.d,a.v,0,dt)
  })
  rig(camera,cam,u.look,hero,c,p,t,dt,time)
  line(c,config.line);effects(dt,c,p,camera,t.wet?ai:null,t)
 }
 camera.updateProjectionMatrix()
 light(hero.root.position)
 probe(scene,hero);scene.userData.updateWet?.(render,camera,t.at(menuView?12:c.s),config.quality,time);if((!menuView&&cam===2&&!u.look)||!hero.mirrors[0].map)mirrors(scene,hero,time);post(scene,menuView,u.look?4:cam,t,time,c?.v||0,config.quality,config.blur)
}
let prev=performance.now(),acc=0,nextHud=0,lastRender=0
function frame(now){
 let dt=clamp((now-prev)/1000,0,.12);prev=now
 let u=input()
 acc+=dt
 while(acc>=1/120){tick(1/120,u);acc-=1/120}
 let on=mode==='race'||mode==='lights'
 if(on&&now>=nextHud){hud();nextHud=now+33}
 if(on&&now>lastPulse){rumble(pad,c,config.rumble);lastPulse=now+62}
 sound.run(c,on,config.mute,near,cam,t.wet,t.rain)
 if(on||(!$('menu').hidden&&now-lastRender>15)){picture(on?dt:0,u,now*.001);lastRender=now}
 $('load').hidden=true;requestAnimationFrame(frame)
}
document.body.classList.toggle('clean',!!config.clean);prefs();paint(6);load(0);menu()
requestAnimationFrame(frame)
