export function telemetry(tex,c,lap){
 const g=tex.image.getContext('2d')
 function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function text(s,x,y,n,color='#eceef8'){g.fillStyle=color;g.font='bold '+n+'px Consolas, monospace';g.fillText(s,x,y)}
 rect(0,0,512,256,'#070b0f')
 for(let i=0;i<18;i++){
  let col=i<7?'#46ffa3':i<13?'#ff2525':'#585aff'
  rect(3+28.3*i,6,23,17,c.rpm>7010+i*401?col:'#25333b')
 }
 rect(4,32,504,2,'#474a54')
 rect(174,40,155,171,'#181e28')
 text(c.gear,200,184,156,c.boost?'#5cffda':'#ff6b36')
 text('RPM',12,63,22,'#7fa8ba');text(Math.round(c.rpm),8,106,48)
 text('KM/H',12,145,22,'#7fa8ba');text(Math.round(c.v*3.6),8,204,64)
 text('LAP',348,63,22,'#7fa8ba');text(String(lap).padStart(2,'0'),429,74,41)
 text('TYRE',348,125,21,'#7fa8ba');text(Math.round(c.tyre)+'°',418,130,41)
 text('ERS',348,186,23,'#46ffa3');text(Math.round(c.ers)+'%',409,191,37,'#46ffa3')
 rect(6,224,500,21,'#263a41');rect(6,224,5*c.ers,21,'#37efc4')
 tex.needsUpdate=true
}
