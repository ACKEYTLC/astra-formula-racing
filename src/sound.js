import {clamp} from './sim.mjs'
export class AudioRig{
 init(){
  if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return}
  const ctx=this.ctx=new AudioContext({latencyHint:'interactive'})
  let master=this.master=ctx.createGain(),compress=ctx.createDynamicsCompressor()
  master.gain.value=0;master.connect(compress);compress.connect(ctx.destination)
  const layer=(type,filter,cutoff,q=.7)=>{
   let node
   if(type==='noise'){
    let buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),data=buf.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    node=ctx.createBufferSource();node.buffer=buf;node.loop=true
   }else{
    node=ctx.createOscillator()
    if(typeof type==='string')node.type=type
    else node.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(type.length),new Float32Array(type)))
   }
   let f=ctx.createBiquadFilter(),vol=ctx.createGain()
   f.type=filter;f.frequency.value=cutoff;f.Q.value=q;vol.gain.value=0
   node.connect(f);f.connect(vol);vol.connect(master);node.start()
   return (gain,freq,hz)=>{
    let now=ctx.currentTime;vol.gain.setTargetAtTime(gain,now,.019)
    if(freq)node.frequency.setTargetAtTime(freq,now,.018)
    if(hz)f.frequency.setTargetAtTime(hz,now,.037)
   }
  }
  const firing=[0,.41,.24,1,.3,.21,.59,.22,.08,.34,.1,.049,.28,.07,.04,.119,.047,.02,.1]
  this.exhaust=layer(firing,'lowpass',1800)
  this.intake=layer([0,.49,.19,.71,.16,.12,.46,.12,.07,.21,.06,.11,.13],'bandpass',820,1.22)
  this.drive=layer('triangle','lowpass',2700)
  this.gears=layer('sine','bandpass',1540,1)
  this.rain=layer('noise','bandpass',3330,1.53)
  this.wind=layer('noise','lowpass',700)
  this.road=layer('noise','bandpass',172)
  this.skid=layer('noise','bandpass',1130,9)
  this.squeal=layer('triangle','lowpass',1800)
  this.rumble=layer('sawtooth','lowpass',146)
  this.clash=layer('noise','lowpass',400)
  this.rivals=layer(firing,'lowpass',950)
  this.turbo=layer('noise','bandpass',2600,6)
  this.pops=layer('noise','lowpass',440,2)
  this.body=layer('triangle','lowpass',213)
  this.motor=layer('sine','bandpass',2200,1.25)
  this.last=0;this.burst=0
 }
 beep(f=660,d=.09,level=.11,end=f){
  if(!this.ctx||this.mute)return
  const ctx=this.ctx,o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime
  o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,t+d)
  v.gain.value=level;v.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.connect(v);v.connect(ctx.destination);o.start();o.stop(t+d)
 }
 run(c,on,mute,near,cam,wet,rain=0){
  this.mute=mute
  if(!this.ctx)return
  if(!c){this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.035);return}
  let f=c.rpm/60*(1+.003*Math.sin(performance.now()*.043)),load=c.cut?.22:.38+c.throttle*.62,v=c.v
  this.master.gain.setTargetAtTime(on&&!mute?.62:0,this.ctx.currentTime,.036)
  if(!on||mute)return
  const inside=cam===2
  this.exhaust(load*(inside?.263:.354),f,(inside?410:720)+load*(inside?1170:1550)+v*9)
  this.body(load*(inside?.137:.079),f*.49,125+f*.25)
  this.motor(c.boost?.043:c.brake*.022,1380+v*13)
  this.turbo(.115*load*clamp(v/48)+(wet?.093:0),0,1820+f*5)
  let now=this.ctx.currentTime
  if(c.shift||this.last>c.throttle+.116&&v>41||c.revLimit&&Math.random()<.16)this.burst=now
  this.last=c.throttle
  this.pops(.31*Math.exp(-31*(now-this.burst)),0,370+Math.random()*234)
  this.intake(.23*load,f*.994,470+f*2.77)
  this.gears(clamp(v/50)*.032,f*7.47)
  this.drive(.083*load,f*.502)
  this.rain(rain*(inside?.077:.106)*(1+.29*Math.sin(performance.now()*.002)),0,2500+7*v)
  this.wind((inside?.27:cam===3?.61:.47)*(v/96)**2,0,390+v*8)
  this.road(v*.0036+c.kerb*.26+(c.dirty?.48:0),0,97+v*3.2)
  let slip=Math.max(c.spin,c.slip)*clamp(v/11)
  this.skid(.47*slip,0,970+slip*319)
  this.squeal(.048*slip,824+93*slip+Math.random()*22)
  this.rumble(c.kerb*.19*(.74+.26*Math.sin(c.s*Math.PI)),21+v*.89)
  this.clash(c.impact*.52,0,148+c.impact*711)
  this.rivals(near*.138,109+v*1.17)
  if(c.shift){this.beep(c.shift>0?119:198,.103,.11,38);c.shift=0}
 }
}
export function rumble(pad,c,on){
 const motor=pad?.vibrationActuator
 if(!motor||!motor.playEffect)return
 let strong=clamp(c.impact+c.kerb*.52+(c.dirty?.42:0)+c.brake*.196+c.cut*5+c.spin*.214+c.load**3*.11)
 let weak=clamp(c.kerb*.78+c.slip*.53+c.v*.0011+c.load*.086+(c.boost?.19:0)+c.impact)
 if(!on||strong+weak<.025)return
 try{motor.playEffect('dual-rumble',{duration:96,strongMagnitude:strong,weakMagnitude:weak}).catch(()=>{})}catch{}
}
