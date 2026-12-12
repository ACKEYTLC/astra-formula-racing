import * as T from 'three'
import {V,mat,box,rod,batch,mesh,plane,canvas,label} from './model.js'
export function district(scene,rand,inst){
 let tex=new T.TextureLoader().load('assets/facade.png')
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 let skin=mat(0xf2f6ff,.38,.33,{map:tex})
 skin.userData.disposeMap=true
 skin.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    vMapUv *= vec2(length(instanceMatrix[0].xyz)/29.,length(instanceMatrix[1].xyz)/53.);
    vMapUv += fract(instanceMatrix[3].xz*.023);
  `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 tint=vec3(.83,.92,1.);
   diffuseColor.rgb *= tint*(.69+.52*smoothstep(.15,.87,fract(vMapUv.y*.37)));
  `)
 }
 const blocks=[],trim=[],bands=[],dark=[],aerials=[],pads=[],slabs=[],round=[],rails=[]
 // Construct a waterfront with staggered podiums, several distinct roof lines, and a setback skyline.
 for(let sign of [-1,1])for(let row=0;row<4;row++)for(let i=0;i<21;i++){
  let w=18+rand()*22,d=21+rand()*17,x=(i-3.5)*46+rand()*7,z=sign*((sign<0?450:491)+row*58+rand()*13)
  let h=23+row*14+rand()**1.64*(row===0?35:119),y=h/2-16,top=h-16,style=Math.floor(rand()*6)
  if(i===6&&row===2){style=2;h=210;y=h/2-16;top=h-16}
  let col=[0xc2d2df,0xf8f1e8,0xa1c2d8,0x9eacb1,0x8292a1,0x9caab6][style]
  if(style===5){
   round.push([x,y,z,w*.5,h,d*.5,0,col])
   pads.push([x,top+.3,z,w*.514,.87,d*.515])
  }else{
   blocks.push([x,y,z,w,h,d,0,col])
   trim.push([x,top-.32,z,w+.84,1.05,d+.94])
   if(style===1||style===4){
    for(let k=0;k<h-10;k+=style===1?6.7:14.5)bands.push([x,top-k-1,z,w+.76,.626,d+.76])
   }else{
    for(let k=-2;k<=2;k++)for(let s of [-1,1]){
     trim.push([x+w*.248*k,y,z+s*d*.5,.44,h,.87])
     if(style===2)trim.push([x+s*w*.5,y,z+d*.247*k,.93,h,.69])
    }
   }
   if(style===2){
    blocks.push([x,top+6,z,w*.76,12,d*.72,0,col])
    trim.push([x,top+12,z,w*.79,.83,d*.76]);top+=12
   }
  }
  dark.push([x-w*.09,top+1.55,z,w*.43,3.2,d*.53])
  for(let n=0;n<3;n++)trim.push([x+w*(n*.14-.16),top+3.51,z+1.2,2.2,1.58,2.5])
  if(rand()<.42){
   let l=4+rand()*17
   aerials.push([x,top+l/2,z,.21,l,.21])
   aerials.push([x+.91,top+4,z-.33,.116,8,.116])
  }
  if(row===0){
   slabs.push([x,-7,z-sign*23,45,12,12])
   rails.push([x,-1,z-sign*28,.73,3,.73])
   rails.push([x,.47,z-sign*28,46,.18,.28])
  }
 }
 let cube=new T.BoxGeometry()
 inst(cube,skin,blocks);inst(new T.CylinderGeometry(1,1,1,24),skin,round)
 inst(cube,mat(0xc4bfb4,.19,.48),trim);inst(cube,mat(0x56616b,.38,.28),bands)
 inst(cube,mat(0x363d45),dark);inst(cube,mat(0x282d34),aerials)
 inst(cube,mat(0x606675),slabs);inst(cube,mat(0xadbbcd),rails)
 inst(new T.CylinderGeometry(1,1,1,24),mat(0xe0e4ec),pads)
 // Cable-stayed causeway across the bay.
 let g=new T.Group();scene.add(g)
 const ink=mat(0x343841,.19,.48),white=mat(0xdbdbd2,.17,.44),warm=mat(0xd04d19,.36,.36)
 g.position.set(-129,-3,-124);g.rotation.y=.26
 box(g,ink,0,5,0,22,3,776);box(g,white,0,6.68,0,22.22,.46,776)
 for(let s of [-1,1]){
  for(let z of [-167,167]){
   rod(g,white,[s*11,-17,z],[s*5,81,z],2.34)
   rod(g,warm,[s*5,81,z],[s*4.6,88,z],2.29)
   for(let k=1;k<16;k++)for(let q of [-1,1])
    rod(g,white,[s*(5+k*.15),80-k*2,z],[s*10,6,z+q*(k*9+12)],.145,5)
  }
  for(let z=-377;z<379;z+=30){
   box(g,ink,s*10,10,z,.18,7.76,.18);box(g,white,s*9.15,14,z,1.94,.24,.34)
  }
 }
 batch(g)
}
export function stands(o,i,m,rand){
 let {light,steel,dark,red,crowd}=m
 // Stepped terrace surface for parallax, with cantilevered truss roof and access stairs.
 const pos=[],ix=[],uv=[]
 for(let k=0;k<10;k++){
  let x=-14.76-k*1.04,y=1.54+k*.781,base=pos.length/3
  for(let up of [0,1])for(let j of [0,1]){
    pos.push(x,y+up*1.04,(j-.5)*25.88)
    uv.push((i%2?j:1-j)+i*.231+k*.134,(k+up*.99)/10)
  }
  ix.push(base,base+2,base+1,base+2,base+3,base+1)
  box(o,dark,x-.51,y-.07,0,1.05,.142,25.94)
  for(let z of [-12.93,12.93])box(o,steel,x-.51,y+.313,z,1.058,.78,.049)
 }
 let geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(ix);geom.computeVertexNormals()
 mesh(o,geom,crowd)
 box(o,dark,-14.81,.83,0,.81,1.63,28)
 box(o,dark,-26.45,3.8,0,.7,12.5,28)
 for(let z of [-13.47,13.47]){
  for(let k=0;k<21;k++){
   box(o,k%4?steel:light,-14.87-k*.5,1.48+k*.378,z,.524,.431,1.07)
   if(k%3===0)box(o,steel,-14.82-k*.5,2.06+k*.378,z,.048,1.09,.05)
  }
  rod(o,light,[-14.6,2.59,z],[-25.6,10.94,z],.041)
 }
 for(let z of [-12.96,-6.48,0,6.48,12.96]){
  box(o,steel,-28,5,z,.35,20,.359)
  rod(o,steel,[-28,10,z],[-17,12.75,z],.112)
  rod(o,dark,[-28,12.93,z],[-13.24,11.89,z],.146)
  for(let k=0;k<8;k++){
   let x=-28+1.81*k
   rod(o,steel,[x,12.91-.13*k,z],[x+.928,14.07-.183*k,z],.067)
   rod(o,steel,[x+.928,14.07-.183*k,z],[x+1.81,12.78-.13*k,z],.067)
  }
 }
 for(let k=0;k<24;k++)box(o,dark,-13.71-k*.672,12.63+k*.069,0,.185,.113,28)
 for(let z=-13.8;z<14;z+=2.26)box(o,steel,-14.19,2.02,z,.057,1.16,.063)
 for(let h of [1.81,2.32,2.59])box(o,steel,-14.17,h,0,.074,.061,28)
 box(o,i%3?red:dark,-13.11,12.245,0,.185,.243,28)
}
