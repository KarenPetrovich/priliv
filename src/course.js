import {T,U,V,color,mesh,group,grid,shader,glow,solid,rng,pi,tau,sin,cos,abs,min,max,mix,smooth,exp,clamp} from './lib.js'
import {DURATION,ECLIPSE,ASCENT,gateTimes} from './flight.js'
export const distance=t=>t*(21+5.04*t/DURATION)
export const altitude=t=>smooth(ASCENT,ASCENT+14,t)*33+smooth(ASCENT+15,DURATION-1,t)*29
export const nightAt=t=>smooth(ECLIPSE-9,ECLIPSE+7,t)*(1-smooth(ASCENT,ASCENT+10,t))
export const dawnAt=t=>smooth(ASCENT+1,ASCENT+14,t)*(1-.34*smooth(DURATION-11,DURATION,t))
export function path(t){
 let f=smooth(3,12,t),k=t+.36*sin(t*.71)
 let x=(6.61*sin(k*.54-2.7)+2.82*sin(k*.92+1))*f
 let y=5.8+(2.97*sin(.81*k)+1.08*cos(1.43*k))*f
 if(t>ECLIPSE){
  const n=smooth(ECLIPSE,ECLIPSE+6,t)
  x=mix(x,7.65*sin(.72*t)+1.86*cos(1.7*t),n)
  y=mix(y,6.17+3.99*cos(.906*t),n)
 }
 if(t>ASCENT-5){
  const n=smooth(ASCENT-5,ASCENT+4,t)
  x=mix(x,8.35*sin(.834*t+.68*sin(t*.72)),n)
  y=mix(y,6.12+3.77*sin(.98*t+sin(t*.72)),n)
 }
 if(t>DURATION-14){
  const n=smooth(DURATION-14,DURATION-4,t)
  x=mix(x,0,n);y=mix(y,7,n)
 }
 return {x,y:y+altitude(t),z:-distance(t)}
}
// The final arc opens into a moving sun dial. Geometry is instanced, including the radial engravings.
export function sunrise(scene){
 const altar=group(scene,0,altitude(DURATION)+7,-distance(DURATION)-18)
 const disk=mesh(altar,new T.PlaneGeometry(125,125),shader(`
 varying vec2 v;
 void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,`
 varying vec2 v;
 uniform float opening;
 void main(){
  vec2 p=v-.5;
  float a=atan(p.y,p.x),r=length(p);
  float q=noise2(vec2(a*17.,time*.9));
  float rays=pow(abs(cos(a*38.-time*.23)),12.)*exp(-r*4.);
  float halo=exp(-abs(r-.165)*36.);
  float flare=exp(-r*4.)*(.46+.47*opening+.32*q+.23*pulse);
  float line=smoothstep(.72,1.,sin(a*24.-r*37.+time*2.7));
  float beams=.83*halo+flare+rays+line*.33*halo;
  vec3 c=mix(vec3(1.,.51,.06),vec3(.94,1.,1.),opening);
  gl_FragColor=vec4(c,beams*(1.-smoothstep(.26,.497,r)));
 }`,{opening:{value:0}},{depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
 const rims=[]
 for(let i=0;i<3;i++){
  const radius=[11,17,23][i]
  const rim=group(altar);rims.push(rim)
  const n=32+i*16
  const obj=new T.InstancedMesh(shard,i===1?gold:gleam,n)
  rim.add(obj)
  for(let j=0;j<n;j++){
   let a=tau*j/n
   let item=new T.Object3D()
   item.position.set(radius*cos(a),radius*sin(a),0)
   item.scale.set(j%4===0?2.16:.79,.25,.76)
   item.rotation.z=a
   item.updateMatrix();obj.setMatrixAt(j,item.matrix)
  }
  mesh(rim,orbit,gleam).scale.setScalar(radius+.19)
  mesh(rim,orbit,white).scale.setScalar(radius-.46)
 }
 return t=>{
  altar.visible=t>DURATION-10
  if(!altar.visible)return
  let k=smooth(DURATION-10,DURATION-4.2,t)
  disk.material.uniforms.opening.value=smooth(DURATION-2.2,DURATION,t)
  altar.scale.setScalar(k*(.97+.026*U.pulse.value))
  rims.forEach((rim,i)=>{
   rim.rotation.set(.19*sin(t*.71+i*1.76),.086*cos(t+i),t*(i%2?.27:-.23))
   rim.position.z=i*3+sin(t*1.23+i)*2
  })
 }
}
export function generate(){
 const items=[],add=(kind,t,x=0,y=0,r=1)=>{
  const p=path(t)
  items.push({kind,t,x:p.x+x,y:p.y+y,z:p.z,r,done:false,success:false})
 }
 gateTimes.forEach((t,i)=>{
  const prev=i?gateTimes[i-1]:1.45
  const gap=t-prev
  const safe=t<ECLIPSE?3.29:t<ASCENT?3.08:2.99
  add('gate',t,0,0,t>=DURATION-5?4.7:safe)
  let steps=gap>3?9:4
  for(let j=1;j<steps;j++)add('spark',prev+gap*j/steps)
  if(t>14&&t<DURATION-8&&gap<3){
   let when=prev+gap*(i%2?.54:.64)
   const {x,y}=path(when),side=x>0?-1:1,up=(y-altitude(when))>6?-1:1
   let forced=(t>18&&i%7===0)||(t>ECLIPSE+5&&i%9===1)
   if(forced&&items.some(o=>o.kind==='mine'&&o.forced&&when-o.t<5.4))forced=false
   if(forced){add('mine',when,0,0,2.1);items.at(-1).forced=true}
   else if(i%3===0){add('mine',when,0,up*4.25,1.57)}
   else {add('mine',when,side*4.63,.65*up,1.64)}
   if(t>ECLIPSE&&i%4!==0)add('mine',when,-side*(4.9+.5*sin(t)),.25,1.55)
   if(t>ASCENT+6&&i%3===1)add('mine',when,side*8.74,.44*up,1.48)
  }
 })
 return items.sort((a,b)=>a.t-b.t)
}
const hot=c=>new T.MeshBasicMaterial({color:color(c).multiplyScalar(1.65),side:T.DoubleSide})
const gleam=hot(0xffbf55),gold=solid(0xffb837),white=hot(0xfff6b3),darkGold=solid(0xb75616)
const circle=new T.TorusGeometry(1,.052,9,92)
const orbit=new T.TorusGeometry(1,.009,5,92)
const shard=new T.OctahedronGeometry(1)
const bandGeo=grid(1,96,(u,v)=>[cos(v*tau)*(1.04-.19*u),sin(v*tau)*(1.04-.19*u),0])
const energy=shader(`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`
 varying vec2 v;
 void main(){
  float a=sin(37.699*v.y+time*3.5);
  gl_FragColor=vec4(1.5,.75+.24*a,.17,(.44+.28*pulse)*(1.-v.x)*(.75+a*.25));
 }`,{},{transparent:true,blending:T.AdditiveBlending,depthWrite:false})
const gateTrim=shader(`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`
 varying vec2 v;
 void main(){
  float a=.5+.5*sin(v.x*50.2655+time*4.);
  vec3 c=mix(vec3(.86,.274,.007),vec3(1.8,1.08,.24),a);
  c+=vec3(.39,.392,.25)*smoothstep(.15,.64,sin(v.y*6.28));
  gl_FragColor=vec4(c,1.);
 }`)
function gate(parent){
 let o=group(parent),rot=group(o)
 const hoop=mesh(o,circle,gateTrim)
 mesh(o,orbit,white).scale.setScalar(.955);mesh(o,bandGeo,energy)
 mesh(o,orbit,gold).scale.setScalar(1.085)
 for(let j=0;j<4;j++){
  const n=group(rot);n.rotation.z=j*pi/2
  const med=mesh(n,shard,darkGold,0,1.052,0)
  med.scale.set(.088,.185,.054)
  mesh(n,shard,white,0,1.052,.044).scale.set(.057,.118,.035)
  glow(n,0,1.018,.101,.75,0xff990e,.78)
 }
 return {o,set(item,t,diff){
  const fade=item.done?1+smooth(0,.35,-diff)*.94:1
  o.scale.setScalar(item.r*fade)
  rot.rotation.z=t*.337+item.t*1.63
  hoop.rotation.z=-t*.22
  o.rotation.y=.097*sin(t*1.8+item.t)
 }}
}
function spark(parent){
 const o=group(parent)
 mesh(o,shard,gleam).scale.set(.39,.68,.39)
 mesh(o,shard,white).scale.set(.228,.846,.228)
 glow(o,0,0,0,3.54,0xffad25,1.05)
 return {o,set(item,t,diff){
  o.rotation.y=t*3.92+item.t
  o.rotation.z=.24*sin(6*t+item.t*4)
  o.scale.setScalar(.83+.14*sin(t*4.72+item.t*6)+U.pulse.value*.13)
 }}
}
const spine=new T.ConeGeometry(.21,1.54,5)
const danger=hot(0xff142c),ink=solid(0x430624),core=solid(0xff0632),dark=solid(0x200e35)
const thornSkin=shader(`varying vec3 n;void main(){
 n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`,`varying vec3 n;void main(){
 gl_FragColor=vec4(mix(vec3(.15,.002,.091),vec3(1.56,.014,.091),pow(1.-abs(n.z),2.)),1.);
}`)
function mine(parent){
 const o=group(parent),spikes=group(o),eye=group(o)
 mesh(o,new T.IcosahedronGeometry(.66,1),thornSkin)
 for(let j=0;j<10;j++){
  const branch=group(spikes);branch.rotation.z=j*tau/10;branch.rotation.y=.4*sin(j*77)
  mesh(branch,spine,j%2?ink:core,0,.58).scale.set(.83,j%2?.84:.68,.83)
  mesh(branch,shard,j%2?danger:dark,0,.86,.032).scale.set(.108,.32,.11)
 }
 mesh(eye,circle,danger,0,0,.34).scale.setScalar(.527)
 mesh(eye,shard,danger,0,0,.652).scale.set(.12,.395,.126)
 glow(eye,0,0,.658,3.66,0xff0623,.73)
 glow(o,0,0,-.4,5.1,0xff0529,.86)
 return {o,set(item,t,diff){
  o.scale.setScalar(item.r*(.88+.06*sin(t*7.+item.t)))
  spikes.rotation.z=t*.76+item.t*2
  spikes.rotation.x=.45*sin(t*1.7+item.t)
  eye.rotation.z=.41*cos(t*2.3+item.t)
 }}
}
export function courseObjects(scene){
 const root=group(scene)
 const pools={mine:Array.from({length:18},()=>mine(root)),gate:Array.from({length:8},()=>gate(root)),spark:Array.from({length:21},()=>spark(root))}
 return (items,t)=>{
  root.visible=!!items
  if(!items)return
  const indices={gate:0,mine:0,spark:0}
  for(let item of items){
   const diff=item.t-t
   if(diff>7.5)break
   if(diff<-.51||item.done&&item.success&&item.kind!=='gate')continue
   const entry=pools[item.kind][indices[item.kind]++]
   if(!entry)continue
   entry.o.position.set(item.x,item.y,item.z)
   entry.o.visible=true;entry.set(item,t,diff)
   entry.o.scale.multiplyScalar(1-smooth(item.kind==='spark'?3.74:4.9,item.kind==='spark'?4.68:6.25,diff))
   if(entry.o.scale.x<.002)entry.o.visible=false
  }
  for(let k in pools)for(let j=indices[k];j<pools[k].length;j++)pools[k][j].o.visible=false
 }
}
