import * as T from 'three'
import {mat,canvas,mesh,box,rod,batch} from './model.js'
export function needles(rand){
 // Each branch has its own light-facing needles and a dark underside.
 let tex=canvas(512,1024,(c,w,h)=>{
  c.fillStyle='#403329';c.beginPath();c.moveTo(250,h);c.lineTo(256,12);c.lineTo(266,h);c.fill()
  for(let i=0;i<310;i++){
   let y=12+rand()*858,s=rand()>.5?-1:1,len=(19+y*.24)*(.26+rand()*.78),slant=rand()*.59-.2
   c.strokeStyle='#353421';c.lineWidth=2
   c.beginPath();c.moveTo(256,y);c.lineTo(256+len*s,y+len*slant);c.stroke()
   let brightness=rand()*.5+.61-y*.00028
   for(let j=0;j<len*.51;j++){
    let f=rand(),x=256+f*s*len,b=y+len*f*slant+Math.sin(f*3)*10
    let dy=(rand()-.42)*(1-f*.59)*(.31*len+22),dx=s*(Math.abs(dy)*.56+rand()*6)
    let light=brightness*(dy>0?.7:1.35)
    c.strokeStyle='rgb('+[74,99,59].map(v=>Math.round(v*light))+')'
    c.lineWidth=rand()*3.8+1;c.beginPath();c.moveTo(x,b);c.lineTo(x+dx,b+dy);c.stroke()
    for(let k=0;k<8;k++){
     let q=rand(),xx=x+dx*q,yy=b+dy*q
     c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+rand()*9*s,yy+(rand()-.59)*19);c.stroke()
    }
   }
  }
 })
 return new T.MeshLambertMaterial({map:tex,alphaTest:.39,side:T.DoubleSide})
}
export function facade(rand){
 let map=canvas(256,1024,(c,w,h)=>{
  c.fillStyle='#8b99a8';c.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=32){
   c.fillStyle='#bfcbce';c.fillRect(0,y,w,3)
   for(let x=0;x<w;x+=16){
    c.fillStyle=rand()<.05?'#dbcdac':'hsl(207,21%,'+(24+rand()*14+(1024-y)*.017)+'%)';c.fillRect(x,y+5,15,25)
   }
  }
 })
 return mat(0xffffff,.25,.43,{map})
}
export function wheel(scene){
 const frame=mat(0xf9fafd),dark=mat(0x283241),red=mat(0xf24627)
 let g=new T.Group();scene.add(g);g.position.set(110,39,-206);g.rotation.y=-.58
 for(let s of [-1,1]){
  for(let d of [-1,1])rod(g,frame,[0,0,0],[s*17,-59,10*d],.73)
  mesh(g,new T.TorusGeometry(33,.4,6,88),frame,0,0,s*1.6)
  mesh(g,new T.TorusGeometry(31,.23,6,88),frame,0,0,s*1.6)
 }
 for(let i=0;i<36;i++){
  let a=i*Math.PI/18,x=Math.cos(a)*33,y=Math.sin(a)*33
  rod(g,frame,[0,0,0],[x,y,0],.106,5)
  rod(g,frame,[x,y,-2],[x,y,2],.26)
  box(g,dark,x,y-1.05,0,2.6,2.12,3.51,.26)
  box(g,i%2===0?red:frame,x,y-2.22,0,2.9,.62,3.59)
  box(g,red,x,y+.18,0,2.88,.38,3.57)
 }
 rod(g,red,[0,0,-3],[0,0,3],3,32)
 batch(g)
}

// Multi-octave radial terrain with a lower foreground shelf and high distant ridges.
export function ridges(scene,id,rock,rand){
 const N=1248,H=58,pos=[],uv=[],ix=[],colors=[]
 let seed=rand()*300
 function hash(x,y){let v=Math.sin(104.7*x+329.2*y+seed)*12578.743;return v-Math.floor(v)}
 function value(x,y){
  let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
  a=a*a*(3-2*a);b=b*b*(3-2*b)
  return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b
 }
 for(let j=0;j<=H;j++){
  for(let i=0;i<=N;i++){
   let a=i/N*Math.PI*2,r=668+14*j,x=r*Math.cos(a),z=r*Math.sin(a)
   let f=0
   for(let k=1;k<=32;k*=2){
    f+=(1-Math.pow(Math.abs(value(x*k/302,z*k/281)*2-1),1.46))/k
   }
   let shape=Math.sin(Math.PI*j/H)**.7
   let y=-63+shape*(.19+f)*[104,146,202][id]
   if(id===1)y+=Math.sin(y*.43)*1.6
   pos.push(x+(id===1?-340:310),y,z);uv.push(i/14,(j*.21+y*.018))
   let high=T.MathUtils.clamp((y-194)/79,0,1)
   let color=new T.Color([0x557374,0xb47850,0x4c6255][id])
   let crag=value(x/26,z/26)
   color.multiplyScalar(.46+.42*crag+.23*value(x*.17,z*.17))
   if(id===2)color.lerp(new T.Color(0xf0f4f8),high*high)
   else if(!id)color.lerp(new T.Color(0x35452b),.43*crag)
   colors.push(color.r,color.g,color.b)
   let n=j*(N+1)+i
   if(i&&j)ix.push(n-N-2,n-N-1,n,n-N-2,n,n-1)
  }
 }
 let g=new T.BufferGeometry()
 for(let [key,arr,count] of [['position',pos,3],['color',colors,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(arr,count))
 g.setIndex(ix);g.computeVertexNormals()
 mesh(scene,g,mat(0xffffff,0,.92,{vertexColors:true,map:rock,side:T.DoubleSide})).castShadow=false
}
export function rockForm(rand){
 let g=new T.IcosahedronGeometry(1,3),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  let l=1+.07*Math.sin(y*21+x*6)+.098*Math.cos(z*9-x*6)+.14*Math.sin(x*11+y*7+z*5)
  p.setXYZ(i,x*l,y*.9+Math.sin(y*12)*.037+Math.sin(x*6+z*3)*.073,z*l)
 }
 g.computeVertexNormals();return g
}
