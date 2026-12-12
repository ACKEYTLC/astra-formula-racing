// Fetch the same pinned Windows runtime used by the portable release.
const fs=require('node:fs'),{execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
if(process.platform!=='win32'||process.arch!=='x64')throw Error('Windows x64 and x64 Node.js required')
if(fs.existsSync('Astra/Astra.exe'))process.exit(0)
const file='check/electron-v38.2.0-win32-x64.zip'
fs.mkdirSync('check',{recursive:true})
fs.mkdirSync('Astra',{recursive:true})
const sha='4382b317dbbbc0bbf8a301304749324b88207218aac240b670f1c1247c2a02b0'
const valid=()=>fs.existsSync(file)&&createHash('sha256').update(fs.readFileSync(file)).digest('hex')===sha
if(!valid()){
 execFileSync('curl.exe',['-fL','--retry','3','-o',file,'https://github.com/electron/electron/releases/download/v38.2.0/electron-v38.2.0-win32-x64.zip'],{stdio:'inherit'})
 if(!valid())throw Error('Electron ZIP failed SHA-256 verification')
}
execFileSync('tar.exe',['-xf',file,'-C','Astra'],{stdio:'inherit'})
fs.renameSync('Astra/electron.exe','Astra/Astra.exe')
