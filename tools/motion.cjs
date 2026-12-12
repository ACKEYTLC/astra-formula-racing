const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{chromium}=require('playwright-core')
const code=fs.readFileSync('src/main.js','utf8')+`
window.captureRun=(view,quality,blur)=>{
 config.blur=blur;config.quality=quality;resize()
 cam=view;type(true);start()
 const u={steer:0,gas:1,brake:0,assist:true,boost:false}
 while(mode==='lights'||c.v<232/3.6)tick(1/120,u)
 for(let n=0;n<3;n++){
  tick(1/120,u)
  hud()
  picture(1/120,u,60+n/120)
 }
 mode='hold'
 return [c.v*3.6,c.s]
}
`
let result=require('esbuild').buildSync({stdin:{contents:code,resolveDir:path.resolve('src')},write:false,bundle:true})
fs.writeFileSync('check/motion.js',result.outputFiles[0].contents)
fs.writeFileSync('check/motion.html',fs.readFileSync('src/index.html','utf8').replace('<head>','<head><base href="../Astra/resources/app/">').replace('bundle.js','../../../check/motion.js'))
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']})
 try{
  const p=await b.newPage({viewport:{width:1440,height:810}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
  await p.goto(require('url').pathToFileURL(path.resolve('check/motion.html')).href)
  await p.waitForSelector('#load',{state:'hidden'});await p.waitForTimeout(2200)
  for(let [view,q,blur,tag] of [[0,2,0,'clear'],[0,2,2,'blur'],[2,2,2,'blurDriver'],[3,0,2,'blurFast'],[1,1,1,'blurRoof']]){
   console.log(tag,await p.evaluate(a=>window.captureRun(...a),[view,q,blur]))
   await p.waitForTimeout(170)
   await p.screenshot({path:'check/'+tag+'.jpg',quality:96})
  }
  console.log(errors);assert(!errors.length)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
