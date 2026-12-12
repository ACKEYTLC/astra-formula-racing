const {chromium}=require('playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']})
try{
 let p=await b.newPage()
 await p.goto(require('url').pathToFileURL(require('path').resolve('Astra/resources/app/index.html')).href)
 const state=async k=>{if(k)await p.keyboard.press(k);console.log(k,await p.locator('#venue').textContent())}
 await state();await state('Enter');await p.keyboard.down('w');await p.waitForTimeout(500)
 await state('c');await state('c');await p.keyboard.up('w');await state('Escape')
 await p.locator('#panel button').last().click()
 await state();await state('ArrowRight');await state('e');await state('ArrowUp')
}finally{await b.close()}
})()
