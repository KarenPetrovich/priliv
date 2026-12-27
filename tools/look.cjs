const path=require('path')
if(require('fs').existsSync('work/browsers'))process.env.PLAYWRIGHT_BROWSERS_PATH=path.resolve('work/browsers')
const pw=require('playwright')
const [name='chrome',cmd='menu',size='1440x810']=process.argv.slice(2)
;(async()=>{
let firefox=name==='firefox'
let browser=await (firefox?pw.firefox:pw.chromium).launch(firefox?{firefoxUserPrefs:{'webgl.force-enabled':true,'webgl.disabled':false}}:{channel:'chrome',args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
const [width,height]=size.split('x').map(Number)
let page=await browser.newPage({viewport:{width,height}})
page.on('pageerror',e=>console.log('ERROR',e.message))
page.on('console',m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,1300))})
await page.goto(require('url').pathToFileURL(path.resolve((cmd==='final'||cmd==='release')?'docs/index.html':'work/debug.html')).href,{timeout:30000})
await page.waitForTimeout(500)
console.log(await page.evaluate(()=>{let gl=document.querySelector('canvas').getContext('webgl2');return gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL)}))
const shot=async label=>{await page.screenshot({path:'work/'+name+'-'+label+'.png'})}
await shot('menu')
if(cmd!=='menu' && cmd!=='final'){
 const fn=require('./'+cmd+'.cjs');await fn(page,shot)
}
}finally{await browser.close()}
})().catch(err=>{console.error(err.message);process.exit(1)})
