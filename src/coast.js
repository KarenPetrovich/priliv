import {T,U,V,color,mesh,group,grid,shader,glow,solid,rng,pi,tau,sin,cos,abs,min,max,mix,smooth,exp,clamp} from './lib.js'
// Fixed geometry batches for a small family of hand-parameterized sea stacks.
function batch(){
 let positions=[],colors=[],normals=[],modes=[]
 const mat=new T.Matrix4(),nmat=new T.Matrix3(),v=V()
 function add(g,x,y,z,w,h,d,c,rot=0,mode=0,tilt=0){
  mat.compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,rot,tilt,'YXZ')),V(w,h,d))
  nmat.getNormalMatrix(mat)
  let a=color(c)
  let {position,normal}=g.attributes
  for(let i=0;i<(g.index?.count||position.count);i++){
   const k=g.index?g.index.array[i]:i
   v.fromBufferAttribute(position,k).applyMatrix4(mat)
   positions.push(v.x,v.y,v.z)
   v.fromBufferAttribute(normal,k).applyMatrix3(nmat).normalize()
   normals.push(v.x,v.y,v.z);colors.push(a.r,a.g,a.b);modes.push(mode)
  }
 }
 function finish(){
  let g=new T.BufferGeometry()
  for(let [key,data] of Object.entries({position:positions,normal:normals,tint:colors,kind:modes}))g.setAttribute(key,new T.Float32BufferAttribute(data,key==='kind'?1:3))
  return g
 }
 return {add,finish}
}
const cone=new T.CylinderGeometry(.76,1,1,7),rock=new T.DodecahedronGeometry(1,0),column=new T.CylinderGeometry(1,1,1,12),block=new T.BoxGeometry(1,1,1)
function island(seed,type){
 const rand=rng(seed),{add,finish}=batch()
 const size=6+rand()*5,height=type===1?10:4+rand()*8
 let roofs=[[0,height,0]]
 // Clusters of slate, broken off in vertical terraces
 for(let j=0;j<53;j++){
  const a=j*2.3999,f=sqrt(j/53),x=size*f*cos(a),z=size*f*sin(a),
   y=j===0?height:height*(1.02-.84*f*f)*(.81+.22*rand()),w=j===0?size*.54:(.11+rand()*.28)*size
  add(cone,x,y*.5-2,z,w,y+4,w*.91,[0x183757,0x243b59,0x20506a,0x0c324a][j%4],a,0,.12*sin(a))
  add(rock,x,y-.22,z,w*.94,.47+rand()*.49,w*.86,j%3?0x2b8481:0x155951,a,1)
  if(j%5===0)roofs.push([x,y,z])
 }
 function tree(x,y,z,k){
  add(cone,x,y+k*.8,z,.105*k,1.8*k,.105*k,0x342543,0,0,-.19)
  for(let i=0;i<6;i++)add(rock,x+(.21+sin(i*4)*.68)*k,y+(1.84+rand()*.71)*k,z+cos(i*4)*.57*k,(.55+rand()*.64)*k,(.44+rand()*.5)*k,.75*k,[0xfe8b2f,0xee4e2e,0xbb2740][i%3],i,2)
 }
 for(let [x,y,z] of roofs.slice(2))if(rand()>.16)tree(x,y,z,1+rand()*1.1)
 let ivory=0xffe6be,bronze=0xbc7641
 if(type===1){add(cone,-1.7,4.35,5.75,2.87,11.38,3.8,0x214662);add(rock,-1.7,9.78,5.75,2.98,.5,3.32,0x228484)}
 function pillar(x,y,z,h,r){
  add(cone,x,y+h*.49,z,r,h,r,ivory)
  for(let f of [.06,.87,.96])add(column,x,y+h*f,z,(f==.06?1.38:1.04)*r,h*.044,(f==.06?1.38:1.04)*r,bronze)
  add(block,x,y+h,z,2.54*r,r*.59,2.54*r,ivory)
 }
 if(type===0){
  for(let j=-1;j<2;j++)pillar(j*2.82,height-.45,0,7+2*j,.67)
  add(new T.OctahedronGeometry(1),2.82,height+10.56,0,.79,1.54,.79,0xffae3e,0,3)
 }else if(type===1){
  for(let i of [-1,1])pillar(i*3.3,height-.45,0,6,.71)
  for(let j=0;j<16;j++){
   let a=pi*(j+.5)/16
   add(block,3.3*cos(a),height+5.88+3.3*sin(a),0,1.27,.68,1.29,j%5?ivory:bronze,0,0,a)
  }
  add(new T.OctahedronGeometry(1),0,height+10,0,.45,1.28,.45,0xffc763)
 }else if(type===2){
  tree(0,height,0,3.5)
 }else{
  pillar(0,height,0,16,1.12)
  add(cone,0,height+18.74,0,1.59,5.5,1.59,0x194462)
  add(new T.ConeGeometry(1,1,8),0,height+24,0,1.73,6.6,1.73,bronze)
 }
 // Inverted crags are submerged until the last act.
 for(let i=0;i<15;i++){
  const radius=size*(.28+rand()*.28),h=(5+rand()*12)*(1.-i*.032)
  add(cone,cos(i*2.39)*size*.57,-2.-h*.38,sin(i*2.39)*size*.57,radius,-h,radius,0x183757,i)
  add(rock,cos(i*2.39)*size*.57,-2.-h*.86,sin(i*2.39)*size*.57,radius*.79,h*.36,radius*.79,0x183757,i)
 }
 return finish()
}
const sqrt=Math.sqrt
function bridge(){
 let {add,finish}=batch()
 for(let s of [-1,1]){
  add(block,18*s,10,0,2.4,22,3.5,0xd1ae88)
  for(let y of [5,17,20,22])add(block,18*s,y,0,3.35,.72,4.35,0x8c5a48)
  add(cone,18*s,31,0,1.4,19,1.4,0xffd69a)
  add(new T.ConeGeometry(1,1,6),18*s,44,0,1.42,8,1.42,0x604456)
 }
 for(let i=0;i<46;i++){
  const a=pi*(i+.5)/46
  add(block,18*cos(a),19+18*sin(a),0,2.68,1.19,3.58,i%6?0xffdfb1:0x99533d,0,0,a)
  add(block,16.45*cos(a),19+16.45*sin(a),0,.46,1.12,3,0xe68739,0,3,a)
 }
 return finish()
}
const terrainV=`
attribute vec3 tint;
attribute float kind;
varying vec3 wp,nor,base;
varying float id;
void main(){
 wp=(modelMatrix*vec4(position,1.)).xyz;
 nor=normalize(mat3(modelMatrix)*normal);
 base=tint;id=kind;
 if(id>1.5&&id<2.5)wp.x+=.125*sin(wp.x+time*2.6+wp.y*.75);
 if(id>2.5&&wp.y<30.)wp.y+=.36*sin(1.7*time);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
const terrainF=`
varying vec3 wp,nor,base;
varying float id;
void main(){
 vec3 n=normalize(nor);
 float lit=max(dot(n,normalize(vec3(.54,.57,-.72))),0.);
 float fleck=noise2(wp.xz*1.6+wp.y);
 vec3 c=base*(vec3(.39,.51,.63)+vec3(.83,.63,.36)*lit+max(n.y,0.)*.29)*(.84+.18*fleck);
 c*=mix(vec3(1.),vec3(.22,.38,.7),night);
 c+=vec3(.048,.05,.106)*(1.-lit);
 c+=vec3(.055,.465,.49)*exp(-abs(wp.y)*.45);
 if(id>2.5)c+=vec3(1.,.51,.1)*(.5+night);
 if(id>1.5&&id<2.5)c+=vec3(.14,.46,.54)*pow(fleck,2.)*night*(.66+.34*sin(wp.x+time*2.7));
 c+=vec3(.12,.25,.49)*smoothstep(0.,30.,wp.y)*night*.21;
 c+=vec3(1.,.47,.128)*pow(max(dot(sun,normalize(wp-cameraPosition)),0.),15.)*.38*(1.-night);
 gl_FragColor=vec4(haze(c,wp),1.);
}`
function cascade(){
 return shader(`varying vec2 v;varying vec3 wp;void main(){
   v=uv;wp=(modelMatrix*vec4(position,1.)).xyz;
   wp.z+=.1*sin(wp.x*6.+time*3.);
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,`varying vec2 v;varying vec3 wp;void main(){
  if(wp.y<0.)discard;
  float a=noise2(vec2(v.x*18.,v.y*6.+time*1.6));
  float b=noise2(vec2(v.x*32.,v.y*11.+time*1.86));
  vec3 c=mix(vec3(.12,.74,.85),vec3(.89,1.,1.),a*.77+.5*b);
  gl_FragColor=vec4(haze(c*(1.-.56*night),wp),smoothstep(.15,.43,a+b*.32)*smoothstep(0.,.26,v.y));
 }`,{},{transparent:true,depthWrite:false})
}
function motes(parent){
 const seed=rng(784),n=2200,g=new T.BufferGeometry(),p=[]
 for(let i=0;i<n;i++)p.push(seed()-.5,seed(),seed())
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 let mat=shader(`
 varying float k,l;
 void main(){
  vec3 wp=vec3(position.x*85.+3.*sin(time*.61+position.z*456.),position.y*32.+.8*cos(time*.85+position.x*598.),mod(position.z*114.+travel+time*1.57,114.)-103.-travel);
  vec4 q=viewMatrix*vec4(wp,1.);
  l=fract(position.z*1003.);
  k=smoothstep(0.,6.,-q.z)*(1.-smoothstep(41.,105.,-q.z))*(.48+.52*sin(time*2.4+position.y*240.));
  gl_Position=projectionMatrix*q;gl_PointSize=clamp(92./-q.z,1.,13.);
 }`,`varying float k,l;void main(){
  vec2 uv=gl_PointCoord-.5;
  float a=1.-smoothstep(.012,.5,abs(uv.x)+abs(uv.y));
  gl_FragColor=vec4(mix(vec3(1.65,1.24,.5),vec3(.58,1.4,1.68),step(.7,l)),a*k);
 }`,{},{transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const points=new T.Points(g,mat);parent.add(points);points.frustumCulled=false
}
function flock(parent){
 const rand=rng(148),pos=[],index=[],attr=[],ids=[]
 for(let i=0;i<168;i++){
  let a=rand(),b=rand(),c=rand()
  for(let j=0;j<=10;j++){
   let x=(j-5)/5
   for(let q=0;q<2;q++){
    let k=pos.length/3
    pos.push(x,0,x*x*.51+q*.27*(1-abs(x)))
    attr.push(a,b,c);ids.push(Math.floor(i/28))
    if(j&&q)index.push(k-1,k-2,k,k-2,k-1,k-3)
   }
  }
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('seed',new T.Float32BufferAttribute(attr,3));g.setAttribute('id',new T.Float32BufferAttribute(ids,1));g.setIndex(index)
 const mat=shader(`
 attribute vec3 seed;
 attribute float id;
 varying vec3 wp;varying float light;
 void main(){
  float t=time+id*13.8;
  float z=mod(61.*id+travel+time*2.,358.)-322.;
  float s=mod(id,2.)>.5?-1.:1.;
  float clearance=smoothstep(-12.,0.,z+seed.z*22.);

  vec3 center=vec3(s*(sin(t*.19)*17.+(seed.x-.5)*24.),3.+id*2.1+seed.y*5.,z-travel+22.*seed.z);
  float phase=t*(5.+2.*seed.x)-abs(position.x)*2.1+seed.y*40.;
  float stroke=sin(phase)*.59+.12;
  vec3 p=position;p.y=stroke*abs(p.x)+sin(p.x*3.14)*sign(p.x)*.15;
  p.x*=1.-stroke*stroke*.34;
  center.x+=s*clearance*23.;center.y+=sin(t*1.4+seed.z*11.)*.61+sin(phase)*.073;
  float a=s*.86+sin(t*.74+seed.x)*.45;
  p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
  wp=center+p*(.46+.47*seed.y);
  light=.3+.65*seed.y+stroke*.23;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,`varying vec3 wp; varying float light;void main(){
  gl_FragColor=vec4(haze(mix(vec3(.063,.14,.24),vec3(1.3,1.11,.76),smoothstep(.4,.83,light)),wp),1.);
 }`)
 mesh(parent,g,mat).frustumCulled=false
}
export function coast(scene){
 const mat=shader(terrainV,terrainF),random=rng(17)
 const geo=Array.from({length:8},(_,i)=>island(21+i*7,i%4))
 const fallGeo=grid(19,30,(u,v)=>[(u-.5)*2.3*(1+.2*cos(v*5)),v*33.17-23,7.56+sqrt(1-v)*5.84])
 const stacks=[],fall=cascade()
 for(let i=0;i<32;i++){
  let parent=group(scene),id=i%8
  let item=mesh(parent,geo[id],mat)
  if(id%4===1)mesh(parent,fallGeo,fall).rotation.y=-.28
  const side=(i%2?1:-1)
  let x=side*(i<16?31+random()*11:60+random()*98)
  let depth=i<16?39*(i>>1)+random()*23:36*(i-16>>1)+random()*29
  let scale=i<16?.82+random()*.48:1.5+random()*2.9
  if(i===1){depth=48;x=41;scale=1.1}
  if(i===3){depth=88;x=52;scale=1.06}
  if(i===0){depth=37;x=-27}
  parent.rotation.y=side<0?.93:-.91
  parent.scale.setScalar(scale)
  stacks.push({parent,x,depth,scale,i})
 }
 const arch=bridge(),arches=[mesh(scene,arch,mat),mesh(scene,arch,mat)]
 motes(scene);flock(scene)
 return (dist,time,menu,a)=>{
  for(let {parent,x,depth,scale,i} of stacks){
   const lap=Math.floor((dist-depth+298)/330)
   const z=dist-depth-lap*330
   const rand=Math.sin(lap*1.71+i*4.32),extra=lap===0?0:rand
   const far=i>=16,space=far?1.14:.96
   const k=scale*(1+extra*(far?.35:.23))*space
   const drift=lap===0?0:sin(lap*7.7+i*2.37)
   const lift=!far&&i%3!==0?smooth(8,33,a)*(a-15+sin(time*.53+i)*2.45+7*rand):0
   let reach=abs(x)+(lap===0?0:(far?36*drift:9+12*drift))
   reach=max(reach,17+k*13)
   if(lap>0&&sin(lap*1.45+i*.07)>.72&&!far)reach+=40
   parent.position.set(Math.sign(x)*reach,lift,z-dist)
   parent.scale.setScalar(k)
   parent.rotation.y=Math.sign(x)*(-.93+.63*extra)
   parent.visible=z<31&&z>-278
  }
  arches.forEach((o,i)=>{
   let z=(dist-139-284*i+5680-47)%568-521
   o.position.z=z-dist;o.visible=!menu&&z<26&&z>-225&&a<12
  })
 }
}
