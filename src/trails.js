import * as T from 'three'
import {canvas,V} from './model.js'
export function trails(scene){
 const N=256
 const cloud=canvas(128,128,c=>{
  for(let i=0;i<160;i++){
   let x=64+(Math.random()-.5)*62,y=64+(Math.random()-.5)*62
   let g=c.createRadialGradient(x,y,0,x,y,32)
   g.addColorStop(0,'#ffffff12');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)
  }
 })
 const sparks=new T.InstancedMesh(new T.BoxGeometry(.017,.018,.46),new T.MeshBasicMaterial({color:new T.Color(12,3,.3)}),N)
 const smoke=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({color:0xdfdede,map:cloud,transparent:true,opacity:.19,depthWrite:false}),N)
 const marks=new T.InstancedMesh(new T.PlaneGeometry(.332,1.1),new T.MeshBasicMaterial({color:0x100e11,transparent:true,opacity:.46,depthWrite:false}),1024)
 const temp=new T.Object3D()
 const pieces=Array.from({length:N},()=>({p:V(),v:V(),life:0}))
 for(let a of [sparks,smoke,marks]){scene.add(a);a.frustumCulled=false;a.count=0;a.castShadow=false}
 let n=0,skid=0,last=-10
 function emit(p,c,hot,side){
  let a=pieces[n++%N],yaw=p.yaw+c.heading
  a.wet=false;a.hot=hot;a.dirty=c.dirty;a.life=hot?.23+Math.random()*.16:.56
  a.p.set(p.x+side*Math.cos(yaw)-Math.sin(yaw)*1.82,p.y+.124,p.z+Math.cos(yaw)*1.82+side*Math.sin(yaw))
  let speed=c.v*(hot?.67:.13)
  a.v.set(speed*Math.sin(yaw)+Math.random()*3-1.5,.45+Math.random()*(hot?3.6:.79),-speed*Math.cos(yaw)+Math.random()*3-1.5)
  a.yaw=yaw
 }
 return (dt,c,p,cam,wet,t)=>{
  if(!c){smoke.count=sparks.count=marks.count=0;skid=0;last=-10;pieces.forEach(a=>a.life=0);return}
  if(wet){
   for(let b of [c,...wet]){
    if(b.v<17||Math.abs(b.s-c.s)>96||Math.random()>dt*81)continue
    let ground=t.at(b.s,b.d)
    for(let s of [-.83,.83]){
     emit(ground,{v:b.v,dirty:false,heading:b.heading||0},false,s)
     let a=pieces[(n-1)%N];a.wet=true;a.life=.34;a.v.y=.7+Math.random()*1.3;a.p.x+=(Math.random()-.5)*.34;a.p.z+=(Math.random()-.5)*.37
    }
   }
  }
  let slip=c.slip>.65&&c.v>13
  if(c.impact>.27||c.kerb&&c.v>39&&Math.random()<dt*23){
   for(let i=0;i<5;i++)emit(p,c,true,(Math.random()-.5)*.61)
  }
  if((slip||c.dirty)&&c.v>7&&Math.random()<dt*37)emit(p,c,false,(Math.random()<.5?-1:1)*.83)
  if((slip||c.brake>.91)&&!c.dirty&&c.v>14&&Math.abs(c.s-last)>.83){
   last=c.s
   for(let side of [-.83,.83]){
    let yaw=p.yaw+c.heading
    temp.position.set(p.x+side*Math.cos(yaw)-1.56*Math.sin(yaw),p.y+.027-1.56*p.slope,p.z+1.56*Math.cos(yaw)+side*Math.sin(yaw))
    temp.rotation.set(p.slope-Math.PI/2,-yaw,0,'YXZ');temp.scale.setScalar(1);temp.updateMatrix()
    marks.setMatrixAt(skid++%1024,temp.matrix);marks.count=Math.min(1024,skid);marks.instanceMatrix.needsUpdate=true
   }
  }
  sparks.count=smoke.count=0
  for(let a of pieces){
   if((a.life-=dt)<=0)continue
   if(a.hot)a.v.y-=dt*9.8
   a.p.addScaledVector(a.v,dt);temp.position.copy(a.p)
   if(a.hot){
    temp.rotation.set(0,-a.yaw,0);temp.scale.setScalar(Math.min(1,a.life*9));temp.updateMatrix();sparks.setMatrixAt(sparks.count++,temp.matrix)
   }else{
    temp.quaternion.copy(cam.quaternion)
    if(a.wet){
     let age=(.34-a.life)/.34
     temp.scale.set(1.35+age*2.4,.64+age*2.12,1)
    }else temp.scale.setScalar(.42+(.56-a.life)*3.12);temp.updateMatrix()
    smoke.setColorAt(smoke.count,new T.Color(a.wet?0x9ea9b6:a.dirty?0xad8351:0xc7c6c5).multiplyScalar(a.wet?.59+a.life*.84:.46+a.life));smoke.setMatrixAt(smoke.count++,temp.matrix)
   }
  }
  sparks.instanceMatrix.needsUpdate=smoke.instanceMatrix.needsUpdate=true
  if(smoke.instanceColor)smoke.instanceColor.needsUpdate=true
 }
}
