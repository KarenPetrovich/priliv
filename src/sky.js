import {T,U,V,shader,mesh,grid,clamp,sin,cos,mix,smooth,pi} from './lib.js'
const quad=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
// Integrate cloud density and sunlight along view rays once. Store light, height and opacity separately for relighting.
const cloudBake=`
varying vec2 v;
float n3(vec3 p){
 vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 vec2 a=i.xy+f.xy+i.z*vec2(61.,13.);
 return mix(texture2D(noiseTex,(a+.5)/256.).r,texture2D(noiseTex,(a+vec2(61.5,13.5))/256.).r,f.z);
}
float density(vec3 p){
 float shape=.55+n3(p*.56)*.85-abs(p.y-.7)*.69;
 float a=n3(p*1.1);p=p*2.08+13.;
 a+=.52*n3(p);p*=2.09;
 a+=.25*n3(p);p*=2.13;
 a+=.13*n3(p)+.065*n3(p*2.2);
 return shape+a-1.77;
}
void main(){
 vec2 uv=vec2((v.x-.5)*4.,v.y*1.4);
 vec3 dir=vec3(uv,-1.);
 vec3 loc=vec3(0.,-.35,0.)+dir*(2.2+.102*texture2D(noiseTex,gl_FragCoord.xy/256.).x);
 vec3 light=vec3(.32,.54,-.58);
 vec4 acc=vec4(0.);
 for(int i=0;i<78;i++){
   loc+=dir*.103;
   if(loc.y>2.65||acc.a>.992)break;
   vec3 p=loc+vec3(7.5,0.,17.);
   float d=density(p)-max(0.,.44-loc.y)*1.6;
   if(d>.0){
    float lu=clamp(.38+(d-density(p+light*.21))*2.35,.0,1.);
    float trans=clamp(1.-density(p+light*.64)*2.5,.0,1.);
    acc+=(1.-acc.a)*vec4(lu,trans,loc.y*.53,1.)*min(1.,d*1.75);
   }
 }
 gl_FragColor=vec4(acc.rgb/max(.001,acc.a),acc.a);
}`
const skyFrag=`
uniform sampler2D clouds;
varying vec3 wp;
vec3 stars(vec2 p,float sz){
 vec2 a=floor(p);vec3 seed=texture2D(noiseTex,(a+.5)/256.).rgb;
 float k=length(fract(p)-.2-.6*seed.yz);
 float f=smoothstep(.957,1.,seed.x)*(.68+.32*sin(time*2.+53.*seed.y));
 return vec3(1.,.92,.76)*f*(1.-smoothstep(0.,sz,k));
}
void main(){
 vec3 rd=normalize(wp-cameraPosition);
 vec2 st=rd.xy/max(.26,-rd.z);
 float h=max(0.,rd.y);
 float d=distance(rd,sun);
 float halo=exp(-d*3.);
 vec3 top=mix(vec3(.026,.265,.53),vec3(.17,.048,.347),dawn);
 top=mix(top,vec3(.023,.037,.13),night);
 vec3 blue=mix(vec3(.1,.641,.83),vec3(.93,.315,.38),dawn);
 blue=mix(blue,vec3(.075,.195,.444),night);
 vec3 col=mix(blue,top,smoothstep(.04,.75,h));
 col=mix(col,fog,exp(-h*7.));
 col+=vec3(.21,.081,.008)*halo*(1.-night*.85);
 // Star field and northern lights
 vec2 q=vec2(atan(rd.x,-rd.z),asin(rd.y));
 float dusk=max(night,.36*dawn);
 col+=(stars(q*143.,.126)+stars(q*68.,.085)*1.9)*dusk*smoothstep(0.,.23,h);
 float w=q.x*3.+time*.065;
 float wav=.15+.081*sin(w*1.6)+.04*sin(w*4.)+.025*noise2(vec2(w*9.,time*.1));
 float curtain=q.y-wav;
 float streak=noise2(vec2((w-q.y*.6)*52.,time*.2));
 col+=vec3(.02,.84,.69)*night*(.23+streak*.67)*smoothstep(-.02,.04,curtain)*exp(-max(0.,curtain)*6.);
 // A banded planet, its illuminated rim and orbiting dust
 vec3 pc=normalize(vec3(.61-.38*dawn-.82*night,.266+.025*cos(time*.13),-1.));
 vec3 bx=normalize(cross(pc,vec3(0.,1.,0.))),by=cross(bx,pc);
 vec2 pp=vec2(dot(rd,bx),dot(rd,by));
 pp=mat2(.955,-.296,.296,.955)*pp;
 float rad=.148+night*.055;
 float r=length(pp)/rad;
 float ring=length(pp*vec2(.55,3.8))/rad;
 float band=(smoothstep(.75,.77,ring)-smoothstep(1.16,1.19,ring))*(.4+.6*noise2(vec2(ring*148.,9.)))+.7*(1.-smoothstep(.0,.009,abs(ring-1.25)));
 if(r<1.){
   vec3 normal=vec3(pp/rad,sqrt(1.-r*r));
   float l=max(0.,dot(normal,normalize(vec3(-.72,.47,-.37))));
   float stripe=.2*noise2(vec2(pp.y*75.,normal.z*2.))+.18*noise2(vec2(pp.y*175.,normal.z*4.));
   col*=1.-.25*night;
   col+=vec3(1.,.76,.52)*((l+.018)*(.7+stripe)+pow(r,12.)*.15);
   if(pp.y>0.)band=0.;
 }
 col+=vec3(1.,.86,.68)*(.06*exp(-abs(r-1.)*14.)+.23*band);
 vec2 uv=st+vec2(.064*sin(time*.037)+cameraPosition.x*.00035,0.);
 vec4 cl=texture2D(clouds,vec2(uv.x*.25+.5,max(.0,uv.y/1.4)));
 float a=cl.a*smoothstep(-.01,.035,h)*(1.-smoothstep(.79,1.,rd.y));
 vec3 cloudBase=mix(vec3(.43,.58,.762),vec3(.54,.18,.365),dawn);
 cloudBase=mix(cloudBase,vec3(.068,.102,.278),night);
 vec3 warm=mix(vec3(1.25,1.09,.92),vec3(1.45,.748,.49),dawn);
 warm=mix(warm,vec3(.32,.592,.798),night);
 vec3 cc=mix(cloudBase,warm,sat(.23*cl.x+.32*cl.y+.42*cl.z+.33*cl.x*cl.y));
 cc+=vec3(1.,.54,.21)*halo*(.82-.47*night)*(.37+cl.y);
 cc=mix(cc,fog,.78*exp(-h*10.));
 col=mix(col,cc,a*(1.-.52*night));
 // Comets thrown in long arcs across the night sky.
 for(int i=0;i<5;i++){
  float fi=float(i);
  float fall=fract(time*(.093+fi*.018)+fi*.258);
  vec2 start=vec2(.82-.29*fi,.43+.14*cos(fi*7.));
  vec2 p=q-start+vec2(.854,.383)*fall;
  p=mat2(.912,-.409,.409,.912)*p;
  float shine=exp(-abs(p.y)*520.-abs(p.x)*10.)*smoothstep(-.008,.0,p.x);
  col+=(vec3(.41,.83,1.52)*shine+vec3(1.47,1.36,.98)*exp(-length(p)*198.))*night*sin(fall*3.14159);
 }
 vec3 amber=mix(vec3(1.,.64,.24),vec3(.33,.86,1.),night);
 float size=.045+.016*dawn;
 float disk=1.-smoothstep(size-.0008,size+.0008,d);
 col+=amber*(.26*exp(-d*7.)+.42*exp(-abs(d-size)*60.)+1.6*disk)*(1.-.72*a);
 col+=vec3(1.,.94,.76)*disk*(1.-.86*a);
 gl_FragColor=vec4(col,1.);
}`
const waterVert=`
varying vec3 wp;
varying vec4 proj;
uniform mat4 mirror;
float swell(vec2 p){
 return .105*sin(p.y*.93+time*1.52+sin(p.x*.6))+.08*sin(dot(p,vec2(1.6,.6))-time*2.)+.045*sin(p.y*2.5-p.x*1.8+time*2.2);
}
void main(){
 wp=position+vec3(cameraPosition.x,0.,cameraPosition.z);
 wp.y=swell(wp.xz);
 proj=mirror*vec4(wp,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
const waterFrag=`
uniform sampler2D reflection;
varying vec3 wp;
varying vec4 proj;
float sea(vec2 p){
 vec2 f=p*vec2(.67,1.3);
 vec2 t=time*vec2(.29,.32);
 float a=noise2(f*.82+t);
 float b=noise2(f*2.33-t+a*1.25);
 float c=noise2(f*5.7+t+b*1.78);
 return a*.69+b*.34+c*.16;
}
void main(){
 vec3 eye=cameraPosition-wp;
 float d=length(eye);eye/=d;
 vec2 p=wp.xz;
 float a=sea(p),b=sea(p+vec2(.05,0.)),c=sea(p+vec2(0.,.05));
 vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
 if(n.y<0.) n=-n;
 float calm=1.-smoothstep(30.,240.,d);
 n=normalize(mix(vec3(0.,1.,0.),n,.5*calm)+vec3(a-b,0.,a-c)*vec3(2.6,0.,1.28)*(.18+.82*calm));
 vec3 ray=reflect(-eye,n);
 float fr=pow(1.-sat(dot(n,eye)),3.);
 vec2 uv=proj.xy/proj.w*.5+.5+n.xz*vec2(-.076,.125);
 vec3 ref=texture2D(reflection,clamp(uv,.002,.998)).rgb;
 vec3 deep=mix(vec3(.016,.176,.32),vec3(.122,.063,.28),dawn);
 vec3 jade=mix(vec3(.026,.715,.76),vec3(.428,.322,.62),dawn);
 vec3 seaCol=mix(deep,jade,sat(.36*noise2(p*.12)+.28*wp.y+.31*a+.12*noise2(p*.38)))*(1.-.69*night);
 vec3 col=mix(seaCol,min(ref,vec3(1.)),.115+fr*.74);
 float sparkle=sat(dot(ray,sun));
 vec3 gold=mix(vec3(1.,.765,.38),vec3(.22,.75,1.),night);
 col+=gold*(pow(sparkle,130.)*.24+pow(sparkle,1800.)*2.4+pow(sparkle,6500.)*3.);
 float wave=smoothstep(.858,.896,a+wp.y*.29);
 col+=mix(vec3(.5,.91,.94),vec3(.18,.67,.91),night)*wave*calm*.39;
 vec2 rel=p-hero.xz;
 float sh=exp(-dot(rel*vec2(.47,.75),rel*vec2(.47,.75)));
 col*=1.-.78*sh*exp(-hero.y*.184);
 float wake=abs(abs(rel.x)-.24*rel.y-1.);
 col+=vec3(.26,.86,1.)*exp(-wake*2.)*smoothstep(.0,2.,rel.y)*exp(-rel.y*.09)*(1.-smoothstep(.7,4.5,hero.y))*smoothstep(.41,.78,a);
 col=mix(col,mix(mist,fog,.98),smoothstep(50.,514.,d));
 gl_FragColor=vec4(col,1.);
}`
const blurFrag=`
uniform sampler2D source;
uniform vec2 stepUV;
uniform float cutoff;
varying vec2 v;
vec3 tap(float k){
 vec3 c=texture2D(source,v+stepUV*k).rgb;
 return c*smoothstep(cutoff-.13,cutoff+.34,max(c.r,max(c.b,c.g)));
}
void main(){
 vec3 a=tap(0.)*.227027;
 a+=.316216*(tap(-1.384615)+tap(1.384615));
 a+=.07027*(tap(-3.23077)+tap(3.23077));
 gl_FragColor=vec4(a,1.);
}`
const postFrag=`
varying vec2 v;
uniform sampler2D frame,bright,soft;
uniform float hit,zoom,fade;
void main(){
 vec2 p=v-.5;
 float len=dot(p,p);
 vec3 c=texture2D(frame,v).rgb;
 float speed=power*len;
 vec2 delta=p*len*(.002+power*.018+.022*hit);
 c.r=texture2D(frame,v+delta).r;c.b=texture2D(frame,v-delta).b;
 if(speed>.005){
  vec3 b=vec3(0.);
  for(int i=1;i<=5;i++)b+=texture2D(frame,v-p*float(i)*.041*speed).rgb;
  c=mix(c,b*.2,min(.76,speed*2.));
 }
 vec3 glow=texture2D(bright,v).rgb*.14+texture2D(soft,v).rgb*.29;
 c+=glow*(.8+power*.28);
 c*=1.025-.52*len;
 c=min(c,.73)+.282*(1.-exp(-max(vec3(0.),c-.73)*3.3));
 c=mix(c,vec3(1.,.095,.095),hit*len*2.2);
 c+=vec3(.35,.8,1.)*power*len*len;
 c=(c-.4)*1.07+.4;
 c=mix(c,vec3(1.,.96,.79),fade);
 c+=(texture2D(noiseTex,gl_FragCoord.xy/256.).b-.5)*.021;
 gl_FragColor=vec4(c,1.);
}`
export function createView(canvas){
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,alpha:false})
 const hdr=!!renderer.extensions.get('EXT_color_buffer_float')
 const target=(depth=true,aa=0)=>new T.WebGLRenderTarget(1,1,{depthBuffer:depth,samples:aa,type:hdr?T.HalfFloatType:T.UnsignedByteType})
 const world=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.12,950),mirrorCam=camera.clone()
 const surface=new T.Mesh(new T.PlaneGeometry(2,2),shader(quad,cloudBake))
 surface.frustumCulled=false
 const draw=(mat,output)=>{surface.material=mat;renderer.setRenderTarget(output);renderer.render(surface,camera)}
 const clouds=new T.WebGLRenderTarget(2048,720,{depthBuffer:false})
 draw(surface.material,clouds)
 const sky=mesh(world,new T.SphereGeometry(640,48,30),shader(`varying vec3 wp;void main(){wp=position+cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,skyFrag,{clouds:{value:clouds.texture}},{side:T.BackSide,depthWrite:false}))
 sky.renderOrder=-100;sky.frustumCulled=false
 const mirrorRT=target(),matrix=new T.Matrix4()
 const water=mesh(world,grid(290,200,(u,v)=>[(u-.5)*(62+v*v*1710),0,3-539*v*v]),shader(waterVert,waterFrag,{mirror:{value:matrix},reflection:{value:mirrorRT.texture}}))
 water.frustumCulled=false;water.renderOrder=-50
 const frame=target(),ping=target(false),bright=target(false),small=target(false),soft=target(false)
 const blur=shader(quad,blurFrag,{source:{value:null},stepUV:{value:new T.Vector2()},cutoff:{value:0}})
 const post=shader(quad,postFrag,{frame:{value:frame.texture},bright:{value:bright.texture},soft:{value:soft.texture},hit:{value:0},fade:{value:0}})
 function filter(from,to,dx,dy,k=-1){
  blur.uniforms.source.value=from.texture;blur.uniforms.stepUV.value.set(dx/to.width,dy/to.height);blur.uniforms.cutoff.value=k;draw(blur,to)
 }
 function resize(q,width=innerWidth,height=innerHeight){
  const w=Math.max(1,width),h=Math.max(1,height)
  const factor=Math.min(devicePixelRatio*(q===2?1.12:1),Math.sqrt([990000,2170000,4200000][q]/(w*h)))
  camera.aspect=w/h;camera.updateProjectionMatrix()
  let x=Math.max(2,Math.round(w*factor)),y=Math.max(2,Math.round(h*factor))
  renderer.setSize(x,y,false)
  const scale=(rt,k)=>rt.setSize(Math.max(1,Math.floor(x*k)),Math.max(1,Math.floor(y*k)))
  scale(frame,1);scale(mirrorRT,[.25,.4,.55][q]);scale(ping,.38);scale(bright,.38);scale(small,.126);scale(soft,.126)
 }
 function light(n,d,t){
  U.night.value=n;U.dawn.value=d
  U.sun.value.set(.235-.44*d-.18*n,.129+.05*n-.049*d+.009*sin(t*.126),-1).normalize()
  U.fog.value.set(.997,.839,.643).lerp(V(1,.535,.32),d).lerp(V(.235,.402,.633),n)
  U.mist.value.set(.46,.725,.837).lerp(V(.776,.394,.56),d).lerp(V(.105,.235,.445),n)
 }
 function render(hit=0,fade=0){
  camera.updateMatrixWorld()
  mirrorCam.copy(camera);mirrorCam.position.y*=-1
  const dir=camera.getWorldDirection(V());dir.y*=-1
  mirrorCam.up.set(0,1,0).applyQuaternion(camera.quaternion);mirrorCam.up.x*=-1;mirrorCam.up.z*=-1
  mirrorCam.lookAt(dir.add(mirrorCam.position));mirrorCam.updateMatrixWorld()
  matrix.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse)
  water.visible=false;renderer.setRenderTarget(mirrorRT);renderer.render(world,mirrorCam)
  water.visible=true;renderer.setRenderTarget(frame);renderer.render(world,camera)
  filter(frame,ping,1,0,.91);filter(ping,bright,0,1);filter(bright,small,1.48,0);filter(small,soft,0,1.48)
  post.uniforms.hit.value=hit;post.uniforms.fade.value=fade;draw(post,null)
 }
 return {world,renderer,camera,light,resize,render}
}
