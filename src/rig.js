import * as T from 'three'
import {clamp} from './sim.mjs'
import {V} from './model.js'
// Semi-implicit critically damped suspension and driver head. Use internal substeps even on slow displays.
class Spring{
 constructor(k){this.k=k;this.x=this.v=0}
 tick(goal,dt){
  while(dt>0){
   const d=Math.min(1/144,dt)
   this.v+=(this.k*this.k*(goal-this.x)-1.78*this.k*this.v)*d
   this.x+=this.v*d;dt-=d
  }
  return this.x
 }
}
export function cameraRig(){
 const lean=new Spring(10.3),load=new Spring(14.5),shake=new Spring(46),angle=new Spring(11),surge=new Spring(7),shift=new Spring(32)
 let lastCut=0
 return (cam,view,look,car,c,p,t,dt,time)=>{
  const high=view===0&&!look,driver=view===2&&!look,nose=view===3&&!look
  const base=car.root.position,steer=lean.tick(clamp(c.lat/34,-1,1),dt)
  const braking=load.tick(clamp(-c.acc/27,-.7,1.16),dt)
  const v=clamp(c.v/89)
  const texture=.002*v*(Math.sin(c.s*1.31)+Math.sin(c.s*2.41)*.73)+.0046*v*Math.sin(c.s*.453)
  const kerb=c.kerb*(Math.sin(c.s*3.14)*.024+.021)
  const bump=shake.tick(texture+kerb+(c.dirty?.024*Math.sin(c.s*2.1):0)+c.impact*.091,dt)
  let jolt=shift.tick(c.cut>lastCut?1:0,dt);lastCut=c.cut
  const punch=surge.tick(c.boost?1:0,dt)
  const corner=t.at(c.s+6+.31*c.v)
  const bend=angle.tick(clamp(Math.sin(corner.yaw-p.yaw-c.heading),-.51,.51),dt)
  // Yaw bias previews the apex without stealing the player's sightline.
  const yaw=p.yaw+c.heading*(high?.848:1)
  const q=new T.Quaternion().setFromEuler(new T.Euler(p.slope,-yaw,0,'YXZ'))
  const eye=look?V(0,1.18,-2.97):nose?V(0,.573,-2.052):driver?V(-steer*.014,.837,.051-.023*braking):
    high?V(-steer*.28,1.84+v*.21+.091*braking,6.18+.52*v-.182*braking+.16*punch):V(0,1.209,.596)
  const j=(Math.sin(time*87)+Math.sin(time*153))*(.0016*v+c.impact*.016+c.kerb*.006)
  eye.y+=bump*(high?.93:.52)+j+jolt*.047
  car.o.position.y=bump*.57
  car.o.rotation.x=-braking*.026+jolt*.027
  car.o.rotation.z=steer*.022+c.kerb*Math.sign(c.d)*.009
  cameraPlace(cam,eye,q,base)
  let aim=look?V(0,.85,27):nose?V(0,.25,-19):driver?V(1.87*bend,-.69-.13*braking,-17):high?V(1.89*bend,-.67+.12*braking,-13.7):V(bend*.87,.263,-14)
  cam.lookAt(aim.applyQuaternion(q).add(base))
  cam.rotateZ(steer*(driver?.026:high?.017:.014)+c.impact*.008*Math.sin(time*53))
  cam.fov=(driver?76:high?54:nose?78:64)+(driver?5:10)*v+2.41*punch-braking*.95
 }
}
function cameraPlace(camera,eye,q,base){camera.position.copy(eye.applyQuaternion(q)).add(base)}
