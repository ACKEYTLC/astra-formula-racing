const {_electron:electron}=require('playwright-core'),path=require('path')
;(async()=>{
 const app=await electron.launch({executablePath:path.resolve('Astra/Astra.exe'),args:['--user-data-dir='+path.resolve('check/test-profile')],timeout:22000})
 try{
 let p=await app.firstWindow()
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))})
 p.on('pageerror',e=>console.log('ERROR',e.message))
 await p.waitForSelector('#load',{state:'hidden',timeout:12000})
 console.log(await p.evaluate(()=>{let g=document.querySelector('canvas').getContext('webgl2');return [innerWidth,innerHeight,g.drawingBufferWidth,g.drawingBufferHeight,g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)]}))
 const perf=async s=>console.log(s,await p.evaluate(()=>new Promise(resolve=>{
  let ts=[],start=performance.now()
  function cb(time){
    ts.push(time)
    if(time-start<4200)requestAnimationFrame(cb)
    else {
     const frames=ts.slice(1).map((t,i)=>t-ts[i]).sort((a,b)=>a-b)
     resolve({fps:(ts.length-1)*1000/(ts.at(-1)-ts[0]),p95:frames[Math.floor(frames.length*.95)],top:frames.at(-1),speed:document.querySelector('#speed').innerText})
    }
  }
  requestAnimationFrame(cb)
 })))
 const press=k=>p.keyboard.press(k)
 const choose=async name=>{
 for(let i=0;i<3;i++){
  let current=await p.locator('#venue').textContent();console.log('selected',current);if(current===name)return
  await p.locator('#next').click()
 }
 throw new Error('track selection')
 }
 await p.waitForTimeout(2000)
 await perf('menu');await p.screenshot({path:'check/launch.jpg',scale:'css'})
 await press('Enter');await p.keyboard.down('w')
 await p.waitForTimeout(1100);await p.screenshot({path:'check/startLights.jpg',scale:'css'});await p.waitForTimeout(3300);await perf('race');await p.screenshot({path:'check/sprint.jpg',scale:'css'})
 await press('c');await p.waitForTimeout(550);await p.screenshot({path:'check/roof.jpg',scale:'css'});await press('c');await p.waitForTimeout(700);await p.screenshot({path:'check/driver.jpg',scale:'css'});await perf('cockpit');await p.screenshot({path:'check/dashview.jpg',scale:'css'})
 await p.keyboard.up('w');await press('Escape')
 console.log(await p.locator('#heading').textContent())
 await p.locator('#panel button').last().click()
 await choose('赤岩峡谷');await press('e');await press('ArrowUp')
 await p.waitForTimeout(2400);await p.screenshot({path:'check/sunset.jpg'})
 await press('Enter');await p.keyboard.down('w')
 await p.waitForTimeout(10800);await p.screenshot({path:'check/sunsetRace.jpg',scale:'css'})
 await press('t');await p.keyboard.up('w');console.log(await p.locator('#heading').textContent())
 await press('Escape');await choose('雾松高地');await p.waitForTimeout(2200)
 await p.screenshot({path:'check/forest.jpg',scale:'css'})
 await press('ArrowUp');await press('Enter');await p.keyboard.down('w');await press('c');await p.waitForTimeout(4950);await p.screenshot({path:'check/nose.jpg',scale:'css'});await press('c')
 console.log(await p.locator('#temp').textContent());await perf('wet');await p.screenshot({path:'check/wet.jpg',scale:'css'})
 await press('Escape');await p.locator('#panel button').last().click()
 await p.waitForTimeout(700);await press('F2');await p.screenshot({path:'check/settings.jpg',scale:'css'})
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
