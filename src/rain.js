// Three populations of out-of-focus water on the front element. No screen-space rain lines.
export const rainGLSL=`
uniform float rainfall,airSpeed;
float seed2(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
vec4 waterSpot(vec2 p,float n,float phase,float coverage){
 vec2 grid=p*n+phase;
 vec2 id=floor(grid),cell=fract(grid)-.5;
 float a=seed2(id),b=seed2(id+20.51),c=seed2(id-8.32);
 float clock=time*(.123+.205*b)+16.3*a;
 float life=fract(clock),key=seed2(id+floor(clock)*3.141);
 float appear=smoothstep(.0,.052,life)*(1.-smoothstep(.71,.995,life));
 float amount=appear*(1.-smoothstep(coverage-.14,coverage+.08,key));
 vec2 local=cell-(vec2(b,c)-.5)*.46;
 float pull=smoothstep(.1,1.,life)*(.136+.06*a);
 local.y+=pull*(1.-airSpeed*2.06);
 local.x-=airSpeed*p.x*pull;
 local.x+=.026*sin(phase+a*8.+local.y*12.+life*.62);
 local.y+=.021*sin(c*15.+local.x*16.);
 vec2 q=local/vec2(.87+.37*b,.98+.31*c+.29*pull);
 float radius=.055+.142*a*a+.028*b;
 float edge=length(q)/radius;
 float rim=1.-smoothstep(.38,1.29,edge);
 float drop=amount*rim*(1.-smoothstep(.375,.5,max(abs(cell.x),abs(cell.y))));
 // Smooth normal field and a broad feathered rim instead of hard black outlines.
 vec2 normal=q/max(.055,radius);
 vec2 bend=(normal*.95+vec2(.1,-.31))*drop*min(.048,2.55*radius/n);
 float shine=drop*(.12-.24*normal.y+.074*normal.x);
 return vec4(bend,drop,shine);
}
vec4 wetLens(vec2 p){
 float clearZone=smoothstep(.064,.52,length(p*vec2(.88,1.7)));
 float veil=mix(.21,1.,clearZone)*(.52+.48*rainfall);
 vec4 large=waterSpot(p,3.85,15.24,.16+.33*rainfall);
 vec4 small=waterSpot(p+vec2(.009,-.005)*sin(19.*p.yx),10.1,63.2,.21+.29*rainfall);
 vec4 mist=waterSpot(p,27.35,9.164,.24+.29*rainfall);
 vec4 beads=large+small*.82+mist*.498;
 if(!fast)beads+=waterSpot(p,65.5,42.6,.17+.14*rainfall)*.29;
 return beads*veil;
}
`
