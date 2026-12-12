const {chromium}=require('playwright-core')
const code=require('fs').readFileSync('src/main.js','utf8')+`
window.showcase=(track,distance,view,rotation)=>{
 if(index!==track)load(track)
 if(view===-1){menu();angle=rotation}
 else{start();count=0;mode='race';cam=view;c.s=distance;ai=[];raceTime=12;$('lamps').innerHTML='';hud();picture(0,{},performance.now()/1000);mode='freeze'}
}`
let result=require('esbuild').buildSync({stdin:{contents:code,resolveDir:require('path').resolve('src')},write:false,bundle:true})
;(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('console',m=>console.log(m.text().slice(0,300)))
 p.on('pageerror',m=>console.error(m))
 require('fs').writeFileSync('check/preview.js',result.outputFiles[0].contents)
 require('fs').writeFileSync('check/preview.html',require('fs').readFileSync('src/index.html','utf8').replace('<head>','<head><base href="../Astra/resources/app/">').replace('bundle.js','../../../check/preview.js'))
 await p.goto(require('url').pathToFileURL(require('path').resolve('check/preview.html')).href)
 for(let [track,dist,cam,rotation] of [[0,0,-1,-.3],[0,18,3],[0,200,2],[0,342,0],[0,410,1],[0,670,0],[1,0,-1,0],[1,310,0],[1,990,1],[2,0,-1,1.5],[2,605,0],[2,245,2]]){
 await p.evaluate(a=>window.showcase(...a),[track,dist,cam,rotation])
 await p.waitForTimeout(cam===-1?1700:250)
 await p.screenshot({path:'check/s'+track+'_'+dist+'.jpg',quality:92})
 }
}finally{await b.close()}
})()
