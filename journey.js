import {film} from './film.js?v=29'
import {etching,reduce} from './etching.js?v=25'
import {openGallery} from './gallery.js?v=25'

const $=id=>document.getElementById(id)
const num=n=>String(n).padStart(2,'0')
const count=(n,s)=>n.toLocaleString('en-GB')+' '+s+(n===1?'':'s')
const txt=(id,v)=>$(id).textContent=v
const button=(label,fn,style='')=>{
  const b=document.createElement('button');b.type='button';b.className=style;b.textContent=label;b.onclick=fn;return b
}

export function journey({show,highlights:cards,canon,work,icon,sound,exit,intro,panel,route,explore}){
  const root=$('journey'),world=$('roundCanvas'),end=$('returnBody')
  const close=show.stages.at(-1),first=show.stages[0]
  const independent=show.data.scope==='INDEPENDENT_OPENING_NOT_SEASON_CHAPTER'
  const finalDay=show.data.chapter===8||(independent&&show.data.date==='2026-12-31')
  let current=1,paused=reduce.matches,held=false,painting=null,picture=null,timer,lastTouch
  const goHome=()=>exit()
  function stopAudio(){clearTimeout(timer)}
  function playSound(){
    stopAudio()
    if(current==='end'||held||paused)return
    const card=cards[current-1],t=show.stages[current]
    if(t.added.length){
      sound.start('room')
      if(card.sound&&card.sound!=='room')timer=setTimeout(()=>{
        if(!held&&!paused&&!document.hidden)sound.start(card.sound)
      },3300)
    }else if(card.sound)sound.start(card.sound)
  }
  function motion(){
    const stop=paused||held||document.hidden
    if(stop)stopAudio()
    if(picture)picture.pause(stop)
    if(painting){painting.motion=!stop;painting.active=current==='end'&&!held&&!document.hidden}
    const control=$(current==='end'?'stopBody':'stopFilm')
    control.innerHTML=icon(paused?'play':'pause')
    control.setAttribute('aria-label',paused?'Resume drawing':'Pause drawing')
  }
  function replay(){
    paused=false;motion()
    if(picture){picture.replay();playSound()}
  }
  function toggle(){
    paused=!paused;motion()
  }
  function openWorks(n){
    hold(true)
    openGallery(show,{stage:n,onClose:()=>hold(false),onRoom:(no,id)=>explore(no,id)})
  }
  const steps=cards.map((c,i)=>{
    const b=button(num(i+1),()=>step(i+1));b.setAttribute('aria-label','Round '+(i+1));return b
  })
  $('fiveSteps').replaceChildren(...steps)
  function drawEnd(){
    if(picture){picture.destroy();picture=null}
    if(!painting)painting=etching(end)
    painting.shape(work.sample(1))
    txt('lastKicker',show.dress?'Private preview   /   Five rounds':independent?'Universe '+show.data.universe+'   /   Five rounds':(show.data.chapter===1?'Universe 1':'Chapter '+show.data.chapter)+'   /   Five rounds')
    const n=first.frame.rooms.length,m=close.frame.rooms.length
    txt('closingText',(work.total?'Every sign sent in all five rounds shaped this drawing. ':'The five rounds passed without a new sign. ')+
      (n===m?count(m,'room')+' at the start and the close. ':n+' rooms became '+m+'. ')+count(close.art,'sculpture')+' remained.')
    txt('closingData',show.data.nativeBodies+' LOTS'+'   /   '+count(work.total,'message')+'   /   '+count(work.glyphs,'glyph'))
    end.setAttribute('aria-label','The finished drawing from all five rounds. '+$('closingData').textContent+'. Drag to turn.')
    const invitation=$('invitation')
    const old=!show.dress&&show.data.release_utc<new Date().toISOString().slice(0,10)
    if(finalDay)invitation.textContent='The final universe closes the series. Revisit it in the archive.'
    else if(independent||show.data.chapter===1)invitation.textContent='This universe has ended. Return for the next independent universe at 18:00 GMT.'
    else if(show.dress)invitation.textContent='Come back on Christmas Day for the opening chapter.'
    else if(old)invitation.textContent='The story continues in the archive.'
    else invitation.textContent='The rooms remain. Come back tomorrow to see what happens next.'
    $('invitationLink').hidden=!(old||finalDay)
    const withArt=show.stages.filter(t=>t.art).at(-1)
    $('closeGallery').hidden=!withArt
    if(withArt){
      $('closeGallery').textContent=withArt===close?'See the sculptures':'See earlier sculptures'
      $('closeGallery').onclick=()=>openWorks(withArt.no)
    }
  }
  function step(value,audible=true){
    if(value===0){intro();return}
    if(value!== 'end'&&!cards[value-1])return
    current=value
    stopAudio()
    const ending=value==='end'
    root.hidden=false;$('five').hidden=ending;$('endPiece').hidden=!ending
    route(value)
    if(ending)drawEnd()
    else{
      if(painting)painting.active=false
      const c=cards[value-1],s=show.stages[value]
      txt('roundNumber','Round '+num(value)+'   /   05')
      txt('roundTitle',c.title)
      txt('roundProse',c.text)
      txt('roundFigures',count(s.frame.rooms.length,'room')+'   ·   '+count(s.art,'sculpture'))
      world.setAttribute('aria-label',c.title+' '+c.text)
      $('roundArt').hidden=!s.art
      $('roundArt').onclick=()=>openWorks(value)
      $('roundExtra').onclick=()=>panel('roundInfo',value)
      $('freeRound').onclick=()=>explore(value)
      $('advanceStory').textContent=value<5?'Next round':'See the ending'
      steps.forEach((b,i)=>{if(i===value-1)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')})
      if(!picture)picture=film(world,show,canon)
      picture.play(c)
      if(audible)playSound()
    }
    motion()
    const side=$(ending?'endCopy':'roundCopy')
    if(!reduce.matches)side.animate?.([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:450,easing:'ease-out'})
    window.scrollTo(0,0)
    $(ending?'endTitle':'roundTitle').focus({preventScroll:true})
  }
  function hold(on){held=on;motion()}
  const back=()=>step(current==='end'?5:current-1)
  const next=()=>{if(current!=='end')step(current===5?'end':current+1)}
  $('leaveStory').onclick=goHome
  $('stepBack').onclick=back
  $('advanceStory').onclick=next
  $('replayFilm').onclick=replay
  $('stopFilm').onclick=toggle
  $('stopBody').onclick=toggle
  $('closingBack').onclick=back
  $('closingHome').onclick=goHome
  $('closingStory').onclick=()=>panel('story')
  $('closingReport').onclick=()=>panel('evidence')
  $('invitationLink').onclick=()=>panel('archive')
  world.onpointerdown=e=>{lastTouch=e.clientX}
  world.onpointerup=e=>{if(lastTouch!==undefined&&Math.abs(e.clientX-lastTouch)>55)(e.clientX<lastTouch?next:back)();lastTouch=undefined}
  world.onpointercancel=()=>{lastTouch=undefined}
  function key(e){
    if(document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey||e.target===end)return
    if(e.key==='ArrowRight'){e.preventDefault();next()}
    if(e.key==='ArrowLeft'){e.preventDefault();back()}
    if(e.key==='Escape')goHome()
    if(e.key===' '&&!e.target.closest('button,a')){e.preventDefault();toggle()}
  }
  document.addEventListener('visibilitychange',motion)
  document.addEventListener('keydown',key)
  return {step,hold,get current(){return current},destroy(){
    stopAudio();picture?.destroy();painting?.destroy();root.hidden=true
    document.removeEventListener('visibilitychange',motion);document.removeEventListener('keydown',key)
    world.onpointerdown=world.onpointerup=world.onpointercancel=null
  }}
}
