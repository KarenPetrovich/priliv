import {T,U,V,pi,tau,sin,cos,clamp,smooth,damp,grid,mesh} from '../src/lib.js'
import {manta} from '../src/manta.js'
import {coast} from '../src/coast.js'
import {particles} from '../src/life.js'
import {createView} from '../src/sky.js'

const $=s=>document.querySelector(s)
const pausedAtStart=matchMedia('(prefers-reduced-motion: reduce)').matches
let frozen=pausedAtStart
function icon(btn,paused,what){
 btn.querySelector('use').setAttribute('href',paused?'#start':'#pause')
 btn.ariaLabel=btn.title=(paused?'Продолжить ':'Остановить ')+what
}
function option(id,apply){
 const b=$(id)
 b.onclick=()=>{
  b.ariaPressed=String(b.ariaPressed!=='true')
  apply(b.ariaPressed==='true')
  requestFrame(true)
 }
}
function freeze(value){
 frozen=value
 icon($('.freeze'),frozen,'анимацию')
 syncWingIcon()
 requestFrame(true)
}
$('.freeze').onclick=()=>freeze(!frozen)
let wingStopped=false
function syncWingIcon(){icon($('.strip .toggle'),frozen||wingStopped,'взмах')}

// Each panel shares the game code but has its own camera and clock.
// Only draw visible scenes. WebGL contexts are created on first approach.
const panels=new Map()
let rendering=false,previous=0
function requestFrame(refresh=false){
 if(refresh)for(const p of panels.values())p.dirty=true
 if(rendering||document.hidden)return
 rendering=true
 requestAnimationFrame(tick)
}
function tick(ms){
 rendering=false
 const dt=frozen||!previous?0:clamp((ms-previous)*.001,0,.05)
 previous=ms
 let moving=false
 for(const [canvas,panel] of panels){
  if(!panel.visible)continue
  if(!panel.instance){
   try{panel.instance=panel.make(canvas)}
   catch(error){fallback(error);return}
   panel.resized=true
  }
  const scene=panel.instance
  if(panel.resized){
   const {width,height}=canvas.getBoundingClientRect()
   scene.resize(width,height)
   panel.resized=false
   panel.dirty=true
  }
  const active=!frozen&&!(scene.stopped?.())
  if(active||panel.dirty){
   scene.draw(active?dt:0)
   panel.dirty=false
  }
  moving||=active
 }
 if(moving)requestFrame()
 else previous=0
}
const observer=new IntersectionObserver(entries=>{
 for(const entry of entries){
  const panel=panels.get(entry.target)
  panel.visible=entry.isIntersecting
  panel.dirty=true
 }
 requestFrame()
})
const resize=new ResizeObserver(entries=>{
 for(const {target} of entries)panels.get(target).resized=true
 requestFrame()
})
function register(id,make){
 const canvas=$(id)
 panels.set(canvas,{make})
 observer.observe(canvas)
 resize.observe(canvas)
}
function fallback(error){
 console.warn(error)
 resize.disconnect()
 observer.disconnect()
 document.body.classList.add('static')
 $('#unavailable').hidden=false
 for(const c of panels.keys()){
  const image=new Image()
  image.src=posters[c.id]
  image.id=c.id
  image.alt=c.id==='silk'?'Скат в повороте с тремя изогнутыми лентами':c.ariaLabel||''
  c.replaceWith(image)
 }
 panels.clear()
}
document.addEventListener('visibilitychange',()=>{
 previous=0
 if(!document.hidden)requestFrame(true)
})
function clock(t,power=0,dist=0){
 U.time.value=t
 U.power.value=power
 U.travel.value=dist
 U.pulse.value=.18+.13*sin(t*4)
}

// Full scene from the main menu. The lighting presets use the game's
// continuous night and dawn uniforms, so even the reflections change.
function sea(canvas){
 const view=createView(canvas)
 const {world,camera}=view
 const terrain=coast(world),ray=manta(world),dust=particles(world)
 const buttons=[...document.querySelectorAll('.light button')]
 let choice=0,night=0,dawn=.27,t=1,phase=2.2,compact=false,reset=true
 buttons.forEach((b,i)=>b.onclick=()=>{
  choice=i
  buttons.forEach((btn,j)=>btn.ariaPressed=String(i===j))
  requestFrame(true)
 })
 function size(w,h){
  compact=w<=710
  view.resize(1,w,h)
  reset=true
 }
 function draw(dt){
  t+=dt
  phase+=dt*(2.42+.32*sin(t*1.32))
  night=damp(night,choice===1?1:0,4.2,frozen?8:dt)
  dawn=damp(dawn,[.27,0,1][choice],4.2,frozen?8:dt)
  clock(t)
  view.light(night,dawn,t)
  const aspect=camera.aspect
  const factor=compact?Math.min(1.05,aspect*.96):clamp(aspect*.534,.74,1.18)
  const x=compact?0:Math.min(4.62,aspect*1.95)
  ray.o.scale.setScalar(factor)
  ray.o.position.set(x+.16*sin(.53*t),5.71+.19*sin(phase-.61),.15)
  ray.o.rotation.set(-.19+.051*sin(t*1.41),2.44+.16*sin(t*.53),.5+.115*sin(t*1.26),'YXZ')
  U.hero.value.copy(ray.o.position)
  ray.update(t,dt,phase,0,.79,1.42,reset)
  camera.position.set(0,7.46+.12*sin(t*.84),9.3)
  camera.rotation.set(compact?-.204:-.19,0,0,'YXZ')
  terrain(0,t,true,0)
  dust.update(dt,ray.o.position,true,false,t,reset)
  view.render()
  reset=false
 }
 return {resize:size,draw}
}

// Orthographic views keep apparent scale constant when the body bends.
function studio(canvas,span){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.outputColorSpace=T.LinearSRGBColorSpace
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-span/2,span/2,1,-1,.1,80)
 const ray=manta(scene)
 function size(w,h){
  const k=Math.min(devicePixelRatio*1.55,2)
  renderer.setSize(Math.round(w*k),Math.round(h*k),false)
  camera.top=.5*span*h/w
  camera.bottom=-camera.top
  camera.updateProjectionMatrix()
 }
 function paint(t){
  clock(t)
  U.night.value=U.dawn.value=0
  U.sun.value.set(-.32,.74,-.84).normalize()
  renderer.render(scene,camera)
 }
 return {scene,ray,camera,paint,resize:size}
}
function wing(canvas){
 const view=studio(canvas,9.12)
 const {scene,ray,camera,paint}=view
 // The tail and contrails are independent, world-space objects.
 scene.clear()
 scene.add(ray.o)
 // Orbit independently of the animation clock, including on a frozen pose.
 const angle=$('#angle'),degrees=$('#degrees')
 function orbit(deg){
  const a=deg*pi/180,side=Math.abs(sin(a))
  camera.position.set(9.6*sin(a),5.9-2.95*side,-9.6*cos(a))
  camera.lookAt(0,0,0)
  // Give the nearer fin room as it swings towards the camera.
  camera.zoom=1/(1+.38*side+.14*Math.max(0,-cos(a))**2)
  camera.updateProjectionMatrix()
 }
 function changeView(next){
  angle.value=String(Math.round(next))
  degrees.value=angle.value+'°'
  angle.setAttribute('aria-valuetext',degrees.value)
  orbit(angle.valueAsNumber)
  panels.get(canvas).dirty=true
  requestFrame()
 }
 angle.oninput=()=>changeView(angle.valueAsNumber)
 $('#front').onclick=()=>changeView(0)
 let drag=null
 canvas.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,angle:angle.valueAsNumber}
 }
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const yaw=drag.angle+(e.clientX-drag.x)*360/canvas.clientWidth
  changeView(yaw-360*Math.floor((yaw+180)/360))
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(drag?.id===e.pointerId)drag=null
 }
 const body=ray.o.children[0]
 // A coarser overlay follows exactly the same vertex shader and uniforms.
 const columns=52,rows=28
 const net=mesh(body,grid(columns,rows,(u,v)=>[2*u-1,v*tau,0]),new T.ShaderMaterial({
  uniforms:body.material.uniforms,vertexShader:body.material.vertexShader,
  fragmentShader:'void main(){gl_FragColor=vec4(.54,1.,.96,.81);}',
  side:T.DoubleSide,transparent:true,wireframe:true,depthWrite:false
 }))
 net.frustumCulled=false
 net.visible=false
 // Highlight actual grid vertices on both fins. Reuse the game's vertex
 // shader so the dots stay on the same intersections at every phase.
 const row=5,indices=[]
 for(let offset=4;offset<columns/2;offset+=3){
  const center=row*(columns+1)+columns/2
  indices.push(center-offset,center+offset)
 }
 const samples=new T.BufferGeometry()
 samples.setAttribute('position',net.geometry.attributes.position)
 samples.setIndex(indices)
 const diameter={value:14}
 const markers=new T.Points(samples,new T.ShaderMaterial({
  uniforms:{...body.material.uniforms,diameter},
  vertexShader:`#define main deform
   ${body.material.vertexShader}
   #undef main
   uniform float diameter;
   void main(){deform();gl_Position.z-=.004*gl_Position.w;gl_PointSize=diameter;}`,
  fragmentShader:`void main(){
   float r=2.*length(gl_PointCoord-.5);
   vec3 tint=mix(vec3(1.,.806,.309),vec3(.024,.081,.15),smoothstep(.59,.73,r));
   gl_FragColor=vec4(tint,1.-smoothstep(.78,.97,r));
  }`,
  transparent:true,depthWrite:false
 }))
 markers.frustumCulled=false
 markers.renderOrder=1
 net.add(markers)
 const opaque=body.material
 const blue=new T.ShaderMaterial({
  uniforms:opaque.uniforms,vertexShader:opaque.vertexShader,
  fragmentShader:'varying vec3 wp;void main(){vec3 n=normalize(cross(dFdx(wp),dFdy(wp))); gl_FragColor=vec4(vec3(.016,.09,.19)+.13*abs(n.y),1.);}',
  polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2,side:T.DoubleSide
 })
 option('#wire',value=>{
  net.visible=value
  body.material=value?blue:opaque
 })
 let phase=.8,last=-1,ready=false
 const frames=Array.from({length:6},(_,i)=>{
  const button=document.createElement('button')
  button.title=button.ariaLabel='Момент взмаха '+(i+1)+' из 6'
  const img=document.createElement('canvas')
  img.width=234
  img.height=100
  button.append(img)
  $('#poses').append(button)
  button.onclick=()=>{
   wingStopped=true
   phase=tau*i/6
   syncWingIcon()
   requestFrame(true)
  }
  return {button,img}
 })
 $('.strip .toggle').onclick=()=>{
  wingStopped=!(wingStopped||frozen)
  if(frozen)freeze(false)
  syncWingIcon()
  requestFrame(true)
 }
 function pose(p){
  diameter.value=clamp(canvas.width*.017,11,23)
  ray.update(p,0,p,0,.95,1.42,true)
  paint(p)
 }
 function draw(dt){
  if(!ready){
   orbit(0)
   for(let i=0;i<frames.length;i++){
    const {img}=frames[i]
    pose(tau*i/6)
    img.getContext('2d').drawImage(canvas,0,0,img.width,img.height)
   }
   orbit(angle.valueAsNumber)
   ready=true
  }
  phase=(phase+dt*1.75)%tau
  const index=Math.round(phase*6/tau)%6
  if(last!==index){
   frames.forEach(({button},j)=>button.ariaPressed=String(index===j))
   last=index
  }
  pose(phase)
 }
 return {resize:view.resize,draw,stopped:()=>wingStopped}
}

function silk(canvas){
 const view=studio(canvas,14.95)
 const {scene,ray,camera,paint}=view
 camera.position.set(0,12,1)
 camera.lookAt(0,0,0)
 const strips=scene.children.filter(o=>o.material?.uniforms?.tail)
 const trails=scene.children.filter(o=>o.material?.blending===T.AdditiveBlending)
 // Mark the midpoints of the actual pairs of ribbon vertices.
 const markers=new T.InstancedMesh(new T.SphereGeometry(.052,8,6),new T.MeshBasicMaterial({color:0x9ffffe,depthTest:false}),strips.length*53)
 scene.add(markers)
 markers.renderOrder=10
 markers.frustumCulled=false
 markers.visible=false
 const pos=V(),tmp=V(),matrix=new T.Matrix4()
 function showLinks(){
  let index=0
  for(const strip of strips){
   const attr=strip.geometry.attributes.position
   for(let j=0;j<attr.count;j+=2){
    pos.fromBufferAttribute(attr,j).lerp(tmp.fromBufferAttribute(attr,j+1),.5)
    markers.setMatrixAt(index++,matrix.makeTranslation(pos.x,pos.y,pos.z))
   }
  }
  markers.instanceMatrix.needsUpdate=true
 }
 option('#links',state=>markers.visible=state)
 let t=1,y=0,target=null,drift=0,first=true
 function move(n){
  target=clamp(n,-1,1)
  if(frozen)freeze(false)
  requestFrame()
 }
 function steer(e){
  const r=canvas.getBoundingClientRect()
  move(1-2*(e.clientY-r.top)/r.height)
 }
 canvas.onpointermove=e=>{if(!frozen)steer(e)}
 canvas.onpointerdown=steer
 canvas.onpointerleave=canvas.onpointercancel=canvas.onblur=()=>target=null
 canvas.onkeydown=e=>{
  if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return
  e.preventDefault()
  const direction=e.key==='ArrowUp'?1:-1
  move(e.key==='Home'?-1:e.key==='End'?1:(target??(y/1.29))+direction*.27)
 }
 function step(dt){
  t+=dt
  const goal=target===null?1.08*sin(t*2.35):target*1.29
  const old=y
  y=damp(y,goal,6.6,dt)
  drift=damp(drift,clamp((y-old)/Math.max(dt,.001)*.083,-.52,.52),7,dt)
  const phase=t*3.1
  ray.o.position.set(-3.2,.12*cos(phase),-y)
  ray.o.rotation.set(-.02,pi/2-drift,1.02+.18*smooth(.42,1.25,Math.abs(y))-.14*drift,'YXZ')
  ray.update(t,dt,phase,-.42*drift,.34,8,first)
  first=false
 }
 function draw(dt){
  if(first)for(let i=0;i<50;i++)step(1/60)
  if(dt)step(dt)
  for(const trail of trails)trail.visible=false
  if(markers.visible)showLinks()
  canvas.setAttribute('aria-valuenow',Math.round(50+y*50/1.29))
  paint(t)
 }
 return {resize:view.resize,draw}
}

// The roll lasts 1.14 seconds in game time. Keep real vertex histories
// while slowing the simulation down, including the sparks and ribbons.
function roll(canvas){
 const view=createView(canvas)
 const {world,camera}=view
 const terrain=coast(world),ray=manta(world),sparks=particles(world)
 const glitter=world.children.find(o=>o.isPoints&&o.geometry.hasAttribute('scale'))
 let t=0,phase=.24,age=0,slow=true,first=true,preview=true,level=0
 const duration=1.14
 function step(dt){
  t+=dt
  if(age>=2.62)age=0
  level=sin(pi*clamp(age/duration))
  const bank=tau*smooth(0,duration,age)
  const dist=t*24
  phase+=dt*(3.75+2.35*level+.32*sin(1.32*t))
  const p=ray.o.position
  p.set(0,5.7+.104*sin(phase-.61)+.32*level,-dist)
  ray.o.rotation.set(.047*cos(phase)-.056,0,bank+.062*sin(t*1.61),'YXZ')
  ray.o.scale.setScalar(.78)
  ray.update(t,dt,phase,0,.98+level*.58,24,first,level)
  camera.position.set(-6.3,p.y+2.55,9.4-dist)
  camera.lookAt(0,p.y+.04,2.1-dist)
  camera.fov=40+level*8
  camera.updateProjectionMatrix()
  terrain(dist,t,false,0)
  if(first)sparks.update(0,p,false,false,0,true)
  if(age===0)sparks.burst(p,108,1.31,'ice')
  sparks.update(dt,p,false,level>.04,0,false)
  // The game's point sprites use pixel sizes for a full desktop viewport.
  const {attributes,drawRange}=glitter.geometry
  for(let i=0;i<drawRange.count;i++)attributes.scale.array[i]*=canvas.height/850
  first=false
  age+=dt
 }
 function draw(dt){
  if(preview){
   for(let i=0;i<34;i++)step(1/60)
   preview=false
  }
  const d=dt*(slow?.5:1)
  if(d>0){
   const n=Math.ceil(d*60)
   for(let i=0;i<n;i++)step(d/n)
  }
  clock(t,level,t*24)
  view.light(1,0,t)
  U.hero.value.copy(ray.o.position)
  view.render()
 }
 option('#slow',state=>slow=state)
 option('#sparks',state=>glitter.visible=state)
 $('#restart').onclick=()=>{
  age=0
  t=0
  phase=.24
  first=true
  step(1/60)
  if(frozen)freeze(false)
  requestFrame()
 }
 return {resize:(w,h)=>view.resize(2,w,h),draw}
}
register('#sea',sea)
register('#wing',wing)
register('#silk',silk)
register('#roll',roll)
freeze(frozen)
