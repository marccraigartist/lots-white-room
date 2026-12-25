import {glyphBook,explainSequence} from './glyph-book.js?v=28'
import {json} from './score.js?v=35'
import {completeDress,readShow,pad,isCreation,inScope,isArrival,isOut,kind,asName,describe} from './stage-data.js?v=35'
import {canvasShow,localRoute} from './stage-art.js?v=35'
import {reduce} from './etching.js'
import {openGallery} from './gallery.js?v=25'
import {highlights} from './highlights.js?v=35'
import {soundButton,cue} from './effects.js?v=27'
const $=id=>document.getElementById(id), one=k=>document.querySelector(k)
const el=(tag,copy,css)=>{const x=document.createElement(tag);if(copy!=null)x.textContent=copy;if(css)x.className=css;return x}
const action=(label,fn,css)=>{const b=el('button',label,css);b.onclick=fn;return b}
const link=(label,url)=>{const a=el('a',label);a.href=url;return a}
const qty=(n,word,many=word+'s')=>n+' '+(n===1?word:many)
const line=(label,sub,target)=>{
 const x=typeof target==='function'?action(label,target):link(label,target)
 x.className='entry';if(sub)x.append(el('span',sub,'note'));return x
}
const say=(text,cls)=>el('p',text,cls),head=text=>el('h3',text)
const svg={play:'M7 4L20 12L7 20Z',pause:'M8 5V19M16 5V19',prev:'M15 5L8 12L15 19',next:'M9 5L16 12L9 19'}
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+svg[name]+'" stroke-width="'+(name==='pause'?3:1.7)+'" fill="'+(name==='play'?'currentColor':'none')+'"/></svg>'
$('emblem').innerHTML=Array.from({length:12},(_,i)=>'<ellipse rx="20.7" ry="9.5" transform="rotate('+i*15+')" fill="none" stroke="currentColor" stroke-width="1.5"/>').join('')
$('prev').innerHTML=icon('prev');$('next').innerHTML=icon('next')
const modal=one('dialog'), sheet=$('sheet'),query=new URLSearchParams(location.search)
let cards=[],together=false,board,atlas,show,s,focus=null,room,stream=[],index=0,playing=false,delay,frozen=reduce.matches,timer,cleanup
const sound=soundButton($('sound'),str=>{$('notice').textContent=str;$('notice').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('notice').hidden=true,3000)})
if(query.get('silent')==='1')sound.direct()
const open=(name,...items)=>{
 stop();cleanup?.();cleanup=undefined
 $('title').textContent=name;sheet.replaceChildren(...items)
 if(!modal.open)modal.showModal()
 modal.scrollTop=0;$('title').focus({preventScroll:true})
}
const close=()=>modal.close()
$('close').onclick=close;modal.onclose=()=>{if(modal.open)return;cleanup?.();cleanup=undefined}
modal.onclick=ev=>{if(ev.target===modal&&ev.clientX<modal.getBoundingClientRect().left)close()}
const extra=(...children)=>$('extra').append(...children)
const roomBy=(frame,id)=>frame.rooms.find(v=>v.id===id)
const label=n=>n===0?'Opening':show.unit+' '+n
const here=m=>isArrival(m)?m.to:m.from
const labelEvent=m=>isArrival(m)?'Arrival · '+m.from+' → '+m.to:kind(m)+' · Room '+m.from+' · '+pad(m.order)
const focusStage=id=>show.stages.find(t=>roomBy(t.frame,id))
const local=arr=>arr.filter(m=>!isArrival(m)&&!isOut(m))
const related=c=>!focus||c.from===focus||c.to===focus
const ready=()=>show.stages.length-1
const stageInfo=()=>label(s.no)+(s.no?' / 5':'')
function signImage(t){
 const g=new Image();g.src='data:image/svg+xml;base64,'+atlas[t];g.alt=t
 return g
}
function signs(m,max=8,full=false){
 const root=el('span',null,'signs'+(full?' full':''))
 for(const name of m.glyphs.slice(0,max)){
   const img=new Image();img.src='data:image/svg+xml;base64,'+atlas[name];img.alt=name;img.title=name
   if(full){const token=el('button',null,'token');token.dataset.sequence=name;token.setAttribute('aria-label',name);token.append(img,el('small',name));root.append(token)}
   else root.append(img)
 }
 if(max<m.glyphs.length)root.append(el('b','+'+(m.glyphs.length-max)))
 return root
}
function keepPlace(){
 const u=new URL(location.href)
 for(const key of ['history','compare','report','detail','voices'])u.searchParams.delete(key)
 u.searchParams.set('stage',s.no)
 if(focus)u.searchParams.set('room',focus);else u.searchParams.delete('room')
 if(stream.length&&index)u.searchParams.set('message',index+1);else u.searchParams.delete('message')
 try{history.replaceState(null,'',u)}catch{}
}
function freeze(on){
 frozen=on;board.freeze(frozen)
 $('freeze').innerHTML=icon(frozen?'play':'pause');$('freeze').setAttribute('aria-label',frozen?'Resume drawing':'Pause drawing')
}
function stop(){
 clearTimeout(delay);playing=false
 $('play').innerHTML=icon('play');$('play').setAttribute('aria-label','Play messages')
}
function eventSound(m){
 if(isArrival(m))return 'transit'
 if(!isOut(m))return 'bytes'
 return m.doors.length&&m.doors.every(d=>d.status==='blocked')?'blocked':'outside'
}
function toVisit(round){
 const path=new URL('./',location.href)
 if(show.dress)path.searchParams.set('preview','12')
 else path.searchParams.set('date',show.data.release_utc)
 if(round)path.searchParams.set('round',round)
 if($('sound').getAttribute('aria-pressed')==='false')path.searchParams.set('silent','1')
 return path.href
}
function start(){
 if(!stream.length)return
 if(index===stream.length-1)index=0
 clearTimeout(delay);playing=true
 $('play').innerHTML=icon('pause');$('play').setAttribute('aria-label','Pause messages')
 updateEvent(index,true,together)
}
function updateEvent(j,audible=false,batch=false){
 index=Math.max(0,Math.min(j,stream.length-1))
 const m=stream[index]
 $('message').hidden=!m;$('quiet').hidden=!!m
 const arrivals=stream.filter(isArrival)
 together=batch&&arrivals.length>1&&index===0
 board.update(s,focus,together?{type:'group',copies:arrivals,glyphs:arrivals.flatMap(a=>a.glyphs.slice(0,1))}:m);keepPlace()
 $('traceButton').hidden=!m||together
 if(!m)return
 const route=localRoute(show.data,m)
 $('traceButton').textContent=!focus?'Watch in Room '+here(m):isArrival(m)?'See crossing on map':'Replay this message'
 $('traceButton').onclick=()=>{
   if(!focus||isArrival(m))changeScope(focus?null:here(m))
   else pickMessage(index)
 }
 $('hint').textContent=!focus?m.type==='local'?'Tap Room '+m.from+' to watch inside.':'Tap a numbered room to look inside.'
   :route?.kind==='direct'?'Black dot sends. Open circle is the address.'
   :route?.kind==='self'?'The sign loops back to the sender.'
   :route?.kind==='all'?'The wave is addressed to everyone in the room.'
   :isArrival(m)?'An incoming copy enters the room.'
   :isOut(m)?'The sign travels to a doorway. A bar means blocked.'
   :'Tap a number to follow a room.'
 $('map').setAttribute('aria-label',together?qty(arrivals.length,'incoming copy','incoming copies'):labelEvent(m)+'. '+describe(m))
 const copies=m.doors?.filter(d=>d.status==='delivered')||[]
 $('log').textContent='Messages '+pad(index+1)+' / '+pad(stream.length)
 $('markers').replaceChildren(...stream.map((v,k)=>el('span',null,v.type+(k===index?' on':''))))
 $('scrub').max=stream.length;$('scrub').value=index+1;$('scrub').disabled=stream.length<2
 $('scrub').setAttribute('aria-valuetext',labelEvent(m)+', '+describe(m))
 $('prev').disabled=!index;$('next').disabled=index===stream.length-1
 $('route').textContent=labelEvent(m)
 $('strip').replaceChildren(...signs(m,8).childNodes)
 const blocked=m.doors?.filter(d=>d.status==='blocked').length||0
 $('follow').textContent=isOut(m)&&blocked?asName(m.actor)+' · '+copies.length+' arrived · '+blocked+' blocked':describe(m)+(isOut(m)&&copies.length?' · '+qty(copies.length,'copy','copies'):'')
 $('inspect').setAttribute('aria-label',labelEvent(m)+'. '+describe(m)+'. View message and route')
 if(together){
   $('route').textContent=qty(arrivals.length,'copy','copies')+' arriving'
   $('follow').textContent=(s.no===1&&show.data.chapter>1?'From the previous chapter':'From the previous step')+' · See every arrival'
   $('strip').replaceChildren(...signs({glyphs:arrivals.map(a=>a.glyphs[0])},8).childNodes)
   $('inspect').setAttribute('aria-label','View all incoming copies')
   $('log').textContent='Messages · '+stream.length
   $('next').disabled=arrivals.length===stream.length
 }
 if(audible)sound.start(eventSound(m))
 if(playing){
   clearTimeout(delay)
   delay=setTimeout(()=>{
    const next=together?arrivals.length:index+1
    if(next>=stream.length){stop();return}
    updateEvent(next);cue(eventSound(stream[index]))
   },(together?2650:isOut(m)?2450:1780)+Math.min(800,50*m.glyphs.length))
 }
}
function pickMessage(j){stop();updateEvent(j,true)}
// Show one recorded crossing in two steps. Quiet rounds keep their own summary.
function openingSignal(){
 if(show.historical||show.partial)return
 const next=show.stages[2]
 const send=cards[0]?.send
 if(!isOut(send)||!send.doors.some(d=>d.status==='delivered'))return
 const arrivals=next.arrivals.filter(a=>a.sourceOrder===send.order&&a.from===send.from)
 if(arrivals.length)return {send,arrivals,name:send.glyphs.length===1?send.glyphs[0]:'the message'}
}
function describeStage(){
 const n=s.no,f=s.frame,all=f.rooms.length,seen=focus&&focusStage(focus)
 const added=s.added.length,signal=n<=2&&openingSignal()
 let title,summary,quiet='No messages were recorded here in this step.'
 if(!focus){
   if(!n){
     title=n===0&&show.data.chapter>1?'The return.':'The opening.'
     summary=show.data.chapter>1?'The same '+qty(all,'room')+' and their occupants continue from the last chapter.':(show.historical?'Six rooms. Ten LOTS in each.':'Twelve rooms. Twelve LOTS in each.')+' A sign can pass one door at a time.'
     quiet=show.historical?'Press Next for five recorded steps, beginning with registration. Choose a room to stay with it.':show.partial?'Round one is complete. The test stopped during round two. Later rounds are unavailable.':'Tap a room to stay with it, or keep all rooms in view. Press Next whenever you like. You can skip any messages.'
   }else if(show.historical&&n===1){
     title='They arrive.'
     summary='All 60 LOTS registered in six rooms. This is the first of five saved steps.'
     quiet='There were no messages or sculptures at registration. Press Next to see the first exchanges.'
   }else{
     title=added===1?'One new room.':added?added+' new rooms.':qty(all,'room')+'.'
     if(show.historical)title=['','','The first doors.','Seven more rooms.','A room within.','Nineteen rooms.'][n]
     summary=show.historical?[
       '','','Rooms 08 and 09 opened inside Room 03. Room 09 used a sculpture to control its doors.',
       'Room 11 branched off Room 09, itself inside Room 03. There were now 16 rooms.',
       'Room 17 opened as a branch. Room 18 opened inside Room 06.',
       'A new branch opened to Room 19. Eight sculptures remained across the network.'][n]:
       'The network went from '+s.prev.rooms.length+' to '+all+' rooms. '+qty(local(s.sends).length,'local message')+' and '+qty(s.sends.filter(isOut).length,'outward send')+' were recorded.'
     if(cards[n-1]){
       const c=cards[n-1]
       title=c.title;summary=c.text
     }
     if(show.partial)summary='12 rooms became 23. The first three messages went inside, outwards, then inside again.'
   }
 }else{
   title='Room '+focus+'.'
   if(!room){
     summary='This room first appears in '+label(seen.no).toLowerCase()+'.'
     quiet='Your selection will stay here as you move through the stages.'
   }else{
     const c=show.changes.find(x=>isCreation(x)&&x.to===focus)
     const born=seen.no===n&&n>0
     const created=s.edits.filter(x=>isCreation(x)&&x.from===focus)
     const arrivals=stream.filter(isArrival).length
     const parts=[]
     if(born&&c)parts.push(c.op==='DIVIDE'?'Branched from Room '+c.from+'.':'Opened inside Room '+c.from+'.')
     if(!room.active)parts.push('This room is now inactive.')
     if(created.length){
       const inner=created.filter(c=>c.op!=='DIVIDE').map(c=>c.to),side=created.filter(c=>c.op==='DIVIDE').map(c=>c.to)
       if(inner.length)parts.push((inner.length===1?'Room ':'Rooms ')+inner.join(', ')+' opened inside this room.')
       if(side.length)parts.push((side.length===1?'Room ':'Rooms ')+side.join(', ')+' branched off here.')
     }
     if(!n)parts.push('Follow this room with Next.')
     else if(!born)parts.push(local(stream).length+' local · '+stream.filter(isOut).length+' outward · '+arrivals+' arrived.')
     parts.push(room.residents+' LOTS here at the '+(n?'close.':'start.'))
     summary=parts.join(' ')
     if(born)quiet='The room opened after the exchanges in this step. It could take part from the next one.'
     else if(!n)quiet='The diagrams show the room at each stop. Nearby numbered rooms share a link. Tap one to cross.'
   }
 }
 $('headline').textContent=title;$('summary').textContent=summary
 $('edition').textContent=show.title+'   /   '+stageInfo()
 $('quietTag').textContent=!n?'How to look':!room&&focus?'Before it opened':'A quiet step'
 $('silence').textContent=quiet
 $('hint').textContent=!focus?'Tap a numbered room to look inside.':!room?'Waiting for Room '+focus:room.works?'Tap the sculpture to enlarge it. Tap a number to cross.':'Small dots are LOTS. Numbers are linked rooms.'
 const edits=s.edits.filter(related)
 $('changes').textContent=focus?qty(edits.length,'change'):qty(all,'room')+' · '+qty(edits.length,'change')
 $('changes').disabled=!!focus&&!room
 $('sculptures').textContent=qty(focus?room?.works||0:s.art,'sculpture')
 $('sculptures').disabled=!(focus?room?.works:s.art)
 $('extra').replaceChildren($('traceButton'))
 const card=cards[n-1]
 if(card?.type==='birth'&&(!focus||focus===card.from)){
   extra(action('Inside Room '+card.evidenceRoom,()=>jump(n,card.evidenceRoom)))
 }
 if(card?.message&&(!signal||n>2)){
   const m=card.message
   const copy=isArrival(m)&&focus?s.arrivals.find(a=>a.to===focus&&a.from===m.from&&a.actor===m.actor&&a.sourceOrder!=null&&a.sourceOrder===m.sourceOrder):null
   const selected=copy||m
   if(inScope(selected,focus))extra(action(selected.glyphs.length===1?'Follow '+selected.glyphs[0]:'Follow the message',()=>{
      goTo(s,here(selected),selected);detail(selected)
   }))
 }
 if(focus)extra(action('Room history',roomHistory))
 if(focus&&cards[n-1])extra(action('What happened elsewhere?',()=>changeScope(null)))
 if(signal&&n===1&&inScope(signal.send,focus)){
   extra(action('Follow '+signal.name,()=>{pickMessage(stream.indexOf(signal.send));detail(signal.send)}))
 }
 if(signal&&n===2){
   const copies=signal.arrivals.filter(a=>inScope(a,focus))
   if(copies.length)extra(action('Trace '+signal.name,()=>{
     const follow=a=>{goTo(s,a.to,a);detail(a)}
     if(copies.length===1)return follow(copies[0])
     open('Trace '+signal.name,say('Room '+signal.send.from+' sent this sign in round one. Choose a copy to see where it arrived.'),signs(signal.send))
     for(const a of copies)sheet.append(line('Room '+a.to,'See the arrival in round two.',()=>follow(a)))
   }))
 }
 if(focus&&!room)extra(action('Go to '+label(seen.no).toLowerCase(),()=>jump(seen.no,focus)))
 if(show.partial&&s.no===1){
   const copies=show.tail.filter(m=>inScope(m,focus))
   if(copies.length)extra(action(qty(copies.length,'arrival')+' after round 1',()=>openList(copies,true)))
 }
 if(n===ready()&&!show.partial)extra(action('Read the report',report))
}
function jump(no,id=focus,at=0,audible=true){
 if(!show.stages[no])return
 stop();if(modal.open)close()
 s=show.stages[no];focus=id;room=id?roomBy(s.frame,id):null
 stream=s.stream.filter(m=>inScope(m,focus))
 $('world').setAttribute('aria-pressed',String(!id))
 $('select').setAttribute('aria-pressed',String(!!id))
 $('select').replaceChildren(document.createTextNode(id?'Room '+id:'Follow a room'),el('span','⌄'))
 $('map').setAttribute('aria-label',id?'Room '+id+' at '+label(no):qty(s.frame.rooms.length,'room')+' at '+label(no))
 $('back').disabled=no===0
 $('steps').replaceChildren(...Array.from({length:5},(_,i)=>{
   const b=action(pad(i+1),()=>jump(i+1))
   b.disabled=i+1>ready();b.setAttribute('aria-label',label(i+1)+(b.disabled?' · unavailable':''))
   if(i+1===no)b.setAttribute('aria-current','step')
   return b
 }))
 $('advance').textContent=no<ready()?'Next':show.partial?'Status':cards.length?'Finish':'Report'
 $('advance').onclick=no<ready()?()=>jump(no+1):cards.length?()=>location.assign(toVisit('end')):report
 describeStage();updateEvent(at,false,audible)
 if(audible){
    sound.start(s.added.length?'room':no?'link':'arrival')
    if(stream.length>1&&!reduce.matches&&!frozen){
       playing=true;$('play').innerHTML=icon('pause');$('play').setAttribute('aria-label','Pause messages')
       delay=setTimeout(()=>{if(playing){updateEvent(index,false,together);cue(eventSound(stream[index]))}},1150)
    }
 }
 if(window.scrollY>0)window.scrollTo(0,0)
}

function changeScope(id){
 const m=stream[index]
 const sub=s.stream.filter(item=>inScope(item,id))
 const same=sub.indexOf(m)
 if(same>=0&&!together){
    jump(s.no,id,same,false)
    return
 }
 jump(s.no,id)
}
function roomHistory(){
 const born=focusStage(focus)
 open('Room '+focus+' over time',say('Each row shows the room at the end of a step. Choose a row to go there.'))
 for(const t of show.stages){
   const r=roomBy(t.frame,focus)
   const messages=t.stream.filter(m=>inScope(m,focus))
   const a=messages.filter(isArrival),out=messages.filter(isOut)
   const row=line(label(t.no),r?(r.active?r.residents+' LOTS':'Retired')+' · '+qty(r.works,'sculpture'):'First appears in '+label(born.no).toLowerCase(),()=>jump(t.no,focus))
   row.setAttribute('aria-current',String(t===s))
   if(r&&t.no){
     const edits=t.edits.filter(c=>isCreation(c)&&c.from===focus)
     if(edits.length)row.append(el('span',edits.map(c=>(c.op==='DIVIDE'?'Branch ':'Nested ')+c.to).join(' · '),'note'))
     row.append(el('span',local(messages).length+' local · '+out.length+' outward · '+a.length+' arrived','note'))
     const strip=el('span',null,'activity')
     strip.setAttribute('aria-hidden','true')
     for(const m of messages)strip.append(el('i',null,m.type))
     if(messages.length)row.append(strip)
   }
   sheet.append(row)
 }
 if(show.partial)sheet.append(say('Later rounds of this attempt were interrupted.','note'))
}
const byWork=m=>/^Artwork [0-9]+$/.test(m.actor)
function voices(){
 open('When art sends a sign',say('A sculpture can have a controller. It can send a sign without an artist speaking for it. Choose a message to see the original glyphs and what happened next.'),say('The labels name glyphs. They give us no evidence of what a sender felt or meant.','note'))
 for(const t of show.stages)for(const m of t.sends.filter(byWork)){
   const info=isOut(m)?['delivered','blocked','pending','retired'].map(k=>[k,m.doors.filter(d=>d.status===k).length]).filter(([,count])=>count).map(([k,n])=>n+' '+(k==='delivered'?'arrived':k)).join(' · ')||'Outward send':'Inside Room '+m.from
   const b=line(m.actor+' · Room '+m.from,info,()=>{goTo(t,m.from,m);detail(m)})
   b.prepend(el('span',label(t.no)+' · Send '+m.order,'kicker'))
   b.append(signs(m,7),el('span',m.glyphs.join(' · '),'note'))
   sheet.append(b)
 }
}
const boundaryName=d=>({MESH_GATE:'Sculpture rule',PREDICATE:'Glyph rule',CLOSED:'Closed door',OPEN:'Open door'}[d.kind]||'Doorway')
function rooms(){
 const grid=el('div')
 open('Follow a room',say('Choose once. Next and Back will keep you in that room. You can also choose a room that opens later.'),
      line('All rooms','Return to the whole network.',()=>changeScope(null)),grid)
 for(const r of show.allRooms){
   const id=r.id,v=roomBy(s.frame,id),born=focusStage(id).no
   const c=show.changes.find(x=>isCreation(x)&&x.to===id)
   const from=c?(c.op==='DIVIDE'?'Branch of ':'Inside ')+c.from+' · ':''
   const b=line('Room '+id,from+(v?(v.active?v.residents+' LOTS':'Inactive')+' · '+qty(s.stream.filter(m=>inScope(m,id)).length,'message event')+' · '+qty(v.works,'sculpture'):'Opens in '+label(born).toLowerCase()),()=>changeScope(id))
   b.setAttribute('aria-current',String(focus===id));grid.append(b)
 }
}
function openList(list=stream,tail=false){
 const body=el('div'),tabs=el('div',null,'tabs')
 const excerpt=focus?'Room '+focus:'All rooms'
 open(tail?'Between rounds':'Message order',say(excerpt+' · '+(tail?'After round one':stageInfo()),'kicker'),
      say(tail?'The test stopped before the second round settled. These copies entered at the start of that step.':'Incoming copies arrive first. Then local and outward sends share one sequence. Numbers beside sends show the order in the record, even when you filter by room.'),tabs,body)
 function filter(type){
   body.replaceChildren()
   for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.kind===type))
   for(const [i,m] of list.entries()){
     if(type&&m.type!==type)continue
     const b=line(describe(m),null,()=>{if(!tail){close();pickMessage(i)}else detail(m,true)})
     const caption=el('span',labelEvent(m),'kicker')
     b.prepend(caption);b.append(signs(m,7))
     if(!tail&&index===i)b.setAttribute('aria-current','true')
     body.append(b)
   }
   if(!body.childElementCount)body.append(say('No matching messages here.'))
 }
 if(!tail)for(const [type,name] of [['','All'],['local','Inside'],['out','Outward'],['arrival','Arrivals']]){
    const b=action(name+' '+(type?list.filter(m=>m.type===type).length:list.length),()=>filter(type))
    b.dataset.kind=type;tabs.append(b)
 }
 filter('')
}
function goTo(t,id,m){
 const list=t.stream.filter(item=>inScope(item,id))
 if(!list.includes(m))return
 expand(false)
 jump(t.no,id,list.indexOf(m),false)
 pickMessage(list.indexOf(m))
}
function detail(m,tail=false){
 open(labelEvent(m),say(describe(m)),say(qty(m.glyphs.length,'glyph')+' in the original sequence. Tap a sign for its idea. The message is open to interpretation.','note'),signs(m,Infinity,true))
 explainSequence(sheet.querySelector('.signs.full'),signImage)
 if(byWork(m))sheet.append(say('The sender was an artwork controller. A sculpture can gain its own rules for acting. The controller is separate from the original LOTS.','note'))
 if(isOut(m)){
   sheet.append(head('Outside Inside'),say('The signal went to the doors of Room '+m.from+'. A door can let a copy through to everyone in a neighbouring room.'))
   if(!m.doors.length)sheet.append(say('No delivered copy can be traced to this send in the available recording.'))
   for(const d of m.doors){
     const to=show.stages[s.no+1]
     const seek=to?.arrivals||show.tail
     const arrival=seek.find(a=>a.to===d.to&&a.delivery===(d.delivery??(d.deliveryOrder-1)))
     const state=(d.kind?boundaryName(d)+' · ':'')+{delivered:'Copy arrived at the following step',blocked:'The doorway blocked this copy',pending:'Still waiting at the end of the recording',retired:'Destination retired before entry'}[d.status]
     if(arrival)sheet.append(line('Follow to Room '+d.to,state,()=>to?goTo(to,d.to,arrival):detail(arrival,true)))
     else sheet.append(say('Room '+d.to+' · '+state,'note'))
   }
   if(m.doors.some(d=>d.status==='blocked'))sheet.append(line('Hear a blocked route','Listen to the sound of a stopped copy.',()=>sound.start('blocked',true)))
   sheet.append(head('Outside Outside?'),say('The record shows an outward address. All possible destinations here are still inside this world. There is no evidence of anyone beyond it receiving the sign.'))
 }else if(isArrival(m)){
   sheet.append(say('A copy from '+asName(m.actor)+' arrived for everyone in Room '+m.to+'. An arrival tells us nothing about whether any one LOTS read or answered it.'))
   if(s.no===1&&show.data.chapter>1)sheet.append(say('This copy came from the previous chapter.','note'))
   const before=tail?s:show.stages[s.no-1]
   const source=before?.sends.find(a=>a.order===m.sourceOrder)
   if(source)sheet.append(line('Back to Room '+m.from,'See the original outward send.',()=>goTo(before,m.from,source)))
 }else sheet.append(say(m.signal==='ALL'?'This was addressed to everyone in Room '+m.from+'.':m.actor===m.signal?'This LOTS addressed itself.':'The sender and the addressee were both in Room '+m.from+' when the round began.'))
 if(tail)sheet.append(line('All recorded arrivals','After round one',()=>openList(show.tail.filter(v=>inScope(v,focus)),true)))
 else{
   if(!focus)sheet.append(line('Stay in Room '+here(m),'Follow it across the stages.',()=>goTo(s,here(m),m)))
   sheet.append(line('Message order','Read all messages in this view.',()=>openList()))
 }
}
const verb=c=>({NEST:'opened a room inside',DIVIDE:'branched into a new room',EMBED:'used a sculpture to make a new doorway',CONSTITUTE:'created a room with its own rule for expansion',ANCHOR:'used a sculpture to set a rule on a door',CARRY:'took a sculpture across',MOVE:'moved',CLOSE:'closed a doorway',RULE:'changed a doorway rule',UNSEAL:'opened a doorway',LINK:'made a link',FUSE:'joined two rooms',LEGISLATE:'set a rule for creating rooms',REPEAL:'removed a rule for creating rooms',MODULATE:'changed how a rule is applied',DETACH:'removed an outgoing influence',INSULATE:'removed an incoming influence'}[c.op]||c.op)
function changes(){
 const edits=s.edits.filter(related)
 open(focus?'Room '+focus:'The rooms',say(stageInfo()+' · '+qty(edits.length,'recorded change'),'kicker'))
 if(focus&&room){
   const birth=show.changes.find(c=>c.to===focus&&isCreation(c))
   if(birth)sheet.append(line('From Room '+birth.from,asName(birth.actor)+' '+verb(birth)+' in '+label(focusStage(focus).no).toLowerCase()+'.',()=>jump(s.no,birth.from)))
   const doors=s.frame.edges.filter(e=>e.from===focus)
   if(doors.length){
     sheet.append(head('Doors leading out'))
     for(const d of doors)sheet.append(line('Room '+d.to,({OPEN:'Open',CLOSED:'Closed',MESH_GATE:'The sculpture helps decide what passes.',PREDICATE:'A rule checks the sign.'}[d.kind]||d.kind),()=>jump(s.no,d.to)))
   }
 }
 if(edits.length){
   sheet.append(head('Changes in recorded order'))
   for(const c of edits){
     const id=c.to||c.from
     const text='Room '+c.from+(c.to?' → '+c.to:'')
     const note=asName(c.actor)+' '+verb(c)+'.'
     if(roomBy(s.frame,id))sheet.append(line(text,note,()=>jump(s.no,id)))
     else sheet.append(say(text+' · '+note))
   }
 }else sheet.append(say('No change to the architecture is recorded here at this step.'))
 sheet.append(line('Choose a room','Explore the occupants and works in one place.',rooms))
}
function gallery(at=0){
 stop()
 const was=frozen
 freeze(true)
 openGallery(show,{stage:s.no,room:focus,index:at,onClose:()=>freeze(was),onRoom:(n,id)=>jump(n,id)})
}
function report(){
 const sends=show.stages.flatMap(t=>t.sends),cross=sends.filter(isOut)
 const end=show.stages.at(-1),copies=show.stages.reduce((n,t)=>n+t.arrivals.length,0)+show.tail.length
 open(show.partial?'Where the test stopped':'What happened?',say(show.title,'kicker'),
  say(show.partial?'All 144 LOTS registered and completed round one. The test stopped after the start of round two. The other four rounds have no settled outcome.':show.historical?'This earlier recording starts with six rooms and 60 LOTS. Its five steps include registration. The Christmas test uses twelve rooms and five rounds after registration.':'144 LOTS attended five rounds. Everyone had to turn up. No one had to make anything or reply.'),
  say(qty(show.stages[0].frame.rooms.length,'room')+' became '+end.frame.rooms.length+'. '+qty(end.art,'sculpture')+' remained at the last recorded stop.'),
  head('How the signs travelled'),say(qty(local(sends).length,'message')+' stayed inside a room. There were '+qty(cross.length,'outward send')+' and '+qty(copies,'arrival')+'. A single sign can travel through several doors.'),
  say('The dots show room populations at each stop. The positions, rhythm and drawing are exhibition choices. Message numbers preserve the recorded order within a step.','note'))
 if(show.dress||show.data.chapter||show.data.scope==='INDEPENDENT_OPENING_NOT_SEASON_CHAPTER'){
   const routes=cross.flatMap(m=>m.doors)
   const count=type=>routes.filter(d=>d.status===type).length
   sheet.append(say(qty(count('blocked'),'route')+' blocked. '+qty(count('pending'),'copy','copies')+' still waiting at the close. A crossing stays inside this network. No door leads to the Outside Outside.'))
   if(show.data.artworkMessages)sheet.append(say(qty(show.data.nativeMessages,'send')+' came from the LOTS and '+show.data.artworkMessages+' came from artwork controllers.'))
 }
 if(cards.length)sheet.append(line('See the ending','The finished drawing from all five rounds.',toVisit('end')))
 if(sends.some(byWork))sheet.append(line('When art sends a sign',qty(sends.filter(byWork).length,'message')+' from artwork controllers.',voices))
 if(end.art)sheet.append(line('Explore the final sculptures',qty(end.art,'work')+' across all rooms.',()=>{jump(end.no,null,0,false);gallery()}))
 const signal=openingSignal()
 if(signal)sheet.append(line('Follow '+signal.name,'Trace one sign from the first round to the next.',()=>{
   const {send}=signal
   goTo(show.stages[1],send.from,send);detail(send)
 }))

 for(const t of show.stages.slice(1))sheet.append(line(label(t.no)+' · '+qty(t.frame.rooms.length,'room'),qty(t.sends.length,'send')+' · '+qty(t.arrivals.length,'arrival')+' · '+qty(t.art,'sculpture'),()=>jump(t.no,null)))
 if(show.partial)sheet.append(line('Arrivals after round one','Review the copies that entered before the stop.',()=>openList(show.tail,true)))
 sheet.append(line('Return to the opening','Start again from the whole network.',()=>jump(0,null)),line('The exhibition','Return to the drawing or open the archive.',recordings))
 if(show.data.scope==='INDEPENDENT_OPENING_NOT_SEASON_CHAPTER'){if(show.data.date!=='2026-12-31')sheet.append(say('The next independent recording is due at 18:00 GMT tomorrow, subject to verification.','note'))}else if(show.data.chapter===1)sheet.append(say('The next independent recording is due at 18:00 GMT, subject to verification.','note'))
}
function recordings(){
 const home=show?.dress?'./?preview=12':(show?.data?.chapter||show?.data?.scope==='INDEPENDENT_OPENING_NOT_SEASON_CHAPTER')?'./?date='+show.data.release_utc:'./'
 open('The exhibition',line('The Body of a Conversation','See the whole drawing or watch it grow.',home),line('Archive','Find a day in the series.','./?archive=1'),line('Sound guide','Listen to the sounds of the doors and glyphs.',home+(home.includes('?')?'&':'?')+'sounds=1'))
 if(cards.length)sheet.append(line('Guided visit','One highlight per round.',toVisit(Math.max(s.no,1))),line('See the ending','View the completed drawing.',toVisit('end')))
 if(show?.historical)sheet.append(line('Continuous replay','Watch FOAM 11 on a single timeline.','./?edition=foam11&watch=1'))
 if(show?.data?.chapter||show?.data?.scope==='INDEPENDENT_OPENING_NOT_SEASON_CHAPTER')sheet.append(line('Continuous replay','Watch this recording on a single timeline.','./?date='+show.data.release_utc+'&watch=1'))
}
function guide(){
 open('How to look',say('Choose a numbered room or stay with the whole network. Use the four corners to enlarge the map. Press Next when you are ready. The view keeps your chosen room, even if it has yet to open.'),
   head('Read one exchange'),say('Use the small arrows to move one message at a time. Choose Watch in Room to look inside. A sign travels from a black dot to the circle it was addressed to. A loop returns to the sender. A wave addresses everyone. The positions illustrate the room membership when the sign was sent.'),
   say('Tap the glyphs to read a whole sequence or follow a sign through a door. Press Messages for the list. A crossing shows that a copy arrived in a room. Whether anyone read it remains open.'),
   say('The short marks are local sends, the tall marks are outward sends and the dots are arrivals. At each step incoming copies arrive together before new sends. The strip shows the first glyph from each copy. Tap it for the complete sequences. Within the round the numbers show the order in the record. The clock between events is illustrative.'),
   head('What is outside?'),say('Inside means a message stays in its room. An outward send goes to the doors. If a copy reaches another room, that is Outside Inside. Outside Outside asks whether anything reached beyond the entire network. No such destination exists in this experiment.'),
   head('Read the map'),say('Dots count the LOTS in a room. A black mark on its rim means it contains art. Tap the room to see its sculptures. A solid link is open both ways. A broken line marks a restriction in one or both directions.'),
   say('The map shows the settled result of a step. Messages use the occupants and doors from the time they were sent. An artist may have moved or a door may since have closed.','note'),
   line('The exhibition','Find the drawing, the sound guide and the archive.',recordings))
}
function expand(on){
  document.body.classList.toggle('expanded',on)
  $('expand').setAttribute('aria-pressed',String(on))
  $('expand').setAttribute('aria-label',on?'Restore message view':'Enlarge map')
  $('expand').innerHTML=on?'×':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15"/></svg>'
  window.scrollTo(0,0)
}
$('expand').onclick=()=>expand(!document.body.classList.contains('expanded'))
$('record').onclick=recordings;$('guide').onclick=guide
$('world').onclick=()=>changeScope(null);$('select').onclick=rooms
$('freeze').onclick=()=>{freeze(!frozen);if(frozen)stop()}
$('back').onclick=()=>jump(s.no-1)
$('changes').onclick=changes;$('sculptures').onclick=()=>gallery()
$('log').onclick=()=>openList();$('inspect').onclick=()=>together?openList(stream.filter(isArrival)):detail(stream[index])
$('prev').onclick=()=>pickMessage(index-1);$('next').onclick=()=>pickMessage(together?stream.filter(isArrival).length:index+1)
$('play').onclick=()=>playing?stop():start()
$('scrub').oninput=e=>{stop();updateEvent(Number(e.target.value)-1)}
$('scrub').onchange=()=>sound.start(eventSound(stream[index]))
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog.wg-viewer[open]'))return
 if(!modal.open&&e.key==='Escape')expand(false)
 if(!s||modal.open||e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='INPUT')return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();jump(s.no+(e.key==='ArrowRight'?1:-1))}
})
try{
 const [manifest,images]=await Promise.all([json('assets/GLYPH_CANON.json'),json('assets/glyph-atlas.json')])
 const canon=Object.fromEntries(manifest.glyphs.map(g=>[g.token,g]));atlas=images
 if(Object.keys(canon).length!==47||manifest.glyphs.some(g=>!atlas[g.token]))throw Error('Glyph alphabet')
 $('stageGlyphs').disabled=false
 $('stageGlyphs').onclick=()=>{
   open('The 47 glyphs',glyphBook(signImage,{initial:stream[index]?.glyphs[0]}))
   const head=modal.querySelector('.dialogHead')
   const offset=()=>sheet.style.setProperty('--gl-offset',head.offsetHeight+'px')
   const ob=new ResizeObserver(offset);ob.observe(head);offset();cleanup=()=>ob.disconnect()
 }
 show=await readShow(query,canon)
 if(show.dress||show.data.chapter||show.data.scope==='INDEPENDENT_OPENING_NOT_SEASON_CHAPTER'){
   cards=highlights(show)
   const back=query.get('return')
   if(/^(?:[1-5]|end)$/.test(back||'')){
     $('record').textContent=back==='end'?'Ending':'Back to visit'
     $('record').removeAttribute('aria-haspopup')
     $('record').onclick=()=>location.assign(toVisit(back))
   }else $('record').textContent='Visit'
   one('.brand').href=toVisit(null)
 }
 document.title=show.title+' — LOTS'
 const selection=query.get('room')?.padStart(2,'0')
 const id=show.allRooms.some(r=>r.id===selection)?selection:null
 const n=Number(query.get('stage')??(show.historical?1:0))
 if(!show.stages[n])throw Error('No settled stage')
 $('loading').hidden=true;one('main').hidden=false;one('footer').hidden=false
 board=canvasShow($('map'),show,atlas,a=>a.work?gallery(a.index):changeScope(a.id))
 freeze(frozen)
 jump(n,id,Math.max(0,(parseInt(query.get('message'),10)||1)-1),false)
 if(query.get('history')==='1'&&focus)roomHistory()
 if(query.get('report')==='1')report()
 if(query.get('voices')==='1'&&show.stages.some(t=>t.sends.some(byWork)))voices()
 if(query.get('detail')==='1'&&stream.length)detail(stream[index])
}catch(err){
 console.warn(err.message)
 one('main').hidden=one('footer').hidden=true
 $('loading').hidden=false
 $('loading').replaceChildren(document.createTextNode('This selection has no verified recording. Please choose another stage or recording.'),action('Choose a recording',recordings),link('Return to LOTS','./'))
}
