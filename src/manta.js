import {T,U,V,color,mesh,group,grid,shader,glow,solid,canvasMap,rng,pi,tau,sin,cos,abs,min,max,mix,smooth,exp,clamp} from './lib.js'
function wingPaint(){
 return canvasMap(2048,1024,(ctx,w,h)=>{
  const rand=rng(763)
  ctx.scale(w,h);ctx.translate(0,1);ctx.scale(1,-1)
  const gradient=(...stops)=>{let g=ctx.createLinearGradient(0,0,1,0);for(let i=0;i<stops.length;i+=2)g.addColorStop(stops[i],stops[i+1]);return g}
  const ink='#102652',light='#fff9d6',gold=gradient(0,'#ffb541',.24,'#fff6bb',.33,'#f29731',.57,'#fff7be',.77,'#ffc156',1,'#ffdf84')
  const line=(d,fill,stroke,width=.002)=>{let p=new Path2D(d);if(fill){ctx.fillStyle=fill;ctx.fill(p)}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p)}}
  const dot=(x,y,r,c)=>{ctx.beginPath();ctx.ellipse(x,y,r,r*1.9,0,0,tau);ctx.fillStyle=c;ctx.fill()}
  ctx.fillStyle=gradient(0,'#164778',.11,'#081638',.24,'#075e79',.44,'#1db5b2',.74,'#096d91',1,'#091744')
  ctx.fillRect(0,0,1,1)
  for(let i=0;i<1000;i++){
   let x=rand(),y=rand()
   dot(x,y,.0003+.0017*rand(),rand()<.4?'#a1f9ff88':'#10194f55')
  }
  ctx.globalAlpha=.85
  for(let i=0;i<16;i++){
   let x=i*.037+.09
   line(`M${x} .18 Q${x+.22} .49 ${x+.235} .94 Q${x+.20} .56 ${x-.02} .18`,i%2?'#0c30526e':'#64c9c547')
  }
  ctx.globalAlpha=1
  line('M0 .03 Q.25 .13 1 .0 L1 .63 Q.96 .435 .78 .47 Q.79 .5 .85 .6 Q.72 .485 .62 .51 Q.645 .56 .688 .66 Q.57 .526 .454 .55 Q.48 .6 .54 .72 Q.4 .556 .312 .57 Q.351 .648 .384 .754 Q.246 .642 .174 .715 Q.12 .785 0 .99 Z',gradient(0,'#137399',.23,'#bcf4ed',.53,'#fffde1',.84,'#e1fff9',1,'#ffc765'),gold,.008)
  line('M0 0 L1 0 L1 .22 C.74 .0 .36 .3 .22 .475 L.36 .235 Q.18 .32 0 .89 Z',ink,gold,.013)
  line('M0 .0 L.96 .0 Q.64 .018 .25 .226 Q.13 .286 0 .786 Z',gradient(0,'#135282',.3,'#27b3ba',.67,'#005883',1,ink),gold,.004)
  line('M0 .018 Q.316 .06 .59 .036 C.264 .09 .118 .29 0 .527Z','#fff1c8')
  line('M.025 .98 Q.13 .867 .158 .597 Q.162 .735 .217 .91 Q.14 .845 .025 .98',ink,gold,.006)
  line('M.015 .98 Q.152 .79 .155 .626 Q.088 .78 .015 .98','#f45c31',gold,.006)
  line('M0 0 C.1 .0 .214 .182 .142 .536 Q.086 .844 0 1 Z',gradient(0,'#126788',.05,'#093362',.12,'#07193b',.18,'#0988a3',1,ink),gold,.008)
  line('M0 .04 Q.15 .216 .062 .571 Q.052 .758 0 .944 Z',ink,gold,.006)
  line('M0 .108 Q.101 .25 .028 .575 L0 .8Z','#ca3d32',gold,.007)
  line('M0 .178 Q.05 .275 .0 .586 Z',light)
  for(let i=0;i<3;i++)line(`M0 ${.64+i*.069} L.034 ${.554+i*.064} L0 ${.702+i*.066}Z`,gold)
  for(let i=0;i<20;i++){
   let x=.166+i*.039,y=.78-.16*x+.052*sin(6.6*x*pi)
   dot(x,y,.012*(1-x*.68),ink);dot(x,y,.008*(1-x*.68),gold);dot(x,y,.004,light)
   for(let j=0;j<3;j++)dot(x+.008*j,y+.07+j*.043,.003,'#a6ffff')
  }
  line('M0 .02 Q.32 .105 1 .0 L1 .032 Q.33 .18 0 .043Z',gold)
  line('M.22 1 Q.41 .81 .55 .844 Q.81 .98 1 .63 L1 1 Z',ink,gold,.007)
  line('M.265 1 Q.53 .77 .71 .953 Q.87 .9 1 .675 L1 1 Z','#e24526',gold,.009)
  line('M0 .989 L1 .976 L1 1 L0 1Z',gold)
 })
}
// Lagrangian wing-tip vortices trace the actual roll, steering and flapping motion.
function contrail(scene,side){
 const steps=44,samples=[],g=grid(4,steps,()=>[0,0,0])
 const trail=mesh(scene,g,shader(`
 varying vec2 v;
 void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
 `,`
 varying vec2 v;
 void main(){
  float a=1.-abs(2.*v.x-1.);
  vec3 c=mix(vec3(.51,1.02,1.25),vec3(1.48,.93,.32),power);
  gl_FragColor=vec4(c,(.67+power)*a*sq(1.-v.y));
 }`,{},{depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
 const pos=g.attributes.position
 trail.frustumCulled=false
 let delta=V(),front=V(),point=V(),right=V()
 return(o,t,dt,phase,turn,stroke,wind,charge,reset)=>{
  let x=0,y=0,z=.44+.085*-sin(13),w
  for(let j=0;j<9;j++){
   w=(j+.5)/9
   let f=phase-.74*z+.12*side*turn
   let a=smooth(.05,.46,w)*(.2*w+(.78+.46*w)*sin(f-3.85*w)*stroke+.19*sin(2*f-5*w)+turn*side*.5)
   x+=cos(a)*3.52/9;y+=sin(a)*3.52/9
  }
  let root=V(x*side,y+.082*sin(phase-.74*z+.12*side*turn-1)-.18,z).applyMatrix4(o.matrixWorld)
  if(reset)samples.length=0
  for(let s of samples){s.age+=dt;s.p.z+=dt*(wind<6?-2.17:1);s.p.x+=dt*side*.59;s.p.y+=dt*.32}
  samples.unshift({p:root,age:0})
  while(samples.length>2&&samples.at(-2).age>.48)samples.pop()
  trail.visible=samples.length>1
  let ix=0
  for(let i=0;i<=steps;i++){
   let f=i/steps,target=f*(wind<6?.47:.24+.12*charge)
   while(ix<samples.length-2&&samples[ix+1].age<target)ix++
   let a=samples[ix],b=samples[ix+1]||a
   point.lerpVectors(a.p,b.p,clamp((target-a.age)/max(.0001,b.age-a.age)))
   delta.copy(b.p).sub(a.p)
   front.set(0,.52,1)
   right.crossVectors(front,delta).normalize()
   for(let j=0;j<=4;j++){
    let width=(j-2)*(.034+.094*charge)*(.46+f*2.)*smooth(.0,.04,t)
    pos.setXYZ(5*i+j,point.x+right.x*width,point.y+right.y*width,point.z+right.z*width)
   }
  }
  pos.needsUpdate=true
 }
}
const mantle=wingPaint()
const rayVertex=`
uniform float phase,turn,stroke;
varying vec3 wp;
varying vec2 v;
varying float side;
void main(){
 float u=position.x, s=abs(u), a=position.y;
 float q=.5-.5*cos(a);
 float leading=-1.69+.22*s+1.48*pow(s,1.52)+.43*smoothstep(.71,1.,s)-.085*sin(s*13.);
 float rear=1.68-1.6*pow(s,.46)+.45*s+.42*exp(-sq((s-.24)*11.))+.16*sin(s*9.)+.36*pow(s,8.);
 rear=mix(rear,leading,smoothstep(.93,1.,s));
 float z=mix(leading,rear,q);
 float t=phase-.74*z+.12*sign(u)*turn;
 vec2 p=vec2(0.);
 // Integrating tangent angle keeps arc length invariant through a stroke.
 for (int i=0;i<9;i++){
   float w=(float(i)+.5)*s/9.;
   float angle=smoothstep(.05,.46,w)*(.2*w+(.78+.46*w)*sin(t-3.85*w)*stroke+.19*sin(2.*t-5.*w)+turn*sign(u)*.5);
   p+=vec2(cos(angle),sin(angle))*(3.52*s/9.);
 }
 float thickness=.39*exp(-sq(6.7*s))+.144*pow(1.-s,.65);
 float y=p.y+thickness*sin(a)*(.96+.32*cos(a))+.082*sin(t-1.)-.18*s*s+.1*sin(q*3.14159);
 side=sin(a);v=vec2(s,q);
 wp=(modelMatrix*vec4(sign(u)*p.x,y,z,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
const rayFragment=`
varying vec3 wp;
varying vec2 v;
varying float side;
uniform sampler2D silk;
uniform float charge;
void main(){
 vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
 vec3 eye=normalize(cameraPosition-wp);
 float facing=abs(dot(n,eye));
 vec3 base=texture2D(silk,v).rgb;
 if(side<0.)base=mix(base,vec3(.8,.96,1.),.66*smoothstep(.0,.3,-side));
 float light=.67+.22*dot(n,normalize(vec3(-.25,.84,-.35)))+.16*max(0.,dot(n,sun));
 float trim=smoothstep(.71,.95,base.r)*(1.-smoothstep(.65,.89,base.b));
 float spec=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(.4,.82,-.51)))),29.);
 float edge=pow(1.-facing,3.);
 vec3 col=base*light*(1.-night*.21)+vec3(.27,.65,1.)*.16*(1.-n.y);
 col+=trim*vec3(1.,.51,.1)*(.28+.27*pulse+spec+charge+.16*sin(v.x*16.-time*6.));
 col+=vec3(.98,.86,.54)*(edge*.53+spec*.36);
 col+=vec3(.2,.8,1.)*charge*(.12+.4*edge);
 gl_FragColor=vec4(haze(col,wp),1.);
}`
// Two flexible, tapering silk streamers and the longer central tail follow the root in world coordinates.
function ribbon(scene,index,small){
 const m=small?20:52,n=m+1,points=Array.from({length:n},()=>V()),before=points.map(()=>V())
 const g=grid(1,m,()=>[0,0,0]),p=g.attributes.position
 const obj=mesh(scene,g,shader(`varying vec2 v; varying vec3 wp;void main(){v=uv;wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`
 varying vec2 v; varying vec3 wp;uniform float tail;
 void main(){
  float x=abs(v.x-.5)*2.;
  vec3 c=mix(vec3(.98,.179,.088),vec3(.89,.049,.112),v.y);
  c=mix(c,vec3(.028,.24,.347),tail);
  float gold=smoothstep(.66,.72,x)+step(.89,v.y)*step(.45,fract(v.y*24.));
  c=mix(c,vec3(1.46,1.,.37),sat(gold));
  c+=vec3(1.,.72,.24)*(.38+power)*pow(1.-abs(fract(v.y-time*.88)-.5)*2.,10.);
  gl_FragColor=vec4(haze(c,wp),1.);
 }`,{tail:{value:index?0:1}}))
 obj.frustumCulled=false
 let ready=false
 const delta=V(),old=V(),dir=V(),a=V(),across=V(),root=V()
 return (o,t,dt,scale,wind,reset)=>{
  obj.visible=o.visible;if(!o.visible){ready=false;return}
  root.set(index*.66,.02,index?.98:1.55).applyMatrix4(o.matrixWorld)
  let length=(index?5.4:7.3)*scale,step=length/m
  dir.set(0,0,1).applyQuaternion(o.quaternion)
  if(!ready||reset||points[0].distanceTo(root)>4*scale){
   for(let i=0;i<n;i++){points[i].copy(root).addScaledVector(dir,step*i);before[i].copy(points[i])}
   ready=true
  }
  let sub=Math.max(1,Math.ceil(dt*90)),h=dt/sub
  for(let k=0;k<sub;k++){
   points[0].lerp(root,1/(sub-k))
   for(let i=1;i<n;i++){
    let f=i/m
    old.copy(points[i]);delta.copy(old).sub(before[i]);before[i].copy(old)
    a.copy(dir).multiplyScalar((wind+scale*4)*h)
    a.x+=scale*(index*.86+sin(4.1*t-6*f+index)*1.17)*h
    a.y+=scale*(cos(4.6*t-8*f+index)*1.8-.47)*h
    points[i].addScaledVector(delta,.66).addScaledVector(a,.34)
    delta.copy(points[i]).sub(points[i-1]).normalize()
    points[i].copy(points[i-1]).addScaledVector(delta,step)
   }
  }
  for(let i=0;i<n;i++){
   const f=i/m,r=scale*(index?.099*(.87+.34*sin(f*8))*smooth(1,.84,f):.086*(1.-.86*f)+.102*exp(-((f-.91)**2)*730))*min(1,(1-f)*32)
   delta.copy(points[min(m,i+1)]).sub(points[max(0,i-1)]).normalize()
   across.set(1,0,0).applyQuaternion(o.quaternion).applyAxisAngle(delta,(index?.46:.2)+.62*sin(t*4.-f*10.+index))
   across.addScaledVector(delta,-delta.dot(across)).normalize()
   for(let j=0;j<2;j++){
    a.copy(points[i]).addScaledVector(across,r*(j?1:-1))
    let flutter=scale*f*f*(index?.34:.53)
    a.x+=flutter*sin(f*8.6-t*5.2+index*.8)
    a.y+=flutter*cos(f*10.4-t*5.9+index*1.7)
    p.setXYZ(i*2+j,a.x,a.y,a.z)
   }
  }
  p.needsUpdate=true
 }
}
const bodyGeo=grid(104,56,(u,v)=>[u*2-1,v*tau,0])
const jewel=shader(`varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`varying vec3 n;void main(){
 vec3 N=normalize(n);
 float light=dot(N,normalize(vec3(.4,.68,.59)));
 float spec=pow(max(0.,dot(N,normalize(vec3(.34,.52,.79)))),37.);
 gl_FragColor=vec4(vec3(.95,.64,.21)*(.85+.42*light)+spec*1.18+vec3(.39,.25,.13)*pow(1.-abs(N.z),2.),1.);
}`),onyx=solid(0x06102a),snow=solid(0xfffae3)
const sphere=new T.SphereGeometry(1,24,16)
function horn(sign) {
 const points=[V(.273,.035,-1.47),V(.42,.075,-1.77),V(.54,.155,-2.02),V(.47,.248,-2.18),V(.37,.289,-2.22)]
 const path=new T.CatmullRomCurve3(points)
 return grid(12,28,(u,v)=>{
  const p=path.getPoint(v),d=path.getTangent(v),r=(1-v)**.58*.123
  const offset=V(0,1,0).cross(d).normalize().applyAxisAngle(d,u*tau)
  p.addScaledVector(offset,r);return [p.x*sign,p.y,p.z]
 })
}
export function manta(scene,small=false){
 const o=group(scene),uniforms={phase:{value:0},turn:{value:0},stroke:{value:1},silk:{value:mantle},charge:{value:0}}
 const body=mesh(o,bodyGeo,shader(rayVertex,rayFragment,uniforms))
 body.frustumCulled=false
 const trails=small?[]:[-1,1].map(s=>contrail(scene,s))
 const ribbons=(small?[0]:[-1,0,1]).map(i=>ribbon(scene,i,small))
 const head=group(o,0,0,0)
 if(!small){
  for(let s of [-1,1]){
   const h=mesh(head,horn(s),jewel)
   const eye=group(head,s*.402,.13,-1.26)
   eye.rotation.y=-s*.53
   mesh(eye,sphere,jewel).scale.set(.123,.125,.246)
   mesh(eye,sphere,onyx,s*.036,.018,-.015).scale.set(.119,.112,.206)
   mesh(eye,sphere,snow,s*.129,.082,-.055).scale.setScalar(.032)
   mesh(head,sphere,jewel,s*.478,.181,-1.03).scale.set(.035,.035,.038)
  }
  let gem=mesh(o,new T.OctahedronGeometry(.15),jewel,0,.574,-.39);gem.scale.set(.8,.66,1.72)
  glow(o,0,.634,-.39,1.06,0xffbb33,.53)
 }
 return {o,update(t,dt,phase,turn,stroke,wind,reset=false,charge=0){
  uniforms.phase.value=phase;uniforms.turn.value=turn;uniforms.stroke.value=stroke;uniforms.charge.value=charge
  head.position.y=.077*sin(phase+.12)
  o.updateMatrixWorld()
  for(let r of ribbons)r(o,t,dt,o.scale.x,wind,reset)
  for(let f of trails)f(o,t,dt,phase,turn,stroke,wind,charge,reset)
 }}
}
