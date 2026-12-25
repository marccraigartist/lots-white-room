import {witnessScore} from './witness-score.js?v=35'
import {field,loadPrints} from './witness-art.js?v=32'
import {reduce} from './etching.js?v=24'
import {cue} from './effects.js?v=27'
const $=id=>document.getElementById(id)
const format=n=>n.toLocaleString('en-GB')
const qty=(n,noun,plural=noun+'s')=>format(n)+' '+(n===1?noun:plural)
const seconds=13
const strokes={
 inside:'M3 15Q11 -3 21 15M2 15h2M20 15h2',
 outward:'M2 16Q8 6 14 10 M16 10l2 1 M20 13l2 2 M14 4v16',
 copies:'M3 15Q11 -2 21 15M3 11v8M21 11v8',
 parallel:'M2 6h10m3 0h5M5 12h5m3 0h9M2 18h12m3 0h3',
 single:'M1 12h4m3 0h8m3 0h4'
}
const sign=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+strokes[k]+'"/></svg>'
export function modeBar(witness){
 const bar=document.createElement('div')
 bar.className='watchModes';bar.setAttribute('role','group');bar.setAttribute('aria-label','Playback view')
 bar.innerHTML='<button type="button" data-follow aria-pressed="'+!witness+'">'+sign('single')+'Follow the conversation</button><button type="button" data-witness aria-pressed="'+witness+'">'+sign('parallel')+'Witness the encounter</button>'
 return bar
}
export function witnessView({show,canon,icon,sound,exit,follow,explore,panel,notify,remember,start=1,autoplay=false,room=null}){
 const root=$('witness'),modes=modeBar(true)
 root.hidden=false
 root.innerHTML=`
  <div class="wTop">
    <button id="wHome" aria-label="Back to entrance"><span class="cross"></span><span>Entrance</span></button>
    <button id="wGuide" aria-label="How to read the encounter"><b class="info">i</b><span>How to read it</span></button>
  </div>
  <section class="wWall">
    <div class="wField">
     <canvas id="wMap" role="img" aria-describedby="wDescription"></canvas>
     <span id="wLoad" role="status">Preparing the glyphs…</span>
    </div>
    <div class="wCopy">
     <div class="wTitle" aria-live="polite" aria-atomic="true">
       <div id="wDate" class="kicker"></div>
       <h2 id="wTitle" tabindex="-1"></h2>
       <p id="wDescription"></p>
     </div>
     <div class="wLegend">
       <div>${sign('inside')}<span>Inside</span><b id="wInside"></b></div>
       <div>${sign('outward')}<span>Outward</span><b id="wOut"></b></div>
       <div>${sign('copies')}<span>Arrivals</span><b id="wIn"></b></div>
     </div>
     <p id="wCaption"></p>
     <div class="wDetail">
      <label class="wSelect"><select id="wRoom" aria-label="Choose a room"></select></label>
      <button id="wClose" hidden>All rooms</button>
      <button id="wLook">Read messages</button>
     </div>
    </div>
  </section>
  <div class="wControls">
    <div class="wStart">
      <button class="round" id="wPlay"></button>
      <button id="wAuto" aria-pressed="false"><span class="wSwitch"></span>Auto<span class="wLong"> advance</span></button>
    </div>
    <div role="group" id="wRounds" aria-label="Choose a round"></div>
    <button class="primary" id="wNext">Next round</button>
    <div class="wMeter" hidden><div></div></div>
  </div>`
 root.querySelector('.wTop').insertBefore(modes,$('wGuide'))
 let no=1,focus=null,s,art,frame,disposed=false,hold=false,playing=!reduce.matches,auto=autoplay&&playing
 let age=0,t=0,last=0,previous=-1000
 const canvas=$('wMap'),nav=$('wRounds')
 const buttons=Array.from({length:5},(_,i)=>{
  const b=document.createElement('button')
  b.textContent=String(i+1);b.setAttribute('aria-label','Round '+(i+1))
  b.onclick=()=>step(i+1,focus,true)
  nav.appendChild(b)
  return b
 })
 const meter=root.querySelector('.wMeter')
 function paint(){
   if(disposed||!art)return
   art.render(s,focus,t,reduce.matches||!playing?2:age)
   if(auto)meter.firstElementChild.style.transform='scaleX('+Math.min(age/seconds,1)+')'
 }
 function resume(){
   cancelAnimationFrame(frame)
   if(!disposed&&art&&playing&&!hold&&!document.hidden){
     last=performance.now();previous=last-100;frame=requestAnimationFrame(tick)
   }
 }
 function tick(now){
   if(disposed||!playing||hold||document.hidden)return
   if(now-previous<31){frame=requestAnimationFrame(tick);return}
   previous=now
   const dt=Math.max(0,Math.min((now-last)/1000,1))
   t+=dt;age+=dt;last=now
   if(auto&&age>=seconds){
     if(no<5){step(no+1,focus,false);return}
     auto=false;sync();save()
   }
   paint()
   frame=requestAnimationFrame(tick)
 }
 function save(){remember(no,focus,auto)}
 function sync(){
   $('wPlay').innerHTML=icon(playing?'pause':'play')
   $('wPlay').setAttribute('aria-label',playing?'Pause motion':'Play motion')
   $('wAuto').setAttribute('aria-pressed',String(auto))
   $('wAuto').setAttribute('aria-label','Auto advance through the rounds')
   $('wAuto').title=auto?'Stay on this round':'Advance every '+seconds+' seconds'
   meter.hidden=!auto
   $('wNext').textContent=no<5?'Next round':'Report'
   for(const [i,b] of buttons.entries())b.setAttribute('aria-pressed',String(i+1===no))
 }
 function step(next,id=null,manual=false){
   const stage=show.stages[next]
   if(!stage||!stage.no)return
   const changed=no!==next||!s
   if(id&&!stage.frame.rooms.some(r=>r.id===id)){
    notify('Room '+id+' had yet to open. Showing all rooms.');id=null
   }
   no=next;focus=id;s=witnessScore(show,no,focus)
   if(changed){t=0;age=0}
   if(!changed&&manual){age=seconds*.17}
   if(manual&&id&&!changed)auto=false
   if(manual)sound.start(changed&&s.arrivals.length?'transit':id?'bytes':'room')
   else if(art&&changed)cue(s.arrivals.length?'transit':'room')
   const roomCount=stage.frame.rooms.length,added=stage.added.length
   const isNew=focus&&stage.added.some(r=>r.id===focus)
   const nr=s.rosters.get(focus)?.length||0
   const day=show.dress?'Preview':new Date(show.data.date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
   $('wDate').textContent=day+'  /  '+(focus?'Round '+no+' of 5':roomCount+' rooms')
   $('wTitle').textContent=focus?'Room '+focus:'Round '+no
   $('wInside').textContent=s.inside
   $('wOut').textContent=s.outward
   $('wIn').textContent=s.arrivals.length
   let body=qty(s.glyphs,'glyph')+' in '+qty(s.sends.length,'message')+'.'
   if(!s.sends.length)body=isNew?'This room opens at the end of the round.':'No messages sent this round.'
   $('wDescription').textContent=body
   const hint=focus?(isNew?(no<5?'Next round follows this new room.':'This room joined in the final round.'):qty(nr,'LOTS','LOTS')+' present. Tap the drawing to see all rooms.'):(added?qty(added,'new room')+(added===1?' opens. ':' open. '):'')+'Tap a room to look inside.'
   $('wCaption').textContent=hint
   canvas.setAttribute('aria-label',(focus?'Room '+focus+'. ':'')+'Round '+no+'. '+body+' '+s.inside+' inside, '+s.outward+' outward. '+qty(s.arrivals.length,'copy','copies')+' arrived from the previous round. '+hint)
   const menu=$('wRoom')
   if(changed){
     menu.replaceChildren(new Option('All rooms',''))
     for(const r of stage.frame.rooms)menu.add(new Option('Room '+r.id,r.id))
   }
   menu.value=focus||''
   $('wClose').hidden=!focus
   $('wLook').textContent=s.tracks.length?'Read messages':'Explore round'
   sync();paint();resume();save()
 }
 const select=id=>step(no,id,true)
 $('wRoom').onchange=e=>select(e.target.value||null)
 $('wClose').onclick=()=>select(null)
 $('wLook').onclick=()=>s.tracks.length?panel('witnessList'):explore(no,focus)
 $('wPlay').onclick=()=>{playing=!playing;if(playing)sound.start('bytes');sync();resume()}
 $('wAuto').onclick=()=>{
   auto=!auto
   if(auto){
    playing=true
    if(no===5){step(1,null,true);return}
    age=0;sound.start('link')
   }
   sync();save();paint();resume()
 }
 $('wNext').onclick=()=>{if(no<5)step(no+1,focus,true);else{auto=false;save();sync();panel('evidence')}}
 $('wHome').onclick=exit
 $('wGuide').onclick=()=>panel('witnessGuide')
 modes.querySelector('[data-follow]').onclick=()=>follow(no)
 modes.querySelector('[data-witness]').onclick=()=>{if(focus)select(null)}
 const observer=new ResizeObserver(paint)
 observer.observe(canvas)
 function keys(e){
   if(hold||document.querySelector('dialog[open]')||e.target.closest('select,input,textarea'))return
   if(e.key==='Escape'){if(focus)select(null);else exit()}
   else if(e.key==='ArrowRight'&&no<5)step(no+1,focus,true)
   else if(e.key==='ArrowLeft'&&no>1)step(no-1,focus,true)
   else if(e.key===' '&&!e.target.closest('button,a')){e.preventDefault();$('wPlay').click()}
 }
 document.addEventListener('keydown',keys)
 document.addEventListener('visibilitychange',resume)
 step(start,room)
 loadPrints(canon).then(prints=>{
   if(disposed)return
   art=field(canvas,show,prints,select)
   $('wLoad').hidden=true;paint();resume()
 }).catch(err=>{
   if(disposed)return
   console.warn(err)
   $('wLoad').textContent='The glyphs could not load. Please refresh or choose Follow the conversation.'
 })
 return {
   get current(){return no},get focus(){return focus},get score(){return s},
   hold(v){hold=v;resume()},
   destroy(){
    disposed=true;cancelAnimationFrame(frame);observer.disconnect();art?.destroy()
    document.removeEventListener('keydown',keys)
    document.removeEventListener('visibilitychange',resume)
    root.hidden=true;root.replaceChildren()
   }
 }
}
