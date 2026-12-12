const {chromium}=require('playwright-core'),path=require('path'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']})
 try{
 const p=await b.newPage({viewport:{width:1536,height:864}}),errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,1500));errors.push(m.text())}})
 await p.goto(require('url').pathToFileURL(path.resolve('Astra/resources/app/index.html')).href)
 const shot=async(file,ms=1150)=>{await p.waitForTimeout(ms);await p.screenshot({path:'check/'+file+'.jpg',quality:95})}
 await p.waitForSelector('#load',{state:'hidden',timeout:15000})
 await shot('menu06',2100)
 await p.locator('#skill').click();await p.locator('#rules').click()
 for(let i=1;i<=5;i++)await p.keyboard.press('t')
 await shot('storm',2300)
 await p.keyboard.press('Enter');await p.keyboard.down('w');await p.keyboard.press('c')
 await p.waitForSelector('#lamps:empty',{state:'attached'})
 await shot('wetRoof',2850)
 await p.keyboard.press('c');await shot('drivingRain',860)
 await p.keyboard.up('w');await p.keyboard.press('Escape')
 await p.locator('#panel button').last().click()
 await p.keyboard.press('ArrowLeft');await p.keyboard.press('t')
 await shot('autoRain',1700)
 await p.keyboard.press('t');await shot('forestSunny',1500)
 assert.equal(await p.locator('#weather b').innerText(),'晴天');assert.equal(errors.length,0)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
