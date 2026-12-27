import {clamp} from './lib.js'
import {DURATION} from './flight.js'
export function createAudio(settings){
 const ctx=new AudioContext(),bank={}
 const gain=(n,out)=>{let g=ctx.createGain();g.gain.value=n;g.connect(out);return g}
 const comp=ctx.createDynamicsCompressor()
 comp.threshold.value=-7;comp.knee.value=9;comp.ratio.value=5;comp.attack.value=.008;comp.release.value=.195;comp.connect(ctx.destination)
 const master=gain(1,comp),sfx=gain(1,master),music=gain(1,master),surf=gain(1,sfx)
 const analyzer=ctx.createAnalyser()
 analyzer.fftSize=1024;analyzer.smoothingTimeConstant=.59
 const bins=new Uint8Array(analyzer.frequencyBinCount)
 let suspended=false
 const echo=ctx.createDelay(),returnGain=gain(.174,sfx)
 echo.delayTime.value=.256;echo.connect(returnGain);returnGain.connect(echo)
 const now=()=>ctx.currentTime
 const to=(param,v,t=.045)=>param.setTargetAtTime(v,now(),t)
 function refresh(){
  to(master.gain,settings.muted?0:.91)
  to(sfx.gain,settings.effects/100)
  to(music.gain,settings.music/100)
 }
 refresh()
 const ready=Promise.all(Object.entries(tracks).map(async([name,data])=>{
  const str=atob(data.split(',')[1]),bytes=new Uint8Array(str.length)
  for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i)
  bank[name]=await ctx.decodeAudioData(bytes.buffer)
 })).then(()=>{
  // Equal-power overlap at the join makes the surf loop seamless.
  let a=bank.sea,d=Math.floor(a.sampleRate*1.6)
  for(let i=0;i<a.numberOfChannels;i++){
   let x=a.getChannelData(i)
   for(let j=0;j<d;j++)x[a.length-d+j]=x[a.length-d+j]*Math.cos(j/d*1.5708)+x[j]*Math.sin(j/d*1.5708)
  }
 }).catch(e=>console.warn('Звук недоступен',e.message))
 function sample(name,vol,rate=1,out=sfx,start=0,loop=false){
  if(!bank[name])return null
  let node=ctx.createBufferSource(),g=gain(vol,out)
  node.buffer=bank[name];node.playbackRate.value=rate;node.loop=loop
  if(name==='sea')node.loopStart=1.6
  node.connect(g);node.start(0,start)
  return {node,g}
 }
 function stop(s,sec=.21){
  if(!s)return
  to(s.g.gain,0,sec*.23);s.node.stop(now()+sec)
 }
 let score,air,active=false,playing=false,stamp=0
 function unlock(){
  if(suspended)return
  if(ctx.state!=='running')ctx.resume().catch(()=>{})
  if(active)return
  active=true;ready.then(()=>{air=sample('sea',3.3,1,surf,0,true)})
 }
 function go(t=0){
  unlock();stop(score)
  playing=true
  score=sample('tide',1,1,music,t)
  score?.node.connect(analyzer)
  stamp=now()-t
 }
 function finish(){
  if(suspended){suspended=false;ctx.resume()}
  stop(score,.64);score=null;playing=false;to(surf.gain,1)
 }
 function bell(hz,vol=.16,duration=.41,wait=0,detune=1,out=sfx){
  const at=now()+wait
  let osc=ctx.createOscillator(),g=gain(0,out)
  osc.frequency.setValueAtTime(hz,at);osc.frequency.exponentialRampToValueAtTime(hz*detune,at+duration)
  osc.type='sine';osc.connect(g);g.connect(echo)
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.008);g.gain.exponentialRampToValueAtTime(.0001,at+duration)
  osc.start(at);osc.stop(at+duration+.01)
 }
 let last=-2
 function fx(name,value=0){
  if(!active||suspended)return
  let pitches=[587.33,698.46,880,1046.5,1174.66,1396.91,1760]
  if(name==='hover'&&now()-last>.09){bell(645,.052,.1,0,1.52);last=now()}
  if(name==='ok'){bell(587,.092,.35);bell(880,.078,.31,.046)}
  if(name==='spark'){
   let f=pitches[value%5];bell(f,.073,.37);bell(2*f,.034,.22,.006,.996)
  }
  if(name==='gate'){
   let f=pitches[value%3];bell(f/2,.132,.7);bell(f,.127,.51,.04);bell(1.5*f,.09,.59,.109)
   sample('boost',.32,1.63)
  }
  if(name==='roll'){sample('boost',.95,.92);bell(107,.19,.61,.12,3.8)}
  if(name==='whale')sample('whale',.98,.92+.09*(value%3))
  if(name==='hit'){
   sample('boost',1,.51)
   for(let i=0;i<6;i++)bell(84+i*42,.11,.44,.01*i,.19)
  }
  if(name==='finish'){for(let i=0;i<6;i++)bell(pitches[i],.096,1.61,.12*i)}
 }
 let surfLevel=0,lastSync=0
 function update(low,boost,t){
  const level=playing?.43+.92*low+boost*.49:.83
  if(Math.abs(level-surfLevel)>.029){surfLevel=level;to(surf.gain,level,.24)}
  if(playing&&score&&!settings.muted&&ctx.state==='running'&&now()>lastSync+1){
   lastSync=now()
   if(Math.abs(now()-stamp-t)>.55&&t<DURATION-3){
    stop(score,.15);score=sample('tide',0,1,music,t);score.node.connect(analyzer)
    to(score.g.gain,1,.05);stamp=now()-t
   }
  }
 }
 return {unlock,ready,go,finish,fx,refresh,update,

  pulse:()=>{
   if(!playing)return 0
   analyzer.getByteFrequencyData(bins)
   return clamp((bins[1]+bins[2]+bins[3]-469)/198)
  },
  suspend:()=>{suspended=true;ctx.suspend()},resume:()=>{suspended=false;ctx.resume()}
 }
}
