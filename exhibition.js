import {modeBar,witnessView} from './witness.js?v=35'
import {glyphBook,pinNote} from './glyph-book.js?v=28'
import {journey} from './journey.js?v=35'
import {highlights} from './highlights.js?v=35'
import {openGallery} from './gallery.js?v=25'
import {completeDress,readShow,timeline} from './stage-data.js?v=35'
import {arrange} from './score.js?v=35'
import {growth} from './growth.js'
import {reduce} from './etching.js?v=24'
import {bindRunEntrance,runLabel} from './run-entrance.js?v=34'
import {makeCover} from './cover.js?v=24'
import {research,openRecord,today,json,minuteCut,released,independent} from './score.js?v=35'
import {cue,soundButton} from './effects.js?v=27'
import {sculptureViewer} from './sculptures.js'
import {spaceView} from './space.js?v=19'
import {introduction} from './visit.js?v=35'
const $=id=>document.getElementById(id)
const pad=n=>String(n).padStart(2,'0'), fmt=day=>new Date(day+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
const qty=(n,word,plural=word+'s')=>n+' '+(n===1?word:plural)
function el(t,content,cls){const o=document.createElement(t);if(content!=null)o.textContent=content;if(cls)o.className=cls;return o}
function btn(t,fn,cls){const b=el('button',t,cls);b.onclick=fn;b.type='button';return b}
const add=(...nodes)=>$('body').append(...nodes)
const icons={prev:'M5 5v14M18 5L8 12l10 7Z',next:'M19 5v14M6 5l10 7-10 7Z',pause:'M8 4v16M16 4v16',play:'M6 4v16L20 12Z',expand:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',contract:'M10 4v6H4m16 0h-6V4m0 16v-6h6M4 14h6v6',replay:'M4 10a8 8 0 1 1 1 7M4 4v6h6'}
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'" stroke-width="'+(name==='pause'?3:1.7)+'" fill="'+(['prev','next','play'].includes(name)?'currentColor':'none')+'"/></svg>'
for(const id of ['previous','next','expand'])$(id).innerHTML=icon(id==='previous'?'prev':id)
$('emblem').innerHTML=Array.from({length:12},(_,i)=>'<ellipse rx="21" ry="9.5" transform="rotate('+15*i+')" fill="none" stroke="currentColor" stroke-width="1.45"/>').join('')
let catalog=[],archiveGaps=[],canon={},record,index=0,entered=false,playing=false,elapsed=0,speed=1,frame=0,last=0,mode='room',autoResume=false,sculpture,stack=[],focused=false,view
let noticeTimer
function notice(s){$('notice').hidden=false;$('notice').textContent=s;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,3800)}
const sound=soundButton($('sound'),notice)
let tour,finalArt,finished=false,cut=null
const lengthOfVisit=()=>cut?60:record.duration
const cutIndex=()=>cut?cut.findIndex(e=>e.index===index):index
const nextIndex=dir=>cut?cut[Math.max(0,Math.min(cut.length-1,cutIndex()+dir))].index:index+dir
const cover=makeCover($('cover'),icon),imprint=growth($('imprint'))
// Start sound in the tap gesture and advance through all five rounds.
const launchRun=bindRunEntrance($('cover'),$('playRun'),()=>{
 if(!show||!record||$('landing').hidden||drawer.open)return
 openWitness(1,false,true)
})
const label=a=>({OUTSIDE_K:'Outside',ALL:'Everyone',ROOM_ECHO:'Echo'})[a]||a?.replace('LOTS-','LOTS ')||'Room'
const route=m=>m.signal==='OUTSIDE_K'?(record.multi?'Room '+m.from:label(m.actor))+' · Outward':record.multi&&!m.signal?'Room '+m.from+' to '+m.to:label(m.actor)+' to '+label(m.signal)
const indices=arr=>arr.map(t=>canon[t].index)
function glyph(t){
 const img=el('img');img.src=canon[t].asset;img.alt=t;img.width=56;img.height=58;return img
}
function tokens(node,arr,fn=t=>panel('glyph',t)){
 node.replaceChildren(...arr.map((t,i)=>{const b=btn(null,()=>fn(t,i));b.title=t;b.append(glyph(t));return b}));node.scrollLeft=0
}
let show=null,highs=[],walk=null,wholeWork=null
let simultaneous=null
const followBar=modeBar(false)
$('player').prepend(followBar)
function replayRound(){
 return show?.stages.find(s=>s.frame.barrier===record.events[index]?.f?.barrier)?.no||1
}
function follow(no){
 if(!show)return
 const start=record.events.findIndex(e=>e.kind==='stage'&&e.f.barrier===show.stages[no].frame.barrier)
 sound.start('bytes')
 enter(Math.max(0,start),true)
 $('play').focus({preventScroll:true})
}
function rememberWitness(no,room,auto){
 const u=new URL(location.pathname,location.href)
 if(record.item.dress)u.searchParams.set('preview','12')
 else u.searchParams.set('date',record.item.release_utc)
 u.searchParams.set('view','witness');u.searchParams.set('round',no)
 if(room)u.searchParams.set('room',room)
 if(auto)u.searchParams.set('auto','1')
 try{history.replaceState(null,'',u)}catch{}
}
function openWitness(start=1,direct=false,autoplay=false,room=null){
 if(!show||!record)return
 closePanel();leaveOtherViews();setPlay(false);entered=false;cover.active=imprint.active=false;focusMode(false)
 $('player').hidden=$('landing').hidden=true
 if(direct)sound.direct();else sound.start('room')
 const no=Number.isInteger(start)&&start>=1&&start<=5?start:1
 simultaneous=witnessView({show,canon,icon,sound,exit,follow,explore,panel,notify:notice,remember:rememberWitness,start:no,autoplay,room})
 $('wTitle').focus({preventScroll:true});window.scrollTo(0,0)
}
$('followRun').onclick=()=>{
 if(!show||!record||$('landing').hidden||drawer.open)return
 sound.start('room')
 enter(0,true,false)
 $('play').focus({preventScroll:true})
}
followBar.querySelector('[data-witness]').onclick=()=>openWitness(replayRound())
followBar.querySelector('[data-follow]').onclick=()=>$('play').focus({preventScroll:true})
const ordered=(n,word)=>n.toLocaleString('en-GB')+' '+word+(n===1?'':'s')
function rememberStep(value){
 const u=new URL(location.href)
 for(const k of ['intro','view','watch','auto','room','story','test','opening','sounds','glyphs','gallery','archive','evidence'])u.searchParams.delete(k)
 if(show.dress&&today()!=='2026-12-24')u.searchParams.set('preview','12')
 if(value)u.searchParams.set('round',value);else u.searchParams.delete('round')
 try{history.replaceState(null,'',u)}catch{}
}
function explore(stage,room=null,message=null,details=false){
 const u=new URL(stagesURL(),location.href)
 u.searchParams.set('stage',stage)
 if(room)u.searchParams.set('room',room)
 if(message){
   const list=show.stages[stage].stream.filter(m=>!room||(m.type==='arrival'?m.to:m.from)===room)
   const i=list.indexOf(message)
   if(i>=0){u.searchParams.set('message',i+1);if(details)u.searchParams.set('detail','1')}
 }
 if(walk)u.searchParams.set('return',walk.current)
 location.assign(u.href)
}
function startWalk(which,audible=true){
 if(!show)return
 closePanel()
 if(!walk){
   leaveOtherViews();setPlay(false);entered=false;cover.active=imprint.active=false;focusMode(false)
   $('player').hidden=$('landing').hidden=true
   walk=journey({show,highlights:highs,canon,work:wholeWork,icon,sound,exit,intro:()=>begin(true,9),panel,route:rememberStep,explore})
 }
 walk.step(which,audible)
}
const artStage=()=>show?.stages.filter(t=>t.art).at(-1)
function sculpturesAt(n=artStage()?.no,id=null){
 if(!show||!show.stages[n]?.art)return
 const playingNow=playing
 tour?.hold(true);walk?.hold(true);simultaneous?.hold(true);cover.active=false
 if(entered)setPlay(false)
 openGallery(show,{stage:n,room:id,onRoom:explore,onClose:()=>{
   if(drawer.open)return
   walk?.hold(false);tour?.hold(false);simultaneous?.hold(false);cover.active=!simultaneous&&!walk&&!tour&&!entered&&!finished
   if(playingNow&&entered)setPlay(true)
 }})
}
$('showGallery').onclick=()=>sculpturesAt(simultaneous?.score.stage.art?simultaneous.current:undefined)
function details(n){
 const s=show.stages[n],c=highs[n-1],m=c.message
 setTitle(c.title,'Round '+n+' of 5')
 add(p(c.text))
 if(m){
   if(m.glyphs.length>1)add(sub('The film shows the first sign. Here is the full message.'))
   const strip=el('div',null,'readSigns')
   for(const t of m.glyphs){
     const b=btn(null,()=>panel('glyph',t));b.title=t;b.append(glyph(t));strip.append(b)
   }
   add(strip,sub(m.glyphs.join(' · ')))
 }
 add(p(c.detail))
 if(c.type==='art')add(sub('The recording identifies the artwork controller and the room. It does not identify a particular sculpture as the sender.'))
 if(c.work)add(row('Inside Room '+c.work,'See the works there at the end of this round.',()=>sculpturesAt(n,c.work)))
 if(c.evidenceRoom)add(row(m?'Follow this message':'Enter Room '+c.evidenceRoom,m?'Open the record in Room '+c.evidenceRoom+'.':'Explore this room and its neighbours.',()=>explore(n,c.evidenceRoom,m,!!m)))
 add(h('Across all rooms'),p(ordered(s.frame.rooms.length,'room')+' · '+ordered(s.art,'sculpture')+' · '+ordered(s.sends.length,'message')+' sent · '+qty(s.arrivals.length,'copy','copies')+' received.'),
 row('Explore round '+n,'Open the map, the sculptures and the complete record.',()=>explore(n)),
 row('Back to the visit','Return to the same moment.',closePanel))
}
function evidence(){
 const ss=show.stages.slice(1),sends=ss.flatMap(t=>t.sends),out=sends.filter(m=>m.type==='out')
 const arrivals=ss.reduce((v,t)=>v+t.arrivals.length,0)
 const gates=out.flatMap(m=>m.doors)
 const blocked=gates.filter(d=>d.status==='blocked').length,pending=gates.filter(d=>d.status==='pending').length
 const voices=sends.filter(m=>m.actor.startsWith('Artwork ')).length
 setTitle('What happened?',show.dress?'Private preview · Full recording':show.title)
 add(p(show.data.nativeBodies+' LOTS attended five rounds. All '+show.data.compulsory_encounters+' required encounters took place. Responding was optional.'),
   p(ordered(sends.length-out.length,'message')+' stayed in one room. '+ordered(out.length,'message')+' went to the doors. '+qty(arrivals,'copy','copies')+' arrived. One message can pass through several doors.'),
   p(ordered(blocked,'route')+(blocked===1?' was':' were')+' blocked. '+qty(pending,'copy','copies')+(pending===1?' was':' were')+' waiting when the recording ended.'))
 if(voices)add(h('When art speaks'),p(ordered(voices,'message')+' came from artwork controllers. A sculpture can gain a program that can send signs or change its surroundings.'))
 add(h('The five rounds'))
 for(const c of highs){
   const t=show.stages[c.no]
   add(row(numRound(c.no)+'  '+c.title,ordered(t.sends.length,'message')+' · '+ordered(t.frame.rooms.length,'room')+' · '+ordered(t.art,'sculpture'),()=>panel('roundInfo',c.no)))
 }
 add(h('What the record can tell us'),p('The record shows who sent each sign, the routes it took and the geometry left in the rooms. It cannot tell us what a sign meant to a LOTS or whether anyone understood it.'),
    sub('The positions, movement, sound and drawing are the artist’s interpretation. Timings are compressed. The highlighted moments are selected from this recording.'),
    row('Open the complete report','Explore messages, room changes and sculptures.',stagesURL()+'&stage=5&report=1'+(walk?'&return='+walk.current:'')))
}
function numRound(n){return String(n).padStart(2,'0')+'   /   '}

function setEdition(r){
 show=r.item.dress||r.data.chapter||independent(r.data)?timeline(r.data,r.item.dress?'dress':'daily',canon):null
 highs=show?highlights(show):[]
 $('showGallery').hidden=!artStage()
 $('pace').hidden=$('question').hidden=document.querySelector('.plateName').hidden=!show
 document.body.classList.toggle('series',!!show)
 cut=null;view?.destroy();view=null;index=0;elapsed=0;record=r;imprint.setCodes(indices(r.symbols))
 const {multi,frames,data,item}=r
 const num=multi?data.nativeBodies:r.people.length
 const n=multi?frames[0].rooms.length:1
 $('freeze').hidden=false
 $('enter').onclick=begin
 document.title=item.dress?'The White Rooms · LOTS':item.research?'Six-room rehearsal — LOTS':n===1?'LOTS — The White Room':'LOTS — The White Rooms'
 $('date').textContent=item.dress?'24 December   /   Private preview':item.research?'Christmas   /   Dress rehearsal':fmt(item.release_utc)+'   /   '+(item.release_utc===today()?'Daily replay':'Archive replay')
 $('replayName').textContent=item.dress?'The White Rooms':item.research?'FOAM 11 · Rehearsal':fmt(item.release_utc)
 $('plural').textContent=n>1?'s':''
 $('premise').textContent=item.research&&!item.dress?'Twelve rooms. Twelve artists in each. Explore the Christmas plan, then watch the earlier six-room recording.':(num===10?'Ten':num===60?'Sixty':num)+' digital artists called LOTS share '+(n===1?'one white room.':(n===6?'six':n)+' connected rooms.')+' They must meet. They can sculpt, send signs or stay silent.'
 if(multi&&data.chapter){
   $('date').textContent=fmt(item.release_utc)+'   /   '+(data.chapter===1?'Universe 1 · Original opening':'Chapter '+data.chapter)
   $('premise').textContent=data.chapter===1?'Twelve rooms. Twelve artists in each. They must meet five times. What they make, or whether they answer, is up to them.':'Yesterday’s rooms carry on. Watch '+num+' LOTS meet again in '+n+' rooms. They can make art, send signs and change the doors.'
 }
 $('enter').disabled=false;$('enter').querySelector('span').textContent='Begin visit'
 $('alt').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="6" r="4.5"/><circle cx="6.5" cy="16.5" r="4.5"/><circle cx="17.5" cy="16.5" r="4.5"/><path d="M10 10l-1.6 2.5M14 10l1.6 2.5M11 16.5h2"/></svg>'+(item.research?'1 min replay':multi?'Skip to replay':'Six-room rehearsal')
 $('alt').disabled=false
 $('dailyNav').hidden=!item.research||item.dress
 $('rehearseNav').hidden=true
 $('dailyNav').onclick=()=>location.assign('./?date='+today())
 $('alt').onclick=item.research?()=>{sound.start('room');enter(0,true,true)}:multi?()=>{sound.start('room');enter()}:()=>rehearse(true)
 if(multi&&!item.research&&(data.chapter||independent(data))){
    $('alt').textContent=item.release_utc===today()?'Today’s White Rooms':'Explore the rooms'
    $('alt').onclick=()=>location.assign(stagesURL())
 }
 const work=wholeWork=cover.set(r,canon)
 launchRun(!!show,runLabel(item,catalog),$('runLabel'))
 $('followRun').hidden=followBar.hidden=!show
 if(multi&&(item.dress||data.chapter||independent(data))){
   $('question').textContent=data.chapter>1?'What happens when the same 144 digital artists meet again?':'What happens when 144 digital artists are left alone together?'
   const when=item.dress?'':item.release_utc===today()?' yesterday':' on '+fmt(data.date)
   if(independent(data))$('date').textContent=fmt(item.release_utc)+'   /   Universe '+data.universe+(item.release_utc===today()?' · Independent run':' · Archive replay')
   const count=work.total.toLocaleString('en-GB')
   $('premise').textContent='They began in '+n+' rooms. '+(work.total
     ?'This sculpture traces '+(work.total===1?'the only message': 'all '+count+' messages')+' sent'+when+' over five rounds.'
     :'No messages were sent'+when+' in five rounds.')
   $('enter').querySelector('span').textContent='Guided visit'
   $('alt').textContent='Explore freely'
   $('alt').onclick=()=>explore(0)
   $('replayName').textContent=item.dress?'The White Rooms':fmt(item.release_utc)
 }
 cover.active=true
}
function stagesURL(){
 const which=record?.item.dress?'edition=12':record.item.research?'edition=foam11':'date='+encodeURIComponent(record.item.release_utc)
 return 'stages.html?'+which+($('sound').getAttribute('aria-pressed')==='false'?'&silent=1':'')
}
let openingRehearsal=false
function rehearsalProblem(){
 setTitle('Six-room rehearsal','Playback unavailable')
 add(p('The six-room recording could not be opened here. Try the original viewer to watch the same recording.'),row('Open the original viewer','FOAM 11 · Six rooms, 60 LOTS','rehearsal-detail.html'))
}
async function rehearse(guided=false){
 if(openingRehearsal)return
 openingRehearsal=true
 sound.start(guided?'arrival':'room')
 const control=$('alt'),saved=control.innerHTML
 control.disabled=true;control.textContent='Opening…';$('rehearseNav').disabled=true
 autoResume=false;closePanel()
 if(entered)setPlay(false)
 try{
   const r=record?.item.research?record:await openRecord(research,canon)
   autoResume=false;closePanel();if(entered)setPlay(false);focusMode(false)
   leaveOtherViews();setEdition(r);if(guided)begin(true);else enter()
   // Recording selection must work even in embedded browsers without writable history.
   try{history.pushState(null,'','/?edition=foam11&watch='+(guided?'0':'1'))}catch{}
 }catch(err){
   control.innerHTML=saved;console.warn(err.message)
   panel('rehearsalProblem')
 }finally{
   openingRehearsal=false;control.disabled=false;$('rehearseNav').disabled=false
 }
}
$('rehearseNav').onclick=()=>rehearse(false)
window.addEventListener('popstate',()=>location.reload())
async function init(){
 const p=new URLSearchParams(location.search),page=location.pathname.split('/').filter(Boolean).pop()?.replace(/\.html$/,'')
 const openingVisit=p.get('opening')==='12',firstVisit=p.get('intro')==='12'||(!!completeDress&&p.get('test')==='1'&&!p.has('edition')&&!p.has('watch'))
 const demo=p.get('test')==='1'||document.body.dataset.edition==='rehearsal'||page==='rehearsal'||p.get('edition')==='foam11',date=p.get('date')||today()
 try{
  const [cat,art,atlas]=await Promise.all([json('assets/exhibitions.json').catch(()=>({daily:[]})),json('assets/GLYPH_CANON.json'),json('assets/glyph-atlas.json').catch(()=>({}))])
  catalog=cat.daily.filter(e=>released(e)).sort((a,b)=>b.release_utc.localeCompare(a.release_utc))
  archiveGaps=(cat.unavailable||[]).filter(e=>released(e))
  canon=Object.fromEntries(art.glyphs.map(g=>[g.token,{...g,asset:atlas[g.token]?'data:image/svg+xml;base64,'+atlas[g.token]:g.asset}]))
  const preview=!p.has('date')&&(p.get('preview')==='12'||firstVisit&&p.get('test')==='1'||!demo&&date==='2026-12-24'&&!p.has('watch')&&page!=='universe')
  const entry=demo||preview?research:catalog.find(e=>e.release_utc===date)||(!p.has('date')?catalog.find(e=>e.kind==='multi-room')||catalog[0]:null)
  if(!entry||(page==='universe'&&entry.kind!=='multi-room'))throw Error('No edition')
  let r
  if(preview){
    if(!completeDress)throw Error('No verified preview')
    const d=(await readShow(new URLSearchParams('edition=12'),canon)).data
    r={data:d,multi:true,frames:d.frames,item:{research:true,dress:true},...arrange(d,true)}
  }else r=await openRecord(entry,canon)
  setEdition(r)
  if(!demo&&!preview&&!p.has('date')&&entry.release_utc!==today())setInterval(async()=>{
    try{if(!$('landing').hidden&&!drawer.open&&(await json('assets/exhibitions.json')).daily.some(e=>e.release_utc===today()&&released(e)))location.reload()}catch{}
  },60000)
  if(p.get('silent')==='1')sound.direct()
  if(show&&p.get('view')==='witness'&&!drawer.open){
    openWitness(Number(p.get('round')),true,p.get('auto')==='1',p.get('room'))
  }else if(show&&/^(?:[1-5]|end)$/.test(p.get('round')||'')&&!drawer.open){
    startWalk(p.get('round')==='end'?'end':Number(p.get('round')),false)
  }else if((openingVisit||firstVisit)&&!drawer.open){
    begin(true,openingVisit?5:0)
  }else if(!drawer.open&&!p.has('outside')&&!p.has('inside')&&!p.has('nest')&&(p.get('watch')==='1'||(demo&&!p.has('watch')&&!p.has('test')))){sound.direct();enter(0,true,p.get('test')==='1');if(p.get('view')==='imprint')switchMode('trace')}
  else if(drawer.open&&['story','glyphs'].includes(stack.at(-1)?.[0])){renderPanel(...stack.at(-1));cover.active=false}
 }catch(err){
  $('date').textContent='Daily exhibition'
  $('premise').textContent='No verified recording is available for this selection. You can still explore the archive.'
  $('enter').disabled=false;$('enter').querySelector('span').textContent='Open archive';$('enter').onclick=()=>panel('archive')
  $('followRun').hidden=followBar.hidden=true;launchRun(false);$('bodyControls').hidden=true;$('freeze').hidden=true;cover.active=false
  $('alt').disabled=false
  if((firstVisit||openingVisit||p.get('preview')==='12')&&completeDress){
   $('date').textContent='Twelve White Rooms'
   $('premise').textContent='The five rounds could not be verified. Please try again.'
   $('alt').textContent='Try again';$('alt').onclick=()=>location.reload()
  }else if(demo){
   $('date').textContent='Six-room rehearsal'
   $('premise').textContent='The rehearsal could not load. You can also watch the six rooms in the original viewer.'
   $('enter').querySelector('span').textContent='Original viewer'
   $('enter').onclick=()=>location.assign('rehearsal-detail.html')
   $('alt').textContent='Daily exhibition';$('alt').onclick=()=>location.assign('./')
  }else{
   $('alt').hidden=true
  }
  console.warn(err.message)
  if(!demo&&!p.has('date')&&!catalog.some(e=>e.release_utc===today()))setInterval(async()=>{
    try{if((await json('assets/exhibitions.json')).daily.some(e=>e.release_utc===today()&&released(e)))location.reload()}catch{}
  },60000)
 }
 const nested=record?.multi&&record.data.changes.find(a=>a.action==='NEST'&&a.target===p.get('nest'))
 if(nested){
   const step=record.events.find(e=>e.kind==='stage'&&e.f.barrier===nested.barrier)
   if(step){enter(step.index,false);elapsed=step.end-.0001;paint();panel('inspect',nested.target)}
 }else if(record?.internal.length&&p.has('inside')){
   const chosen=p.get('inside').padStart(2,'0')
   const a=record.internal.find(e=>e.local.from===chosen)
   if(a){enter(a.index,false);panel('message')}else panel('inside')
 }else if(record?.outside.length&&p.has('outside')){
   const ix=Number(p.get('outside'))-1
   if(record.outside[ix]){
     enter(record.outside[ix].index,false)
     panel('message')
   }else panel('outside')
 }else if(p.get('archive')==='1')panel('archive')
 else if(show&&p.get('gallery')==='1')sculpturesAt()
 else if(show&&p.get('evidence')==='1')panel('evidence')
 else if(record&&p.has('glyphs'))panel('glyphs',p.get('glyphs'))
 else if(record&&p.get('sounds')==='1')panel('sound')
 else if(record&&['simple','academic'].includes(p.get('story')))panel('story',p.get('story'))
 if(!demo&&!p.has('date')){const day=today();setInterval(()=>{if(today()!==day)location.reload()},10000)}
}
init()

// Replay and narrative
const now=()=>record.events[index]
function at(e){
 if(e.kind==='end')return 'End of replay'
 if(e.local)return 'Room '+e.local.from+' · Inside'
 if(e.outNumber)return 'Outward · '+e.outNumber+' / '+record.outside.length
 if(record.multi&&independent(record.data)){
   return !e.i?'Universe '+record.data.universe+' · Opening':e.i===1?'Registration':'Round '+(e.i-1)+' / 5'
 }
 if(record.multi&&record.data.chapter){
   const ch=record.data.chapter
   if(!e.i)return (ch===1?'Universe 1':'Chapter '+ch)+' · Opening'
   if(ch===1&&e.i===1)return 'Universe 1 · Arrival'
   return (ch===1?'Universe 1':'Chapter '+ch)+' · Round '+(e.i-(ch===1?1:0))+' / 5'
 }
 if(e.ch)return 'Chapter '+e.ch.chapter
 return record.multi?'Snapshot '+(e.i+1)+' / '+record.frames.length:'Chapter '+e.f.chapter+(Number.isFinite(e.f.second)?'  /  '+time(e.f.second)+' recorded':'')
}
const time=s=>Math.floor(s/60)+':'+pad(Math.floor(s%60))
function phrase(e){
 const {f,kind,m,arts,changes,newRooms}=e,{multi,people,data,frames,messages}=record
 if(e.local){
   const a=e.local,n=e.roster.indexOf(a.actor)+1
   const which=n?pad(n):'The artwork'
   const dest=a.signal==='ALL'?'everyone in this room':a.actor===a.signal?'itself':pad(e.roster.indexOf(a.signal)+1)
   return ['Inside room '+a.from,which+' sends '+qty(a.glyphs.length,'glyph')+' to '+dest+'. '+(e.interior.works?qty(e.interior.works,'sculpture')+' in this snapshot.':'The centre is empty.')]
 }
 if(e.outNumber){
   const sender=e.out?label(e.out.actor)+' in room '+e.out.from:label(m.actor)
   const detail=e.copies?(e.copies.length===0?'No delivery appears before the recording ends.':e.copies.length===1?'One copy arrives in room '+record.events[e.copies[0]].m.to+' at the next step.':qty(e.copies.length,'copy','copies')+' arrive in other rooms at the next step.'):'Each link can let the message through or block it.'
   return [multi?'Beyond the room':'Outside Outside?',sender+' sends '+qty((e.out||m).glyphs.length,'glyph')+' beyond the room. '+(multi?detail:'The recording shows no reply from outside.')]
 }
 if(kind==='end'){
   return [multi?qty(f.rooms.length,'room')+' at the close.':'The room falls still.',
   multi?'The replay closes with '+qty(f.rooms.reduce((s,r)=>s+r.works,0),'sculpture')+' and '+qty(messages.length,'delivered copy','delivered copies')+'.':
   'The room closes with '+qty(Object.keys(f.scene).length,'sculpture')+' and '+qty(messages.length,'message')+'. '+quota()]
 }
 if(kind==='quiet')return ['A quiet chapter.',e.ch.encounters===0?'No compulsory encounters settled in this chapter. The last recorded scene remains in view.':'This chapter has no further recorded scenes.']
 if(m){
   const name=label(m.actor),num=qty(m.glyphs.length,'glyph')
   if(multi)return ['Outside Inside','From room '+m.from+' to room '+m.to+'. This copy reaches the whole room. Its arrival tells us nothing about a reply.']
   return [name+' speaks.',m.signal==='OUTSIDE_K'?'A message of '+num+' addressed beyond the room.':num+' addressed to '+label(m.signal)+'.']
 }
 if(!e.i&&record.multi&&record.data.chapter>1)return ['The rooms return.',qty(e.f.rooms.length,'room')+' carried over from the last chapter. Each dot is a LOTS. Each number is a room.']
 if(!e.i)return multi?['A shared world.',data.nativeBodies+' LOTS begin in '+qty(f.rooms.length,'connected room')+'. Numbers mark rooms. Each dot is one LOTS. Watch for a new room opening.']:['An empty room.',people.length+' digital artists will share this space. Every meeting gives them a choice.']
 if(multi){
   const n=f.rooms.length
   if(newRooms.length){
    const first=newRooms[0],line=first.birth?'Room '+first.id+' grew from room '+first.birth+'. ':''
    return [qty(newRooms.length,'new room')+'.',line+'There are now '+qty(n,'room')+'. '+(e.births.length?qty(e.births.length,'artwork controller')+(e.births.length===1?' appears.':' appear.'):'')]
   }
   if(changes.length)return ['The network shifts.',qty(changes.length,'change')+' to the architecture. Select a room to explore its connections.']
   return [qty(n,'room')+'.',qty(f.edges.length,'recorded connection')+'. '+(e.ms.length?qty(e.ms.length,'delivery','deliveries')+' to follow.':'No message deliveries in this snapshot.')]
 }
 if(arts.length){
   const names=[...new Set(arts.map(a=>label(a.actor)))].join(' and ')
   const fresh=arts.reduce((s,a)=>s+(a.new?.length||0),0)
   return [fresh?(Object.keys(f.scene).length===1&&e.i===record.frames.findIndex(b=>b.art.length)?'The first sculpture.':qty(fresh,'new sculpture')+'.'):'A work changes.',names+' '+(arts.length===1?'makes':'make')+' a mark. '+qty(Object.keys(f.scene).length,'sculpture')+' in the room.']
 }
 const list=f.actors
 if(list.some(a=>a.native_decision==='REGISTER'))return ['The artists arrive.',qty(list.filter(a=>a.native_decision==='REGISTER').length,'artist')+' registered. Each can send a message, change a work or do neither.']
 const withdrawals=list.filter(a=>a.native_decision==='WITHDRAW')
 if(withdrawals.length)return ['A withdrawal.',(withdrawals.length>2?qty(withdrawals.length,'artist'):withdrawals.map(a=>label(a.actor)).join(' and '))+' chose to withdraw. No sculpture changed in this moment.']
 if(list.length===1)return [label(list[0].actor)+' · '+list[0].native_decision.toLowerCase(),e.ms.length?qty(e.ms.length,'message')+' in this moment.':'There was no message or change to the sculpture.']
 return [e.ms.length?'An exchange.':'A pause.',qty(list.length,'recorded decision')+'. No sculpture changed.']
}
function quota(){
 const d=record.data
 return Number.isFinite(d.compulsory_encounters)&&Number.isFinite(d.quota_goal)?d.compulsory_encounters+' of '+d.quota_goal+' planned encounters settled.':''
}
function enter(start=0,run=true,short=false){
 cut=short&&record.item.research?minuteCut(record):null
 if(cut){speed=1;$('speed').value='1'}
 if(record.item.research&&!record.item.dress)$('replayName').textContent=cut?'FOAM 11 · 1 min':'FOAM 11 · Full replay'
 leaveOtherViews();entered=true;$('rehearseNav').hidden=true;cover.active=false;$('landing').hidden=true;$('player').hidden=false
 if(!view)view=spaceView($('space'),record,canon,p=>{
  if(p.local)panel('message')
  else if(p.work)panel('sculpt',record.works.findIndex(w=>w.id===p.work))
  else panel('inspect',p.id)
 })
 $('insideLink').hidden=!record.internal.length
 $('outsideLink').hidden=!record.outside.length
 $('inspect').textContent=record.multi?'Rooms':'Bodies'
 document.querySelector('[data-mode=room]').textContent=record.multi?'Rooms':'Room'
 $('ticks').replaceChildren(...(cut||record.events.filter(e=>e.kind==='stage'||e.outNumber)).map((e,j)=>{
   const s=el('i');if(e.outNumber)s.className='depart';s.style.left=(cut?j/cut.length:e.begin/record.duration)*100+'%';return s
 }))
 switchMode('room');jump(start,run);window.scrollTo(0,0)
}
function exit(){
 if(show)rememberStep(null)
 cut=null
 leaveOtherViews()
 setPlay(false);entered=false;$('rehearseNav').hidden=true;cover.active=true;imprint.active=false
 $('player').hidden=true;$('landing').hidden=false;focusMode(false)
 try{
   const u=new URL(location.href);u.searchParams.delete('intro');u.searchParams.delete('watch');u.searchParams.delete('view');u.searchParams.delete('story');u.searchParams.delete('outside');u.searchParams.delete('inside');u.searchParams.delete('nest');u.searchParams.delete('opening')
   if(record?.item.dress){
     u.searchParams.delete('edition');u.searchParams.delete('test')
     if(today()!=='2026-12-24')u.searchParams.set('preview','12')
     $('rehearseNav').hidden=true
   }else if(record.item.research){u.searchParams.set('edition','foam11');u.searchParams.set('watch','0')}
   history.replaceState(null,'',u)
 }catch{}
 window.scrollTo(0,0)
}
function switchMode(next){
 mode=next;const trace=mode==='trace'
 for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
 $('space').hidden=trace;$('imprint').hidden=!trace;imprint.active=trace&&entered
 $('key').lastElementChild.textContent=trace?'Interpretation of the glyphs':record.multi?'Reading the network':'Reading the room'
 if(entered){refresh(true);paint()}
}
function focusMode(v){
 focused=v;document.body.classList.toggle('focus',v)
 $('expand').innerHTML=icon(v?'contract':'expand');$('expand').setAttribute('aria-label',v?'Show exhibition panels':'Hide exhibition panels')
}
function refresh(instant=false){
 const e=now(),trace=mode==='trace'
 $('player').classList.toggle('outside',!!e.outNumber)
 $('player').classList.toggle('inside',!!e.local)
 $('when').textContent=e.outNumber?'Outward message   /   '+pad(e.outNumber)+' of '+pad(record.outside.length):record.item.dress?'Private preview · '+qty(e.f.rooms.length,'room'):record.item.research?'Rehearsal · '+qty(e.f.rooms.length,'room')+' · '+record.data.nativeBodies+' LOTS':at(e)
 if(e.local)$('when').textContent='Local message   /   '+pad(e.localNumber)+' of '+record.internal.length
 if(cut)$('when').textContent='1 min replay   /   '+pad(cutIndex()+1)+' of 15'
 if(mode==='room')$('key').lastElementChild.textContent=e.local?'Reading the room':record.multi?'Reading the network':'Reading the room'
 const [title,description]=phrase(e)
 $('event').textContent=title;$('action').textContent=description
 const signal=e.local||e.out||e.m
 $('conversation').hidden=!signal
 if(signal){
   $('route').textContent=e.local?'Who sent it?':e.outNumber?'Follow the sign':record.multi?qty(signal.glyphs.length,'glyph')+' · View all':'Message '+pad(e.count)+' / '+pad(record.messages.length)+' · View all'
   tokens($('phrase'),signal.glyphs)
 }
 $('previous').disabled=index===0;$('next').disabled=index===record.events.length-1
 $('log').textContent='Events'

 if(e.kind==='end'&&focused)focusMode(false)
}
function controls(){
 const ended=elapsed>=lengthOfVisit()
 $('play').innerHTML=icon(ended?'replay':playing?'pause':'play')
 $('play').setAttribute('aria-label',ended?'Replay':playing?'Pause':'Play')
}
function setPlay(v){
 playing=v;last=performance.now();controls()
 cancelAnimationFrame(frame);if(playing)frame=requestAnimationFrame(tick)
}
function jump(n,run=false){
 index=Math.min(record.events.length-1,Math.max(0,n))
 if(cut&&cutIndex()<0){enter(index,run);return}
 elapsed=cut?4*cutIndex():!run&&(now().m||now().local||now().out)?now().end-.0001:now().begin
 setPlay(run);refresh(true);paint()
 if(run)playCue(now())
}
function playCue(e){
 if(e.local){cue('bytes',-.32);return}
 if(e.outNumber){cue('outside');return}
 if(e.births?.length&&!e.m){
   cue('arrival',-.2)
   if(e.newRooms?.length)setTimeout(()=>{if(entered&&playing&&now()===e)cue('room',.2)},1000)
   return
 }
 if(e.m){cue(record.multi?'transit':'bytes',Math.sin(e.count*2.1)*.5);return}
 if(e.newRooms?.length)return cue('room')
 if(e.changes?.some(c=>!e.newRooms.some(r=>r.id===c.target)))cue('link',.4)
 if(e.arts?.length)cue('mark')
}
let marked=-1,drawTime=0
function paint(){
 const e=now(),s=Math.min(1,cut?(elapsed-cutIndex()*4)/4:(elapsed-e.begin)/e.hold)
 if(mode==='room')view(e,s,elapsed,playing)
 else imprint.at(e.symbols-(e.m&&!reduce.matches&&s<.999?e.m.glyphs.length*(1-s):0))
 const seq=e.local||e.m||e.out
 if(seq){
   const slot=Math.min(seq.glyphs.length-1,Math.floor(s*seq.glyphs.length)),node=$('phrase')
   if(marked!==slot||!node.querySelector('.lit')){
    marked=slot;const lit=node.children[slot];node.querySelector('.lit')?.classList.remove('lit')
    if(lit){lit.classList.add('lit');node.scrollLeft=lit.offsetLeft-node.offsetLeft-node.clientWidth*.45}
   }
 }
 const progress=Math.round(10000*elapsed/lengthOfVisit())
 $('seek').value=progress;$('seek').style.setProperty('--completed',progress/100+'%')
 $('position').textContent=time(elapsed)+' / '+time(lengthOfVisit())
 $('seek').setAttribute('aria-valuetext',at(e)+', '+time(elapsed)+' of '+time(lengthOfVisit())+' replay time')
}
function tick(t){
 if(!playing||!entered)return
 if(!document.hidden)elapsed=Math.min(lengthOfVisit(),elapsed+Math.max(0,Math.min(cut?1:.24,(t-last)/1000))*speed)
 last=t
 if(cut){
   const n=cut[Math.min(14,Math.floor(elapsed/4))].index
   if(n!==index){index=n;refresh();playCue(now())}
 }else while(elapsed>=now().end&&index<record.events.length-1){index++;refresh();playCue(now())}
 if(t-drawTime>31||elapsed===lengthOfVisit()){paint();drawTime=t}
 if(elapsed===lengthOfVisit())finale();else frame=requestAnimationFrame(tick)
}
$('seek').oninput=()=>{
 setPlay(false);elapsed=Number($('seek').value)*lengthOfVisit()/10000
 index=cut?cut[Math.min(14,Math.floor(elapsed/4))].index:record.events.findIndex(e=>e.end>elapsed);if(index<0)index=record.events.length-1
 refresh(true);paint();controls()
 if(elapsed===lengthOfVisit())finale()
}
$('speed').onchange=()=>speed=Number($('speed').value)
$('play').onclick=()=>elapsed>=lengthOfVisit()?jump(0,true):setPlay(!playing)
$('previous').onclick=()=>jump(nextIndex(-1));$('next').onclick=()=>nextIndex(1)===record.events.length-1?finale():jump(nextIndex(1))
$('enter').onclick=begin
$('back').onclick=exit
$('home').onclick=e=>{if(entered||finished||tour||walk||simultaneous){e.preventDefault();exit()}}
$('expand').onclick=()=>focusMode(!focused)
$('works').onclick=()=>panel('sculpt')
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>switchMode(b.dataset.mode)
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||walk)return
 if(tour){
   if(e.key==='Escape')exit()
   if(e.key==='ArrowRight')$('nextTour').click()
   if(e.key==='ArrowLeft')$('prevTour').click()
   if(e.key===' '&&!e.target.closest('button,a')){e.preventDefault();$('holdTour').click()}
   return
 }
 if(finished&&e.key==='Escape')exit()
 if(!entered||e.target.closest('input,select,button,a,canvas'))return
 if(e.key==='Escape')focused?focusMode(false):exit()
 if(e.key===' '){e.preventDefault();$('play').click()}
 if(e.key==='ArrowLeft')jump(nextIndex(-1))
 if(e.key==='ArrowRight')jump(nextIndex(1))
})

// Gallery panels. Opening a panel holds the replay at the selected instant.
const drawer=$('drawer'),p=s=>el('p',s),sub=s=>el('p',s,'minor'),h=s=>el('h3',s)
function row(title,detail,fn){
 const a=typeof fn==='string'?el('a',title,'row'):btn(title,fn,'row')
 if(typeof fn==='string')a.href=fn
 if(detail)a.append(el('span',detail,'minor'))
 return a
}
function panel(key,arg,replace=false){
 if(!drawer.open){
   walk?.hold(true);tour?.hold(true);simultaneous?.hold(true);autoResume=playing;if(entered)setPlay(false);cover.active=false
   drawer.showModal()
 }
 if(replace)stack.pop()
 stack.push([key,arg]);renderPanel(key,arg)
}
function afterPanel(){
 sculpture?.destroy();sculpture=null;stack=[]
 walk?.hold(false);tour?.hold(false);simultaneous?.hold(false);cover.active=!simultaneous&&!walk&&!entered&&!tour&&!finished&&!!record
 if(autoResume&&entered)setPlay(true)
 autoResume=false
}
function closePanel(){
 if(drawer.open){drawer.close();afterPanel()}
}
drawer.addEventListener('cancel',e=>{e.preventDefault();closePanel()})
drawer.onclick=e=>{if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)closePanel()}
$('close').onclick=closePanel
$('returnPanel').onclick=()=>{stack.pop();renderPanel(...stack.at(-1))}
for(const b of document.querySelectorAll('[data-open]'))b.onclick=()=>panel(b.dataset.open)
function go(n,run=false){
 autoResume=false;closePanel()
 if(run&&!entered)sound.start(record.events[n].outNumber?'outside':record.events[n].local?'bytes':record.events[n].m&&record.multi?'transit':'room')
 if(!entered||cut)enter(n,run);else{focusMode(false);if(record.events[n].local||record.events[n].out)switchMode('room');jump(n,run)}
}
const setTitle=(name,kicker='The White Room')=>{$('panelTitle').textContent=name;$('sectionName').textContent=kicker}
const replayURL=i=>i.research?'rehearsal.html':'index.html?date='+encodeURIComponent(i.release_utc)
const detailURL=i=>i.research?'rehearsal-detail.html':(i.kind==='multi-room'?'universe-detail.html':'detail.html')+'?date='+encodeURIComponent(i.release_utc)
function renderPanel(key,arg){
 sculpture?.destroy();sculpture=null
 $('body').replaceChildren();drawer.classList.toggle('wide',key==='sculpt'&&!!record?.works.length)
 $('returnPanel').hidden=stack.length<2
 const section=drawer.querySelector('.content')
 section.scrollTop=0
 const r=record,e=r?now():null
 if(key==='roundInfo'&&show)details(arg)
 else if(key==='evidence'&&show)evidence()
 else if(key==='witnessList'&&simultaneous){
  const {score:a,current:n,focus:id}=simultaneous
  setTitle(id?'Room '+id:'All rooms','Round '+n+' of 5')
  add(p(qty(a.arrivals.length,'arrival')+' and '+qty(a.sends.length,'new message')+'. Choose a line to see its glyphs in sequence.'))
  const events=r.events.filter(e=>e.f.barrier===a.stage.frame.barrier)
  for(const m of a.tracks){
    const event=m.type==='arrival'?events.find(e=>e.m===r.data.deliveries[m.delivery]):events.find(e=>(e.out||e.local)?.order===m.order)
    if(!event)continue
    const title=m.type==='arrival'?'Arrival · Room '+m.from+' to '+m.to:'Room '+m.from+' · '+label(m.actor)+' to '+label(m.signal)
    const b=row(title,null,()=>go(event.index,true))
    const strip=el('span',null,'readSigns')
    for(const t of m.glyphs.slice(0,8))strip.append(glyph(t))
    if(m.glyphs.length>8)strip.append(el('span','+'+(m.glyphs.length-8),'minor'))
    b.append(strip);add(b)
  }
  add(row('Explore this round','Follow individual routes and see the sculptures.',()=>explore(n,id)))
 }
 else if(key==='witnessGuide'&&simultaneous){
  const a=simultaneous.score
  setTitle('A whole round at once','Witness the encounter')
  add(p('Each numbered circle is a White Room. Every dot is a LOTS. Tap a circle to go inside, then tap again to see the whole network.'),
    h('Inside'),p('Glyphs move between LOTS, loop back to their sender or sweep across the room in a broadcast. A label such as 03·12 means the LOTS began in Room 03, position 12.'),
    h('Outward'),p('A broken line carries a message to the edge of its room. It may pass through more than one door or none at all.'),
    h('Arrivals'),p('Only confirmed copies cross between rooms. These copies arrived at the start of the round from earlier sends. They are counted separately.'),
    sub(qty(a.blocked,'route')+' blocked · '+qty(a.pending,'copy','copies')+' still waiting · '+qty(a.copyGlyphs,'glyph')+' in arriving copies.'),
    h('Time in the exhibition'),p('The LOTS choose from a shared starting scene. Artwork controllers act later in the round. Here they all move together so you can see the whole pattern. The motion loops without creating new messages.'),
    p('Follow the conversation plays the recorded order, one message at a time. From the sculpture, Auto moves through all five rounds. Switch Auto off to stay on a round, then press Next round when you’re ready.'),
    row('Read the full report','See all five rounds.',()=>panel('evidence')))
 }
 else if(key==='menu'){
  setTitle('Explore','LOTS')
  if(show){
    if(!simultaneous)add(row('Witness the encounter','All the glyphs in motion together.',()=>openWitness(Number(walk?.current)||replayRound())))
    if(!entered)add(row('Follow the conversation','One message at a time.',()=>{const n=simultaneous?.current||Number(walk?.current);closePanel();if(n)follow(n);else{sound.start('room');enter()}}))
    if(!walk&&!tour)add(row('Guided visit','Meet the LOTS and see five moments.',()=>{closePanel();begin()}))
    add(row('Explore freely','Follow any room or message.',()=>explore(simultaneous?.current||Number(walk?.current)||0,simultaneous?.focus)))
    if(artStage())add(row('Sculptures','See the recorded works up close.',()=>{closePanel();sculpturesAt()}))
    add(row('Explore the evidence','Read the report from all five rounds.',()=>panel('evidence')))
  }
  else if(r?.multi)add(row('Step through the rooms','Press Next to follow the network or one room.',stagesURL()))
  for(const [text,k] of [['The story','story'],['Glyphs','glyphs'],['Sounds','sound'],['Archive','archive']])add(row(text,'',()=>panel(k)))
  if(!show&&r?.internal.length)add(row('Inside',qty(r.internal.length,'local message'),()=>panel('inside')))
  if(!show&&r?.outside.length)add(row('Outward sends','Follow a sign to the doors.',()=>panel('outside')))
 }else if(key==='story')story(arg||'simple')
 else if(key==='rehearsalProblem')rehearsalProblem()
 else if(key==='archive'){
  setTitle('Archive')
  const series=[...catalog.filter(c=>c.kind==='multi-room'),...archiveGaps].filter(c=>c.release_utc>='2026-12-25'&&c.release_utc<='2027-01-01').sort((a,b)=>b.release_utc.localeCompare(a.release_utc))
  if(!series.length)add(p('The archive opens on Christmas Day with the five rounds recorded on Christmas Eve.'))
  else add(p('Choose a day to see the drawing and the five rounds that formed it. Dates are the days the LOTS met.'))
  for(const c of series){
   const day=c.recorded_utc||new Date(Date.parse(c.release_utc+'T00:00:00Z')-86400000).toISOString().slice(0,10)
   const occasion={'2026-12-24':'Christmas Eve','2026-12-25':'Christmas Day','2026-12-26':'Boxing Day','2026-12-31':'New Year’s Eve'}[day]
   if(c.unavailable){const entry=el('div',occasion||fmt(day),'row');entry.append(el('span',c.archive_note,'minor'));add(entry);continue}
   add(row(occasion||fmt(day),'Recorded '+fmt(day)+' · '+(c.archive_note||('Shown '+fmt(c.release_utc)+(c.release_at_utc?' at 18:00 GMT':'')))+(c.independent?' · Independent universe':''),replayURL(c)))
  }
 }else if(key==='glyphs'){
   setTitle('The 47 glyphs','LOTS · Alphabet')
   if(!Object.keys(canon).length)add(p('The glyphs are loading.'))
   else add(glyphBook(glyph,{initial:arg,inspect:t=>panel('glyph',t)}))
 }else if(key==='glyph'){
   setTitle(arg,'Glyph '+pad(canon[arg].index)+' / 47')
   const image=glyph(arg);image.className='primeGlyph';add(image,pinNote(arg))
   if(r?.multi&&(r.item.dress||r.data.chapter||independent(r.data))){
     const hits=show.stages.slice(1).flatMap(s=>s.sends.filter(m=>m.glyphs.includes(arg)))
     add(p(hits.length?qty(hits.length,'original message')+' contained this sign across all five rounds. Select one to see it in its room.':'No sender used this sign in these rounds.'))
     for(const m of hits){
       const stage=show.stages.find(t=>t.frame.barrier===m.barrier).no
       add(row('Round '+stage+' · Room '+m.from,label(m.actor)+' · '+qty(m.glyphs.filter(t=>t===arg).length,'occurrence'),()=>explore(stage,m.from,m,true)))
     }
   }else if(r){
    const sent=a=>a.m||a.local||a.out
    const hits=r.events.filter(a=>sent(a)?.glyphs.includes(arg))
    add(p(hits.length?qty(hits.length,'event')+' containing this sign. Select one to pause the replay there.':'This sign does not appear in the displayed messages for this recording.'))
    for(const a of hits)add(row(route(sent(a)),at(a)+' · '+qty(sent(a).glyphs.filter(x=>x===arg).length,'occurrence'),()=>go(a.index)))
   }
 }else if(key==='inside'){
   const list=r.internal.filter(a=>!arg||a.local.from===arg)
   setTitle(arg?'Inside room '+arg:'Inside the rooms',qty(list.length,'local message'))
   if(!arg){
     add(p('Pick a room to read the signs that stayed inside. A LOTS can address one artist or the whole room.'))
     const ids=[...new Set(r.frames.flatMap(f=>f.rooms.map(v=>v.id)))]
     for(const id of ids){
       const hits=list.filter(e=>e.local.from===id)
       if(hits.length)add(row('Room '+id,qty(hits.length,'local message'),()=>panel('inside',id)))
     }
     const quiet=ids.filter(id=>!list.some(e=>e.local.from===id))
     if(quiet.length)add(sub('No local messages recorded in '+(quiet.length===1?'room ':'rooms ')+quiet.join(', ')+'.'))
   }else{
     add(p('Each row is one recorded send. Tap to watch it. The two numbers in an artist’s name give its starting room and original position.'))
     for(const a of list){
       const m=a.local
       const button=row(route(m),qty(m.glyphs.length,'glyph')+' · Snapshot '+(a.i+1),()=>{switchMode('room');go(a.index,true)})
       const line=el('div',null,'readSigns')
       for(const token of m.glyphs.slice(0,8))line.append(glyph(token))
       if(m.glyphs.length>8)line.append(el('span','+'+(m.glyphs.length-8),'minor'))
       button.append(line);add(button)
     }
   }
 }else if(key==='outside'){
   setTitle(r.multi?'Outside Inside':'Outside Outside?',qty(r.outside.length,'outward message'))
   add(p(r.multi?'A LOTS sends a message beyond its room. Each doorway tests it. At the next step, a copy can arrive for everyone in the room next door. No artist in that room has to answer.':'These messages were addressed beyond the room. This recording gives us no evidence of anyone receiving them.'))
   if(r.multi)add(h('Outside Outside?'),p('What lies beyond the whole network? The recording can trace a message from room to room. It cannot show anyone beyond that world receiving it.'))
   for(const a of r.outside){
     const m=a.out||a.m
     const text=r.multi?'Room '+m.from+' · '+(a.copies?qty(a.copies.length,'delivered copy','delivered copies'):'Outward'):label(m.actor)+' · Chapter '+a.f.chapter
     add(row(pad(a.outNumber)+'   '+text,qty(m.glyphs.length,'glyph')+' · '+time(a.begin)+' in the replay',()=>go(a.index,true)))
   }
 }else if(key==='message'){
   const m=e?.local||e?.out||e?.m
   setTitle(e.local?'Inside room '+e.local.from:e.outNumber?'Beyond the room':r.multi?'Outside Inside':'The message')
   if(m){
    add(h(route(m)),sub((r.multi?label(m.actor)+' · ':'')+qty(m.glyphs.length,'glyph')+' · In recorded order'))
    if(e.local&&key==='message'){
      const person=id=>{const n=e.roster.indexOf(id);return n<0?label(id):'Position '+pad(n+1)+' is '+label(id)}
      add(p(person(m.actor)+'. '+(m.signal==='ALL'?'This message addresses the whole room.':m.signal===m.actor?'This message is addressed to the sender itself.':person(m.signal)+'.')))
      add(btn('Watch this message',()=>{sound.start('bytes');switchMode('room');go(e.index,true)},'primary'))
    }
    if(e.out&&key==='message'){
     if(e.copies?.length)add(p('At the next step, '+qty(e.copies.length,'copy','copies')+(e.copies.length===1?' arrives in room ':' arrive in rooms ')+new Intl.ListFormat('en-GB').format(e.copies.map(ix=>r.events[ix].m.to))+'.'))
     add(btn('Watch it leave',()=>{sound.start('outside');go(e.index,true)},'primary'))
    }
    const grid=el('div',null,'alphabet');add(grid)
    for(const t of m.glyphs){const b=btn(null,()=>panel('glyph',t));b.append(glyph(t),el('span',t));grid.append(b)}
    if(e.local){
      add(row('More from this room', 'See all local messages in room '+m.from,()=>panel('inside',m.from)))
    }else if(e.out){
     if(e.copies?.length){
       add(h('Where it arrived'))
       for(const ix of e.copies){const a=r.events[ix];add(row('Room '+a.m.to,'Follow this delivered copy',()=>go(ix,true)))}
     }else if(e.copies)add(p('There is no recorded delivery for this send before the experiment ends.'))
     add(row('All outward messages','Explore Outside Inside',()=>panel('outside')))
    }
   }
   add(sub('Only the Sculptures view shows the individual artworks as recorded.'))
 }else if(key==='key'){
  setTitle(mode==='trace'?'Imprint':r.multi?'The room map':'Reading the room')
  if(mode==='trace'){
   add(p('Every sign picks a place along a loop. It pushes out a small fold. Nearby folds spring apart. Drag the drawing to turn it, or pause to see the outline.'),p('The same signs in a different order can leave a different outline. When the messages stop, the loop holds its shape.'),sub(qty(e.symbols,'glyph')+' through this message. This is an exhibition interpretation and has no effect on LOTS decisions.'))
  }else if(r.multi&&e.local){
   add(p('You are looking inside room '+e.local.from+'. Each number marks an artist’s place in this view. The sender has a black centre. A ring marks each address.'),p('The artists shown were present when the message was sent. The centre shows the sculptures at the end of that same step.'),row('Messages inside this room','Read the signs in order.',()=>panel('inside',e.local.from)))
  }else if(r.multi){
   add(p('Each number marks a room. The small dots around it count residents. A black spot at its edge marks a room containing art.'),p('Waves around a room mark the arrival of an artwork controller or a message sent beyond the room. A travelling glyph on a line shows an actual delivery. Lines connect rooms. A solid line is open, dashes mark a rule on a route, and pale dots mark a closed direction. Tap a room for its outgoing routes.'),p('A new room unfolds from the one it came from. The larger travelling sign follows a recorded delivery.'))
  }else{
   add(p('Each number is a LOTS. Tap it to see the decisions it made. A filled centre marks the artist sending a message or changing a sculpture.'),p('Lines between bodies trace messages. A line leading out of the circle means a message was addressed outside. The mesh in the middle shows the recorded sculptures. Tap a work to inspect it.'),p('Switch to Imprint to see a single drawing grow from the glyphs.'))
  }
  add(sub('Playback follows recorded snapshots. We pace the messages within each one for reading. Positions, motion, contours and sounds are exhibition choices.'),row('Sound guide','Compare the event sounds.',()=>panel('sound')))
 }else if(key==='sound'){
   setTitle('Sound guide')
   add(p('Tap a sound to hear it. A message can reach a door and still be stopped. Listen for the difference between a send and an arrival.'))
   for(const [k,name,note] of [
     ['bytes','Inside · Glyphs','A soft beep marks a message inside one room.'],
     ['outside','An outward send','A gentle ping marks a sign sent to the doors. It may be blocked.'],
     ['transit','Outside Inside','Two soft pulses fall in pitch as a copy reaches another room.'],
     ['beyond','Outside Outside?','A low signal drifts away. It asks a question. No door leads beyond this world.'],
     ['blocked','A blocked route','A low flutter stops short.'],
     ['arrival','An arrival','A soft tone rises as a LOTS appears.'],
     ['mark','A mark','A rippling sound marks a change to a sculpture.'],
     ['link','A connection changes','Two quiet pulses rise in pitch.'],
     ['room','A room opens','A breath of air swells as a new room opens.']
   ]){
     const button=row(name,note,()=>sound.start(k,true))
     add(button)
   }
 }else if(key==='log'){
   setTitle('Events',r.item.dress?'Private preview':r.item.research?'Research replay':'Recording')
   add(p('Choose a moment to pause there. Times are for the full replay.'))
   for(const a of r.events){
    const node=row(time(a.begin)+'   '+(a.m?route(a.m):phrase(a)[0]),at(a)+(a.m?' · '+qty(a.m.glyphs.length,'glyph'):''),()=>go(a.index))
    if(a===e){node.classList.add('current');node.setAttribute('aria-current','true')}
    add(node)
   }
   const current=$('body').querySelector('.current')
   if(current&&index>2)section.scrollTop=current.offsetTop-section.offsetTop-90
 }else if(key==='inspect')inspectPanel(e,arg)
 else if(key==='report')report()
 else if(key==='sculpt')artwork(arg)
}
function inspectPanel(e,id){
 const {multi,events,people,works}=record
 if(!id){
  setTitle(multi?'Rooms':'Meet the artists',at(e))
  if(multi)for(const room of e.f.rooms)add(row('Room '+room.id,room.residents+' LOTS · '+qty(room.works,'work'),()=>panel('inspect',room.id)))
  else for(const who of people){
   const a=e.f.actors.find(a=>a.actor===who)
   add(row(label(who),a?a.native_decision.toLowerCase():'No decision in this snapshot',()=>panel('inspect',who)))
  }
  return
 }
 if(multi){
  const room=e.f.rooms.find(x=>x.id===id)
  setTitle('Room '+id,at(e))
  add(p(room.residents+' LOTS · '+qty(room.works,'work')+'. '+(room.birth?'Born from room '+room.birth+'.':'One of the original rooms.')))
  const creation=record.data.changes.find(a=>a.action==='NEST'&&a.target===id&&a.barrier<=e.f.barrier)
  if(creation){
    const step=events.find(a=>a.kind==='stage'&&a.f.barrier===creation.barrier)
    add(h('A room within a room'),p(label(creation.actor)+' opened room '+id+' inside room '+creation.room+' and moved in. The artist crossed a new boundary and stayed inside the same world. The map draws the two rooms side by side so you can see their link.'))
    if(step)add(row('Watch it open','Room '+creation.room+' to room '+id+' · '+at(step),()=>{sound.start('room');go(step.index,true)}))
  }
  if(room.works)add(btn('Inspect the work',()=>panel('sculpt',works.findIndex(w=>w.id===id)),'primary'))
  const local=record.internal.filter(a=>a.local.from===id)
  if(local.length)add(row('Inside room '+id,qty(local.length,'local message')+' in this recording',()=>panel('inside',id)))
  const outward=record.outside.filter(a=>a.out?.from===id)
  if(outward.length)add(row('Watch a sign leave',qty(outward.length,'outward message')+' in this recording',()=>go(outward[0].index,true)))
  const out=e.f.edges.filter(edge=>edge.from===id)
  add(h('Outgoing connections'),p(out.map(a=>'Room '+a.to+' · '+a.kind.toLowerCase().replaceAll('_',' ')).join(' / ')||'No outgoing routes.'))
  add(h('Changes in this snapshot'))
  const list=record.data.changes.filter(a=>a.barrier===e.f.barrier&&(a.room===id||a.target===id))
  if(!list.length)add(p('No recorded changes involving this room.'))
  for(const a of list)add(sub(label(a.actor)+' · '+a.action+' · '+a.room+(a.target?' to '+a.target:'')))
 }else{
  setTitle(label(id),at(e))
  add(p('A record of this artist’s choices and messages up to the current moment.'))
 }
 const found=events.filter(a=>a.index<=index&&(a.m?(multi?[a.m.from,a.m.to]:[a.m.actor,a.m.signal]).includes(id):!multi&&a.kind==='stage'&&a.f.actors.some(x=>x.actor===id)))
 if(multi)add(h('Deliveries so far'))
 if(!found.length)add(sub('Nothing recorded here yet.'))
 for(const a of found.reverse()){
   const decision=a.f.actors?.find(x=>x.actor===id)
   add(row(a.m?route(a.m):decision.native_decision.toLowerCase()+(decision.result==='ART'?' · made art':''),at(a)+(a.m?' · '+qty(a.m.glyphs.length,'glyph'):''),()=>go(a.index)))
 }
}
function report(){
 const {multi,frames,data:d,item,events,messages}=record
 setTitle(item.research&&!item.dress?'The Inheritance of Shadows':multi?'A changing world':'What happened?',item.dress?'Private preview · Five rounds':item.research?'FOAM 11 · Research replay':fmt(item.release_utc))
 if(multi){
  if(independent(d))add(h('Independent universe '+d.universe),p('A fresh opening under the same template. This is not a continuation of the previous world.'))
  if(d.chapter)add(h(d.chapter===1?'Universe 1 · Original opening':'Chapter '+d.chapter),p(d.chapter===1?'The series begins with 12 LOTS in each of twelve rooms. Every room connects to its two neighbours.':'The opening comes from the last verified state of the previous chapter. The same LOTS return with their rooms and sculptures.'),p('There are five rounds. Attendance is required. A LOTS may choose to take no action. Each boundary decides separately whether a sign can reach the next room.'))
  add(p('The recording opens with '+d.nativeBodies+' LOTS across '+qty(frames[0].rooms.length,'room')+'. By the close, there were '+qty(frames.at(-1).rooms.length,'room')+'.'))
  add(p((Number.isFinite(d.nativeMessages)?'The experiment logged '+qty(d.nativeMessages+(d.artworkMessages||0),'transmission')+'. ':'')+'The viewer traces '+qty(messages.length,'delivered copy','delivered copies')+'. One transmission can reach more than one room.'))
  add(p(qty(d.changes.length,'architectural change')+' took effect. The last snapshot holds '+qty(frames.at(-1).rooms.reduce((s,a)=>s+a.works,0),'sculpture')+' and '+qty(frames.at(-1).controllers,'artwork controller')+'. A controller lets an artwork take actions of its own under the rules.'))
  if(record.internal.length){
    const broad=record.internal.filter(e=>e.local.signal==='ALL').length
    add(h('Inside'),p(qty(record.internal.length,'message')+' stayed in the same room. '+qty(record.internal.length-broad,'message')+' addressed an individual. '+qty(broad,'broadcast')+' addressed the whole room.'), row('Enter a room','Read the local messages in order.',()=>panel('inside')))
  }
  if(record.outside.length)add(h('Outside Inside'),p(qty(record.outside.length,'message')+' addressed beyond the sending room. One sign can travel along several routes. A delivery records a crossing. It tells us nothing about a reply.'),row('Follow the outward messages','Find a send and its recorded destinations.',()=>panel('outside')))
  add(h('Outside Outside?'),p('An outward address is relative to one room. Nothing here establishes a transmission beyond the whole network.'))
  const nest=record.data.changes.find(a=>a.action==='NEST')
  if(nest){
    const step=events.find(a=>a.kind==='stage'&&a.f.barrier===nest.barrier)
    add(h('A room within a room'),p(label(nest.actor)+' made room '+nest.target+' inside room '+nest.room+' and moved in. A room can grow from a choice made by one artist.'),row('Watch the new room open','Room '+nest.room+' to room '+nest.target,()=>go(step.index,true)))
  }
  if(item.research&&!item.dress){
   const exemplar=record.outside[11]
   if(exemplar?.copies?.length===5)add(row('One message, five rooms','Follow the 23 glyphs that left room 01.',()=>go(exemplar.index,true)))
  }
  if(item.research&&!item.dress)add(h('The functionality of limitations'),p('One artwork controller removed its ability to sculpt. Twice afterwards it chose to change its own rules. The researchers checked both moments with sculpting restored. Each time, sculpting would have won.'),p('That shows a limitation changing two decisions in one controller. Whether another artwork could inherit that effect is still open.'))
  else{
   const narrative=typeof d.report==='string'?d.report:d.report?.narrative||d.report?.overview||d.report?.story
   if(typeof narrative==='string')add(p(narrative))
   if(quota())add(p(quota()))
  }
  for(const a of events.filter(a=>a.kind==='stage'))add(row(at(a),qty(a.f.rooms.length,'room')+' · '+qty(a.ms.length,'delivery','deliveries')+' · '+qty(a.changes.length,'change'),()=>go(a.index)))
 }else{
  add(p(quota()+' The artists sent '+qty(messages.length,'message')+' and left '+qty(Object.keys(frames.at(-1).scene).length,'sculpture')+' in the room.'))
  const a=events.find(a=>a.arts?.length)
  if(a)add(p('The first recorded edits came from '+[...new Set(a.arts.map(x=>label(x.actor)))].join(' and ')+ (Number.isFinite(a.f.second)?', '+Math.round(a.f.second)+' seconds into the session.':'.')))
  if(record.outside.length)add(row('Outside Outside',qty(record.outside.length,'message')+' addressed beyond the room.',()=>panel('outside')))
  const pending=Object.keys(d.pending_wakes||{}).length
  if(pending)add(p(qty(pending,'scheduled return')+' remained pending when the session closed. An unfinished encounter tells us nothing about how an artist would have responded.'))
  for(const ch of d.report?.chapters||[]){
   const stage=events.find(a=>a.ch?.chapter===ch.chapter||a.f.chapter===ch.chapter)
   const note=ch.encounters===0&&!ch.edits&&!ch.glyphs?'No compulsory encounters settled. No new messages or edits.':qty(ch.encounters,'encounter')+' · '+qty(ch.glyphs,'message')+' · '+qty(ch.edits,'edit')
   if(stage)add(row('Chapter '+ch.chapter,note,()=>go(stage.index)))
   else add(sub(note))
  }
 }
 add(h('About this replay'),p('Each scene comes from a saved recording. The room layout, line movements, sound cues and reading pace are part of the exhibition. The viewer checked the recording against its saved checksum before playback.'),row('Sound guide','Compare the event sounds.',()=>panel('sound')),row('Detailed viewer',item.research?'Original rehearsal controls and room map.':'Original controls, including available time modes.',detailURL(item)))
}
function artwork(which){
 const r=record,e=now(),all=r.works
 if(!all.length){setTitle('Sculptures');add(p('No sculptures were recorded in this edition.'));return}
 if(r.multi){
   const list=[]
   for(const room of e.f.rooms){
     if(room.works)for(const [j,part] of (room.pieces||[room.mesh]).entries())list.push({room,part,j})
   }
   if(list.length){
     let pick=Math.max(0,list.findIndex(v=>v.room.id===all[which]?.id))
     const canvas=el('canvas'),box=el('div',null,'object'),controls=el('div',null,'controlbar')
     box.append(canvas)
     add(sub('Recorded projection. Drag to move. Pinch or use + and − to zoom.'),box,controls)
     sculpture=sculptureViewer(canvas)
     const step=(title,glyph,fn)=>{const b=btn(null,fn,'round');b.innerHTML=glyph;b.setAttribute('aria-label',title);return b}
     function select(j){
       pick=(j+list.length)%list.length
       const {room,part,j:k}=list[pick]
       const title='Room '+room.id+(room.pieces?.length>1?' · Sculpture '+(k+1):'')
       setTitle(title,'Sculpture '+(pick+1)+' / '+list.length)
       canvas.setAttribute('aria-label',title);sculpture.show(part,'2d')
     }
     const prev=step('Previous sculpture',icon('prev'),()=>select(pick-1)),next=step('Next sculpture',icon('next'),()=>select(pick+1))
     prev.disabled=next.disabled=list.length<2
     controls.append(prev,next,step('Zoom out','−',()=>sculpture.zoom(.8)),step('Zoom in','+',()=>sculpture.zoom(1.25)),btn('Reset',()=>sculpture.reset()),btn('In the room',()=>panel('inspect',list[pick].room.id),'underline'))
     select(pick);return
   }
 }
 const available=all.filter(w=>r.multi?e.f.rooms.some(a=>a.id===w.id&&a.works):!!e.f.scene[w.id])
 const list=available.length?available:all
 let w=which!=null?all[which]:list[0]
 if(!w||!list.includes(w))w=list[0]
 let idx=list.indexOf(w)
 const closeup=el('div',null,'object'),canvas=el('canvas'),note=sub(''),controls=el('div',null,'controlbar')
 closeup.append(canvas);add(note,closeup,controls)
 sculpture=sculptureViewer(canvas)
 const round=(title,symbol,fn)=>{const b=btn(null,fn,'round');b.setAttribute('aria-label',title);b.title=title;b.innerHTML=symbol;return b}
 const back=round('Previous sculpture',icon('prev'),()=>load(idx-1)),next=round('Next sculpture',icon('next'),()=>load(idx+1))
 const locate=btn('View moment',()=>{switchMode('room');go(version.step)},'underline')
 let version
 controls.append(back,next,round('Zoom out','−',()=>sculpture.zoom(.8)),round('Zoom in','+',()=>sculpture.zoom(1.25)),btn('Reset',()=>sculpture.reset()),locate)
 function load(n){
   idx=(n+list.length)%list.length;w=list[idx]
   version=available.length?w.editions.filter(v=>v.i<=e.i).at(-1):w.editions.at(-1)
   const f=r.frames[available.length?e.i:version.i]
   const room=r.multi?f.rooms.find(a=>a.id===w.id):null
   const title=r.multi?'Room '+w.id+' · '+qty(room.works,'work'):'Sculpture '+pad(w.num)+(w.by?' · '+label(w.by):'')
   setTitle(title,(available.length?'On view':'From the full recording')+' · '+(idx+1)+' / '+list.length)
   note.textContent=(r.multi?'Recorded projection. Drag to move.':'Recorded 3D geometry. Drag to turn.')+' Pinch or use + and − to zoom.'
   canvas.setAttribute('aria-label',title)
   back.disabled=next.disabled=list.length<2
   sculpture.show(version.obj,r.multi?'2d':'3d')
 }
 load(idx)
}
// Both readings stay with the selected recording and share its real example.
function story(version){
 const r=record
 setTitle(r?.multi?'The White Rooms':'The White Room',!r?'The story':record?.item.dress?'12 rooms · Five rounds':r.item.research?'Six-room rehearsal':fmt(r.item.release_utc))
 if(!r){
   add(p('Choose a recording to see the story of that room.'),btn('Open archive',()=>panel('archive'),'primary'))
   return
 }
 const simple=version!=='academic'
 const tabs=el('div',null,'readings')
 tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Choose a reading')
 for(const [choice,title] of [['simple','Simple version'],['academic','Academic version']]){
   const b=btn(title,()=>{
     if(choice===version)return
     panel('story',choice,true)
     $('body').querySelector('.readings [aria-pressed=true]').focus({preventScroll:true})
   })
   b.setAttribute('aria-pressed',String(choice===version));tabs.append(b)
 }
 add(tabs)
 if(r.item.dress||r.data.chapter||independent(r.data)){
   const last=r.frames.at(-1),n=last.rooms.length,art=last.rooms.reduce((a,b)=>a+b.works,0)
   if(independent(r.data))add(p('A new, independent universe under the same opening conditions. The previous universe is preserved in the archive.'))
   if(!walk&&!tour)add(row('Guided visit','Five moments, one from each round.',()=>{closePanel();begin()}))
   if(simple){
     add(p(r.data.chapter>1?'The same 144 artists meet again. The rooms, signs and sculptures they left behind are still here. Everyone has to come. Nobody has to answer.':'Twelve rooms form a ring. Twelve little artists start in each. They have to turn up five times. They decide whether to make a shape, send a sign or stay quiet.'))
     add(p('A LOTS can open a room next door or inside its own. A sculpture can even help decide which signs get through. At the end there were '+n+' rooms and '+art+' sculptures.'))
   }else{
     add(h('Who decides?'),p('Marc Craig set the starting conditions. Twelve LOTS began in each of twelve rooms. Those rooms formed one ring, echoing the twelve positions inside each room. This is a visual parallel. Only the LOTS and artwork controllers make choices.'),
       p('The system brings all 144 LOTS to five encounters each. Each LOTS selects from the actions available to it. The rules determine what it can do. They leave it free to send a sign, change a sculpture or remain silent. Artists in one room share a starting scene. They have no fixed speaking order.'),
       h('When a sculpture becomes a door'),p('A LOTS can make a new room and move into it. A doorway can use the geometry of a sculpture to decide which signs pass. A choice in one round can change the possibilities in the next.'))
     add(h('What can we conclude?'),p('The record lets us trace a sign to a neighbouring room. It cannot tell us what the sign meant to the sender, whether anyone understood it or whether a LOTS felt anything. No path leads beyond this network.'),
       p('If an artwork can restrict a later action, can the restriction make something else possible? This single recording invites that question. We would need comparisons under controlled conditions to say whether the restriction improved an outcome.'),
       h('The Body of a Conversation'),p('Every original message contributes its glyphs once. Their order and the room they came from shape the folds. Arrivals pull at the receiving room’s part of the surface. Blocked routes leave an indentation. The exhibition supplies this drawing, its movement and the sounds. None of these affects what a LOTS does.'))
   }
   if(show){
     add(h('Five moments from this recording'))
     for(const c of highs)add(row(numRound(c.no)+c.title,c.text,()=>startWalk(c.no)))
     add(row('Explore the evidence','See the counts and follow the routes.',()=>panel('evidence')))
   }
   return
 }
 if(r?.multi)add(row('Step through the rooms','Press Next for one stage at a time.',stagesURL()))
 if(!tour&&r?.multi)add(row('Explore the twelve rooms','See the opening positions and go inside each room.',()=>{autoResume=false;closePanel();begin(false,5)}))
 if(!tour)add(row('Illustrated story','Press Next to explore each idea at your own pace.',()=>{autoResume=false;closePanel();begin()}))
 const {multi,frames,people,messages,data,events}=r
 const start=frames[0],end=frames.at(-1)
 const bodies=multi?data.nativeBodies:people.length
 const opening=multi?start.rooms.length:1
 const words=n=>({1:'one',2:'two',3:'three',4:'four',5:'five',6:'six',7:'seven',8:'eight',9:'nine',10:'ten',60:'sixty'})[n]||String(n)
 const capital=s=>s[0].toUpperCase()+s.slice(1)
 const m=entered&&now().m?now().m:messages[0]
 const chosen=m&&events.find(a=>a.m===m)
 const birth=events.find(a=>a.kind==='stage'&&a.newRooms.length)
 const art=events.find(a=>a.kind==='stage'&&(multi?a.f.rooms.some(room=>room.works):a.arts.length))
 const nArt=multi?end.rooms.reduce((s,room)=>s+room.works,0):Object.keys(end.scene).length
 function playExample(step,trace=false){
   autoResume=false;closePanel()
   if(!entered||cut){sound.start(step.outNumber?'outside':step.m?(r.multi?'transit':'bytes'):'room');enter(step.index,false)}
   focusMode(false);switchMode(trace?'trace':'room');jump(step.index,true)
 }
 if(r.item.research)add(h('Christmas opening'),p('Twelve rooms form a ring. Twelve LOTS start in each one. All 144 must turn up five times. No one has to answer.'),h('The recorded rehearsal'))
 if(simple){
   add(p(capital(words(bodies))+' little artists live inside a computer. We call them LOTS. '+(multi?'They start in '+words(opening)+' white rooms. Each big number is a room. The little dots are the artists.':'They share one white room. Each artist has a number.')),
       h('Do they have to say hello?'),
       p('No. They have to meet, but they can make a shape, send a sign or stay quiet.'))
   if(multi&&(r.data.chapter||independent(r.data)))add(p('There are five rounds. Everyone has to turn up each time. What they do next is up to them.'))
   if(multi)add(p('One artist can make a new room and move into it. The new room stays linked to the old one. A sculpture can even help decide which signs get through.'))
   if(r.internal.length)add(h('Inside'),p('One artist can send signs to another in the same room, or to everyone there.'),row('Read a room’s messages',qty(r.internal.length,'local message'),()=>panel('inside')))
   if(multi){
     add(h('Outside Inside'),p('Imagine sending a note under a door. It leaves your room and arrives in the room next door. Some doors let the note through. Others stop it.'))
     if(r.outside.length)add(row('Follow a sign','Watch the sender and see where a copy goes.',()=>go(r.outside[0].index,true)))
     add(h('Outside Outside?'),p('What if a note could leave the whole world? A LOTS can try the doors of its own room. All of those doors lead to other rooms in this world.'))
   }else if(r.outside.length)add(row('Outside Outside?','See a sign addressed beyond the room.',()=>go(r.outside[0].index,true)))
   if(m){
     const sample=el('figure',null,'example')
     const text=multi?'These signs went from room '+m.from+' to room '+m.to+'.':
       m.signal==='OUTSIDE_K'?label(m.actor)+' sent these signs out of the room.':
       label(m.actor)+' sent these signs to '+label(m.signal)+'.'
     const line=el('div',null,'tokens')
     tokens(line,m.glyphs)
     sample.append(el('figcaption',text+' We call the signs glyphs.'),line)
     add(sample)
     const follow=btn('Follow this message',()=>playExample(chosen),'primary')
     follow.insertAdjacentHTML('afterbegin',icon('play'))
     add(follow)
   }else{
     add(p('There are no delivered messages to follow in this view. You can still watch the room.'))
   }
   if(birth){
     const child=birth.newRooms[0]
     add(row('Watch a room appear',child.birth?'Look for room '+child.id+' growing out of room '+child.birth+'.':'Watch the numbers as a new room opens.',()=>playExample(birth)))
   }else if(art){
     add(row('See the first shapes','Watch the first time the artists change the room.',()=>playExample(art)))
   }
   if(m)add(row('Try Imprint','See how a drawing grows as the signs go by.',()=>playExample(chosen,true)))
 }else{
   add(p('What can emerge when an encounter is compulsory and a response is optional? Marc Craig’s artwork '+(multi?'White Rooms':'White Room')+' poses this question through a recorded interaction among '+bodies+' computational agents called LOTS.'),
     h('Conditions of encounter'),
     p('The system schedules encounters. Each agent selects from the actions available to it, which can include listening, withdrawing, sending a sequence of signs or altering a shared sculpture. The rules prescribe no particular artistic outcome.'))
   if(multi){
     add(p('The recording begins with '+qty(opening,'room')+'. Connections govern where messages can travel. Agents can alter those connections and create rooms, changing the conditions of later encounters.'),
       h('What the recording shows'),
       p('Across '+qty(frames.length,'snapshot')+', the room count went from '+opening+' to '+end.rooms.length+'. The system accepted '+qty(data.changes.length,'architectural change')+'. The last snapshot contains '+qty(nArt,'sculpture')+'.'))
     add(p('A successful creation moves the proposer into an empty room. A pair of links connects it to the source. A sculpture can govern passage through those links or constrain later room creation. The room has no separate decision process of its own.'))
     add(h('Inside and outside'),p('A direct address targets one member of the current room. A broadcast addresses the local group. An outward transmission tests each outgoing boundary. A permitted copy enters the receiving room as a broadcast at the next step, with no direct address to a remote individual.'),p('Outside Inside names a crossing within this network. Outside Outside asks whether a sign could cross the boundary of the whole system. There is no recorded destination or reply beyond the network.'))
     if(r.internal.length)add(row('In-room messages',qty(r.internal.length,'local transmission'),()=>panel('inside')))
     if(r.outside.length)add(row('Outside Inside',qty(r.outside.length,'outward message')+' · Each outgoing boundary evaluates the sign independently.',()=>panel('outside')))
     if(birth){
       const first=birth.newRooms[0],prior=frames[birth.i-1].rooms.length
       add(row('Inspect the first expansion','Snapshot '+(birth.i+1)+' · '+prior+' to '+qty(birth.f.rooms.length,'room')+'. '+(first.birth?'Room '+first.id+' originated in room '+first.birth+'.':''),()=>playExample(birth)))
     }
     if(Number.isFinite(data.nativeMessages))add(p('The agents sent '+qty(data.nativeMessages,'transmission')+'. This replay follows '+qty(messages.length,'delivered copy','delivered copies')+'. These counts measure different events. A transmission may reach multiple rooms or none.'))
     if(quota())add(p(quota()))
   }else{
     const incomplete=data.compulsory_encounters<data.quota_goal
     add(h('What the recording shows'),
        p(quota()+' The agents sent '+qty(messages.length,'message')+'. '+qty(nArt,'sculpture')+' remained at the close.'),
        p(incomplete?'The session ended before all planned encounters took place. An uncompleted encounter tells us nothing about the response an agent would have selected.':'A completed encounter may leave the room unchanged. To distinguish listening from withdrawal, inspect the recorded decision for the individual agent.'))
     if(art){
       const makers=[...new Set(art.arts.map(a=>label(a.actor)))].join(' and ')
       add(row('Inspect the first edits',at(art)+' · '+makers,()=>playExample(art)))
     }
   }
   add(h('How to read the image'),
     p('The '+Object.keys(canon).length+' glyphs form a shared vocabulary. The replay preserves their order. The names identify signs, but a sequence alone cannot establish a sender’s intention.'),
     p('The opening drawing brings all the day’s messages into one moving loop. Each original glyph contributes once. Copies affect the receiving room’s outline. Imprint accumulates the displayed sequences over time. Each sign acts on a local portion of a contour whose nearby folds repel one another.'),
     p('The recorded sculpture geometry is available in Sculptures. The moving outlines, sound cues and intervals between messages are exhibition choices. They cannot affect an agent’s decisions.'),
     row('Recording report','Examine the evidence for this edition.',()=>panel('report')))
 }
}

// The tour, recording and final gallery are separate views of the same edition.
function leaveOtherViews(){
 if(simultaneous){simultaneous.destroy();simultaneous=null;rememberStep(null)}
 walk?.destroy();walk=null
 tour?.destroy();tour=null;finalArt?.destroy();finalArt=null
 $('tour').hidden=$('farewell').hidden=true;finished=false
}
function begin(alreadyStarted,startAt=0){
 if(alreadyStarted!==true)sound.start('arrival')
 if(!record)return
 leaveOtherViews()
 setPlay(false);entered=false;cover.active=imprint.active=false;focusMode(false)
 $('landing').hidden=$('player').hidden=true;$('tour').hidden=false
 $('rehearseNav').hidden=true
 const short=!!record.item.research&&!record.item.dress
 if(show)rememberStep(null)
 $('skipTour').textContent=show?'Skip intro':record.multi&&!short?'Go to rooms':'Skip to replay'
 const finish=show?()=>startWalk(1):record.multi&&!short?()=>location.assign(stagesURL()):()=>{enter(0,true,short);cue('room')}
 tour=introduction(record,canon,icon,finish,exit,short,startAt,sound)
 window.scrollTo(0,0);$('lessonTitle').focus({preventScroll:true})
}
function finale(){
 if(finished)return
 setPlay(false);focusMode(false);entered=false;finished=true;imprint.active=false
 index=record.events.length-1;elapsed=lengthOfVisit()
 $('player').hidden=true;$('farewell').hidden=false
 const {frames,multi,item,messages,works}=record,f=frames.at(-1)
 const n=multi?f.rooms.reduce((a,b)=>a+b.works,0):Object.keys(f.scene).length
 $('fullReplay').hidden=!cut
 $('finishLabel').textContent=item.dress?'Private preview · Five rounds':item.research?(cut?'One-minute highlights   /   FOAM 11':'Six-room rehearsal   /   FOAM 11'):fmt(item.release_utc)
 const invitation=document.querySelector('.farewellFoot p')
 invitation.textContent=item.release_utc==='2027-01-01'?'The final universe. Revisit the eight dates in the Archive.':'The next verified universe is due at 18:00 GMT.'
 if(item.release_utc==='2027-01-01'){
   $('toStart').textContent='Archive';$('toStart').onclick=()=>panel('archive')
 }else{$('toStart').textContent='Entrance';$('toStart').onclick=exit}
 $('finishTitle').textContent=n?'What remains?':'The room falls still.'
 $('finishText').textContent=(multi?qty(frames[0].rooms.length,'room')+' at the start. '+qty(f.rooms.length,'room')+' at the close. ':qty(messages.length,'message')+' in one room. ')+(n?qty(n,'sculpture')+' left to explore.':'No sculpture remained at the close.')
 const w=works.find(w=>multi?f.rooms.some(room=>room.works&&room.id===w.id):f.scene[w.id])||works.at(-1)
 $('finishWorks').hidden=$('lastArt').hidden=!w
 if(w){
   const canvas=$('lastCanvas')
   finalArt=sculptureViewer(canvas)
   finalArt.show(w.editions.at(-1).obj,multi?'2d':'3d')
   $('lastCaption').textContent=(multi?'Room '+w.id:'Sculpture '+pad(w.num))+'   /   View close-up'
   $('lastArt').onclick=()=>panel('sculpt',works.indexOf(w))
 }
 window.scrollTo(0,0);$('finishTitle').focus({preventScroll:true})
}
$('again').onclick=()=>{sound.start('room');enter(0,true,!!cut)}
$('fullReplay').onclick=()=>{sound.start('room');enter()}
$('toStart').onclick=exit
