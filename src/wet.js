import * as T from 'three'
// A plane tangent to the nearest stretch of road tracks the changing grade.
// Only the asphalt samples the mirrored view, with a roughness-dependent mip level.
export function wetTrack(scene,road,rain=0){
 const rt=new T.WebGLRenderTarget(768,432,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const mirror=new T.PerspectiveCamera(),proj=new T.Matrix4(),clip=new T.Plane()
 const original=road.onBeforeCompile
 road.customProgramCacheKey=()=> 'wet-asphalt'
 road.onBeforeCompile=shader=>{
  original(shader)
  shader.uniforms.rainLevel={value:rain}
  shader.uniforms.wetMap={value:rt.texture}
  shader.uniforms.wetProj={value:proj}
  shader.vertexShader='uniform mat4 wetProj; varying vec4 refl;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    refl=wetProj*modelMatrix*vec4(position,1.);`)
  shader.fragmentShader='uniform float rainLevel; uniform sampler2D wetMap; varying vec4 refl;\n'+shader.fragmentShader
   .replace('#include <normal_fragment_begin>',`roughnessFactor = max(.22, roughnessFactor*.65);
    #include <normal_fragment_begin>`)
   .replace('#include <opaque_fragment>',`
    vec2 tc=refl.xy/refl.w*.5+.5;
    float fade=smoothstep(0.,.07,min(min(tc.x,tc.y),min(1.-tc.x,1.-tc.y)));
    vec2 grain=texture2D(normalMap,vMapUv).rg-.5;
    float slick=smoothstep(.32,.61,texture2D(roughnessMap,vMapUv*.318).r);
    vec3 sky=textureLod(wetMap,tc+grain*.028,.76+1.97*slick).rgb;
    float fresnel=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.);
    outgoingLight=mix(outgoingLight*.58,sky,fade*(.19+.105*rainLevel+fresnel*.54)*(.96-.39*slick));
    #include <opaque_fragment>`)
 }
 scene.userData.target=rt
 const normal=new T.Vector3(),point=new T.Vector3(),forward=new T.Vector3()
 let last=0
 scene.userData.updateWet=(renderer,camera,p,quality,time)=>{
  if(time-last<(quality===2?.024:.045))return
  last=time
  normal.set(-Math.sin(p.yaw)*p.slope,1,Math.cos(p.yaw)*p.slope).normalize()
  point.set(p.x,p.y+.026,p.z);clip.setFromNormalAndCoplanarPoint(normal,point)
  mirror.position.copy(camera.position).addScaledVector(normal,-2*clip.distanceToPoint(camera.position))
  camera.getWorldDirection(forward);forward.reflect(normal).add(mirror.position)
  mirror.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(normal).negate()
  mirror.lookAt(forward)
  mirror.projectionMatrix.copy(camera.projectionMatrix)
  mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
  mirror.updateMatrixWorld()
  proj.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  const hidden=scene.children.filter(m=>m.visible&&(m.material===road||m.material?.transparent||m.userData?.noWet))
  hidden.forEach(m=>m.visible=false)
  renderer.shadowMap.autoUpdate=false
  const old=renderer.clippingPlanes
  renderer.clippingPlanes=[clip]
  renderer.setRenderTarget(rt);renderer.render(scene,mirror);renderer.setRenderTarget(null)
  renderer.clippingPlanes=old;renderer.shadowMap.autoUpdate=true
  hidden.forEach(m=>m.visible=true)
 }
}
