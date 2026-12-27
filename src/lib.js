import * as T from '../vendor/build/three.module.js'
export {T}
export const pi=Math.PI,tau=pi*2,{sin,cos,sqrt,exp,abs,pow,max,min}=Math,
 clamp=(v,a=0,b=1)=>max(a,min(v,b)),mix=(a,b,t)=>a+(b-a)*t,
 damp=(a,b,h,dt)=>mix(a,b,1-exp(-h*dt)),
 smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},
 rng=(seed=15)=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),
 V=(...a)=>new T.Vector3(...a),
 color=h=>new T.Color(h).convertLinearToSRGB()
export function mesh(parent,g,m,x=0,y=0,z=0){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o
}
export function group(p,x=0,y=0,z=0){
 const o=new T.Group();p.add(o);o.position.set(x,y,z);return o
}
export function grid(n,m,fn) {
 const pos=[],uv=[],ix=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  const u=i/n,v=j/m,k=j*(n+1)+i
  pos.push(...fn(u,v));uv.push(u,v)
  if(i<n&&j<m)ix.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix);g.computeVertexNormals();return g
}
export function noiseMap(){
 const rand=rng(431),s=256,a=new Uint8Array(s*s*4)
 for(let i=0;i<a.length;i+=4){a[i]=rand()*256;a[i+1]=rand()*256;a[i+2]=rand()*256;a[i+3]=255}
 const t=new T.DataTexture(a,s,s);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
export function canvasMap(w,h,paint) {
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.anisotropy=4;return t
}
export const U={
 time:{value:0},night:{value:0},dawn:{value:0},sun:{value:V(.45,.22,-1).normalize()},
 fog:{value:V(.93,.78,.62)},mist:{value:V(.44,.67,.81)},noiseTex:{value:noiseMap()},
 hero:{value:V()},power:{value:0},pulse:{value:0},travel:{value:0},flare:{value:0}
}
export const common=`
uniform float time,night,dawn,power,pulse,travel,flare;
uniform vec3 sun,fog,mist,hero;
uniform sampler2D noiseTex;
float sat(float v){return clamp(v,0.,1.);}
float sq(float v){return v*v;}
vec3 haze(vec3 c,vec3 p){
 float d=distance(cameraPosition,p);
 float forward=pow(max(0.,dot(normalize(p-cameraPosition),sun)),7.);
 vec3 sky=mix(mist,fog,.4+.58*forward);
 float f=1.-exp(-.005*max(0.,d-15.)-.000028*d*d);
 return mix(c,sky,f);
}
float noise2(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return texture2D(noiseTex,(i+f+.5)/256.).r;
}
`
export function shader(v,f,uni={},opts={}) {
 return new T.ShaderMaterial({uniforms:{...U,...uni},vertexShader:common+v,fragmentShader:common+f,side:T.DoubleSide,...opts})
}
export const worldVert=`
varying vec3 wp,nor;
varying vec2 v;
void main(){
 v=uv;wp=(modelMatrix*vec4(position,1.)).xyz;nor=normalize(mat3(modelMatrix)*normal);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
export function solid(c,opts={}){return new T.MeshBasicMaterial({color:color(c),...opts})}
export function spriteMap(){
 return canvasMap(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);[1,.76,.38,.16,.08,.04,.019,0].forEach((a,i)=>g.addColorStop(i/7,'rgba(255,255,255,'+a+')'));c.fillStyle=g;c.fillRect(0,0,128,128)})
}
export const glowTex=spriteMap()
export function glow(parent,x,y,z,size,tint=0xffac48,opacity=.6){
 const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:color(tint),transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}))
 s.scale.setScalar(size);s.position.set(x,y,z);parent.add(s);return s
}
