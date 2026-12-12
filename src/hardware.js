import * as T from 'three'
import {V,mesh,box,rod,canvas,mat,batch} from './model.js'

// Half a millimetre of crown, four cut channels and offset chevrons for drainage.
// The wet tread can be swapped while the car is in the garage.
export function rainGeometry(width){
 const N=320,M=44,p=[],uv=[],ix=[]
 for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
  const angle=2*Math.PI*i/N,t=j/M,side=t-.5
  const bead=.36-.004*Math.pow(Math.abs(side)*2,4)
  let r=bead
  for(const d of [.102,.293])r-=.0085*Math.max(0,1-Math.abs(Math.abs(side)-d)*34)
  const stripe=i*32/N+.55-Math.abs(side)*2.23+(side<0?.5:0)
  r-=.0058*Math.max(0,1-Math.abs(stripe-Math.round(stripe))*8.5)
  p.push(side*.84*width,Math.sin(angle)*r,Math.cos(angle)*r)
  uv.push(i/N,.213+t*.574)
  const k=i*(M+1)+j
  if(i&&j)ix.push(k-M-2,k-M-1,k,k-M-2,k,k-1)
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
 return g
}

export function visor(head,metal,carbon,black,gold){
 const shield=new T.MeshPhysicalMaterial({color:0x20324c,metalness:.88,roughness:.083,clearcoat:1,clearcoatRoughness:.028,envMapIntensity:2.36,iridescence:.37,iridescenceIOR:1.55})
 const strip=mat(0xffffff,.19,.35,{map:canvas(1024,76,(c,w,h)=>{
  c.fillStyle='#111625';c.fillRect(0,0,w,h)
  c.fillStyle='#ecefeb';c.font='italic 900 54px Arial';c.textAlign='center';c.fillText('A S T R A    / /    R A C I N G',w/2,58)
  c.fillStyle='#ff4c1a';c.fillRect(0,66,w,6)
 }),side:T.DoubleSide})
 function band(material,low,high,distance){
  const pos=[],uv=[],idx=[],N=52,K=8
  for(let i=0;i<=N;i++)for(let j=0;j<=K;j++){
   let t=(i/N-.5)*3.27,u=j/K,q=(1-Math.cos(t))*.5
   let h=low+(high-low)*u, y=.786+h+q*.012
   let r=distance*(1-h*h*12)
   pos.push(.187*Math.sin(t)*r,y,.176-.242*Math.cos(t)*r)
   uv.push(1-i/N,u)
   let k=i*(K+1)+j
   if(i&&j)idx.push(k-K-2,k-K-1,k,k-K-2,k,k-1)
  }
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  mesh(head,g,material)
 }
 band(black,-.064,.079,1.015)
 band(shield,-.055,.058,1.028)
 band(strip,.055,.078,1.032)
 band(gold,-.054,-.051,1.035)
 const lower=new T.MeshPhysicalMaterial({color:0x121824,metalness:.4,roughness:.16,clearcoat:1})
 mesh(head,new T.SphereGeometry(1,32,20),lower,0,.686,.064).scale.set(.138,.078,.129)
 for(let s of [-1,1]){
  const fasten=(m,x,r,d,n=20)=>rod(head,m,[s*x,.796,.156],[s*(x+d),.796,.156],r,n)
  fasten(black,.186,.037,.012)
  fasten(metal,.198,.029,.003)
  fasten(carbon,.201,.023,.004)
  fasten(gold,.205,.015,.003,8);fasten(black,.208,.008,.003,6)
  for(let i=0;i<4;i++){
   box(head,carbon,s*(.027+i*.017),.682,-.062+i*.006,.01,.022,.009,.003).rotation.z=s*.3
  }
  for(let j=0;j<3;j++){
   box(head,carbon,s*.036*(j+1),.951-(j+1)**2*.0036,.156,.022,.014,.066,.006).rotation.z=-s*.17*(j+1)
  }
  box(head,black,s*.105,.908,.23,.036,.016,.09,.005).rotation.z=-s*.56
 }
 batch(head)
}

export function cockpitDetails(o,wheel,carbon,metal,black,red){
 const blue=mat(0x0387ff,.57,.25),edge=mat(0x38434d,.53,.28)
 const arc=(points,r,m)=>mesh(o,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),30,r,8),m)
 for(let s of [-1,1]){
  const x=s*.252
  // Flexible cockpit bolster and rolled lip, hydraulic lines and an anodised connector.
  arc([[.29*s,.612,.255],[.314*s,.639,.07],[.308*s,.658,-.186],[x,.674,-.39],[.16*s,.653,-.47]],.015,black)
  arc([[.281*s,.604,.255],[.305*s,.632,.07],[.298*s,.65,-.186],[x,.666,-.39],[.16*s,.646,-.47]],.0037,edge)
  arc([[x,.527,.197],[.251*s,.517,-.08],[.233*s,.553,-.291],[.206*s,.63,-.415]],.0055,red)
  arc([[x,.512,.173],[.245*s,.51,-.12],[.229*s,.545,-.295],[.216*s,.62,-.43]],.0045,black)
  rod(o,blue,[s*.224,.566,-.316],[s*.219,.594,-.363],.011,8)
  for(let j=0;j<7;j++){
   let z=-.323+j*.047
   let pos=s*(.286+Math.sin(j*.4)*.018)
   rod(o,metal,[pos,.64,z],[pos,.651,z],.005,12)
   rod(o,black,[pos,.651,z],[pos,.652,z],.0028,6)
  }
  box(wheel,carbon,s*.117,.007,-.058,.037,.121,.008,.004).rotation.z=s*.13
  box(wheel,metal,s*.121,.008,-.062,.014,.104,.005,.002).rotation.z=s*.13
  for(let j=-2;j<=2;j++){
   rod(wheel,black,[s*(.121-.0026*j),.021*j,-.065],[s*(.121-.0026*j),.021*j,-.064],.0045,10)
  }
 }
 rod(o,carbon,[0,.667,-.442],[0,.68,-.32],.042,24)
 rod(o,red,[0,.68,-.342],[0,.681,-.324],.044,24)
 rod(o,metal,[0,.68,-.325],[0,.681,-.3],.033,24)
 // T-camera and matching airbox lip
 box(o,carbon,0,1.082,.632,.053,.083,.075,.011)
 box(o,metal,0,1.109,.587,.043,.022,.014,.003)
 rod(o,black,[0,1.11,.588],[0,1.11,.569],.009,16)
 for(let i=0;i<5;i++)box(o,carbon,0,.925+i*.018,.44,.172,.006,.012)
}
