import {DURATION,GOAL,gateTimes,ECLIPSE,ASCENT} from './flight.js'
import {clamp,smooth} from './lib.js'
export const $=s=>document.querySelector(s)
export const store=(key,v)=>{try{localStorage.setItem('tide-'+key,JSON.stringify(v))}catch{}}
export const read=(key,d)=>{try{return JSON.parse(localStorage.getItem('tide-'+key))??d}catch{return d}}
export const settings=Object.assign({music:74,effects:80,muted:false,quality:1,shake:true,aim:true},read('settings',{}))
const number=n=>n.toLocaleString('ru-RU')
export function interfaceUI(sound,actions){
 const icon=k=>'<svg><use href="#'+k+'"/></svg>'
 const btn=(act,text,style='',i='')=>'<button class="'+style+'" data-act="'+act+'">'+(i?icon(i):'')+text+'</button>'
 const footer=()=>btn('back','Назад','plain')
 const bestKey='best-'+DURATION
 let origin='',current='',best=read(bestKey,0),previousFocus=null,lastHint=''
 function setSound(){
  $('[data-act=mute]').innerHTML=icon(settings.muted?'mute':'sound')
  $('[data-act=mute]').ariaLabel=settings.muted?'Включить звук':'Выключить звук'
  store('settings',settings);sound.refresh()
 }
 document.addEventListener('fullscreenchange',()=>{
  let full=!!document.fullscreenElement
  $('[data-act=fullscreen]').innerHTML=icon(full?'small':'full')
  $('[data-act=fullscreen]').ariaLabel=full?'Выйти из полноэкранного режима':'Во весь экран'
 })
 function hide(){
  current='';$('#overlay').hidden=true
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true})
  previousFocus=null
 }
 function modal(id,title,html,close=true){
  if(!current)previousFocus=document.activeElement
  current=id;$('#heading').textContent=title
  $('#content').innerHTML=html;$('#back').hidden=!close
  $('#overlay').hidden=false
  $('#panel').style.animation='none';void $('#panel').offsetWidth;$('#panel').style.animation=''
  $('#content button, #content input')?.focus({preventScroll:true})
 }
 function pause(){
  modal('pause','Пауза',btn('resume','Продолжить','primary','start')+btn('guide','Как играть','','book')+btn('settings','Настройки','','cog')+btn('menu','В главное меню','plain'))
 }
 function guide(){
  origin=current
  modal('guide','Как играть',`
  <div class="guide">
   <p>За ${DURATION} секунд пройди <strong>${GOAL} из ${gateTimes.length} колец</strong>. Метка показывает, где ты пересечёшь следующее кольцо.</p>
   <div><kbd>Мышь</kbd> или <kbd>W A S D</kbd> <kbd>← ↑ ↓ →</kbd><span>Направление и высота</span></div>
   <div><kbd>Пробел</kbd> или <kbd>ЛКМ</kbd><span>Рывок с переворотом</span></div>
   <p>Кристаллы дают очки. Пять колец подряд повышают множитель. Пропуск кольца сбивает серию.</p>
   <p>Облетай <strong class="coral">красные шипы</strong> или разбивай их рывком. Удар сбивает серию и отнимает 150 очков.</p>
   <div class="hotkeys">Esc &nbsp; Пауза &nbsp; · &nbsp; F &nbsp; Весь экран &nbsp; · &nbsp; M &nbsp; Звук</div>
  </div>`+btn('back','Понятно','primary'))
 }
 function options(){
  origin=current
  const slider=(id,label)=>`<label>${label}<input type="range" min="0" max="100" step="1" name="${id}" value="${settings[id]}"><output>${settings[id]}%</output></label>`
  modal('settings','Настройки',`<div class="settings">
   <label>Звук<input type="checkbox" name="muted" ${settings.muted?'':'checked'}></label>
   ${slider('music','Музыка')}${slider('effects','Эффекты')}
   <label>Графика<select name="quality">${['Экономная','Высокая','Ультра'].map((v,i)=>'<option value="'+i+'" '+(settings.quality===i?'selected':'')+'>'+v+'</option>').join('')}</select></label>
   <label>Метка прицеливания<input type="checkbox" name="aim" ${settings.aim?'checked':''}></label>
   <label>Тряска камеры<input type="checkbox" name="shake" ${settings.shake?'checked':''}></label>
  </div>`+btn('back','Готово','primary'))
 }
 function back(){
  if(current==='result')return actions.menu()
  if(current==='pause')return actions.resume()
  if(origin==='pause')pause();else hide()
 }
 function command(name){
  sound.unlock()
  if(name!=='pause')sound.fx('ok')
  if(name==='back')back()
  else if(name==='settings')options()
  else if(name==='guide')guide()
  else if(name==='fullscreen'){
   let promise=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
   promise.catch(()=>{})
  }else if(name==='mute'){
   settings.muted=!settings.muted;setSound()
   let sw=$('input[name=muted]');if(sw)sw.checked=!settings.muted
  }else actions[name]?.()
 }
 document.addEventListener('click',e=>{
  let act=e.target.closest('button')?.dataset.act
  if(act)command(act)
  if(e.target===$('#overlay')&&current!=='result')back()
 })
 document.addEventListener('pointerover',e=>{if(e.target.tagName==='BUTTON')sound.fx('hover')})
 $('#content').addEventListener('input',e=>{
  const a=e.target,k=a.name
  if(!k)return
  settings[k]=k==='muted'?!a.checked:(k==='shake'||k==='aim')?a.checked:Number(a.value)
  if(a.type==='range')a.nextElementSibling.textContent=a.value+'%'
  if(k==='quality')actions.resize()
  setSound()
 })
 $('#content').addEventListener('change',()=>sound.fx('ok'))
 window.addEventListener('keydown',e=>{
  if(e.key==='Tab'&&current){
   let controls=[...$('#panel').querySelectorAll('button:not([hidden]),input,select')]
   if(document.activeElement===controls[e.shiftKey?0:controls.length-1]){
    e.preventDefault();controls[e.shiftKey?controls.length-1:0].focus()
   }
  }
 })
 function show(menu){
  hide();document.body.classList.toggle('playing',!menu)
  $('#shade').style.opacity=menu?'1':'0'
  $('#corner').hidden=$('#menu').hidden=!menu
  $('#hud').hidden=menu
  $('#record').hidden=!menu||!best
  $('#record').textContent='Рекорд  ·  '+number(best)
  $('#pop').textContent=''
  document.activeElement?.blur()
 }
 function finish(stats){
  const success=stats.gates>=GOAL,record=stats.score>best
  if(record){best=stats.score;store(bestKey,best)}
  $('#hud').hidden=true
  document.body.classList.remove('playing')
  modal('result',success?'Небо твоё':'Полёт завершён',`
   <div class="scoreResult"><strong>${number(stats.score)}</strong>${record?'Новый рекорд':'Рекорд · '+number(best)}</div>
   <div class="stats">
    <span><b>${stats.gates} / ${gateTimes.length}</b>Колец</span>
    <span><b>${stats.maxCombo}</b>Лучшая серия</span>
    <span><b>${stats.broken}</b>Шипов разбито</span>
   </div>
   <p>${success?'Цель достигнута!':'Цель полёта — '+GOAL+' колец.'}</p>
  `+btn('play','Ещё раз','primary','start')+btn('menu','В главное меню','plain'),false)
 }
 function tick(t,stats){
  let remain=Math.ceil(Math.max(0,DURATION-t))
  $('#clock').textContent=Math.floor(remain/60)+':'+String(remain%60).padStart(2,'0')
  $('#progress').style.transform='scaleX('+t/DURATION+')'
  $('#score').textContent=number(stats.score)
  $('#combo').innerHTML='<i class="ringIcon"></i> '+stats.gates+(stats.gates>=GOAL?' ✓':' / '+GOAL)+(stats.combo?' <span>×'+stats.mult+' &nbsp; Серия '+stats.combo+'</span>':'')
  let ready=stats.cool<=0
  $('#boost').classList.toggle('ready',ready)
  $('#bar i').style.transform='scaleX('+clamp(1-stats.cool/(t<1.38?1.38:3.6))+')'
  $('#boost b').textContent=ready?'Рывок':(Math.ceil(10*stats.cool)/10).toFixed(1)+' с'
  let hint=t<5.7&&!settings.aim?'Мышь или WASD &nbsp; · &nbsp; Направляй ската в кольца':t<5.7?'Мышь или WASD &nbsp; · &nbsp; Держи метку внутри кольца':t<10?'Пройди '+GOAL+' колец за '+DURATION+' секунд':t>11.5&&t<17?'Пробел &nbsp; · &nbsp; Разбивай красные шипы рывком':''
  if(hint!==lastHint){$('#instruction').innerHTML=hint;lastHint=hint}
  let label=t>ECLIPSE-2&&t<ECLIPSE+2?'II &nbsp; · &nbsp; Затмение':t>ASCENT&&t<ASCENT+5?'III &nbsp; · &nbsp; Восход':''
  if($('#callout').dataset.key!==label){$('#callout').dataset.key=label;$('#callout').innerHTML=label}
 }
 function pop(msg,red=false){
  let a=$('#pop');a.textContent=msg;a.style.color=red?'#ff9b88':'#ffe19a'
  a.getAnimations().forEach(b=>b.cancel())
  a.animate([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0',offset:.12},{opacity:1,offset:.6},{opacity:0,translate:'0 -16px'}],{duration:930})
 }
 setSound()
 return {show,hide,pause,finish,command,tick,pop,isOpen:()=>!!current,onPauseScreen:()=>current==='pause'}
}
