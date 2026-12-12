import {RGBELoader} from 'three/addons/loaders/RGBELoader.js'
import {FloatType} from 'three'
import fs from 'node:fs'
for(let f of fs.readdirSync('assets').filter(s=>s.endsWith('hdr'))){
const {width:w,height:h,data}=new RGBELoader().setDataType(FloatType).parse(fs.readFileSync('assets/'+f).buffer)
let max=0,at=0,avg=0
for(let i=0;i<w*h/2;i++){let v=data[4*i+1];if(v>max){max=v;at=i};avg+=Math.min(100,v)}
console.log(f,max,at%w/w,Math.floor(at/w)/h,avg*2/w/h)
}
