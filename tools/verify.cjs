const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('assert')
const code=fs.readFileSync('src/main.js','utf8')+`
window.simulate=()=>{
 let peaks=0,grass=0,collisions=0
 for(let i=0;i<72000&&mode!=='finish';i++){
  const b=c.v>t.at(c.s+c.v*.21).limit*.95
  tick(1/120,{gas:+!b,brake:+b,steer:0,assist:true,boost:c.v>55&&!b&&c.ers>7})
  if(c.dirty)grass+=1/120
  if(c.impact>.19)collisions+=1/120
  peaks=Math.max(peaks,c.v)
 }
 return {track:t.name,mode,peaks:Math.round(peaks*3.6),grass,collisions,laps,rank:$('heading').textContent}
}
window.state=()=>({mode,s:c?.s,v:c?.v,d:c?.d,steer:c?.steer,pad:pad?.id,audio:sound.ctx?.state})
window.checkLaps=()=>{
 const cases=[]
 const idle={steer:0,gas:0,brake:0,assist:false}
 const move=(d,frames)=>{
  c.d=d
  for(let i=0;i<frames;i++)tick(1/120,idle)
 }
 const finishLap=()=>{
  Object.assign(c,{s:(laps.length+1)*t.L-.06,d:0,v:22,heading:0})
  tick(1/120,idle)
  cases.push([laps.at(-1).valid,laps.at(-1).reason,reason,toast])
 }
 type(true);start();mode='race'
 move(9.3,62);move(-10.1,61)
 move(10.5,47);move(0,1);move(-11,46);finishLap()
 c.v=0;move(10.6,48);finishLap()
 reset();finishLap()
 finishLap()
 localStorage.removeItem('best'+index);menu();type(false)
 return cases
}
`
let result=require('esbuild').buildSync({stdin:{contents:code,resolveDir:path.resolve('src')},write:false,bundle:true})
fs.writeFileSync('check/verify.js',result.outputFiles[0].contents)
fs.writeFileSync('check/verify.html',fs.readFileSync('src/index.html','utf8').replace('<head>','<head><base href="../Astra/resources/app/">').replace('bundle.js','../../../check/verify.js'))
;(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',m=>errors.push(m.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 await p.goto(require('url').pathToFileURL(path.resolve('check/verify.html')).href)
 const results=await p.evaluate(()=>window.checkLaps())
 console.log(results)
 assert.deepEqual(results.map(l=>l.slice(0,3)),[[true,'',''],[false,'持续越界',''],[false,'使用回正',''],[true,'','']])
 assert(results[1][3].includes('第 2 圈')&&results[2][3].includes('使用回正')&&!results[2][3].includes('越界'))
 for(let i=0;i<3;i++){
  await p.keyboard.press('Enter')
  const data=await p.evaluate(()=>window.simulate())
  console.log(JSON.stringify(data));assert.equal(data.mode,'finish');assert.equal(data.laps.length,3)
  assert(data.laps.every(l=>l.valid))
  await p.keyboard.press('Escape');await p.keyboard.press('ArrowRight')
 }
 await p.evaluate(()=>{
  window.vibrations=0
  window.testPad={index:0,id:'Simulated',axes:[0],buttons:Array.from({length:16},()=>({value:0})),vibrationActuator:{playEffect:(type,o)=>{if(o.strongMagnitude+o.weakMagnitude>.02)window.vibrations++;return Promise.resolve()}}}
  navigator.getGamepads=()=>[window.testPad]
  window.testPad.buttons[0].value=1;window.testPad.buttons[7].value=.9
 })
 await p.waitForTimeout(6050)
 await p.evaluate(()=>{window.testPad.axes[0]=-.63})
 await p.waitForTimeout(350)
 let result=await p.evaluate(()=>({...window.state(),vibrations:window.vibrations}));console.log(result)
 assert(result.v>0&&result.steer<-.1&&result.vibrations>0)
 await p.evaluate(()=>{navigator.getGamepads=()=>[]})
 await p.waitForTimeout(280)
 assert.equal(await p.evaluate(()=>window.state().mode),'paused')
 console.log('errors',errors);assert(!errors.length)
}finally{await b.close()}
})()
