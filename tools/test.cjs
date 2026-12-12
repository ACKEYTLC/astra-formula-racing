const {chromium}=require('playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files','--disable-background-timer-throttling']})
try{
 const p=await b.newPage({viewport:{width:1440,height:810}})
 p.on('console',m=>console.log(m.text().slice(0,300)))
 p.on('pageerror',m=>console.error(m))
 await p.goto(require('url').pathToFileURL(require('path').resolve('Astra/resources/app/index.html')).href)
 const shot=async(file,delay=800)=>{await p.waitForTimeout(delay);await p.screenshot({path:'check/'+file+'.jpg',quality:92})}
 await shot('menu',2600)
 await p.keyboard.press('Enter');await p.keyboard.down('w')
 await shot('race',1800)
 await shot('dash',6100)
 await p.keyboard.press('c');await shot('tv')
 await p.keyboard.press('c');await shot('cockpit')
 await p.keyboard.press('Escape');await shot('pause')
}finally{await b.close()}
})()
