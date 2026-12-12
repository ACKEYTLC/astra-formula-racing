import {district,stands} from './city.js'
import {trackside} from './trackside.js'
import {wetTrack} from './wet.js'
import {needles,facade,wheel,ridges,rockForm} from './detail.js'
import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {V,mat,plane,canvas,box,mesh,rod,batch,label} from './model.js'
import {clamp} from './sim.mjs'
const cache={}
function texture(file){
 if(!cache[file]){
  let tex=new T.TextureLoader().load('assets/'+file+'.jpg');tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=12;cache[file]=tex
 }
 return cache[file]
}
export function environment(scene,t){
 const id=t.skyId,spec=[['#c3dbf3','#eefaff','#fff1d6',3.75,1.19],['#ffc293','#ffe4ef','#ffb471',3.48,1.01],['#b4c9da','#e3f0ff','#fff2d9',1.6,.89]][id]
 const storm=t.rain
 scene.background=new T.Color(spec[0])
 scene.fog=new T.FogExp2(storm?0x8597a7:spec[0],storm?.00215+storm*.0029:id===2?.00203:id===1?.00163:.00136)
 let hemi=new T.HemisphereLight(spec[1],0x8d8382,id===1?1.04:1.47)
 let sun=new T.DirectionalLight(spec[2],spec[3]*(1-storm*.76))
 const rim=new T.DirectionalLight(id===1?0xffd8a0:0xe1f0ff,.67+storm*.68)
 rim.position.set(-4,2.8,-3);scene.add(rim)
 scene.add(hemi,sun,sun.target)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:190})
 sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;sun.shadow.radius=2
 const dir=id===1?V(.23,.325,-.91).normalize().multiplyScalar(86):V(.81,id===0?1.2:.71,.59).normalize().multiplyScalar(86)
 function setSky(hdr){
  if(!scene.parent&&scene.userData.dead)return
  scene.background=scene.environment=hdr
  if(id===1)scene.backgroundRotation.y=scene.environmentRotation.y=2.01
  scene.environmentIntensity=[.58,.39,.48][id]
  scene.backgroundIntensity=spec[4]*(1-.64*storm)
  scene.backgroundBlurriness=storm*.38
 }
 if(cache[t.env])setSky(cache[t.env])
 else new HDRLoader().load('assets/'+t.env+'.hdr',h=>{h.mapping=T.EquirectangularReflectionMapping;cache[t.env]=h;setSky(h)})
 return pos=>{sun.position.copy(pos).add(dir);sun.target.position.copy(pos)}
}
export function world(scene,t){
 let seed=47,rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const id=t.id,asphalt=texture('asphalt_02'),green=texture(id===1?'rocky_terrain_02':'grass')
 const light=mat(0xe9e8dd),dark=mat(0x181e29),steel=mat(0x88959c,.53,.37),glass=mat(0x33485e,.7,.21),concrete=mat(0xbcbab5),red=mat(0xe3230b),blue=mat(0x058596)
 const wallNormal=texture('concrete_wall_004_nor_gl')
 wallNormal.colorSpace=T.NoColorSpace
 const aged=mat(0x909190,.06,.862,{map:texture('concrete_wall_004_diff'),normalMap:wallNormal,normalScale:new T.Vector2(.48,.48)})
 const contact=mat(0x181817,0,1,{transparent:true,opacity:.74,depthWrite:false,map:canvas(128,16,(c,w,h)=>{
  let g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#0c0b0a00');g.addColorStop(.5,'#0c0b0aff');g.addColorStop(1,'#0c0b0a00')
  c.fillStyle=g;c.fillRect(0,0,w,h)
 })});contact.map.wrapT=T.RepeatWrapping
 const normalMap=texture('asphalt_nor_gl'),roughnessMap=texture('asphalt_rough'),ao=texture('asphalt_ao')
 normalMap.colorSpace=roughnessMap.colorSpace=ao.colorSpace=T.NoColorSpace
 let road=mat(0x888990,.05,.85,{map:asphalt,normalMap,normalScale:new T.Vector2(.67,.67),roughnessMap,aoMap:ao,aoMapIntensity:.64})
 road.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float lanes = abs(vMapUv.x-1.) * 7.5;
    float groove = exp(-pow(abs(lanes-.89)*1.54,2.))*.55 + .22*exp(-lanes*.79);
    roughnessFactor = clamp(roughnessFactor*.84 + .18 - groove*.27,.33,.95);
    diffuseColor.rgb *= 1. - groove*.36;
  `)
 }
 if(t.wet)wetTrack(scene,road,t.rain)
 const land=mat([0x99ad6f,0xd79a78,0x708065][id],0,1,{map:green,side:T.DoubleSide})
 const rubber=mat(0x111012,0,.57,{opacity:.42,transparent:true,depthWrite:false,map:canvas(256,1024,(c,w,h)=>{
  for(let j=0;j<16000;j++){let x=rand()*256;c.fillStyle='rgba(48,44,49,'+(.125*rand()*Math.sin(x*Math.PI/256))+')';c.fillRect(x,rand()*h,1+rand()*6,18+rand()*144)}
 })});rubber.map.wrapT=T.RepeatWrapping;rubber.map.anisotropy=8
 const banner=label('A S T R A    / / /','#ffffff','#151b28'),ad=label('VELOCITY','#ffffff','#e83919'),track=label(t.en,'#182235','#f7f8fa',130)
 const wire=mat(0x404750,.37,.64,{map:canvas(256,256,c=>{
  c.lineWidth=2;c.strokeStyle='#aaa'
  for(let i=-256;i<512;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i+256,256);c.moveTo(i,0);c.lineTo(i-256,256);c.stroke()}
 }),side:T.DoubleSide,transparent:true,opacity:.43,depthWrite:false})
 wire.map.wrapS=wire.map.wrapT=T.RepeatWrapping
 const start=mat(0xffffff,0,.81,{map:canvas(1024,128,(c,w,h)=>{
  for(let i=0;i<32;i++)for(let j=0;j<4;j++){c.fillStyle=(i+j)%2?'#eee':'#18191b';c.fillRect(i*32,j*32,32,32)}
 })})
 let kerb=mat(0xd5d1cc,0,.74,{normalMap,normalScale:new T.Vector2(.22,.22),map:canvas(384,1536,(c,w,h)=>{
  c.fillStyle='#edede6';c.fillRect(0,0,w,h);c.fillStyle='#e12e20';c.fillRect(0,0,w,h/2)
  for(let i=0;i<22000;i++){
   c.fillStyle=i%2?'#100b0d26':'#352f2634'
   c.fillRect(rand()*w,rand()*h,rand()*3,rand()*7)
  }
  for(let i=0;i<185;i++){
   c.fillStyle='#1713180e'
   c.fillRect(rand()*w,rand()*h,rand()*4,rand()*640)
  }
  for(let i=0;i<h;i+=192){c.fillStyle='#343339ab';c.fillRect(0,i,w,4);c.fillStyle='#fff6';c.fillRect(0,i+5,w,3)}
 })})
 kerb.map.wrapT=T.RepeatWrapping;kerb.map.anisotropy=16
 function strip(m,a,b,h=0,h2=h,r=8,u=1){
  let g=new T.BufferGeometry(),pos=[],uv=[],ix=[]
  for(let i=0;i<=t.N;i++){
   let p=t.get(i)
   for(let side of [0,1]){
    let d=side?b:a;d=typeof d==='function'?d(p):d
    pos.push(p.x+Math.cos(p.yaw)*d,p.y+(side?h2:h),p.z+Math.sin(p.yaw)*d)
    uv.push(side*u,i/t.N*Math.round(t.L/r))
   }
   if(i){let j=i*2;ix.push(j-2,j-1,j,j,j-1,j+1)}
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
  mesh(scene,g,m).castShadow=false
 }
 strip(road,-7.5,7.5,0,0,7.5,2)
 strip(land,-14,-7.5,-.03,-.027,6);strip(land,7.5,14,-.027,-.03,6)
 for(let s of [-1,1]){
  let edge=(m,d,w,h,h2=h,r=8,u=1)=>strip(m,s*d-w/2,s*d+w/2,h,h2,r,u)
  edge(light,7.08,.167,.012)
  edge(kerb,7.822,1.224,s<0?.077:.014,s<0?.014:.077,4)
  edge(id===1?red:blue,8.89,.915,.007)
  edge(light,9.42,.11,.011)
  edge(concrete,13.32,.59,.981)
  edge(aged,13.01,0,s<0?1:0,s<0?0:1,3.92,.26)
  edge(contact,12.97,1.69,-.006)
  edge(dark,12.939,0,s<0?.157:0,s<0?0:.157)
  for(let h of [1.62,2.28,3.08])edge(steel,13.279,.022,h)
  edge(steel,13.04,.12,1.01)
  edge(wire,13.3,0,1,3.69,2.68)
  edge(steel,13.3,.082,3.7)
  strip(rubber,p=>p.ideal+s*.84-.41,p=>p.ideal+s*.84+.41,.008,.008,6)
  if(s===1)strip(land,13.5,39,-.1,-7,12,2)
  else strip(land,-39,-13.5,-7,-.1,12,2)
 }
 let base=mesh(scene,new T.PlaneGeometry(7000,7000),id===0?mat(0x227e9e,.36,.24):land,0,-t.h*1.6-8,0);base.rotation.x=-Math.PI/2;base.castShadow=false
 const group=(s,d=0,tilt=true)=>{
  let p=t.at(s,d),o=new T.Group();o.position.set(p.x,p.y,p.z);o.rotation.set(tilt?p.slope:0,-p.yaw,0,'YXZ');scene.add(o);return o
 }
 let grid=group(0)
 plane(grid,start,0,.021,-2.3,14,1.74,0,-Math.PI/2)
 for(let i=-5;i<15;i++){
  let x=i%2?2.6:-2.6
  box(grid,light,x,.016,7*i-3,3,.01,.125)
  for(let j of [-1,1])box(grid,light,x+j*1.45,.016,7*i-2.3,.1,.01,1.44)
 }
 batch(grid)
 // Repeated safety fence posts, sponsor walls, overhead timing gantries.
 const inst=(geo,m,items,shadow=false,grouped=false)=>{
  if(!items.length)return
  if(!grouped&&items.length>260&&(geo.attributes.position.count>42||m.alphaTest>.01)){
   const regions=new Map()
   for(let entry of items){
    let k=Math.floor(entry[0]/155)+'_'+Math.floor(entry[2]/155)
    if(!regions.has(k))regions.set(k,[])
    regions.get(k).push(entry)
   }
   for(let chunk of regions.values())inst(geo,m,chunk,shadow,true)
   return
  }
  let a=new T.InstancedMesh(geo,m,items.length);let obj=new T.Object3D()
  items.forEach(([x,y,z,w,h,d,rot=0,col],i)=>{
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.y=rot;obj.updateMatrix();a.setMatrixAt(i,obj.matrix)
   if(col)a.setColorAt(i,new T.Color(col))
  });a.castShadow=shadow;a.receiveShadow=true;scene.add(a)
 }
 let posts=[],ads=[[],[],[]],trees=[],trunks=[],buildings=[],rocks=[],windows=[]
 for(let i=0;i<t.L;i+=6)for(let s of [-1,1]){
  let p=t.at(i,s*13.32)
  posts.push([p.x,p.y+2.27,p.z,.096,2.97,.096,-p.yaw])
  if(i%12===0&&i%132<84){
   let a=t.at(i,12.768*s)
   ads[Math.floor(i/132)%3].push([a.x,a.y+.548,a.z,5.92,.847,1,-a.yaw-s*Math.PI/2])
  }
  if(i>165&&i<t.L-166&&rand()<(id===2?.98:.48)){
   for(let k=0;k<(id===2?4:2);k++){
    let d=19+rand()*17,q=t.at(i,s*d),h=5+rand()*(id===1?24:14)
    let y=q.y-(d-13)*.27
    if(id===1){
     if(s>0&&i<395)continue
     rocks.push([q.x,y-3,q.z,Math.min(h*.66,(d-14)*.74),h*1.16,Math.min(h*.7,(d-14)*.74),rand()*6,rand()<.53?0xffc5a3:0xe59975]);continue
    }
    if(!id&&s<0&&i>190&&i<520)continue
    let color=rand()<.5?0xbce8ad:0xe5ffe1
    for(let r=0;r<2;r++)trees.push([q.x,y+h*.44,q.z,h*.62,h,1,r*Math.PI/2+i,color])
   }
  }
 }
 inst(new T.BoxGeometry(),steel,posts,true)
 ads.forEach((a,i)=>inst(new T.PlaneGeometry(),[banner,ad,track][i],a))
 if(trees.length)for(let k=0;k<2;k++){
  const map=new T.TextureLoader().load('assets/ridge_pine_'+k+'.png')
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const foliage=new T.MeshBasicMaterial({map,alphaTest:.32,side:T.DoubleSide,color:new T.Color(1.35,1.72,1.29)})
  foliage.userData.disposeMap=true
  inst(new T.PlaneGeometry(),foliage,trees.filter((a,i)=>i%2===k),true)
 }
 const rock=texture('rock_face_03')
 inst(rockForm(rand),mat(0xffffff,0,.94,{map:rock,bumpMap:rock,bumpScale:.23}),rocks,true)
 for(let i=0;i<130;i++){
  let a=i*.04834,r=794+rand()*365,h=73+rand()*(id===2?342:171)
  buildings.push([Math.sin(a)*r+(id===1?-300:287),-37,Math.cos(a)*r,155+rand()*246,h,150+rand()*226,a])
 }
 ridges(scene,id,rock,rand)
 if(id===0){
  let shore=[]
  for(let a=0;a<260;a++){
   let p=t.at(rand()*t.L,-48-rand()*22)
   shore.push([p.x,-16,p.z,9+rand()*13,5+rand()*11,11+rand()*9,a])
  }
  inst(rockForm(rand),mat(0xd7c7a5,0,.85,{map:texture('coast_sand_rocks_02')}),shore)
  wheel(scene);district(scene,rand,inst)
 }
 for(let i=0;i<t.L-230;i+=Math.floor(t.L/5)){
  let o=group(i+64)
  for(let s of [-1,1]){
   box(o,steel,s*11.4,3.59,0,.43,7.25,.51)
   box(o,red,s*11.4,1.56,0,.51,3.12,.586)
   rod(o,steel,[s*11.4,4,0],[s*9,6,0],.106)
  }
  box(o,dark,0,6.94,0,23.4,2,.72)
  for(let x of [-7.74,0,7.74])plane(o,x===0&&!i?track:i%2?ad:banner,x,6.94,.37,7.73,1.96)
  if(i===0)for(let j=-2;j<=2;j++){
   box(o,dark,j*.56,5.41,0,.516,1.28,.27)
   for(let y of [5.12,5.68])rod(o,mat(0x7c1f1f),[j*.56,y,0],[j*.56,y,.171],.194)
  }
  batch(o)
 }
 const markers=[150,100,50].map(d=>label(''+d,'#12141e','#fafafa',205))
 let last=-100
 for(let i=0;i<t.N;i++){
  let p=t.get(i)
  if(Math.abs(p.k)<.011||i*t.ds-last<172)continue
  last=i*t.ds;let s=-Math.sign(p.k)
  for(let j=0;j<3;j++){
   let o=group(last-150+j*50,s*10.78)
   box(o,steel,0,.93,0,.092,1.86,.092)
   plane(o,markers[j],0,1.77,0,2.29,1.29)
  }
 }
 // Main straight pit campus, glazed hospitality suites and stepped spectator seating.
 const garageTexture=new T.TextureLoader().load('assets/garage.png')
 garageTexture.anisotropy=16;garageTexture.colorSpace=T.SRGBColorSpace
 const garage=new T.MeshBasicMaterial({map:garageTexture});garage.userData.disposeMap=true
 const shutter=mat(0x95999c,.33,.639,{map:texture('metal_plate_diff')})
 const fans=new T.TextureLoader().load('assets/crowd.png')
 fans.colorSpace=T.SRGBColorSpace;fans.anisotropy=12;fans.wrapS=T.RepeatWrapping
 const crowd=mat(0xcaC9c6,0,.96,{map:fans,side:T.DoubleSide})
 crowd.userData.disposeMap=true
 const bayLed=new T.MeshBasicMaterial({color:new T.Color(3.4,3.62,3.87)})
 for(let i=-4;i<=4;i++){
  let o=group(i*28)
  box(o,aged,22,2.6,0,14,8,27.96)
  box(o,glass,21.62,8.19,0,14,3.47,27.97)
  for(let y of [6.5,9.94])box(o,light,21.1,y,0,16,.33,28)
  for(let j=-3;j<=3;j++){
   box(o,steel,14.48,8,j*4,.27,3.66,.136)
   if((j+4+i*7)%3){
    let bay=plane(o,garage,14.81,2.105,j*4,3.83,4.58,-Math.PI/2)
    if((j+i)%2)bay.scale.x=-1
   }else{
   box(o,shutter,14.965,2.2,j*4,.21,4.44,3.69)
   for(let y of [1.44,2.06,2.68,3.3,3.92])box(o,steel,14.838,y,j*4,.043,.047,3.65)
   box(o,glass,14.844,2.337,j*4,.048,.501,3.43)
   }
   box(o,i%3?red:blue,14.8,4.78,j*4,.19,.243,3.97)
   box(o,bayLed,14.68,4.29,j*4,.13,.058,2.51)
   box(o,steel,14.685,3,j*4-1.943,.2,3.7,.15)
   plane(o,label(String(32+7*i-j).padStart(2,"0")+"  PIT","#f9fafc","#0d2132",155),14.52,4.89,j*4,1.92,.57,-Math.PI/2)
  }
  plane(o,i%2?ad:banner,14.7,5.65,0,12,1.17,-Math.PI/2)
  box(o,light,-22,13.66,0,18,.279,28).rotation.z=-.102
  box(o,dark,-13.13,12.721,0,.19,.671,28)
  stands(o,i,{light,steel,dark,red,crowd},rand)
  batch(o)
 }
 // Sponsor flags
 for(let i=-108;i<122;i+=18){
  let o=group(i,13.58);box(o,steel,0,4,0,.052,8,.052)
  plane(o,i%36?ad:banner,0,6.54,1.17,2.312,1.44,-Math.PI/2)
 }
 trackside(scene,t,rand,texture,inst,group)
 const trace=canvas(96,256,(c,w,h)=>{
  c.fillStyle='#fff';c.beginPath();c.moveTo(w*.5,0);c.lineTo(w,39);c.lineTo(w,h);c.lineTo(w*.5,h-38);c.lineTo(0,h);c.lineTo(0,39);c.fill()
  c.clearRect(6,46,w-12,h-92);c.globalAlpha=.49;c.fillRect(6,46,w-12,h-92)
 })
 const line=new T.InstancedMesh(new T.PlaneGeometry(.43,2.85),new T.MeshBasicMaterial({map:trace,transparent:true,opacity:.56,depthWrite:false}),59)
 scene.add(line);line.frustumCulled=false
 const ob=new T.Object3D(),cols=[0x4ef6b7,0xffcc28,0xff3616].map(n=>new T.Color(n))
 return (c,show)=>{
  line.visible=show;if(!show)return
  for(let i=0;i<line.count;i++){
   let dist=Math.floor(c.s/4)*4+4*i,p=t.at(dist),q=t.at(dist,p.ideal),diff=c.v-p.limit
   ob.scale.setScalar(clamp((dist-c.s-3)*.16));ob.position.set(q.x,q.y+.042,q.z);ob.rotation.set(q.slope-Math.PI/2,-q.yaw,0,'YXZ');ob.updateMatrix();line.setMatrixAt(i,ob.matrix)
   line.setColorAt(i,cols[diff>1?2:diff>-6?1:0])
  }
  line.instanceMatrix.needsUpdate=line.instanceColor.needsUpdate=true
 }
}
