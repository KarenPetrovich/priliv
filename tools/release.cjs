const {strict:assert}=require('node:assert')
module.exports=async(p,shot)=>{
 p.setDefaultTimeout(4000)
 const click=k=>p.locator('[data-act="'+k+'"]:visible').first().click()
 const key=k=>p.keyboard.press(k)
 await p.waitForTimeout(740)
 await shot('release-menu')
 await click('settings');await p.waitForTimeout(400);await shot('release-settings')
 await p.locator('#content [data-act=back]').click()
 await click('play')
 await p.waitForTimeout(2650)
 await key('Escape')
 await click('settings')
 const paused=await p.locator('#clock').textContent()
 await p.waitForTimeout(1960)
 await key('Escape')
 await click('resume')
 await p.waitForTimeout(135)
 assert.equal(await p.locator('#clock').textContent(),paused)
 await key('Escape')
 await click('menu')
 await key('m')
 // Exercise the standalone build only through its UI. Sample the center of the next ring
 // from a separate development build to generate a sequence of mouse positions.
 const src=await p.context().browser().newPage()
 await src.goto(require('url').pathToFileURL(require('path').resolve('work/debug.html')).href)
 await src.waitForTimeout(940)
 await src.locator('button[data-act=play]').click()
 await src.waitForTimeout(300)
 const course=await src.evaluate(()=>test.route())
 assert.equal(course.filter(o=>o.kind==='gate').length,45)
 await src.close()
 await p.bringToFront()
 await click('play')
 const start=Date.now()
 assert.equal(await p.locator('#clock').textContent(),'1:30')
 await p.evaluate(route=>{
  const coord=(axis,length)=>{
   let a=-1,b=1
   for(let i=0;i<16;i++){
    const u=(a+b)/2
    if(u*(1.3-.3*u*u)>axis)b=u
    else a=u
   }
   return (1+a)*(length-1)/2
  }
  let rings=route.filter(o=>o.kind==='gate')
  let mines=route.filter(o=>o.forced),rolls=0,n=0,stalls=0
  let prev=performance.now(),start=prev
  window.perf=()=>({n,hz:n/((prev-start)*.001),stalls,rolls,dt:(prev-start)/1000})
  function frame(){
   if(!document.querySelector('#overlay').hidden)return
   const ms=performance.now(),t=(ms-start)/1000
   if(ms-prev>48)stalls++
   prev=ms;n++
   const gate=rings.find(o=>o.t>t-.09)
   if(gate&&t>1.8){
    const x=coord(gate.x/11,innerWidth),y=coord((6.27-gate.y)/4.89,innerHeight)
    window.dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y}))
   }
   if(mines[rolls]&&mines[rolls].t-t<.37){
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'Space'}))
    rolls++
   }
   requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 },course)
 for(let t of [3,13,31,33,49,58,67,75,84,87,89]){
  await p.waitForTimeout(Math.max(0,t*1000-(Date.now()-start)))
  await shot('flight-'+t)
  if(t===33||t===58)assert.match(await p.locator('#callout').textContent(),t===33?/Затмение/:/Восход/)
  console.log(t,await p.locator('#clock').textContent(),await p.locator('#combo').textContent())
 }
 await p.waitForSelector('#overlay:not([hidden])',{timeout:4500})
 let elapsed=(Date.now()-start)/1000
 await p.waitForTimeout(560)
 await shot('release-result')
 console.log('Elapsed',elapsed,await p.evaluate(()=>perf()),await p.locator('#panel').innerText())
 assert(elapsed>=89.8&&elapsed<91.3)
 assert.match(await p.locator('.stats').innerText(),/45 \/ 45/)
 assert.equal(await p.locator('#heading').textContent(),'Небо твоё')
 await click('play');assert.equal(await p.locator('#score').textContent(),'0')
 await key('Escape');await click('menu')
 console.log('OK')
}
