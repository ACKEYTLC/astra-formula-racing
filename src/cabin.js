import * as T from 'three'
import {V,canvas,mesh,box,mat,plane,rod,batch} from './model.js'
const loader=new T.TextureLoader()
function detail(file,u,v){
 let tex=loader.load('assets/'+file+'.jpg')
 tex.anisotropy=12;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(u,v);return tex
}
export function weave(u,v){
 const tex=canvas(512,512,(c,w,h)=>{
  // 2x2 twill, alternating tow, binder and highlights.
  for(let j=0;j<32;j++)for(let i=0;i<32;i++){
   c.save();c.translate(8+i*16,8+j*16)
   let dark=((i-j+32)%4)<2
   if(dark)c.rotate(Math.PI/2)
   let g=c.createLinearGradient(-8,0,8,0)
   for(let [k,v] of [[0,18],[.24,48],[.76,58],[1,26]]){
    let a=dark?v*.61:v
    g.addColorStop(k,'rgb('+a+','+(a+2)+','+(a+6)+')')
   }
   c.fillStyle=g;c.fillRect(-8,-8,16,16)
   for(let r=-7;r<8;r+=2){
    c.fillStyle=r%3?'#05060634':'#eeeeee1e';c.fillRect(r,-8,.84,16)
   }
   c.restore()
  }
 })
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(u,v);tex.center.set(.5,.5);tex.rotation=.51
 return new T.MeshPhysicalMaterial({map:tex,metalness:.2,roughness:.42,clearcoat:.35,clearcoatRoughness:.31,bumpMap:tex,bumpScale:.00033})
}
function letters(text,fg='#f5f8fc'){
 let map=canvas(256,92,(c,w,h)=>{
  c.fillStyle=fg;c.font='900 66px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,w/2,h*.54,238)
 })
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,alphaTest:.1})
}
function cord(o,m,points,r){
 let path=new T.CatmullRomCurve3(points.map(p=>V(...p)))
 return mesh(o,new T.TubeGeometry(path,22,r,7),m)
}
export function cabin(wheel,dash){
 const twill=weave(3.8,2.1),grip=mat(0x28292a,.04,.77,{normalMap:detail('leather_red_02_nor_gl',1.7,2.4)})
 const textile=detail('fabric_pattern_07_nor_gl',1.8,1.2)
 const suit=new T.MeshPhysicalMaterial({color:0x43464b,roughness:.8,sheen:.84,sheenColor:0x96989d,sheenRoughness:.81,normalMap:textile,normalScale:new T.Vector2(.77,.77)})
 const pearl=suit.clone();pearl.color.set(0xd5d9ce)
 const fire=suit.clone();fire.color.set(0xe73612)
 const steel=mat(0x96a5b2,.83,.33),alloy=mat(0x3e454c,.71,.328),seal=mat(0x0b0c0f,.02,.64),rim=mat(0x202127,.25,.52)
 const led=new T.MeshBasicMaterial({color:0xff5115}),white=new T.MeshBasicMaterial({color:0xd1dae7})
 const b=(...args)=>box(wheel,...args),bolt=(m,x,y,z,r,d,n=22)=>rod(wheel,m,[x,y,z],[x,y,z+d],r,n)
 // Sculpted instrument plate, matte bezel and optically bonded display.
 b(twill,0,0,-.008,.301,.171,.036,.014)
 b(twill,0,-.056,-.004,.214,.116,.046,.016)
 b(seal,0,.01,.009,.186,.117,.015,.006)
 b(alloy,0,.01,.016,.179,.107,.006,.003)
 b(seal,0,.01,.019,.175,.104,.004,.002)
 plane(wheel,new T.MeshBasicMaterial({map:dash}),0,.01,.0216,.164,.092)
 let glass=new T.MeshPhysicalMaterial({color:0x39414b,roughness:.13,metalness:.63,transparent:true,opacity:.12,depthWrite:false})
 plane(wheel,glass,0,.01,.022,.168,.095)
 const classMat=[mat(0xb9280c,.19,.37),mat(0x008bd8,.25,.39),mat(0xffbd16,.17,.34),mat(0x22ca82,.18,.39),mat(0x484794,.17,.44)]
 const labelMat=letters('A S T R A'),thread=mat(0xded7c9,0,.89)
 let lamps=[]
 b(seal,0,.074,.014,.164,.016,.012,.0045)
 for(let i=0;i<17;i++){
  let x=(i-8)*.009
  bolt(alloy,x,.074,.019,.00385,.0017)
  let lens=new T.MeshBasicMaterial({color:0x3f4145})
  mesh(wheel,new T.SphereGeometry(.00324,12,8),lens,x,.074,.021).scale.z=.65;lamps.push(lens)
 }
 for(let s of [-1,1]){
  b(grip,.157*s,.002,-.007,.049,.178,.065,.023)
  b(twill,.136*s,.006,-.039,.035,.128,.022,.008)
  for(let [x,y] of [[.09,.075],[.137,.069],[.09,-.043],[.093,-.098],[.078,-.098],[.056,-.045]]){
   bolt(seal,x*s,y,.017,.0045,.002);bolt(steel,x*s,y,.019,.0033,.0012,14);bolt(seal,x*s,y,.0202,.0018,.0006,6)
  }
  let labels=s>0?['DRS','PIT','RAD','N']:['OT','BB+','BB−','OK']
  for(let i=0;i<4;i++){
   let x=s*(i===0?.114:i===3?.104:.108),y=.063-.037*i
   bolt(alloy,x,y,.011,.013,.005)
   bolt(seal,x,y,.016,.0117,.005)
   bolt(classMat[(i+(s<0?2:0))%5],x,y,.021,.0096,.002)
   bolt(rim,x,y,.023,.00745,.0024)
   plane(wheel,letters(labels[i]),x,y,.0259,.014,.007)
   for(let k=0;k<6;k++){
    let a=k/5*Math.PI
    b(k===1?led:white,x+.0144*Math.cos(a),y+.0144*Math.sin(a),.0118,.00092,.0024,.001).rotation.z=a-Math.PI*.5
   }
  }
  // Folded glove, padded metacarpals, curved thumb, double stitching and cuff.
  let gl=new T.Group();wheel.add(gl);gl.position.set(.168*s,-.006,.01);gl.scale.x=s
  glove(gl,suit,fire,pearl,grip,thread);batch(gl)
 }
 for(let i=-1;i<=1;i++){
  let x=i*.065,y=-.077
  bolt(seal,x,y,.018,.026,.002)
  for(let k=0;k<24;k++){
   let a=k/12*Math.PI
   b(k%4?white:led,x+.0237*Math.cos(a),y+.0237*Math.sin(a),.021,.00088,k%4?.0025:.004,.001).rotation.z=a-Math.PI/2
   b(alloy,x+.016*Math.cos(a),y+.016*Math.sin(a),.027,.002,.004,.011).rotation.z=a
  }
  bolt(alloy,x,y,.02,.018,.006,32);bolt(seal,x,y,.026,.0158,.008,32)
  bolt(classMat[i+1],x,y,.034,.0136,.002,32)
  b(seal,x,y,.039,.007,.026,.006,.002).rotation.z=.65*i
  b(white,x-Math.sin(.65*i)*.01,y+Math.cos(.65*i)*.01,.042,.002,.006,.001).rotation.z=.65*i
  plane(wheel,letters(['DIFF','STRAT','MODE'][i+1]),x,y-.028,.023,.025,.007)
 }
 batch(wheel)
 return lamps
}

// Continuous glove shell. Each transverse ring describes the palm width,
// thickness and wrist sweep. The caller mirrors it for the opposite hand.
function glove(gl,suit,fire,pearl,grip,thread){
 const rows=[
  [.058,.009,-.006,.011,.011],[.055,.012,-.003,.021,.018],[.047,.014,.004,.033,.026],
  [.035,.015,.01,.041,.035],[.017,.015,.019,.043,.041],[.003,.015,.025,.044,.042],
  [-.018,.016,.031,.042,.041],[-.035,.019,.042,.039,.035],[-.044,.019,.05,.038,.033],
  [-.049,.019,.055,.042,.035],[-.054,.02,.059,.042,.035],[-.062,.021,.064,.042,.036],
  [-.069,.023,.07,.043,.036],[-.08,.025,.078,.044,.037],[-.093,.027,.088,.046,.038],
  [-.113,.03,.103,.047,.041],[-.148,.035,.123,.047,.042]
 ]
 const N=54,M=144
 let pos=[],uv=[],ix=[]
 const surface=(t,a,offset=0)=>{
  let n=t*(rows.length-1),j=Math.min(rows.length-2,Math.floor(n)),f=n-j
  let [y,x,z,w,d]=rows[j].map((v,i)=>{
   let prev=rows[Math.max(0,j-1)][i],next=rows[j+1][i],last=rows[Math.min(rows.length-1,j+2)][i]
   return v+.5*f*(next-prev+f*(2*prev-5*v+4*next-last+f*(3*(v-next)+last-prev)))
  })
  let wrinkle=.0016*Math.sin(y*486+a*2+Math.cos(a*5))*Math.exp(-Math.pow((y+.039)/.019,2))
  wrinkle+=.0011*Math.sin(y*223+a*1.8)*Math.exp(-Math.pow((y-.018)/.025,2))
  let radius=offset+wrinkle,flat=q=>Math.sign(q)*Math.pow(Math.abs(q),.87)
  return [x+flat(Math.sin(a))*(w+radius),y,z+flat(Math.cos(a))*(d+radius)]
 }
 for(let k=0;k<=M;k++)for(let i=0;i<=N;i++){
  let t=k/M,a=(i/N-.5)*Math.PI*2
  pos.push(...surface(t,a));uv.push(gl.scale.x<0?1-i/N:i/N,1-t)
  let n=k*(N+1)+i
  if(i&&k)ix.push(n-N-2,n-1,n-N-1,n-1,n,n-N-1)
 }
 let geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(ix);geom.computeVertexNormals()
 const patch=canvas(1024,1024,(c,w,h)=>{
  c.fillStyle='#303237';c.fillRect(0,0,w,h)
  c.fillStyle='#12161d';c.fillRect(0,0,349,h);c.fillRect(712,0,312,h)
  c.fillStyle='#eb4722';c.fillRect(0,574,w,201)
  c.fillStyle='#16171a';c.fillRect(0,597,w,160)
  c.fillStyle='#deddd4';c.fillRect(0,782,w,11);c.fillRect(0,557,w,9)
  c.fillStyle='#f6f2dc';c.font='italic 900 77px Arial';c.textAlign='center';c.fillText('ASTRA',505,694,222)
  c.font='bold 23px Arial';c.fillText('M O T O R S P O R T',504,732)
  c.fillStyle='#d1cdc2'
  for(let j=0;j<3;j++){
   c.beginPath();c.moveTo(432+39*j,343);c.lineTo(466+39*j,220);c.lineTo(492+39*j,220);c.lineTo(460+39*j,343);c.fill()
  }
  c.lineWidth=12;c.strokeStyle='#ef3c14';c.beginPath();c.moveTo(371,0);c.bezierCurveTo(451,325,299,310,414,534);c.stroke()
  c.strokeStyle='#898683';c.lineWidth=3;c.setLineDash([11,6])
  for(let x of [354,365,633,642,708]){
   c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+31,137,x-32,453,x,550);c.stroke()
  }
  for(let y of [584,603,748,762]){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
  for(let k=0;k<4;k++){
   c.fillStyle='#0d1014';c.beginPath();c.roundRect(575,205+45*k,56,24,10);c.fill()
  }
 })
 let skin=suit.clone();skin.map=patch;skin.color.set(0xffffff);skin.sheen=.4;skin.normalScale.set(1.03,1.03)
 mesh(gl,geom,skin)
 for(let a of [-.98,.96]){
  let pts=Array.from({length:24},(_,i)=>surface(.09+i*.019,a,.00082))
  cord(gl,grip,pts,.0015)
 }
 for(let i=0;i<4;i++){
  let y=.039-i*.024
  let m=mesh(gl,new T.SphereGeometry(1,20,16),grip,.014,y,-.017)
  m.scale.set(.035,.0136,.023);m.rotation.z=-.09
 }
 let thumb=mesh(gl,new T.CapsuleGeometry(.0157,.036,12,24),grip,-.024,.006,.036)
 thumb.rotation.set(-.31,-.22,.59)
 cord(gl,fire,[[-.043,.029,.039],[-.034,.02,.049],[-.026,.004,.052],[-.016,-.014,.057]],.0011)
 cord(gl,thread,[[-.041,.027,.041],[-.032,.019,.05],[-.024,.004,.053],[-.014,-.012,.059]],.00048)
}
export function frameDetails(o,arc){
 const cf=weave(6.8,1.62),edge=mat(0x1b1b20,.27,.55),steel=mat(0x9aabba,.84,.25)
 const patch=canvas(2048,160,(c,w,h)=>{
  c.fillStyle='#efefe9';c.font='italic 900 110px Arial';c.textAlign='center';c.fillText('A S T R A',1024,126)
  c.font='bold 73px Arial';c.fillText('AR – 27',324,115);c.fillText('RACING',1712,115)
  c.fillStyle='#ef4d20'
  for(let x of [536,1414])for(let n=0;n<3;n++){
   c.beginPath();c.moveTo(x+n*28,125);c.lineTo(x+33+n*28,35);c.lineTo(x+53+n*28,35);c.lineTo(x+20+n*28,125);c.fill()
  }
 })
 const geo=new T.BufferGeometry(),positions=[],ix=[],uv=[]
 for(let i=0;i<=84;i++){
  let t=.5+(i/84-.5)*.293,p=arc.getPointAt(t),n=arc.getTangentAt(t)
  let inward=V(-n.z,0,n.x).normalize()
  for(let j=0;j<2;j++){
   let v=p.clone().addScaledVector(inward,.0269);v.y+=j?.009:-.011
   positions.push(...v.toArray());uv.push(i/84,j)
  }
  if(i){let k=i*2;ix.push(k-2,k,k-1,k-1,k,k+1)}
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals()
 mesh(o,geo,new T.MeshBasicMaterial({map:patch,alphaTest:.41,side:T.DoubleSide})).castShadow=false
 box(o,cf,0,.451,-.061,.58,.025,.417,.012)
 for(let s of [-1,1]){
  const pts=[[.29,.52,.195],[.316,.61,-.112],[.292,.639,-.325],[.231,.653,-.462],[.158,.651,-.504]]
  cord(o,cf,pts.map(([x,y,z])=>[x*s,y,z]),.021)
  cord(o,edge,pts.map(([x,y,z])=>[(x-.025)*s,y-.009,z]),.009)
  for(let i=0;i<5;i++){
   let x=s*(.265-i*.02),z=-.391-i*.021
   rod(o,steel,[x,.65,z],[x,.664,z],.004,8)
  }
  box(o,edge,.618*s,.734,-.447,.17,.064,.003,.001)
  for(let j of [-1,1]){
   rod(o,steel,[s*.71,.731+j*.018,-.452],[s*.71,.731+j*.018,-.441],.0031,8)
   box(o,cf,s*.598,.733+.028*j,-.452,.192,.005,.014)
  }
  rod(o,cf,[s*.126,.484,-.821],[s*.785,.402,-1.736],.013)
  rod(o,steel,[s*.234,.472,-.963],[s*.31,.458,-1.075],.014)
 }
}
