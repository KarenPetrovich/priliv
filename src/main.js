import {U,V,pi,tau,sin,cos,abs,min,max,mix,smooth,clamp,damp,exp} from './lib.js'
import {createView} from './sky.js'
import {manta} from './manta.js'
import {coast} from './coast.js'
import {courseObjects,sunrise,distance,altitude,nightAt,dawnAt,generate,path} from './course.js'
import {DURATION,GOAL,limits,pointAt} from './flight.js'
import {wildlife,particles,crossings} from './life.js'
import {createAudio} from './audio.js'
import {interfaceUI,$,settings} from './ui.js'

function init(){
 const view=createView($('#view')), {camera,world}=view
 camera.rotation.order='YXZ'
 const coastUpdate=coast(world),ray=manta(world),animals=wildlife(world)
 const objects=courseObjects(world),sparks=particles(world),finale=sunrise(world)
 const audio=createAudio(settings)
 const keys=new Set()
 const aim=$('#aim'),projected=V()
 function sight(){
  if(!settings.aim||t<1.65){aim.style.opacity=0;return}
  const target=items.find(a=>!a.done&&a.kind==='gate')
  if(!target){aim.style.opacity=0;return}
  const dt=target.t-t
  const y=hero.y+altitude(target.t)
  aim.classList.toggle('aligned',Math.hypot(target.x-hero.x,target.y-y)<target.r)
  camera.updateMatrixWorld()
  projected.set(hero.x,y,target.z).project(camera)
  aim.style.left=((.5+.5*projected.x)*100)+'%'
  aim.style.top=((.5-.5*projected.y)*100)+'%'
  aim.style.opacity=smooth(.15,.43,dt)*smooth(1.65,2.1,t)*.96
 }
 let mode='menu',last=performance.now(),now=0,t=0,phase=.6,items,stats
 let hero,roll=0,rollSide=1,hit=0,reset=true,freeze=false
 let pending=false,loaded=false,mouseSteering=false
 let lastPointerX=null,lastPointerY=null
 const resize=()=>{
  view.resize(settings.quality)
  // Resizing clears the WebGL framebuffer even when the game clock is stopped.
  if(mode==='pause'||mode==='result')view.render(hit*.84,mode==='result'?.12:0)
 }
 const ui=interfaceUI(audio,{resize,menu,play,resume,pause})
 window.addEventListener('resize',resize)
 resize()
 function menu(){
  mode='menu';keys.clear();items=null;t=0;hit=roll=0
  audio.finish();reset=true;ui.show(true)
 }
 function start(){
  stats={score:0,combo:0,maxCombo:0,gates:0,cool:1.38,broken:0,mult:1,sparks:0,hits:0}
  items=generate()
  hero={x:0,y:5.8,tx:0,ty:5.8,vx:0,vy:0,bank:0,pitch:0}
  keys.clear();mouseSteering=false;roll=hit=t=0;reset=true;mode='play';last=performance.now()
  ui.show(false);ui.tick(0,stats);audio.go();audio.fx('roll')
 }
 async function play(){
  if(pending)return
  pending=true;audio.unlock();await audio.ready;pending=false;start()
 }
 function pause(){
  if(mode!=='play')return
  mode='pause';keys.clear();hero.tx=hero.x;hero.ty=hero.y;ui.pause();audio.suspend()
  document.body.classList.remove('playing')
 }
 function resume(){
  if(mode!=='pause')return
  keys.clear();last=performance.now();audio.resume();ui.hide()
  document.body.classList.add('playing');mode='play'
  document.activeElement?.blur()
 }
 function finish(){
  mode='result';ui.finish(stats);audio.finish();audio.fx('finish')
 }
 function dash(){
  if(mode!=='play'||stats.cool>0)return
  stats.cool=3.6;roll=1.14;rollSide=hero.vx>0?-1:1
  audio.fx('roll');sparks.burst(ray.o.position,108,1.31,'ice')
 }
 function pointer(e){
  // movementX/Y can be zero on re-entry and on fractional mouse movements.
  const {clientX:x,clientY:y}=e
  if(x===lastPointerX&&y===lastPointerY)return
  lastPointerX=x;lastPointerY=y
  if(mode!=='play'||keys.size)return
  mouseSteering=true
  pointAt(hero,x,y,innerWidth,innerHeight)
 }
 window.addEventListener('pointermove',pointer)
 document.documentElement.addEventListener('pointerleave',()=>{lastPointerX=lastPointerY=null})
 document.documentElement.addEventListener('pointerenter',pointer)
 $('#view').addEventListener('pointerdown',e=>{
  if(e.button!==0||mode!=='play')return
  if(e.isTrusted)$('#view').setPointerCapture(e.pointerId)
  dash()
 })
 const directions=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'])
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  let k=e.code
  if(k==='KeyP'){
   if(mode==='play')pause()
   else if(ui.onPauseScreen())resume()
   return
  }
  if(k==='Escape'){
   if(ui.isOpen())ui.command('back')
   else if(mode==='play')pause()
   return
  }
  if(k==='KeyF'||k==='KeyM'){ui.command(k==='KeyF'?'fullscreen':'mute');return}
  if(mode==='menu'&&!ui.isOpen()&&k==='Enter'&&document.activeElement===document.body){ui.command('play');return}
  if(mode!=='play')return
  if(directions.has(k)){
   e.preventDefault()
   if(mouseSteering){hero.tx=hero.x;hero.ty=hero.y;mouseSteering=false}
   keys.add(k)
  }
  if(k==='Space'){e.preventDefault();dash()}
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',pause)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 const held=(s,arrow)=>Number(keys.has('Key'+s)||keys.has('Arrow'+arrow))
 function fly(dt){
  const h=hero
  const dx=held('D','Right')-held('A','Left'),dy=held('W','Up')-held('S','Down')
  if(dx||dy){
   h.tx=clamp(h.tx+dx*dt*14.5,limits.left,limits.right)
   h.ty=clamp(h.ty+dy*dt*10.36,limits.bottom,limits.top)
  }
  const oldX=h.x,oldY=h.y
  const response=mouseSteering?19:11.4
  h.x=damp(h.x,h.tx,response,dt);h.y=damp(h.y,h.ty,response,dt)
  if(dt>0){
   h.vx=damp(h.vx,(h.x-oldX)/dt,11.,dt)
   h.vy=damp(h.vy,(h.y-oldY)/dt,10.,dt)
  }
  h.bank=damp(h.bank,clamp(-h.vx*.052,-1.07,1.07),7,dt)
  h.pitch=damp(h.pitch,clamp(h.vy*.044,-.53,.57),6.3,dt)
 }
 function collisions(){
  for(let item of items){
   if(item.t>t+.1)break
   if(item.done)continue
   let d=Math.hypot(item.x-hero.x,item.y-hero.y-altitude(t))
   let dt=item.t-t
   if(item.kind==='spark'){
    if(d<(roll>0?5.4:2.08)&&abs(dt)<.084){
     item.success=item.done=true;stats.sparks++
     stats.score+=20*stats.mult;audio.fx('spark',stats.sparks)
     sparks.burst(item,33,.21,'gold')
    }else if(dt<-.084)item.done=true
   }else if(item.kind==='gate'&&dt<=0){
    item.done=true
    if(d<=item.r){
     item.success=true;stats.combo++;stats.gates++;stats.maxCombo=max(stats.combo,stats.maxCombo)
     stats.mult=min(5,1+Math.floor(stats.combo/5))
     const points=(d<item.r*.34?250:150)*stats.mult
     stats.score+=points
     audio.fx('gate',stats.combo);sparks.burst(item,144,item.r,'gold')
     ui.pop(stats.gates===GOAL?'Цель достигнута!':(d<item.r*.34?'В центр!  ':'')+'+'+points)
    }else{
     if(stats.combo>2)ui.pop('Серия прервана',true)
     stats.combo=0;stats.mult=1
    }
   }else if(item.kind==='mine'){
    if(Math.hypot(d,item.z+distance(t))<item.r+.47){
     item.done=item.success=true
     if(roll>0){
      stats.broken++;stats.score+=300*stats.mult
      ui.pop('Разбито  +'+300*stats.mult)
      audio.fx('gate',2);sparks.burst(item,120,1.12,'ice')
     }else if(hit<.27){
      hit=1;stats.hits++;stats.combo=0;stats.mult=1
      const penalty=min(150,stats.score)
      stats.score-=penalty
      ui.pop(penalty?'Удар  −'+penalty:'Удар',true)
      audio.fx('hit');sparks.burst(item,125,1,'red')
     }
    }else if(dt<-.123)item.done=true
   }
  }
 }
 function update(dt){
  if(mode!=='play')return
  // The audio clock can run slowly in a muted browser. The flight uses real elapsed time.
  let prev=t
  t=min(DURATION,t+dt)
  let step=t-prev
  // Substep contacts so a short hitch cannot skip a gate or a collectible.
  let steps=max(1,min(90,Math.ceil(step*90))),goal=t
  for(let i=1;i<=steps;i++){
   let h=step/steps;t=prev+i*h
   roll=max(0,roll-h);hit=max(0,hit-h*1.63);stats.cool=max(0,stats.cool-h)
   fly(h);collisions()
  }
  t=goal
  for(let i=0;i<crossings.length;i++)if(prev<crossings[i]-3.2&&t>=crossings[i]-3.2)audio.fx('whale',i)
  ui.tick(t,stats)
 }
 function draw(dt){
  const menu=mode==='menu'
  let a=altitude(t),dist=distance(t),end=smooth(DURATION-2.1,DURATION,t),intro=menu?0:smooth(0,1.8,t)
  const h=hero||{},dashLevel=sin(pi*roll/1.14),screw=smooth(0,1,1-roll/1.14)
  let flick=settings.shake?hit*hit:0
  U.time.value=now;U.travel.value=dist;U.power.value=dashLevel;U.pulse.value=damp(U.pulse.value,audio.pulse(),13,dt)
  view.light(nightAt(t),mix(.27,dawnAt(t),intro),now)
  const px=menu?0:h.x,py=menu?5.8:h.y
  let asp=clamp(camera.aspect/1.78,.57,1.6)
  const turn=menu?0:h.bank
  const glide=smooth(.43,.88,sin(now*.97+sin(now*.33)))*(1.-min(1,abs(turn)+abs(h.pitch||0)+dashLevel))
  phase+=dt*((menu?2.42:3.75)+dashLevel*2.35+abs(turn)*1.24+.32*sin(now*1.32)-1.12*glide)
  let hover=sin(phase-.61)
  let p=ray.o.position
  p.set(mix(2.81*asp+.16*sin(now*.53),px,intro),a+mix(4.98+.24*hover,py+.104*hover,intro)+dashLevel*.32,-dist+mix(.15,0,intro))
  let tilt=turn+.062*sin(now*1.61)+flick*sin(now*40.)*.49
  let pitch=menu?0:h.pitch
  ray.o.rotation.set(
   mix(-.19+.051*sin(now*1.41),pitch+.047*cos(phase)-.056+end*.36,intro),
   mix(2.44+.185*sin(now*.53),turn*.44,intro),
   mix(.54+.13*sin(now*1.26),tilt+rollSide*tau*screw,intro)+.45*sin(intro*pi),'YXZ')
  let scale=mix(min(1.,asp*1.2),.718,intro)
  ray.o.scale.setScalar(scale)
  U.hero.value.copy(p)
  ray.update(now,dt,phase,turn,mix(.79,.98,intro)*(1.-glide*.67)+dashLevel*.58,mix(1.42,24,intro),reset,dashLevel)
  camera.position.set(mix(0,px*.52+flick*.18*cos(now*83.),intro),
   a+mix(7.46+.15*sin(now*.84),6.45+py*.592+flick*.18*sin(now*83.)+end*2,intro),
   -dist+mix(9.3,10.92+end*5,intro)+sin(intro*pi)*1.93)
  camera.rotation.set(mix(-.19,-.214+.029*pitch+.021*sin(t*.45)-.035*end,intro),.024*turn,.075*turn+.032*dashLevel*rollSide+flick*.026*sin(now*73.),'YXZ')
  camera.fov=mix(54,56.5,intro)+dashLevel*13+2.7*sin(intro*pi)
  camera.updateProjectionMatrix()
  if(!menu)sight()
  coastUpdate(dist,now,menu,a);animals(t,dt,menu,now,reset)
  finale(t);objects(items,t);sparks.update(dt,p,menu,dashLevel>.04,t,reset)
  reset=false
  audio.update(smooth(4,1.36,py),dashLevel,t)
  view.render(hit*.84,end*.12+.43*sin(end*pi))
 }
 function loop(ms){
  const elapsed=max(0,(ms-last)/1000),dt=min(elapsed,.066);last=ms
  if(!freeze&&(mode==='play'||mode==='menu')){
   now+=dt
   update(elapsed);draw(dt)
   if(mode==='play'&&t>=DURATION)finish()
  }
  if(!loaded){
   loaded=true;$('#loading').style.opacity=0
   setTimeout(()=>$('#loading').hidden=true,690)
  }
  requestAnimationFrame(loop)
 }
 menu()
 requestAnimationFrame(loop)
 if(DEBUG)window.test={
  route:()=>items.map(({x,y,t,kind,forced})=>({x,y:y-altitude(t),t,kind,forced})),
  film:(startAt,boost=false)=>{
   freeze=true
   if(startAt!==null){
    if(startAt<0)menu()
    else {
     mode='play';t=startAt;stats.cool=0;roll=hit=0
     let v=path(t)
     Object.assign(hero,{x:v.x,y:v.y-altitude(t),vx:0,vy:0,bank:0,pitch:0})
     items=generate()
     for(let q of items)q.done=q.success=q.t<t
    }
    reset=true;now=startAt<0?4.3:startAt;phase=3.1
   }
   if(mode==='play'){
    window.test.follow()
    if(boost)dash()
   }
   now+=1/60;update(1/60);draw(1/60)
   return $('#view').toDataURL('image/jpeg',.965).split(',')[1]
  },
  state:()=>({t,stats,mode,hero,items,phase,now}),
  scene:(v,at,ph=1.45)=>{
   freeze=true
   if(v==='menu'){menu();now=at;phase=ph}
   else{
    mode='play';t=at;now=t;phase=ph
    const p=path(t);Object.assign(hero,{x:p.x,y:p.y-altitude(t),bank:0,pitch:0})
    for(let o of items)o.done=o.success=o.t<t
    ui.tick(t,stats)
   }
   reset=true;draw(0)
  },
  follow:()=>{const p=path(t+.09);hero.tx=p.x;hero.ty=p.y-altitude(t+.09);if(items.some(o=>o.forced&&o.t-t<.37&&o.t>t))dash()},
  skip:v=>{audio.go(v);t=v;items=generate();for(let x of items)x.done=x.t<v;reset=true}
 }
}
try{init()}catch(e){
 console.error(e)
 $('#loading').innerHTML='<div style="letter-spacing:normal">Не удалось запустить игру. Проверьте поддержку WebGL 2 и аппаратное ускорение в браузере.</div>'
}
