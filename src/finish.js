import * as T from 'three'
export function livery(material,id){
 const variation=material.userData.pattern={value:id}
 const moisture=material.userData.moisture={value:0}
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 localPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPos=position;')
  shader.uniforms.pattern=variation
  shader.uniforms.moisture=moisture
  shader.fragmentShader='uniform float pattern; varying vec3 localPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float x=abs(localPos.x), y=localPos.y,z=localPos.z;
  vec3 ink=vec3(.007,.011,.018), ice=vec3(.44,.98,.88);
  float band=y-.215+.115*z;
  if(z<1.64&&z>-.74&&x>.365){
    band+=.155*sin(z*3.-.73);
    if(band<.086)diffuseColor.rgb=ink;
    if(abs(band-.106)<.012)diffuseColor.rgb=ice;
    if(band<.012&&fract(z*20.+y*10.)>.62)diffuseColor.rgb+=.038;
    if(x>.797&&y>.563)diffuseColor.rgb*=.25;
  }else if(z>.45&&z<2.13&&x<.4){
    float f=y+z*.31;
    if(f<1.037)diffuseColor.rgb=ink;
    if(abs(f-1.056)<.009)diffuseColor.rgb=ice;
    if(f>1.269)diffuseColor.rgb=ink;
    if(z>1.08&&fract(z*8.8+y*5.)<.32&&y>.57)diffuseColor.rgb=mix(diffuseColor.rgb,ink,.78);
  }else if(z<-.65&&x<.331){
    float l=y-.154*(z+2.7);
    if(x<.168+.054*z&&y>.245)diffuseColor.rgb=ink;
    if(l<.14)diffuseColor.rgb=ink;
    if(abs(l-.157)<.007)diffuseColor.rgb=ice;
  }
  if(z<-2.27&&x>.93&&y<.17)diffuseColor.rgb=ink;
  if(z>1.95&&x>.58&&fract(z*12.+y*6.)<.37)diffuseColor.rgb*=.44;
  // Layered foil pinstripes and a per-team graphic flowing from deck to sidepods.
  vec3 base=diffuseColor.rgb;
  vec3 foil=mix(vec3(.89,.94,1.),vec3(.55,.95,.86),step(3.,pattern));
  float type=mod(pattern,3.);
  float cut=y+.24*z-.069*sin(8.*x+z*2.);
  float panel=abs(x-.58+.113*z+.05*sin(6.*z));
  float edge=abs(x-.486-.09*z);
  if(z>-.712&&z<1.32&&x>.389){
    if(type<.5){
     if(panel<.072&&y>.52)diffuseColor.rgb=mix(ink,base,.08);
     if(abs(panel-.079)<.004&&y>.52)diffuseColor.rgb=foil;
     if(y>.245&&y<.35&&z<.54&&z>-.64&&fract(z*12.+y*7.)<.38)diffuseColor.rgb=mix(ink,base,.19);
    }else if(type<1.5){
     float sweep=abs(cut-.573);
     if(sweep<.09&&z>.007)diffuseColor.rgb=ink;
     if(abs(sweep-.1)<.009&&z>.007)diffuseColor.rgb=foil;
     if(y>.58&&z<.063&&edge<.075)diffuseColor.rgb=ink;
     if(y>.58&&z<.063&&edge<.012)diffuseColor.rgb=foil;
    }else{
     float facets=fract(1.97*z+2.25*y+1.35*x);
     if(facets<.28)diffuseColor.rgb=mix(base,ink,.83);
     if(facets<.033)diffuseColor.rgb=foil;
    }
    vec2 dots=fract(vec2(z*54.,y*46.+x*44.))-.5;
    float grit=1.-smoothstep(.11,.26,length(dots));
    float micro=1.-smoothstep(1.9,5.,length(fwidth(vec2(z,y))*60.));
    diffuseColor.rgb*=1.-.38*grit*micro*smoothstep(.24,.59,z);
  }
  if(z<-.74&&z>-2.67&&x<.33){
    float line=abs(x-(.169+.049*z));
    if(line<.012)diffuseColor.rgb=ink;
    if(line<.0035)diffuseColor.rgb=foil;
  }
  if(z>1.65&&y>.72&&x>.59&&x<.659&&fract(y*35.)<.075)diffuseColor.rgb*=.24;
  float wheelAO=smoothstep(.18,.78,abs(abs(z)-1.72))*.46+.54;
  float lateral=smoothstep(.26,.77,x);
  float patina=fract(52.982*fract(dot(floor(localPos*440.),vec3(.06711,.005837,.07243))));
  diffuseColor.rgb*=mix(1.,wheelAO,lateral)*(.957+.086*patina);
  diffuseColor.rgb*=mix(.5,1.,smoothstep(.07,.34,y));
  if(x<.395 && abs(z)<.41 && y<.56)diffuseColor.rgb=ink;
  if(x>.445 && x<.90 && z<.16 && z>-.53 && y>.604){
    float trim=abs(x-.61+.071*z);
    if(trim<.029)diffuseColor.rgb=ink;
    else if(trim<.036)diffuseColor.rgb=ice;
  }
  if(pattern>5.5&&pattern<6.5){
   if(distance(diffuseColor.rgb,ice)<.21)diffuseColor.rgb=vec3(.98,.52,.044);
   vec3 gold=vec3(1.,.48,.016),crimson=vec3(.81,.021,.009);
   if((z< -1.95&&x<.193&&y>.16)||(z>.42&&z<.81&&y>.893))diffuseColor.rgb=gold;
   float slash=y-.53+.26*abs(z-.74)+.22*x;
   if(z>.06&&z<1.72&&y>.38){
     float ridge=y-.916+.38*abs(z-.884)+.22*x;
     if(abs(ridge)<.073&&x<.39)diffuseColor.rgb=ridge>.047?gold:crimson;
     if(x>.42&&abs(slash)<.045)diffuseColor.rgb=gold;
   }
   if(x>.91&&y<.175)diffuseColor.rgb=gold;
  }
  `)
  shader.fragmentShader='uniform float moisture;\n'+shader.fragmentShader.replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
    if(moisture>.01){
      vec2 beadUV=vec2(localPos.z+.18*localPos.y,localPos.x*.81+localPos.y)*68.;
      vec2 cell=floor(beadUV);
      float randD=fract(52.982*fract(dot(cell,vec2(.06711,.005837))));
      vec2 q=fract(beadUV)-.5+.42*(vec2(randD,fract(randD*23.35))-.5);
      float r=length(q)/(.038+.179*randD*randD);
      float bubble=1.-smoothstep(.66,1.,r);
      float strength=moisture*(1.-smoothstep(4.,14.,length(vViewPosition)));
      vec3 bump=vec3(q*4.7,0.)*strength*bubble;
      normal=normalize(normal+bump);
      clearcoatNormal=normalize(clearcoatNormal+bump);
      diffuseColor.rgb+=strength*vec3(.39,.48,.56)*exp(-abs(r-.77)*14.)*max(0.,.22-4.*q.y);
    }`)
 }
}
export function grainTexture(canvas){
 const tex=canvas(512,512,(c,w,h)=>{
  const px=c.createImageData(w,h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   let a=(j*w+i)*4
   let value=167+Math.random()*67+8*Math.sin(j*.91)+10*Math.sin(j*.44)
   px.data[a]=px.data[a+1]=px.data[a+2]=value;px.data[a+3]=255
  }
  c.putImageData(px,0,0)
  for(let i=0;i<5500;i++){
   c.fillStyle=i%2?'#10101418':'#ffffff27'
   c.fillRect(Math.random()*w,Math.random()*h,Math.random()*25,Math.random()*1.3)
  }
 })
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(5,1)
 return tex
}
export function mirrorSystem(render){
 let camera=new T.PerspectiveCamera(28,3.12,.3,310)
 let target=new T.WebGLRenderTarget(640,204,{type:T.HalfFloatType})
 let last=0
 return (world,car,t)=>{
  if(t-last<.035)return
  last=t
  camera.position.set(0,1.035,.02).applyQuaternion(car.root.quaternion).add(car.root.position)
  camera.quaternion.copy(car.root.quaternion);camera.rotateY(Math.PI);camera.rotateX(-.035)
  car.root.visible=false;render.shadowMap.autoUpdate=false
  render.setRenderTarget(target);render.render(world,camera);render.setRenderTarget(null)
  car.root.visible=true;render.shadowMap.autoUpdate=true
  for(let mirror of car.mirrors){
   if(!mirror.map){mirror.map=target.texture;mirror.needsUpdate=true}
  }
 }
}
