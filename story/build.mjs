import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const read = f=>fs.readFileSync(f,'utf8')
const esbuild = process.env.ESBUILD || (fs.existsSync('work/esbuild.exe')?'work/esbuild.exe':process.platform==='win32'?'node_modules/@esbuild/win32-x64/esbuild.exe':'node_modules/.bin/esbuild')
const js=execFileSync(esbuild,['story/story.js','--bundle','--minify','--target=es2020','--legal-comments=inline'],{maxBuffer:10e6,encoding:'utf8'})
const data=(name,mime)=>'data:'+mime+';base64,'+fs.readFileSync(name).toString('base64')
const game=read('src/index.html')
const symbols=['crest','start','pause','star'].map(id=>game.match(new RegExp('<symbol id="'+id+'".*?</symbol>','s'))[0]).join('\n')
const fonts=read('src/style.css').match(/@font-face.*$/gm).join('\n')
const css=(fonts+'\n'+read('story/style.css')).replace(/file\((.*?)\)/g,(_,name)=>'url('+data('assets/'+name,'font/woff2')+')')
const notices=['vendor/LICENSE','assets/cormorant-garamond-LICENSE.txt','assets/manrope-LICENSE.txt'].map(read).join('\n')
const posters=Object.fromEntries(['sea','wing','silk','roll'].map(id=>[id,data('story/posters/'+id+'.webp','image/webp')]))
const page=read('story/index.html')
 .replace('<!--ICON-->',()=>game.match(/<link rel="icon".*?>/)[0])
 .replace('<!--SYMBOLS-->',()=>symbols)
 .replace('/*STYLE*/',()=>css)
 .replace('/*APP*/',()=>'const posters='+JSON.stringify(posters)+';\n'+js)
 .replace('<!--LICENSES-->',()=>'<script type="text/plain" id="licenses">'+notices+'</script>')
fs.mkdirSync('docs/story',{recursive:true})
fs.writeFileSync('docs/story/index.html',page)
console.log('docs/story/index.html  '+Math.round(Buffer.byteLength(page)/1024)+' KiB')
