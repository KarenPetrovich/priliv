import {T,U,V,color,mesh,group,grid,shader,glow,solid,rng,pi,tau,sin,cos,abs,min,max,mix,smooth,exp,clamp} from './lib.js'
import {distance,altitude} from './course.js'
import {manta} from './manta.js'
const whaleVert=`
varying vec3 wp,local;
varying vec2 v;
uniform float phase;
uniform float part;
void main(){
 vec3 p=position;
 v=uv;local=p;
 float z=p.z;
 float bend=phase-z*.159;
 float u=smoothstep(-7.,16.,z);
 if(part==1.)p.y+=sin(phase-.24*abs(p.x))*max(0.,abs(p.x)-2.5)*.49;
 p.y+=sin(bend)*(.33+u*u*3.85);
 p.x+=u*u*1.41*cos(bend*.5);
 wp=(modelMatrix*vec4(p,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
const whaleFrag=`
varying vec3 wp,local;
varying vec2 v;
uniform float part;
void main(){
 if(wp.y<-.3)discard;
 vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
 vec3 eye=normalize(cameraPosition-wp);
 float rim=1.-abs(dot(n,eye));
 vec3 base=mix(vec3(.029,.092,.259),vec3(.039,.35,.485),.44+.48*n.y);
 float h=local.y+.3-.44*sin(local.z*.69)-.22*cos(local.x*2.);
 float line=abs(h);
 if(part==0.){
   float belly=1.-smoothstep(-.05,.08,h);
   float pleats=sin(v.x*163.36+.32*sin(local.z*.78));
   base=mix(base,vec3(.704,.862,.952)*(.97-.19*smoothstep(.71,.98,pleats)),belly);
   if(line<.064)base=vec3(1.34,.759,.204);
   float mouth=abs(local.y+.77+.51*sin((local.z+11.)*.62));
   if(local.z< -4.85&&mouth<.089)base=vec3(.032,.071,.19);
   float e=length(vec2(local.z+6.,local.y+.11));
   if(e<.46)base=vec3(.99,.623,.25);
   if(e<.328)base=vec3(.017,.041,.09);
   if(e<.139)base=vec3(1.65,1.29,.48);
   float curve=abs(abs(local.x)-1.5-.94*sin(local.z*.56));
   if(curve<.086&&local.y>1.45)base=vec3(.34,.95,1.41);
 }else{
   if(abs(v.y-.5)>.398)base=vec3(1.,.823,.41);
   base+=smoothstep(.72,1.,sin(v.x*24.))*vec3(.06,.27,.39);
 }
 vec2 a=vec2(atan(local.y,abs(local.x))*5.,local.z*1.52);
 vec2 p=fract(a)-.5;
 float l=noise2(floor(a)*3.9);
 base+=vec3(.73,1.24,1.42)*step(.72,l)*(1.-smoothstep(.05,.21,length(p)))*step(.33,local.y);
 float lit=.71+.33*n.y+.3*max(0.,dot(n,sun));
 vec3 c=base*lit*(1.-.3*night)+vec3(.33,.85,1.21)*pow(rim,2.7)+vec3(.14,.43,.524)*exp(-abs(wp.y));
 gl_FragColor=vec4(haze(c,wp),1.);
}`
function whale(scene){
 const o=group(scene),phase={value:0}
 const skin=part=>shader(whaleVert,whaleFrag,{phase,part:{value:part}})
 // Separate lofts for pectoral flippers, swept flukes and the ribbed ventral body
 const profile=new T.CatmullRomCurve3([[0,0,-12],[2.43,2.05,-10.51],[3.32,2.92,-7.2],[3.53,3.54,-2.8],[3.14,3.23,1.7],[2.2,2.47,6.1],[1.14,1.53,10],[.45,.64,13.23],[.69,.2,15.08],[0,0,15.84]].map(v=>V(...v)))
 const body=grid(64,92,(u,v)=>{
  const p=profile.getPoint(v)
  return [p.x*cos(tau*u),p.y*sin(tau*u)+.2*sin(v*6.28),p.z]
 })
 mesh(o,body,skin(0))
 for(let s of [-1,1]){
  const fin=grid(40,18,(u,v)=>{
   const w=Math.pow(1-u,.62)*(1+sin(u*pi)*.47)
   return [s*(2.63+u*7.85),-.47-u*1.76+.4*sin(v*pi)*w+.37*sin(u*6.),-3.+u*7.41+(v-.55)*w*3.55+.18*sin(u*44.)*(1-v)]
  })
  const fluke=grid(45,18,(u,v)=>[s*u*7.54,.23*sin(pi*v)+.86*u*u,12.76+u*4.38+v*3.86*(1-u*u)+.56*sin(u*5.)-.66*v*exp(-u*12)])
  mesh(o,fin,skin(1));mesh(o,fluke,skin(2))
 }
 const dorsal=grid(24,16,(u,v)=>[(v-.5)*.42,2.45+1.68*sin(u*pi)-.8*u,3.3+3.68*u+1.13*sin(u*pi)])
 mesh(o,dorsal,skin(2))
 return {o,phase}
}
export const crossings=[13,31,49,67,84]
const breaches=3
export function wildlife(scene){
 const big=whale(scene),calf=whale(scene),pack=Array.from({length:6},()=>manta(scene,true))
 return (t,dt,menu,now,reset)=>{
  let i=crossings.findIndex(v=>abs(t-v)<7.8)
  const start=crossings[i]
  for(let [j,{o,phase}] of [big,calf].entries()){
   o.visible=!menu&&i>=0&&(!j||i%3!==0)
   if(!o.visible)continue
   const age=t-start-j*1.48,side=i%2?1:-1
   const a=altitude(t),high=i>=breaches
   const size=j?.53:1.25+.14*sin(i*7)
   const z=-distance(t)-42+age*7.23-j*7
   const h=high?18.7+sin(age*.78)*5.:21.3-1.11*age*age
   o.position.set(side*(age*12.61-5),h+a-j*5,z)
   const pitch=high?.23*cos(age*.78):Math.atan2(-2.22*age,19.5)
   o.rotation.set(pitch,-side*.82,.42*sin(age*.69+j*3.),'YXZ')
   o.scale.setScalar(size);phase.value=now*1.86-j
  }
  for(let i=0;i<pack.length;i++){
   const {o}=pack[i],n=i>>1,s=i%2?-1:1
   const r=(t+22-n*1.72)%30
   o.visible=!menu&&r<22
   if(o.visible){
    let h=altitude(t)
    let x=s*(10.65+n*3.74+1.85*sin(t*.71+n)-5.21*smooth(12,21,r))
    o.position.set(x,h+6.84+2.42*cos(t*1.19+i)+1.08*n+smooth(12,21,r)*12,-distance(t)-1-3.1*(r-5)-.37*(r-5)**2+5*n)
    o.rotation.set(.16*sin(t*1.24+i),.16*s*cos(t*.76+n),.37*sin(t*1.68+n)*s,'YXZ')
    o.scale.setScalar(.78-.081*n)
   }
   pack[i].update(now,dt,now*3.91+i*3,0,1.1,18,reset,.36)
  }
 }
}
export function particles(scene){
 const cap=2650,rand=rng(399)
 const slots=Array.from({length:cap},()=>({p:V(),v:V(),h:V(),life:0}))
 let head=0
 const geo=new T.BufferGeometry()
 const attr=(name,n)=>{let a=new T.BufferAttribute(new Float32Array(cap*n),n);geo.setAttribute(name,a);return a}
 const pos=attr('position',3),colors=attr('tint',3),size=attr('scale',1)
 const mat=shader(`
 attribute vec3 tint;
 attribute float scale;
 varying vec3 col;
 void main(){
  col=tint;
  vec4 p=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*p;
  gl_PointSize=clamp(scale*950./max(.1,-p.z),1.,63.);
 }`,`
 varying vec3 col;
 void main(){
  vec2 p=abs(gl_PointCoord-.5);
  float a=length(p);
  float glint=max(0.,1.-pow(max(.0,p.x*p.y)*62.,.52)-a);
  gl_FragColor=vec4(col,max(glint,exp(-8.*a)));
 }`,{},{transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const points=new T.Points(geo,mat);scene.add(points);points.frustumCulled=false;points.renderOrder=10
 function emit(x,y,z,vx,vy,vz,tint,life,w,g){
  let a=slots[head];head=(head+1)%cap
  a.p.set(x,y,z);a.v.set(vx,vy,vz);a.h.set(tint[0],tint[1],tint[2]);a.life=life;a.span=life;a.w=w;a.g=g
 }
 const fire=[2,.99,.23],ice=[.37,1.54,1.95],red=[2.5,.04,.05]
 function burst(p,count,r,kind){
  for(let j=0;j<count;j++){
   let a=rand()*tau,k=rand()*14+2
   emit(p.x+cos(a)*r,p.y+sin(a)*r,p.z,cos(a)*k,sin(a)*k,rand()*13-14,kind==='ice'?ice:kind==='red'?red:fire,.44+.96*rand(),.13+rand()*.65,5.2)
  }
 }
 function update(dt,hero,menu,dash,t,reset){
  if(reset){for(let q of slots)q.life=0}
  const sp=menu?7:24
  let amount=dt*(dash?970:menu?110:186)
  for(let j=0;j<amount;j++){
   let a=rand()*tau,h=rand()*3
   const s=j%2?1:-1,near=hero.y<3.86
   if(near&&rand()<.52){
    emit(hero.x+1.04*s,.16,hero.z+rand(),s*(rand()*5+3),rand()*6.4,rand()*5,ice,.7,.25+rand()*.54,11)
   }else if(dash||menu){
    emit(hero.x+cos(a)*h,hero.y+sin(a)*h*.57,hero.z+rand()*2,cos(a)*1.5,sin(a)*1.5,rand()*sp*.64,rand()<.54?fire:ice,.8,.092+.19*rand(),.5)
   }else{
    emit(hero.x+rand()*.46-.23,hero.y,hero.z+1.15,rand()-.5,rand()-.5,rand()*2,fire,.73,.11+rand()*.21,.48)
   }
  }
  for(let i=0;i<breaches;i++){
   let age=t-crossings[i]
   if(menu||abs(abs(age)-4.32)>1.19)continue
   const x=(i%2?-1:1)*(age*12.61-5)
   for(let j=0;j<dt*510;j++)
    emit(x+rand()*12-6,0,-distance(t)-42+age*7.23+rand()*10-5,rand()*15-7.5,16*rand(),rand()*15-7.5,ice,1.49,.6+rand()*1.32,14)
  }
  let used=0
  for(let q of slots){
   if(q.life<=0)continue
   q.life-=dt;q.v.y-=q.g*dt;q.p.addScaledVector(q.v,dt)
   const f=max(0,q.life/q.span)
   pos.setXYZ(used,q.p.x,q.p.y,q.p.z);colors.setXYZ(used,q.h.x*f,q.h.y*f,q.h.z*f)
   size.setX(used++,q.w*(.57+f*.43))
  }
  pos.needsUpdate=colors.needsUpdate=size.needsUpdate=true
  geo.setDrawRange(0,used)
 }
 return {burst,update}
}
