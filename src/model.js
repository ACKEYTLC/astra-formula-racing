import {cabin,weave,frameDetails} from './cabin.js'
import {livery,grainTexture} from './finish.js'
import {rainGeometry,visor,cockpitDetails} from './hardware.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export const V=(...a)=>new T.Vector3(...a)
export const mat=(color,metalness=.04,roughness=.69,opt={})=>new T.MeshStandardMaterial({color,metalness,roughness,...opt})
export function canvas(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
export function label(text,fg='#fff',bg='',size=145){
 const map=canvas(1024,256,(c,w,h)=>{
  if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h)}
  c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.font='italic 900 '+size+'px Arial';c.fillText(text,w*.49,h*.54,w*.94)
 })
 return mat(0xffffff,.12,.43,{map,transparent:!bg,alphaTest:.26,side:T.DoubleSide})
}
export function mesh(o,g,m,x=0,y=0,z=0){
 let a=new T.Mesh(g,m);a.position.set(x,y,z);o.add(a);a.castShadow=!m.transparent;a.receiveShadow=true;return a
}
export function box(o,m,x,y,z,w,h,d,r=0){
 return mesh(o,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)
}
export function rod(o,m,a,b,r,n=10){
 let p=V(...a),q=V(...b),v=q.clone().sub(p),l=v.length()
 let obj=mesh(o,new T.CylinderGeometry(r,r,l,n),m,...p.lerp(q,.5).toArray())
 obj.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return obj
}
export function plane(o,m,x,y,z,w,h,ry=0,rx=0){
 let a=mesh(o,new T.PlaneGeometry(w,h),m,x,y,z);a.rotation.set(rx,ry,0,'YXZ');a.castShadow=false;return a
}
export function batch(o){
 let groups=new Map()
 for(let a of [...o.children]){
  if(!a.isMesh)continue
  a.updateMatrix()
  let g=a.geometry.index?a.geometry.toNonIndexed():a.geometry.clone()
  g.applyMatrix4(a.matrix);if(!g.attributes.uv)g.setAttribute("uv",new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
  let key=a.material
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(g)
  o.remove(a);a.geometry.dispose()
 }
 for(let [m,gs] of groups){let g=mergeGeometries(gs);mesh(o,g,m);gs.forEach(s=>s.dispose())}
 return o
}
function loft(o,m,rows,power=.64){
 if(rows.length>3){
  let old=rows;rows=[]
  for(let i=0;i<old.length-1;i++){
   const a=old[i],b=old[i+1],p=old[Math.max(i-1,0)],q=old[Math.min(i+2,old.length-1)]
   for(let t of [0,.25,.5,.75]){
    rows.push(a.map((v,j)=>{
     if(!j)return v+(b[j]-v)*t
     let m1=(b[j]-p[j])*.37,m2=(q[j]-v)*.37
     return v+(b[j]-v)*t*t*(3-2*t)+m1*t*(1-t)**2-m2*t*t*(1-t)
    }))
   }
  }
  rows.push(old.at(-1))
 }
 let ring=[],ix=[],n=40,f=x=>Math.sign(x)*Math.pow(Math.abs(x),power)
 rows.forEach(([z,w,b,t,x=0],i)=>{
  for(let j=0;j<n;j++){
   let a=j/n*2*Math.PI,k=i*n+j,l=i*n+(j+1)%n
   ring.push(x+w*f(Math.cos(a)),(b+t)/2+(t-b)*.5*f(Math.sin(a)),z)
   if(i)ix.push(k-n,l-n,k,k,l-n,l)
  }
 })
 for(let j=2,k=(rows.length-1)*n;j<n;j++)ix.push(0,j,j-1,k,k+j-1,k+j)
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(ring,3));geo.setIndex(ix);geo.computeVertexNormals();mesh(o,geo,m)
}
export const paints=['#ff430b','#00dccd','#e9edfa','#5443ff','#fb135a','#b9fc14','#101b35','#efae1d']
const grain=grainTexture(canvas)
const rubber=mat(0x272729,0,.685,{map:grain,bumpMap:grain,bumpScale:.0019}),carbon=mat(0x15161b,.24,.54),black=mat(0x06080a,.1,.67),metal=mat(0x75818d,.84,.23),white=mat(0xf4faff,.19,.3)
const soft=new T.MeshLambertMaterial({color:0x10121a})
const badge=label('///   APEX +'),power=label('V6   HYBRID','#ffffff','#12141c',124)
const brand=label('A S T R A'),aero=label('AEROSPORT'),num=label('27','#ffffff','',219),beam=label('A S T R A    / / /','#ffffff','#10141c',135)
const sponsor=label('ASTRA   //   SPORT','#f4f5f9','',164)
const blades=mat(0x0a1019,.53,.31)
const sidewall=(ink,compound)=>mat(0xffffff,0,.57,{map:canvas(512,512,(c,w,h)=>{
 c.translate(256,256)
 for(let i=0;i<2;i++){
  c.rotate(Math.PI)
  c.lineWidth=5;c.strokeStyle=ink;c.beginPath();c.arc(0,0,213,-.65,.65);c.stroke()
  c.fillStyle=ink;c.font='italic 900 31px Arial';c.textAlign='center'
  let str=i?compound:'V E C T O R'
  c.save();c.rotate(-.065*(str.length-1))
  for(let s of str){c.fillText(s,0,-195);c.rotate(.13)}c.restore()
 }
}),transparent:true,alphaTest:.25})
const tyreMark=sidewall('#ffc23a','S P E E D'),interMark=sidewall('#39ff9e','I N T E R'),wetMark=sidewall('#169dff','F U L L  W E T')
const tread=canvas(2048,512,(c,w,h)=>{
 c.fillStyle='#aeafb3';c.fillRect(0,0,w,h)
 for(let i=0;i<44000;i++){
  c.fillStyle=i%2?'#22232a28':'#ffffff31'
  c.fillRect(Math.random()*w,Math.random()*h,Math.random()*8,1)
 }
 for(let side of [-1,1]){
  for(let d of [32,89]){
   c.fillStyle='#282830';c.fillRect(0,256+side*d-5,w,10)
   c.fillStyle='#f5f6fa';c.fillRect(0,256+side*d-6,w,1.6)
  }
  for(let i=-1;i<=32;i++){
   const x=i*64+(side===1?32:0)
   for(let [ink,lw] of [['#dbdce1',10],['#1c2026',7]]){
    c.strokeStyle=ink;c.lineWidth=lw;c.beginPath();c.moveTo(x,256+side*9)
    c.bezierCurveTo(x+12,256+side*48,x+52,256+side*93,x+54,256+side*135);c.stroke()
   }
  }
 }
})
tread.wrapS=T.RepeatWrapping;tread.anisotropy=16
const wetRubber=mat(0x33373e,.06,.385,{map:tread,bumpMap:tread,bumpScale:.004})
const alloy=mat(0x363c47,.86,.26),gold=mat(0xe1a952,.79,.185)
function camberedWing(o,m,i){
 const geometry=new T.BufferGeometry(),verts=[],idx=[],uv=[]
 const cols=16
 for(let step=0;step<=64;step++){
  const x=step/32-1,k=Math.abs(x),bend=.043*Math.sin(k*3.8)-.021*k
  for(let j=0;j<cols;j++){
   const theta=j*Math.PI*2/cols,t=.5-.5*Math.cos(theta)
   const z=-2.826+i*.119+t*(.183-.012*i)+.064*k*k
   const y=.079+i*.053+bend+.04*t+.015*Math.sin(t*Math.PI)+.015*Math.sin(theta)*(1-.77*t)
   verts.push(x,y,z);uv.push(step/64,t)
   if(step){
    const a=(step-1)*cols+j,b=(step-1)*cols+(j+1)%cols
    idx.push(a,b,a+cols,b,b+cols,a+cols)
   }
  }
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(idx);geometry.computeVertexNormals()
 mesh(o,geometry,m)
}
const shadowMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(256,256,c=>{
 const g=c.createRadialGradient(128,128,26,128,128,126);g.addColorStop(0,'rgba(0,0,0,.97)');g.addColorStop(.55,'rgba(0,0,0,.75)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,256,256)
})})
export function car(id=0,hero=false){
 let root=new T.Group(),o=new T.Group(),wheels=[],paint=new T.MeshPhysicalMaterial({color:paints[id],metalness:.54,roughness:.257,clearcoat:.94,clearcoatRoughness:.107}),accent=mat(id===1?0xff3650:0x93ffea,.32,.23)
 root.add(o);root.userData.vehicle=true;livery(paint,id);const mirrors=[]
 const ident=hero?num:label(String([27,8,41,62,19,3,55,95][id]),"#fff","",216)
 const B=(...a)=>box(o,...a),R=(...a)=>rod(o,...a),L=(...a)=>loft(o,...a)
 const lamp=new T.MeshBasicMaterial({color:0xef1927})
 plane(root,shadowMat,0,.014,.05,3.1,7.35,0,-Math.PI/2)
 // Carbon floor, segmented chassis and long tapered nose.
 L(soft,[[-1.55,.27,.06,.13],[-.92,.46,.06,.14],[-.74,1.01,.06,.13],[1.22,1.02,.06,.116],[1.65,.51,.06,.15],[2.28,.46,.19,.23]],.3)
 L(paint,[[-2.76,.085,.165,.227],[-2.69,.135,.14,.263],[-2.29,.151,.173,.317],[-1.58,.217,.21,.46],[-.91,.324,.118,.618],[-.47,.37,.116,.66],[-.3,.37,.116,.433],[.2,.39,.11,.433],[.74,.34,.11,.68],[1.67,.19,.12,.45],[2.03,.145,.17,.35]])
 
 L(black,[[-.51,.184,.601,.664],[-.34,.313,.39,.442],[.18,.31,.39,.446],[.38,.31,.56,.676],[.64,.212,.602,.69]])
 L(paint,[[.35,.245,.32,.67],[.55,.325,.22,.88],[.68,.297,.187,1.015],[1.07,.238,.182,.912],[1.57,.145,.194,.689],[2.02,.095,.276,.445]])
 L(paint,[[.472,.127,.858,1.047],[.581,.17,.79,1.09],[.883,.133,.82,1.021],[1.585,.041,.602,.85],[2.06,.018,.422,.76]],.74)
 B(black,0,.959,.465,.207,.135,.046,.02)
 B(carbon,0,1.112,.632,.28,.023,.054,.011)
 B(accent,0,1.131,.632,.185,.014,.042)
 // Front wing planes and rear diffuser
 for(let i=0;i<4;i++){
  if(hero)camberedWing(o,i===2?paint:carbon,i)
  else B(i===2?paint:soft,0,.105+i*.045,-2.715+i*.109,2.015,.035,.191,.012).rotation.x=.178
 }
 if(!hero)B(paint,0,.095,-2.805,2,.033,.034,.009)
 if(hero){
  R(carbon,[0,.596,-1.098],[0,.761,-1.112],.004)
  R(metal,[0,.752,-1.112],[0,.765,-1.112],.0065)
  for(let s of [-1,1]){
   const wire=pts=>mesh(o,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x,y,z])=>V(x*s,y,z))),22,.007,7),carbon)
   wire([[.242,.307,-1.036],[.355,.317,-1.34],[.608,.325,-1.68],[.72,.342,-1.736]])
   wire([[.16,.542,.636],[.464,.473,1.204],[.581,.361,1.506],[.67,.385,1.697]])
   wire([[.143,.52,-1.321],[.29,.475,-1.52],[.51,.46,-1.672],[.733,.434,-1.752]])
   for(let j=0;j<5;j++){
    let x=(.36+.13*j)*s
    R(alloy,[x,.093,-2.673],[x,.259,-2.374],.009,10)
    R(metal,[x,.247,-2.424],[x,.265,-2.426],.009,8)
   }
   B(carbon,s*.993,.095,-2.548,.119,.018,.428,.007)
   R(carbon,[s*.158,.441,1.95],[s*.175,.803,2.144],.018,12)
   B(alloy,s*.173,.718,2.122,.03,.236,.104,.014).rotation.x=.49
   for(let j=0;j<7;j++)B(carbon,s*(.99-j*.004),.164,.507+j*.06,.044,.017,.112,.008).rotation.z=-s*.345
   for(let j=0;j<13;j++)R(metal,[s*.979,.167,-.56+j*.089],[s*.989,.167,-.56+j*.089],.0045,6)
  }
 }
 for(let i=-4;i<=4;i++)B(carbon,i*.108,.151,2.039,.016,.148,.528).rotation.x=-.13
 B(carbon,0,.308,2.114,1.04,.041,.242).rotation.x=-.173
 B(black,0,.375,2.247,.105,.18,.03)
 for(let j=0;j<5;j++)for(let k=-1;k<2;k++)B(lamp,k*.029,.31+j*.032,2.268,.021,.022,.012)
 for(let s of [-1,1])for(let j=0;j<5;j++)B(lamp,s*.61,.687+.021*j,2.444,.032,.015,.011)
 R(metal,[0,.49,1.91],[0,.49,2.28],.068,24);R(black,[0,.49,2.28],[0,.49,2.29],.055,24)
 B(carbon,0,.798,2.214,1.23,.065,.396,.025).rotation.x=-.195
 B(paint,0,.934,2.358,1.219,.197,.075,.025).rotation.x=-.153
 plane(o,hero?beam:label(["","V E C T O R","A L T O","N E B U L A","P U L S E","A R C","O R B I T","F L U X"][id],"#fff",["","#002d35","#324252","#160e55","#661327","#293202","#06112b","#30151c"][id],161),0,.938,2.399,1.15,.163,0,-.153)
 B(accent,0,1.029,2.35,1.22,.012,.075)
 for(let s of [-1,1]){
  let x=s*.598
  L(paint,[[-.704,.16,.373,.568,x],[-.61,.307,.317,.619,x],[-.27,.368,.211,.659,x],[.113,.366,.145,.652,x],[.545,.307,.138,.549,x*.96],[.971,.24,.131,.382,x*.83],[1.365,.11,.124,.25,x*.72]],.48)
  B(black,s*.615,.469,-.707,.465,.16,.04,.02)
  for(let i=0;i<6;i++)B(carbon,s*.625,.405+i*.024,-.729,.417,.009,.006)
  B(carbon,s*.644,.365,-.665,.461,.033,.189,.014)
  B(carbon,s*.895,.25,-.65,.019,.237,.31,.009).rotation.y=-s*.33
  B(black,s*.813,.299,-.52,.13,.023,.474).rotation.y=s*.22
  B(accent,s*.624,.566,-.702,.441,.017,.041)
  B(carbon,s*.97,.14,.23,.041,.106,1.77,.02)
  B(accent,s*.996,.159,.23,.012,.019,1.68)
  B(carbon,s*.609,.815,2.22,.052,.429,.438,.025)
  B(paint,s*.613,.956,2.236,.064,.16,.4,.026)
  R(carbon,[s*.125,.326,1.749],[s*.152,.82,2.267],.04)
  B(paint,1.002*s,.195,-2.557,.04,.21,.494,.02)
  for(let i=0;i<3;i++)B(carbon,s*(.66+i*.122),.22,-2.52,.015,.108,.276).rotation.y=s*.16
  R(carbon,[.27*s,.739,.425],[.36*s,.846,.07],.032)
  R(carbon,[.33*s,.58,-.49],[.62*s,.726,-.499],.012)
  B(paint,s*.621,.731,-.501,.193,.076,.102,.035)
  B(carbon,s*.621,.733,-.448,.171,.062,.008,.003)
  if(hero){
   let mirror=new T.MeshBasicMaterial({color:0xcdd7dd})
   let screen=plane(o,mirror,s*.621,.733,-.443,.156,.052)
   mirrors.push(mirror)
   let uv=screen.geometry.attributes.uv
   for(let n=0;n<4;n++)uv.setX(n,(s<0?.65:.95)-uv.getX(n)*.60)
  }
  {
   plane(o,sponsor,s*.976,.451,-.074,.556,.104,s*Math.PI/2)
   plane(o,badge,s*.97,.337,-.118,.321,.056,s*Math.PI/2)
   if(hero){
    for(let n=0;n<6;n++){
     B(blades,s*(.936-.015*n),.462-.017*n,.361+.048*n,.025,.083,.019,.006).rotation.x=.45
     B(metal,s*(.95-.015*n),.457-.017*n,.366+.048*n,.004,.067,.003).rotation.x=.45
    }
    for(let j=0;j<2;j++){
     B(carbon,s*.668,.666+j*.105,-.509,.131,.009,.107,.004)
     B(carbon,s*.732,.718,-.523,.008,.108,.068,.003)
    }
   }
   plane(o,power,s*.244,.718,1.027,.289,.067,s*Math.PI/2+.281*s,-.275)
   plane(o,ident,s*.191,.853,.971,.271,.151,s*Math.PI/2+.23*s,-.343)
   for(let i=0;i<4;i++){
    B(carbon,s*.995,.168+i*.014,-.441+i*.107,.014,.088,.134,.005).rotation.z=s*.29
    B(soft,s*.862,.17+i*.021,-2.66+i*.088,.127,.023,.188).rotation.y=.33*s
   }
   plane(o,aero,s*.767,.662,-.076,.31,.078,s*Math.PI/2,-1.39)
   plane(o,ident,s*.648,.943,2.256,.24,.128,s*Math.PI/2)
   plane(o,brand,s*1.025,.195,-2.551,.38,.098,s*Math.PI/2)
   for(let i=0;i<9;i++)B(carbon,s*(.536-.005*i),.638-i*.009,.2+i*.052,.2,.016,.022,.007).rotation.y=s*.16
  }
  for(let front of [true,false]){
   let z=front?-1.755:1.672,x=s*(front?.862:.828),w=front?.32:.39
   for(let dy of [.238,.432])for(let dz of [-.401,.401])R(carbon,[s*.097,dy-(front&&dz<0?.122:.028),z+dz],[x,dy-.01,z],.021)
   R(metal,[s*.105,.38,z+.13],[x,.25,z],.017)
   const pivot=new T.Group(),tire=new T.Group()
   pivot.position.set(x,.36,z);pivot.add(tire);root.add(pivot);wheels.push({tire,pivot,front})
   plane(root,shadowMat,x,.016,z,w*2,.976,0,-Math.PI/2)
   let profile=[[-.5,.249],[-.515,.307],[-.492,.34],[-.42,.356],[-.33,.36],[.33,.36],[.42,.356],[.49,.34],[.515,.307],[.5,.249],[-.5,.249]]
   let g=new T.LatheGeometry(profile.map(([a,r])=>new T.Vector2(r,a*w)),hero?96:36)
   const treadUV=g.getAttribute('uv')
   for(let i=0;i<treadUV.count;i++)treadUV.setY(i,[0,.045,.12,.212,.281,.719,.788,.88,.955,1,1][i%profile.length])
   mesh(tire,g,rubber).rotation.z=Math.PI/2
   Rwheel(carbon,0,.246,w)
   function Rwheel(m,xx,r,d){rod(tire,m,[xx-d/2,0,0],[xx+d/2,0,0],r,hero?48:24)}
   {
    let face=s*(w*.515+.001)
    plane(tire,tyreMark,face,0,0,.699,.699,s*Math.PI/2)
    Rwheel(black,face,.221,.009);Rwheel(alloy,face,.158,.01)
    for(let i=0;i<12;i++){
     let a=i*Math.PI/6
     box(tire,alloy,face+s*.016,.131*Math.sin(a),.131*Math.cos(a),.019,.024,.184,hero?.006:0).rotation.x=-a+.16
     if(hero){
      let phi=a+.25
      rod(tire,black,[face,.135*Math.sin(phi),.135*Math.cos(phi)],[face+s*.008,.135*Math.sin(phi),.135*Math.cos(phi)],.008,8)
      let y=.051*Math.sin(a),z=.051*Math.cos(a)
      rod(tire,gold,[face+s*.03,y,z],[face+s*.036,y,z],.005,6)
     }
    }
    Rwheel(metal,face,.06,.058);Rwheel(s>0?paint:accent,face,.04,.063)
    if(hero){
     rod(tire,gold,[face+s*.031,0,0],[face+s*.049,0,0],.036,6)
     Rwheel(black,face+s*.05,.022,.004)
     for(let r of [.19,.235,.249])mesh(tire,new T.TorusGeometry(r,.003,8,64),alloy,face+s*.009,0,0).rotation.y=Math.PI/2
    }
    for(let r of [.228,.244])mesh(tire,new T.TorusGeometry(r,.004,5,44),metal,face,0,0).rotation.y=Math.PI/2
   }
   batch(tire)
   if(hero){
    const dry=tire.children.find(a=>a.material===rubber)
    const smooth=dry.geometry,cut=rainGeometry(w)
    const wall=g.clone()
    const verts=wall.attributes.position
    for(let j=0;j<verts.count;j++){
     if(Math.abs(verts.getY(j))<=w*.411){
      verts.setX(j,verts.getX(j)*.947);verts.setZ(j,verts.getZ(j)*.947)
     }
    }
    wall.rotateZ(Math.PI/2);wall.computeVertexNormals()
    const wet=mergeGeometries([wall.toNonIndexed(),cut.toNonIndexed()])
    wall.dispose();cut.dispose()
    wheels.at(-1).tread=flag=>{dry.geometry=flag?wet:smooth}
   }
  }
 }
 const halo=hero?weave(22,2.5):carbon;let arc=new T.CatmullRomCurve3([V(-.29,.689,.44),V(-.36,.917,.07),V(-.284,.963,-.341),V(0,.97,-.522),V(.284,.963,-.341),V(.36,.917,.07),V(.29,.689,.44)])
 mesh(o,new T.TubeGeometry(arc,72,.026,20),halo)
 R(hero?weave(.6,3.4):carbon,[0,.643,-.432],[0,.975,-.52],.012)
 if(hero){
  plane(o,num,0,.424,-1.89,.16,.241,Math.PI,-1.377)
  plane(o,brand,0,.579,-1.242,.375,.097,Math.PI,-1.332)
 }
 if(hero)frameDetails(o,arc)
 const head=new T.Group();root.add(head)
 let helmet=mat(0xffffff,.29,.225,{map:canvas(512,256,(c,w,h)=>{
  c.fillStyle='#161a26';c.fillRect(0,0,w,h)
  for(let i=0;i<3;i++){
   c.fillStyle=[paints[(id+2)%8],'#f1f3f4',paints[(id+5)%8]][i]
   c.fillRect(0,26+i*24,w,21)
  }
  for(let j=0;j<w;j+=64){
   c.fillStyle=paints[id];c.beginPath();c.moveTo(j,108);c.lineTo(j+19,108);c.lineTo(j+50,198);c.lineTo(j+33,198);c.fill()
  }
  c.textAlign='center';c.font='bold 16px Arial';c.fillStyle='#fff';c.fillText('AR  /  SPORT',128,91)
  for(let i=0;i<16;i++){
   c.fillStyle=i%2?'#b8faff':'#fb4a25'
   c.beginPath();c.moveTo(i*32,243);c.lineTo(i*32+19,201);c.lineTo(i*32+26,201);c.fill()
  }
  c.fillStyle='#fff';c.fillRect(0,195,512,2);c.fillRect(0,212,512,1)
  c.fillStyle='#172433';c.fillRect(0,128,512,39)
  c.fillStyle='#fff';c.font='italic 900 20px Arial';c.fillText('A S T R A',128,155)
  for(let y of [172,187]){c.fillStyle='#ff571f';c.fillRect(0,y,512,3)}
  c.fillStyle='#eee';c.font='italic 900 22px Arial';c.fillText('27',385,182)
 })})
 mesh(head,new T.SphereGeometry(.188,24,20),helmet,0,.767,.183).scale.set(.93,1,1.13)
 if(hero)visor(head,metal,carbon,black,gold)
 else mesh(head,new T.SphereGeometry(.196,24,18),mat(0x162b46,.78,.08),0,.784,.159).scale.set(.92,.475,1.156)
 let wheel=new T.Group();root.add(wheel);wheel.position.set(0,.682,-.274)
 const dash=canvas(512,256,()=>{})
 let lamps=[]
 if(hero){
  cockpitDetails(o,wheel,carbon,metal,black,mat(0xc43818,.36,.32))
  lamps=cabin(wheel,dash)
 }
 else box(wheel,black,0,0,0,.319,.166,.054,.016)
 batch(o)
 function conditions(t){
  for(const w of wheels)w.tread?.(t.wet)
  paint.userData.moisture.value=t.rain
  paint.roughness=t.wet?.162:.235;paint.clearcoatRoughness=t.wet?.046:.095
  for(const {tire} of wheels)for(const part of tire.children){
   if([rubber,wetRubber].includes(part.material))part.material=t.wet?wetRubber:rubber
   if([tyreMark,wetMark,interMark].includes(part.material))part.material=t.weather===5?wetMark:t.wet?interMark:tyreMark
  }
 }
 return {root,o,wheels,paint,head,wheel,dash,lamp,mirrors,lamps,conditions}
}
