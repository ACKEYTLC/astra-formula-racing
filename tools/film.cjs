const fs=require('fs'),path=require('path'),{chromium}=require('playwright-core'),{spawn,execFileSync}=require('child_process')
const args=process.argv.slice(2),test=args.includes('--test'),cover=args.includes('--cover'),only=args.filter(v=>/^\d+$/.test(v)).map(Number)
const code=fs.readFileSync('src/main.js','utf8').replace('requestAnimationFrame(frame)','void 0').replace('line(c,config.line);','direct();line(c,config.line);')+'\n'+fs.readFileSync('tools/cameras.js','utf8')
const out=require('esbuild').buildSync({stdin:{contents:code,resolveDir:path.resolve('src')},write:false,bundle:true})
fs.mkdirSync('check/film',{recursive:true})
fs.writeFileSync('check/film.js',out.outputFiles[0].contents)
fs.writeFileSync('check/film.html',fs.readFileSync('src/index.html','utf8').replace('<head>','<head><base href="../Astra/resources/app/">').replace('bundle.js','../../../check/film.js'))
const start=[[35,2.6],[28,-2.6],[21,2.6],[14,-2.6],[7,2.6],[-14,-2.6],[-21,2.6]]
const chase=[[19,1.6],[30,-1.5],[10,-2.45],[-12,2.6],[-24,-1]]
const duel=[[-10,-1],[15,2.45],[32,-1.7],[-22,3.8]]
let cuts=[
 [3,0,5,6,'pit',12,0],[2,0,5,6,'wheel',12,0],[1,0,5,6,'wing',12,0],[2,0,5,6,'helmet',12,0],
 [4,0,1,0,'line',0,0,start,{launch:true}],[4,0,1,0,0,35,34,start],[6,0,1,0,2,139,62,chase],
 [4,0,1,0,'long',350,46,duel,{reach:81,lane:-10.9,slow:.67}],
 [4,0,1,0,'side',465,71,null,{slow:.62}],
 [4,2,4,3,'front',3380,62,duel],[6,2,4,3,1,67,67,chase],[4,2,4,3,'close',364,48,null],
 [4,2,4,3,'chopper',566,46,chase],
 [4,2,5,6,2,12,49,duel],[4,2,5,6,'skid',425,51,null,{slow:.61}],
 [4,2,5,6,'long',190,42,chase,{reach:60,lane:10,slow:.73}],
 [4,1,2,4,'bridge',236,59,chase],[4,1,2,4,3,405,55,duel],[6,1,2,4,2,3550,72,chase],
 [4,1,2,4,'fly',198,72,null],[4,1,2,4,1,873,53,chase],
 [6,1,2,4,'pitExit',8,66,[[14,2.5],[25,-1]]]
]
if(cover)cuts=[
 [4,2,3,3,1,95,69,[[33,-2.2],[58,2.7]]],[4,2,4,3,1,99,67,[[22,-2.4],[47,2.2]]],
 [4,2,3,0,1,3320,74,[[16,2.41],[48,-1.7]]],[4,2,2,3,1,120,70,[[18,-2.4],[37,2.8]]],
 [4,0,4,4,1,115,78,[[23,2.4],[32,-2.3]]],[4,2,3,3,1,98,72,null],
 [4,2,3,3,1,348,62,[[19,-2.35],[35,1.7]]],[4,1,2,0,1,110,76,[[13,2.45],[36,-2.1]]],
 [4,2,3,3,1,117,69,[[5.6,-3.3],[21,1.7],[36,-1]]],
 [4,2,2,3,1,121,73,[[4,-3.35],[18,1.2],[26,-2.3]]],
 [4,2,4,3,1,124,68,[[5,3.25],[24,-.93],[37,1.4]]],
 [4,2,3,3,1,364,62,[[6.4,3.21],[20,-1.5],[31,1.6]]],
 [4,2,2,3,1,192,63,[[8.6,-2.7],[22,1.45],[39,-1.9]]],
 [4,2,3,3,1,161,65,[[9.4,-2.9],[21,1.1],[32,-1.34]]]
]
let beats=0
const reel=cuts.map(([duration,map,sky,paintId,view,at,pace,pack,extra={}],i)=>{
 const start=Math.round(beats*360/11);beats+=duration
 return {map,sky,paintId,view,at,pace,pack,cover,start,length:Math.round(beats*360/11)-start,...extra}
})
console.log('total',beats,Math.round(beats*360/11))
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling']})
 const errors=[]
 try{
  const p=await browser.newPage({viewport:test?{width:960,height:540}:{width:1920,height:1080}})
  p.on('pageerror',e=>{errors.push(e);console.log(e.message)});p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,900))}})
  await p.goto(require('url').pathToFileURL(path.resolve('check/film.html')).href)
  await p.waitForTimeout(1400)
  for(const [i,s] of reel.entries()){
   if(only.length&&!only.includes(i))continue
   await p.evaluate(s=>window.setupShot(s),s)
   const filename='check/film/s'+String(i).padStart(2,'0')
   const proc=(test||cover)?null:spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','15','-pix_fmt','yuv420p',filename+'.mp4'],{stdio:['pipe','inherit','inherit'],windowsHide:true})
   let end=proc&&new Promise(r=>proc.on('close',r)),stats=[]
   try{
    const samples=cover?[2,21,49,75]:[1,Math.floor(s.length*.45),s.length-2]
    for(let f=0;f<s.length;f++){
     const j=samples.indexOf(f),short=test||cover
     if(short&&j<0&&(!samples.includes(f+1)&&!samples.includes(f+2)))continue
     const result=await p.evaluate(([n,skip,store])=>window.drawFrame(n,skip,store),[f,short&&j<0,!short])
     if(!result)continue
     let [img,v,d]=result,buf=Buffer.from(img,'base64')
     if(cover)fs.writeFileSync('check/film/portrait'+String(i).padStart(2,'0')+j+'.jpg',Buffer.from(result[3],'base64'))
     if(j>=0){stats.push([v,d]);fs.writeFileSync((cover?'check/film/cover':test?'check/film/test':'check/film/m')+String(i).padStart(2,'0')+j+'.jpg',buf)}
     if(proc&&!proc.stdin.write(buf))await new Promise(r=>proc.stdin.once('drain',r))
    }
   }finally{if(proc)proc.stdin.end()}
   if(end&&await end)throw Error('Encoding failed')
   if(errors.length)throw errors[0]
   console.log(i,s.view,stats)
   if(proc){
    const audio=await p.evaluate(async()=>{let audio=await window.captureSound();return audio})
    fs.writeFileSync(filename+'.raw',Buffer.from(audio,'base64'))
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
