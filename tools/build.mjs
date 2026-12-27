import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const read = f=>fs.readFileSync(f,'utf8')
const esbuild = process.env.ESBUILD || (fs.existsSync('work/esbuild.exe')?'work/esbuild.exe':process.platform==='win32'?'node_modules/@esbuild/win32-x64/esbuild.exe':'node_modules/.bin/esbuild')
fs.mkdirSync('work',{recursive:true})
fs.mkdirSync('docs',{recursive:true})
const js=execFileSync(esbuild,['src/main.js','--bundle','--minify','--target=es2020','--legal-comments=inline','--define:DEBUG='+process.argv.includes('--debug')],{maxBuffer:10e6,encoding:'utf8'})
const data=(name,mime)=>'data:'+mime+';base64,'+fs.readFileSync('assets/'+name).toString('base64')
const sounds=Object.fromEntries(['tide','whale','boost','sea'].map(k=>[k,data(k+'.mp3','audio/mpeg')]))
let css=read('src/style.css').replace(/file\((.*?)\)/g,(_,name)=>'url('+data(name,'font/woff2')+')')
const notices=['vendor/LICENSE','assets/cormorant-garamond-LICENSE.txt','assets/manrope-LICENSE.txt'].map(read).join('\n')
const page=read('src/index.html').replace('/*STYLE*/',()=>css).replace('/*APP*/',()=>'const tracks='+JSON.stringify(sounds)+';\n'+js).replace('<!--LICENSES-->',()=>'<script type="text/plain" id="licenses">'+notices+'</script>')
fs.writeFileSync(process.argv.includes('--debug')?'work/debug.html':'docs/index.html',page)
