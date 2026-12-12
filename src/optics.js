import * as T from 'three'
import {rainGLSL} from './rain.js'
export function optics(renderer,camera){
 const scene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const target=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:2,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)})
 let size=new T.Vector2(),old=new T.Matrix4(),vp=new T.Matrix4(),inverse=new T.Matrix4(),sun=new T.Vector3()
 const uniforms={
  rgb:{value:target.texture},depthTex:{value:target.depthTexture},pixel:{value:size},time:{value:0},
  showroom:{value:false},shutter:{value:1},ev:{value:1},oldMatrix:{value:old},inv:{value:inverse},sunUV:{value:sun},
  subject:{value:new T.Vector3()},travel:{value:0},protection:{value:0},fast:{value:false},rainfall:{value:0},airSpeed:{value:0}
 }
 let shader=new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 uv0;
  void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
  uniform sampler2D rgb, depthTex;
  uniform vec2 pixel;
  uniform mat4 oldMatrix,inv;
  uniform vec3 sunUV;
  uniform bool showroom,fast;
  uniform float shutter,time,ev,travel,protection;
  uniform vec3 subject;
  ${rainGLSL}
  varying vec2 uv0;
  float rangeZ(float d){return .045/(1.-d*.999983333);}
  float depthAt(vec2 p){return rangeZ(texture2D(depthTex,p).r);}
  float grain(vec2 p){return fract(52.982*fract(dot(vec2(.06711056,.00583715),p)));}
  vec3 film(vec3 c){
    c*=ev;
    c=mat3(.887,.041,.017,.093,.947,.073,.020,.012,.910)*c;
    c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
    c=mat3(1.087,-.027,-.018,-.075,1.04,-.068,-.012,-.013,1.086)*c;
    return clamp(c,0.,1.);
  }
  void main(){
   vec2 uv=uv0,offset=uv-.5;
   vec2 lens=offset*vec2(pixel.y/pixel.x,1.);
   vec4 beads=vec4(0.);
   if(rainfall>0.){
     beads=wetLens(lens)*(showroom?.51:1.);
     uv-=beads.xy*vec2(pixel.x/pixel.y,1.);
   }
   float rnd=grain(gl_FragCoord.xy),d=texture2D(depthTex,uv).r,z=rangeZ(d);
   vec3 col=texture2D(rgb,uv).rgb;
   float radius=0.;
   vec2 delta=vec2(0.);
   if(showroom){
     radius=smoothstep(2.15,14.,abs(z-8.2))*5.3;
   }else if(abs(travel)>.001){
     vec4 world=inv*vec4(uv*2.-1.,d*2.-1.,1.);
     vec4 prev=oldMatrix*world;
     // Use the travelled distance even on duplicate frames at refresh rates above 120 Hz.
     vec2 radial=offset*vec2(1.,.81);
     float rim=smoothstep(.09,.47,length(radial));
     vec2 flow=-radial*travel/(z+abs(travel));
     vec2 measured=(prev.xy/max(.0001,prev.w)*.5+.5-uv)*shutter;
     vec2 turn=clamp(measured-flow,vec2(-.023),vec2(.023));
     delta=flow+(shutter>0.?turn*.42:vec2(0.));
     float moving=smoothstep(protection,protection+1.5,z);
     if(protection>9.){
       float side=abs(offset.x)*pixel.y/pixel.x;
       moving=max(moving,smoothstep(.195,.37,side));
       moving=max(moving,smoothstep(.285,.395,-offset.y));
     }
     delta*=mix(.21,1.36,rim)*moving;
     if(subject.z>0.){
       float dz=abs(z-subject.z);
       float mask=smoothstep(2.56,4.24,dz);
       delta=measured*mask*smoothstep(.019,.27,length(uv-subject.xy)+.085);
     }
     delta*=1.-.95*smoothstep(95.,310.,z);
     delta/=max(1.,length(delta)/.067);
   }
   vec2 dir=vec2(cos(rnd*6.283),sin(rnd*6.283));
   mat2 stepDir=mat2(-.73737,.67549,-.67549,-.73737);
   if(radius>.25 || dot(delta,delta)>.0000007){
      vec3 sum=col;float weight=1.;
      int taps=fast?8:(showroom?13:18);
      for(int j=0;j<taps;j++){
         float f=(float(j)+rnd)/float(taps);
         dir=stepDir*dir;
         vec2 st=uv+delta*(f-.5)+pixel*dir*radius*sqrt(f);
         float w=smoothstep(.62,.92,depthAt(st)/z);
         sum+=min(texture2D(rgb,st).rgb,vec3(8.))*w;weight+=w;
      }
      col=sum/weight;
   }
   if(beads.z>.009){
     float blurPx=pixel.y>0.?(.003+beads.z*.021)/pixel.y:0.;
     vec3 caustic=vec3(0.);
     int taps=fast?6:12;
     for(int i=0;i<taps;i++){
       dir=stepDir*dir;
       vec2 q=uv+pixel*dir*blurPx*sqrt((float(i)+rnd)/float(taps));
       caustic+=min(texture2D(rgb,q).rgb,vec3(4.));
     }
     caustic/=float(taps);
     col=mix(col,caustic,smoothstep(.0,.41,beads.z)*.94);
     col+=max(caustic,vec3(.158,.18,.21))*beads.w*.92;
   }
   if(!fast&&z<46.){
     float ao=0.;
     vec2 reach=pixel*min(25.,133./z);
     for(int j=0;j<6;j++){
       dir=stepDir*dir;
       vec2 v=reach*dir*(.12+(float(j)+rnd)*.14);
       float a=z-depthAt(uv+v),b=z-depthAt(uv-v),bias=.003*z+.006;
       ao+=smoothstep(bias,bias*3.,a+b)*(1.-smoothstep(.12,1.26,max(abs(a),abs(b))));
     }
     col*=1.-ao*.069;
   }
   if(!fast){
   vec3 glow=vec3(0.);
   for(int i=0;i<8;i++){
     dir=stepDir*dir;
     vec3 s=texture2D(rgb,uv+dir*pixel*(float(i)+1.)*.61).rgb;
     glow+=max(vec3(0.),min(s,vec3(2.65))-.86);
   }
   col+=glow*.014;
   vec2 toSun=uv-sunUV.xy;
   toSun.x*=pixel.y/pixel.x;
   float r=length(toSun);
   if(sunUV.z>0.){
     float vis=smoothstep(190.,850.,depthAt(clamp(sunUV.xy,vec2(.001),vec2(.999))));
     col+=vec3(1.,.79,.54)*(.025/(.06+r*r*7.)+.26*exp(-r*12.))*vis;
   }
   }
   col*=1.04-dot(offset,offset)*.59;
   vec3 result=film(col);
   if(rainfall>0.){
     result=mix(result,result*vec3(.87,.947,1.028),rainfall);
     result+=beads.w*vec3(.061,.074,.083);
   }
   float l=dot(result,vec3(.2126,.7152,.0722));
   result=mix(vec3(l),result,.89);
   result=pow(max(result,vec3(0.)),vec3(1.065,1.04,1.018));
   result+=vec3(.0011,.0027,.004)*(1.-l);
   gl_FragColor=vec4(result,1.);
   #include <colorspace_fragment>
   gl_FragColor.rgb+=(grain(gl_FragCoord.xy+fract(time)*327.)-.5)*.016;
  }`
 })
 scene.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
 let last=0,quality=-1,previousView=-1
 return (world,show,view,t,now,v,q,blur)=>{
  if(!q&&!t.rain&&(show||!blur)){previousView=-1;renderer.render(world,camera);return}
  const w=renderer.domElement.width,h=renderer.domElement.height
  if(q!==quality){target.samples=q===2?4:q?2:0;target.dispose();quality=q}
  target.setSize(w,h);size.set(1/w,1/h)
  renderer.setRenderTarget(target);renderer.render(world,camera)
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);inverse.copy(vp).invert()
  uniforms.time.value=now;uniforms.showroom.value=show;uniforms.fast.value=!q
  if(world.userData.subject)uniforms.subject.value.copy(world.userData.subject)
  else uniforms.subject.value.set(0,0,0)
  uniforms.protection.value=[9.6,3.5,2.95,.86,.36][view]
  uniforms.ev.value=[.78,.68,.84][t.skyId]*(show?1.14:1)
  uniforms.rainfall.value=t.rain;uniforms.airSpeed.value=v/83
  const exposure=[0,.012,.026][blur]*Math.min(1,v/38)
  uniforms.travel.value=exposure*v*(view===4?-1:1)
  uniforms.shutter.value=previousView===view&&now>last&&now-last<.1?exposure/(now-last):0
  previousView=show?-1:view
  sun.set(t.skyId===1?.2:.81,t.skyId===0?1.18:t.skyId===1?.109:.09,t.skyId===1?-.98:.59).multiplyScalar(900).add(camera.position).project(camera)
  sun.set(.5+.5*sun.x,.5+.5*sun.y,sun.z<1&&!t.rain?1:-1)
  last=now
  renderer.setRenderTarget(null);renderer.render(scene,ortho)
  old.copy(vp)
 }
}
export function reflections(renderer){
 let pm=new T.PMREMGenerator(renderer)
 let cube=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 let capture=new T.CubeCamera(.12,1500,cube)
 let probe,last=null
 return (scene,car)=>{
  if(!scene.environment||scene===last)return
  last=scene
  capture.position.copy(car.root.position);capture.position.y+=1.02
  const visible=scene.children.filter(o=>o.userData.vehicle&&o.visible)
  visible.forEach(o=>o.visible=false)
  renderer.shadowMap.autoUpdate=false
  capture.update(renderer,scene)
  renderer.shadowMap.autoUpdate=true
  visible.forEach(o=>o.visible=true)
  probe?.dispose();probe=pm.fromCubemap(cube.texture)
  car.root.traverse(o=>{
   let m=o.material
   if(m?.isMeshStandardMaterial&&m.metalness>.18){
    m.envMap=probe.texture;m.envMapIntensity=m===car.paint?1.25:.74;m.needsUpdate=true
   }
  })
 }
}
