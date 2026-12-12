// Fixed-step replay using the same car, sound graph, cameras and shaders as the desktop build.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright-core'),{spawn,execFileSync}=require('child_process')
const code=fs.readFileSync('src/main.js','utf8').replace('requestAnimationFrame(frame)','void 0')+`
const states=[]
window.prepare=()=>{
 type(false);start();mode='race';count=0;config.line=false;c.rpm=9300
}
window.advance=(n)=>{
 const u={steer:0,gas:1,brake:0,analog:true,assist:true,boost:false}
 cam=n<252?0:n<655?2:3
 for(let sub=0;sub<2;sub++){
  let diff=t.at(c.s+c.v*.19).limit*.97-c.v
  u.gas=clamp(.31+diff*.35);u.brake=clamp(-diff*.41);u.boost=c.v>44&&diff>12
  tick(1/120,u)
 }
 hud();picture(1/60,u,10+n/60)
 states.push([{...c},cam,near]);c.shift=0
 return [Math.round(c.v*3.6),c.d.toFixed(2),$('view').toDataURL('image/jpeg',.94).split(',')[1]]
}
window.trackAudio=async()=>{
 const ctx=new OfflineAudioContext(1,states.length*800,48000)
 const rig=new AudioRig()
 const saved=window.AudioContext
 window.AudioContext=function(){return ctx}
 rig.init();window.AudioContext=saved
 for(let i=0;i<states.length;i++){
   ctx.suspend(i/60).then(()=>{
    const [state,view,close]=states[i];rig.run(state,true,false,close,view,false);ctx.resume()
   })
 }
 const audio=await ctx.startRendering()
 const bytes=new Uint8Array(audio.getChannelData(0).buffer)
 let raw=''
 for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(raw)
}
`
const out=require('esbuild').buildSync({stdin:{contents:code,resolveDir:path.resolve('src')},write:false,bundle:true})
fs.writeFileSync('check/drive.js',out.outputFiles[0].contents)
fs.writeFileSync('check/drive.html',fs.readFileSync('src/index.html','utf8').replace('<head>','<head><base href="../Astra/resources/app/">').replace('bundle.js','../../../check/drive.js'))
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']})
 const proc=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','check/run.mp4'],{stdio:['pipe','inherit','inherit'],windowsHide:true})
 const finished=new Promise(resolve=>proc.on('close',resolve))
 try{
  const p=await browser.newPage({viewport:{width:1440,height:810}})
  p.on('pageerror',e=>console.error(e));p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,500))})
  await p.goto(require('url').pathToFileURL(path.resolve('check/drive.html')).href)
  await p.waitForTimeout(1800);await p.evaluate(()=>window.prepare())
  for(let i=0;i<840;i++){
   const [speed,d,img]=await p.evaluate(n=>window.advance(n),i)
   const buf=Buffer.from(img,'base64')
   if(i%120===0){console.log(i,speed,d);fs.writeFileSync('check/run'+i+'.jpg',buf)}
   if(!proc.stdin.write(buf))await new Promise(resolve=>proc.stdin.once('drain',resolve))
  }
  proc.stdin.end()
  const audio=await p.evaluate(()=>window.trackAudio())
  fs.writeFileSync('check/drive.raw',Buffer.from(audio,'base64'))
  if(await finished)throw Error('Encoding failed')
  execFileSync('ffmpeg',['-loglevel','error','-y','-i','check/run.mp4','-f','f32le','-ar','48000','-ac','1','-i','check/drive.raw','-af','afade=t=in:d=0.1,afade=t=out:st=13.55:d=0.45','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart','实机截图/ASTRA-05.mp4'],{windowsHide:true})
 }finally{if(!proc.stdin.writableEnded)proc.stdin.end();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
