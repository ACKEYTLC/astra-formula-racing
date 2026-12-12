const fs=require('fs'),path=require('path'),{chromium}=require('playwright-core')
const code=`import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {car} from './model.js'
import {telemetry} from './display.js'
const model=car(6,true);model.conditions({wet:true,rain:1,weather:5})
const {root,wheels,paint,o,wheel,head,dash}=model
telemetry(dash,{gear:5,rpm:13800,v:65,ers:87,tyre:92},2)
root.name='AR-27';o.name='Monocoque and aero';paint.name='Midnight Gold';wheel.name='Control wheel';head.name='Helmet'
for(let {front,pivot,tire} of wheels){
 pivot.name=(front?'Front':'Rear')+(pivot.position.x>0?' Right':' Left')
 tire.name=pivot.name+' wet'
}
root.children.filter(a=>a.isMesh).forEach(a=>root.remove(a))
window.exportModel=async()=>{
 let data=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:true})
 let blob=new Blob([data])
 let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='AR27-v06.glb';a.click()
}`
let script=require('esbuild').buildSync({stdin:{contents:code,resolveDir:path.resolve('src')},write:false,bundle:true})
fs.writeFileSync('check/export.js',script.outputFiles[0].contents)
fs.writeFileSync('check/export.html','<base href="../"><script src="check/export.js"></script>')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']})
try{
 const p=await browser.newPage()
 p.on('pageerror',console.error)
 await p.goto(require('url').pathToFileURL(path.resolve('check/export.html')).href)
 let download=p.waitForEvent('download')
 await p.evaluate(()=>window.exportModel())
 await (await download).saveAs('model-source/AR27-v06.glb')
}finally{await browser.close()}
})()
