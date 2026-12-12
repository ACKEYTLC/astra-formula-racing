const fs=require('node:fs'),out='Astra/resources/app/'
fs.mkdirSync('check',{recursive:true})
for(const doc of ['试玩说明.md','素材来源.md']){
 fs.mkdirSync('Astra',{recursive:true})
 fs.copyFileSync(doc,'Astra/'+doc)
}
fs.mkdirSync(out,{recursive:true})
for(const f of ['index.html','style.css','desktop.cjs'])fs.copyFileSync('src/'+f,out+f)
fs.writeFileSync(out+'package.json',JSON.stringify({name:'astra-racing',version:'0.5.0',main:'desktop.cjs'}))
fs.cpSync('assets',out+'assets',{recursive:true})
for(const [name,path] of [['barlow','barlow-latin-700-normal'],['cond','barlow-condensed-latin-800-italic']]){
 const dir='node_modules/@fontsource/'+(name==='cond'?'barlow-condensed':'barlow')
 fs.copyFileSync(dir+'/files/'+path+'.woff2',out+name+'.woff2')
 fs.copyFileSync(dir+'/LICENSE',out+name+'-LICENSE.txt')
}
fs.copyFileSync('node_modules/three/LICENSE',out+'three-LICENSE.txt')
require('esbuild').buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,outfile:out+'bundle.js'})
