import * as T from 'three'
import {box,rod,plane,batch,label,canvas,mat} from './model.js'
export function trackside(scene,t,rand,texture,inst,group){
 const body=mat(0x7d858b,.39,.54,{map:texture('metal_plate_diff')}),shiny=mat(0x9eacb8,.58,.35)
 const light=mat(0xf0e8dc),dark=mat(0x28303a),red=mat(0xbc2010)
 const lightpanels=new T.MeshBasicMaterial({color:new T.Color(2.7,2.4,2.2)})
 let poles=[],reflect=[],arms=[],leaves=[],gravel=[],bolts=[],marbles=[],lamps=[],rungs=[]
 for(let i=0;i<t.L;i+=6){
  let s=i%144?-1:1
  for(let side of [-1,1]){
   let p=t.at(i,12.932*side)
   poles.push([p.x,p.y+.48,p.z,.075,.985,.031,-p.yaw])
   for(let j of [.18,.79]){
    let b=t.at(i,12.87*side)
    bolts.push([b.x,b.y+j,b.z,.096,.068,.081,-p.yaw])
   }
   if(i%24===0){
    let b=t.at(i,12.91*side)
    reflect.push([b.x,b.y+1.09,b.z,.198,.11,.074,-p.yaw])
   }
   let a=t.at(i,13.253*side)
   arms.push([a.x,a.y+3.76,a.z,.201,.171,.211,-p.yaw])
   if(i%72===0&&i>154&&i<t.L-150&&s===side){
    let p=t.at(i,15.3*side)
    lamps.push([p.x,p.y+5.55,p.z,.16,14.1,.16,-p.yaw])
    rungs.push([p.x,p.y+12.08,p.z,1.04,1.08,2.82,-p.yaw])
    for(let row of [11.89,12.33])for(let dz of [-.94,0,.94]){
     let a=t.at(i+dz,14.747*side)
     leaves.push([a.x,p.y+row,a.z,.14,.336,.77,-p.yaw])
    }
   }
   for(let j=0;j<6;j++){
    let b=t.at(i+rand()*6,(9.58+3.17*rand())*side),w=.05+rand()*.18
    gravel.push([b.x,b.y-.024,b.z,w,.036+rand()*.047,w*.57,rand()*6,rand()<.5?0x89816e:0x47473b])
   }
   let k=Math.abs(p.k)
   if(k>.005)for(let j=0;j<11;j++){
    let b=t.at(i+rand()*6,(6.97-2.7*rand()**2)*side)
    marbles.push([b.x,b.y+.008,b.z,.019+rand()*.037,.012,.027+rand()*.081,-b.yaw+rand()*.74])
   }
  }
 }
 const cube=new T.BoxGeometry()
 inst(cube,body,poles);inst(cube,shiny,bolts);inst(cube,dark,arms);inst(cube,red,reflect)
 inst(cube,body,lamps,true);inst(cube,dark,rungs,true);inst(cube,lightpanels,leaves)
 inst(new T.IcosahedronGeometry(.53),mat(0x171618),marbles)
 inst(new T.IcosahedronGeometry(.64),mat(0xffffff),gravel)
 const pit=label('P I T   L A N E','#f4f6fc','#182330')
 for(let i of [-115,-55,25,93]){
  const o=group(i)
  for(let z of [-8,-4,0,4,8]){
   box(o,shiny,14.24,7.95,z,.066,2.88,.146)
   rod(o,shiny,[14.24,7.19,z],[12.64,6.81,z],.048)
  }
  for(let j=0;j<6;j++)box(o,dark,13.41,6.86+.055*j,0,1.74,.029,19.6)
  for(let j=0;j<7;j++){
   box(o,dark,13.994,10.5,j*3-9,.113,1.47,.114)
   box(o,dark,-14.09,12.4,j*3-9,.72,.261,.688)
   box(o,lightpanels,-13.8,12.31,j*3-9,.615,.116,.593)
  }
  for(let y of [10.24,10.51,10.85,11.19])box(o,shiny,13.98,y,0,.051,.056,21.27)
  plane(o,pit,12.49,6.65,0,6,.913,-Math.PI/2)
  batch(o)
 }
 // Trackside service towers with glazed timing booths, ladders and aerials.
 for(let i=180;i<t.L-155;i+=303){
  const s=i%2?-1:1,o=group(i,s*17.2,false)
  box(o,dark,0,.76,0,2.986,6.34,4.7)
  box(o,shiny,0,3.966,0,3.688,.231,5.36)
  box(o,mat(0x38566c,.62,.21),0,5.22,0,3.236,2.42,4.93)
  for(let j of [-1,1]){
   for(let k of [-2.49,-.843,.843,2.49])box(o,light,1.614*j,5.17,k,.136,2.57,.11)
   box(o,red,0,4.22,2.51*j,3.39,.311,.093)
  }
  box(o,light,0,6.52,0,4.04,.21,5.78)
  rod(o,shiny,[1,6.5,2],[1,10.6,2],.047);rod(o,red,[1,10.6,2],[1,11.35,2],.047)
  for(let j of [-1,1])box(o,shiny,1.65,2,j*.29,.071,5.9,.041)
  for(let j=0;j<13;j++)box(o,shiny,1.65,.312*j,0,.071,.038,.631)
  batch(o)
 }
}
