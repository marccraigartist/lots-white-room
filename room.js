'use strict';
const $=id=>document.getElementById(id);
const canvas=$('room'),ctx=canvas.getContext('2d'),chat=$('chat');
const actors=Array.from({length:10},(_,i)=>'LOTS-'+String(i+1).padStart(2,'0'));
let selectionSerial=0,calendarMonth=null;
let data,run,frame=0,playing=false,deadline=0, dailyMode=false, todayEntry=null, catalogue=null, replayBase=0, replayStart=0, currentDay=null, displaySecond=0,yaw=-0.67,pitch=0.50,zoom=1,bounds,markers=[],drag=null,pulseStart=0,lastChatFrame=-1;
let selectedWork='', galleryExpanded=false;
const pointers=new Map();let pinch=null;
const mobileView=matchMedia('(max-width:680px)');
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const tiny=a=>a==='OUTSIDE_K'?'Room':a==='ALL'?'All LOTS':a==='ROOM_ECHO'?'Echo':a;
const number=a=>a.slice(-2);
const name=a=>a==='OUTSIDE_K'?'Room':a==='ALL'?'Everyone':a;
function mean(v){const c=[0,0,0];if(!v.length)return c;for(const p of v)for(let j=0;j<3;j++)c[j]+=p[j]/v.length;return c}
function getBounds(r){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const b of r.batches)for(const o of Object.values(b.scene))for(const p of o.vertices)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}
 if(!Number.isFinite(lo[0]))return{center:[0,0,0],radius:100};
 const center=lo.map((x,i)=>(x+hi[i])/2);let radius=0;
 for(const b of r.batches)for(const o of Object.values(b.scene))for(const p of o.vertices)radius=Math.max(radius,Math.hypot(...p.map((x,i)=>x-center[i])));
 return {center,radius:Math.max(1,radius)};
}
function glyphNode(token){
 const item=document.createElement('span');item.className='glyph';item.title=token;item.setAttribute('aria-label',token);
 let g=data?.glyphs?.[token];
 if(g?.asset){const img=document.createElement('img');img.src=g.asset;img.alt=token;img.draggable=false;item.append(img);img.onerror=()=>{img.remove();item.classList.add('fallback');item.textContent=token;};const t=document.createElement('span');t.className='token';t.textContent=token;item.append(t)}
 else {item.classList.add('fallback');item.textContent=token;item.title=token+' — no verified glyph drawing in this catalogue'}
 return item;
}
function chatRow(m){
 const row=document.createElement('article');row.className='message'+(m.actor==='OUTSIDE_K'?' room-message':'');row.dataset.messageId=m.message_id;
 const meta=document.createElement('div');meta.className='message-meta';
 const dot=document.createElement('span');dot.className='sender-dot';meta.append(dot);
 const s=document.createElement('span');s.className='sender';s.textContent=name(m.actor);meta.append(s);const arrow=document.createElement('span');arrow.textContent='→';arrow.setAttribute('aria-hidden','true');meta.append(arrow);
 const r=document.createElement('span');r.className='recipient';r.textContent=tiny(m.signal);meta.append(r);
 const t=document.createElement('span');t.className='message-time';t.textContent=run.release_utc||String(run.id).startsWith('liminal')?'t'+m.tick:m.tick<3600?'Invitation':'t'+String(m.tick-3600).padStart(2,'0');meta.append(t);row.append(meta);
 const gs=document.createElement('div');gs.className='glyphs';for(const token of m.glyphs)gs.append(glyphNode(token));row.append(gs);return row;
}
function syncWorkChoices(){
 const ids=Object.keys(run?.batches[frame]?.scene||{});
 if(selectedWork&&!ids.includes(selectedWork)){selectedWork='';zoom=1}
 const select=$('work-select');
 if(select.dataset.ids!==ids.join('|')){
  select.replaceChildren(new Option('All works',''),...ids.map((id,i)=>new Option('Work '+(i+1),id)));
  select.dataset.ids=ids.join('|');
 }
 select.value=selectedWork;select.disabled=!ids.length;
}
function renderChat(arrival=false){
 const previous=lastChatFrame,forward=frame>previous&&previous>=0;
 const all=run.batches.slice(0,frame+1).flatMap(b=>b.messages);
 const bodyCount=all.filter(m=>m.actor.startsWith('LOTS-')).length;
 if(frame!==previous){
  const fresh=forward?run.batches.slice(previous+1,frame+1).flatMap(b=>b.messages):[];
  const frag=document.createDocumentFragment(),rows=forward?fresh:all;
  rows.forEach((m,i)=>{const row=chatRow(m);if(arrival&&forward){row.classList.add('just-arrived');row.style.setProperty('--arrival-delay',Math.min(i*45,240)+'ms')}frag.append(row)});
  if(forward)chat.append(frag);else chat.replaceChildren(frag);
  chat.scrollTop=chat.scrollHeight;lastChatFrame=frame;
  if(all.length){
   const recent=all.at(-1),isArrival=arrival&&fresh.length>0;
   const panel=$('transmission');
   $('transmission-label').textContent=(isArrival?'New · ':'Last · ')+name(recent.actor)+' → '+tiny(recent.signal)+(isArrival&&fresh.length>1?' · '+fresh.length+' at settlement':'');
   $('transmission-glyphs').replaceChildren(...recent.glyphs.map(glyphNode));
   $('transmission-glyphs').scrollLeft=0;
   panel.classList.remove('arrival');
   if(isArrival){void panel.offsetWidth;panel.classList.add('arrival');RoomSound.cue()}
  }else{
   $('transmission-label').textContent='Awaiting transmission';$('transmission-glyphs').replaceChildren();$('transmission').classList.remove('arrival');
  }
 }
 $('message-count').textContent=bodyCount;
 $('counts').textContent=Object.keys(run.batches[frame].scene).length+' '+(Object.keys(run.batches[frame].scene).length===1?'work':'works')+' · '+bodyCount+' messages';
}

function phase(b){
 if(b.tick===-1)return String(run.id).startsWith('liminal')||run.release_utc?'Empty room':'Invitation';
 if(b.actors.some(x=>x.cause==='COMPULSORY_ENCOUNTER'))return 'Compulsory encounter · free response';
 if(b.actors.some(x=>x.cause==='RESIDENCY_REVIEW'))return 'Minimum residency';
 if(b.actors.some(x=>x.cause==='RESIDENCY_RELEASE'))return 'Release';
 if(b.actors.some(x=>['B14_BOUNDARY','B14_GRACE_REVIEW'].includes(x.cause)))return 'Boundary review';
 return 'Native activity';
}
function setFrame(next,arrival=false){
 frame=clamp(next,0,run.batches.length-1);pulseStart=performance.now();const b=run.batches[frame];
 $('scrub').value=frame;$('scrub').style.setProperty('--progress',(frame/Math.max(1,run.batches.length-1)*100)+'%');
 $('tick-label').textContent=b.tick===-1?'Empty room':'Logical tick '+b.tick;
 $('phase-label').textContent=phase(b);
 $('prev').disabled=frame===0;$('next').disabled=frame===run.batches.length-1;
 syncWorkChoices();renderChat(arrival);
 $('actor-tip').hidden=true;
 if(frame===run.batches.length-1&&run.batches[frame].second==null){stop();}
 draw(performance.now());
}
function nowDay(){return new Date().toISOString().slice(0,10)}
function measuredRun(){return run?.batches.every(b=>typeof b.second==='number')}
function updateEdition(){
 const current=run?.release_utc===nowDay();
 $('edition-name').textContent=run?(current?'Today’s exhibition · ':'Past exhibition · ')+run.release_utc:'Daily universe · '+nowDay();
 $('edition-status').textContent=run?(dailyMode?'Recorded universe · UTC exhibition':current?'Recorded universe · replay':'Recorded universe · archived replay'):(nowDay()<catalogue.first_release_utc?'First daily exhibition · '+catalogue.first_release_utc+' UTC':'No verified recording available for today');
 $('daily-mode').setAttribute('aria-pressed',String(dailyMode));
}
function toggleControls(enabled){
 for(const id of ['watch','play','prev','next','restart','scrub','speed','report-mode','zoom-in','zoom-out','reset-camera','show-tokens'])$(id).disabled=!enabled;
 $('presence-note').hidden=!enabled;
}
function emptyRoom(){
 selectedDateURL(null);selectionSerial++;stop();dailyMode=false;run=null;lastChatFrame=-1;markers=[];selectedWork='';syncWorkChoices();
 toggleControls(false);$('message-count').textContent='—';$('counts').textContent='';chat.replaceChildren();$('transmission-label').textContent='Awaiting transmission';$('transmission-glyphs').replaceChildren();
 $('room-label').textContent='The White Room';$('tick-label').textContent='Awaiting recording';$('phase-label').textContent='';$('scrub').value=0;$('notches').replaceChildren();
 $('scrub').style.setProperty('--progress','0%');$('playstate').lastChild.textContent=' Awaiting recording';
 $('awaiting').hidden=false;
 $('awaiting-title').textContent=nowDay()<catalogue.first_release_utc?'Awaiting the first universe':'Awaiting a verified recording';
 $('awaiting-detail').textContent=nowDay()<catalogue.first_release_utc?new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'UTC'}).format(new Date(catalogue.first_release_utc+'T00:00:00Z'))+' · 00:00 UTC':'No substitute has been generated.';
 const {w,h}=size();ctx.clearRect(0,0,w,h);
 $('loading').hidden=true;updateEdition();
}
function setRun(r,first=0){selectedDateURL(r.release_utc);stop();dailyMode=false;run=r;bounds=getBounds(run);frame=0;lastChatFrame=-1;selectedWork='';
 toggleControls(true);$('awaiting').hidden=true;
 yaw=-0.67;pitch=.50;zoom=1;$('scrub').max=run.batches.length-1;
 $('notches').replaceChildren(...run.batches.map(()=>document.createElement('i')));
 $('room-label').textContent='47 glyphs · single-room recording';setFrame(first);updateEdition();
}
async function selectRun(id,first=0){
 const entry=catalogue.daily.find(x=>x.id===id);if(!entry||entry.release_utc>nowDay())return false;
 if(entry.kind==='multi-room'){location.assign('universe-detail.html?date='+encodeURIComponent(entry.release_utc));return false;}
 const serial=++selectionSerial;dailyMode=false;stop();let r=data.runs.find(x=>x.id===id);
 if(!r){
  $('loading').hidden=false;$('loading').textContent='Opening verified recording…';
  try{const resp=await fetch(entry.file,{cache:'no-cache'});if(!resp.ok)throw Error('recording missing');const raw=await resp.arrayBuffer(),digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join('');
   if(digest!==entry.sha256)throw Error('recording checksum mismatch');
   r=JSON.parse(new TextDecoder().decode(raw));if(r.id!==entry.id||r.release_utc!==entry.release_utc||r.complete!==true||r.ledger_head!==entry.ledger_head||!r.batches?.length)throw Error('recording identity mismatch');data.runs.push(r)}catch(e){if(serial===selectionSerial)$('loading').textContent='Recording unavailable. No substitute has been generated.';return false}
 }
 if(serial!==selectionSerial)return false;
 $('loading').hidden=true;setRun(r,first);return true;
}
function monthKey(date){return date.slice(0,7)}
function moveMonth(key,delta){const [y,m]=key.split('-').map(Number);return new Date(Date.UTC(y,m-1+delta,1)).toISOString().slice(0,7)}
function showCalendar(){
 const monthNow=monthKey(nowDay()),firstMonth=monthKey(catalogue.first_release_utc);
 calendarMonth=run?monthKey(run.release_utc):monthNow;
 calendarMonth=calendarMonth<firstMonth?firstMonth:calendarMonth;
 drawCalendar();$('archive').showModal();
}
function drawCalendar(){
 const grid=$('calendar-grid'),[y,m]=calendarMonth.split('-').map(Number);
 const date=new Date(Date.UTC(y,m-1,1)),offset=(date.getUTCDay()+6)%7,days=new Date(Date.UTC(y,m,0)).getUTCDate();
 const available=new Map(catalogue.daily.filter(e=>e.release_utc<=nowDay()).map(e=>[e.release_utc,e]));
 $('calendar-month').textContent=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(date);
 $('month-prev').disabled=calendarMonth<=monthKey(catalogue.first_release_utc);
 $('month-next').disabled=calendarMonth>=monthKey(nowDay());
 grid.replaceChildren();
 for(const day of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']){const label=document.createElement('span');label.className='weekday';label.textContent=day;grid.append(label)}
 for(let i=0;i<offset;i++)grid.append(document.createElement('span'));
 for(let i=1;i<=days;i++){
  const key=calendarMonth+'-'+String(i).padStart(2,'0'),entry=available.get(key),button=document.createElement('button');
  button.textContent=i;button.disabled=!entry;button.className='calendar-day'+(entry?' available':'')+(key===run?.release_utc?' selected':'');
  button.setAttribute('aria-label',key+(entry?' · verified exhibition':' · no available exhibition'));
  if(key===nowDay())button.setAttribute('aria-current','date');
  if(entry)button.onclick=async()=>{const u=new URL(location.href);u.searchParams.delete('archive');history.replaceState(null,'',u);$('archive').close();if(await selectRun(entry.id))$('watch').click()};
  grid.append(button);
 }
 const count=[...available.keys()].filter(d=>monthKey(d)===calendarMonth).length;
 $('archive-note').textContent=count?count+' verified exhibition'+(count===1?'':'s')+' this month. Select a date.':'No verified exhibitions this month.';
}
function frameTime(){return 3600/Number($('speed').value)}
function stop(){
 playing=false;$('play-text').textContent='Replay';$('play').setAttribute('aria-label','Replay encounter');$('play-icon').setAttribute('d','M9 5l11 7-11 7z');$('playstate').classList.remove('playing');$('playstate').lastChild.textContent=' Recorded encounter';
}
function start(){
 if(!run)return;dailyMode=false;updateEdition();if(frame===run.batches.length-1)setFrame(0);
 playing=true;deadline=performance.now()+frameTime();replayBase=measuredRun()?run.batches[frame].second:0;replayStart=performance.now();
 $('play-text').textContent='Pause';$('play').setAttribute('aria-label','Pause replay');$('play-icon').setAttribute('d','M8 5h3v14H8z M15 5h3v14h-3z');$('playstate').classList.add('playing');$('playstate').lastChild.textContent=' Recorded replay';
}
function atSecond(sec,arrival=true){let lo=0,hi=run.batches.length-1;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(run.batches[mid].second<=sec)lo=mid;else hi=mid-1}if(lo!==frame)setFrame(lo,arrival&&lo>frame)}
function dailyClock(arrival=true){
 const date=new Date(),utcSec=date.getUTCHours()*3600+date.getUTCMinutes()*60+date.getUTCSeconds();
 $('utc-clock').textContent=date.toISOString().slice(11,19)+' UTC';
 if(dailyMode&&run?.release_utc===nowDay()){const chapters=run.report?.chapters||[];const ch=Math.floor(utcSec/14400);
  if(ch>=5){if(frame!==run.batches.length-1)setFrame(run.batches.length-1,arrival&&frame>=0)}
  else if(chapters.length===5&&chapters.every(c=>Number.isFinite(c.seconds))){
   const offset=chapters.slice(0,ch).reduce((n,c)=>n+c.seconds,0);displaySecond=offset+chapters[ch].seconds*((utcSec%14400)/14400);atSecond(displaySecond,arrival);
  }else{displaySecond=Math.min(300,utcSec/240);atSecond(displaySecond,arrival)}$('phase-label').textContent=utcSec>=72000?'Shadow · report':('Chapter '+(Math.floor(utcSec/14400)+1)+' · recorded');}
}
async function enterDaily(){const u=new URL(location.href);u.searchParams.delete('archive');history.replaceState(null,'',u);if(!todayEntry){emptyRoom();return}if(!await selectRun(todayEntry.id))return;if(run?.id!==todayEntry.id)return;dailyMode=true;stop();updateEdition();dailyClock(false);$('playstate').lastChild.textContent=' Daily exhibition'}
// Exhibition prose is a reading of recorded observations, not a translation
// of glyphs or an assertion about the inner experience of a LOTS body.
const storyNumber=n=>Number.isInteger(n)&&n>=0&&n<=10?['zero','one','two','three','four','five','six','seven','eight','nine','ten'][n]:Number(n).toLocaleString('en-GB');
const storySentence=s=>s.charAt(0).toUpperCase()+s.slice(1);
const storyQuantity=(n,singular,plural=singular+'s')=>storyNumber(n)+' '+(n===1?singular:plural);
function storyList(items){return items.length<2?items.join(''):items.length===2?items.join(' and '):items.slice(0,-1).join(', ')+' and '+items.at(-1)}
function describeEncounter(r){
 const authored={
  '18a8f6747adda03631f9944b95d0d41e2448d34a1a94e63dfe63330742e7c5aa':[
   'An empty room. Ten bodies. Then something arrives. LOTS-01 creates a surface; LOTS-03 creates a graph in the same settlement. A third form appears, and LOTS-03 alters the geometry made by LOTS-01. The room is no longer merely a place to make things. What one body has made can become the territory of another.',
   'The encounter takes a turn in the second chapter. LOTS-10 merges two works. What was separate is no longer separate in the same way. LOTS-04 introduces a particle sculpture, and the room changes again. In chapter three a graph appears from LOTS-07; in chapter four the same body adds a particle sculpture. Through these transformations, the glyphs continue to pass.',
   'Then, in the final chapter, the geometry stops changing. Not the conversation. Twenty-eight messages are transmitted without a single accepted geometric edit. Five sculptures remain when the recording ends. There have been 150 compulsory encounters, yet creation has never been compulsory. The closing scene is not simply five objects in an empty room. It is the trace of what happened between ten bodies.'
  ],
  'f503128a317005a12125b24764c05ff6abfc8c0bb004973394c521a4b81e03dc':[
   'An empty white room. The first interruption is a surface created by LOTS-02. Elsewhere, the record registers listening, withdrawal and communication. Chapter two arrives, and the single sculpture remains untouched. Four glyph messages pass through the encounter, but nothing new appears in the geometry. One sculpture holds the room.',
   'Then the third chapter breaks the visual stillness. Two new forms appear in the same chapter: a graph from LOTS-05 and a surface from LOTS-10. The solitary work becomes part of an exhibition of three. LOTS-04 adds a second graph in chapter four. Four bodies have left visible contributions. What has changed is not just the number of sculptures, but the composition of the space they now share.',
   'And then the record goes quiet. The fifth chapter closes without a recorded encounter, message or accepted edit. Four forms remain; fifteen glyph messages are preserved. There is an important unresolved limit here: only 40 of the intended 150 compulsory encounters were recorded. We cannot call the absence a collective decision to remain silent. The final image holds both the works that arrived and the unanswered question of what might have happened had the remaining encounters taken place.'
  ]
 };
 if(authored[r.ledger_head])return authored[r.ledger_head];
 const batches=r.batches||[],chapters=r.report?.chapters||[];
 const first=batches[0],last=batches.at(-1);
 const firstCount=Object.keys(first?.scene||{}).length,lastCount=Object.keys(last?.scene||{}).length;
 const allArt=batches.flatMap(b=>b.art||[]);
 const allMessages=batches.flatMap(b=>(b.messages||[]).filter(m=>m.actor?.startsWith('LOTS-')));
 const bodyNames=[...new Set(allArt.map(a=>a.actor).filter(a=>a?.startsWith('LOTS-')))];
 let intro=firstCount?'At the opening of the recording, '+storyQuantity(firstCount,'work')+(firstCount===1?' was':' were')+' already present.':'An empty room. The encounter begins.';
 const firstArt=batches.find(b=>b.art?.length);
 const firstSpeech=batches.find(b=>b.messages?.some(m=>m.actor?.startsWith('LOTS-')));
 if(firstArt){
  const lead=[...new Set(firstArt.art.map(a=>a.actor).filter(Boolean))];
  if(lead.length)intro+=' The first change to the geometry comes from '+storyList(lead)+(Number.isFinite(firstArt.chapter)?' in chapter '+firstArt.chapter:'')+'.';
 }else intro+=' No accepted geometric action appears in the recording.';
 if(firstSpeech){const m=firstSpeech.messages.find(m=>m.actor?.startsWith('LOTS-'));intro+=' The first recorded glyph message'+(m.actor?' came from '+m.actor:' appeared')+(Number.isFinite(firstSpeech.chapter)?' in chapter '+firstSpeech.chapter:'')+'.';}
 const paragraphs=[intro], transitions=['In the opening chapter','During the second chapter','In the third chapter','As the fourth chapter unfolds','In the closing chapter'];
 let prior=firstCount, passages=[], owners=new Map();
 for(const ch of chapters){
  const bs=batches.filter(b=>b.chapter===ch.chapter);
  const arts=bs.flatMap(b=>b.art||[]),created=new Set(),changed=new Set(),makers=new Set(),mergers=new Set(),crossEdits=new Set(),forms=new Map();
  for(const b of bs)for(const a of b.art||[]){
   for(const id of a.new||[]){created.add(id);owners.set(id,a.actor);const primitive=b.scene?.[id]?.primitive;if(primitive)forms.set(id,primitive);}
   for(const id of a.changed||[]){changed.add(id);const origin=owners.get(id);if(origin&&a.actor&&origin!==a.actor)crossEdits.add(a.actor+' worked on geometry introduced by '+origin);}
   if(a.actor)makers.add(a.actor);
   if(a.action==='MERGE'&&a.actor)mergers.add(a.actor);
  }
  const end=Number.isFinite(ch.sculptures)?ch.sculptures:(bs.length?Object.keys(bs.at(-1).scene||{}).length:prior);
  const edits=Number.isFinite(ch.edits)?ch.edits:arts.length;
  const messages=Number.isFinite(ch.glyphs)?ch.glyphs:bs.flatMap(b=>(b.messages||[]).filter(m=>m.actor?.startsWith('LOTS-'))).length;
  const start=transitions[ch.chapter-1]||'In chapter '+ch.chapter;
  let passage='';
  if(ch.encounters===0&&edits===0&&messages===0){
   passage=start+', the record falls quiet: no encounters, glyph messages or geometric edits are recorded.';
  }else if(edits===0){
   passage=start+', no accepted edit changes the geometry. '+(messages?'Yet the space is not without communication: '+storyQuantity(messages,'glyph message')+(messages===1?' is':' are')+' recorded.':'No glyph messages are recorded either.');
  }else{
   passage=start+', '+(makers.size?storyList([...makers])+' '+(makers.size===1?'changes':'change')+' the geometry.':storyQuantity(edits,'geometric edit')+(edits===1?' is':' are')+' accepted.');
   if(created.size){
    const labels={SURFACE:'surface',GRAPH:'graph',PARTICLES:'particle work'};
    const formNames=[...forms.values()].map(x=>labels[x]).filter(Boolean);
    if(formNames.length===created.size&&formNames.length<=4){const quantities=new Map();for(const name of formNames)quantities.set(name,(quantities.get(name)||0)+1);passage+=' '+storySentence(storyList([...quantities].map(([name,n])=>storyQuantity(n,name))))+' '+(created.size===1?'appears':'appear')+'.';}
    else passage+=' '+storySentence(storyQuantity(created.size,'new work'))+' '+(created.size===1?'appears':'appear')+'.';
   }
   if(mergers.size)passage+=' The encounter changes character: '+storyList([...mergers])+' '+(mergers.size===1?'merges':'merge')+' existing geometry.';
   else if(crossEdits.size)passage+=' What one body has made becomes material for another: '+[...crossEdits].slice(0,2).join('; ')+'.';
   else if(changed.size)passage+=' Existing geometry was also altered.';
   if(end>prior)passage+=' By the close of the chapter, the room holds '+storyQuantity(end,'work')+'.';
   else if(end<prior)passage+=' By the end of the chapter, only '+storyQuantity(end,'work')+' '+(end===1?'remains':'remain')+'.';
   if(messages)passage+=' '+storySentence(storyQuantity(messages,'glyph message'))+' accompanied this activity.';
  }
  passages.push(passage);prior=end;
  if(passages.length===2){paragraphs.push(passages.join(' '));passages=[]}
 }
 if(passages.length)paragraphs.push(passages.join(' '));
 let ending='What remains? '+(lastCount?storySentence(storyQuantity(lastCount,'work'))+' in the room.':'An empty room.');
 if(bodyNames.length)ending+=' '+storySentence(storyQuantity(bodyNames.length,'body','bodies'))+' contributed recorded geometric actions.';
 const messageCount=Number.isFinite(r.messages)?r.messages:allMessages.length;
 ending+=' '+storySentence(storyQuantity(messageCount,'glyph message'))+(messageCount===1?' was':' were')+' recorded across the encounter.';
 if(Number.isFinite(r.compulsory_encounters)&&Number.isFinite(r.quota_goal)){
  if(r.compulsory_encounters<r.quota_goal)ending+=' The record contains '+r.compulsory_encounters+' of the '+r.quota_goal+' planned compulsory encounters. Missing encounters cannot be treated as deliberate silence.';
  else ending+=' All '+r.quota_goal+' planned compulsory encounters were recorded. The forms that remain are only one part of that history: an encounter does not require a geometric response.';
 }
 if(r.complete===false)ending+=' The recording was interrupted; no later activity is inferred.';
 paragraphs.push(ending);return paragraphs;
}

function report(){
 if(!run)return;const c=$('report-content');c.replaceChildren();
 const add=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;c.append(e);return e};
 add('p',run.name).className='story-edition';
 add('p',run.release_utc?'Recorded for exhibition '+run.release_utc+' UTC':(run.type||'Recorded archive')).className='story-date';
 const story=document.createElement('section');story.className='encounter-story';
 const storyTitle=document.createElement('h3');storyTitle.textContent='The story of the encounter';story.append(storyTitle);
 for(const paragraph of describeEncounter(run)){const p=document.createElement('p');p.textContent=paragraph;story.append(p)}
 const storyNote=document.createElement('p');storyNote.className='story-note';storyNote.textContent='A narrative overview of the complete recording, based on recorded actions and observations. Glyph meanings and inner intentions are not inferred.';story.append(storyNote);c.append(story);
 add('h3','The record').className='record-heading';
 add('p',run.ledger_head?'Native ledger: '+run.ledger_head:'Historical archive · native head not included in this projection');
 add('h3',String(run.messages)+' glyph transmissions · '+String(run.edits)+' accepted edits');
 if(run.chapters_completed!=null){add('p',run.chapters_completed+' of five chapters closed · '+run.compulsory_encounters+'/'+run.quota_goal+' compulsory encounters');for(const ch of (run.report?.chapters||[]))add('p','Chapter '+ch.chapter+' · '+ch.encounters+'/30 encounters · '+ch.glyphs+' glyphs · '+ch.edits+' edits · '+(Number.isFinite(ch.seconds)?ch.seconds.toFixed(2)+' s':'duration unavailable'));}
 add('p',run.complete===false?'Interrupted record; no later encounters invented.':(run.report?.verification||'Recorded encounter only; no simulated additions.'));
 if(measuredRun())add('p',run.measured_pacing?'Replay uses measured settlement timing.':'Archive: settlement order is recorded; pacing within chapters is reconstructed for viewing.');
 $('report').showModal();
}
function size(){
 const r=canvas.getBoundingClientRect(); const w=r.width,h=r.height; const dpr=Math.min(window.devicePixelRatio||1,2);
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
 ctx.setTransform(dpr,0,0,dpr,0,0);return {w,h};
}
function draw(now){
 if(!run)return;const {w,h}=size();if(w<1||h<1)return;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
 const b=run.batches[frame],compact=mobileView.matches||galleryExpanded,small=w<510;
 const scene=selectedWork&&b.scene[selectedWork]?{[selectedWork]:b.scene[selectedWork]}:b.scene;
 const ca=Math.cos(yaw),sa=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const rotate=p=>{const [x,y,z]=p;const u=ca*x-sa*y,v=sa*x+ca*y;return [u,-z*cp+v*sp,v*cp+z*sp]};
 let center=rotate(bounds.center),scale=Math.min(w*(small?.72:.78),h*(small?.60:.72))/(2*bounds.radius)*zoom;
 let cy=h*.49;
 // Fit the actual currently displayed vertices, not the entire day's possible territory.
 // The same rigid projection and uniform scale preserve all relative geometry.
 if(compact||selectedWork){
  let lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];
  for(const o of Object.values(scene))for(const v of o.vertices){const p=rotate(v);for(let i=0;i<2;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}}
  if(Number.isFinite(lo[0])){
   center=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,0];
   const roomH=compact?Math.max(1,h-72):h*.83,roomW=compact?w-36:w*.76;
   const spanX=Math.max(1,hi[0]-lo[0]),spanY=Math.max(1,hi[1]-lo[1]);
   scale=Math.min(Math.max(1,roomW)/spanX,roomH/spanY)*zoom;
   cy=compact?Math.max(0,h-52)/2:h*.5;
  }
 }
 const project=p=>{const q=rotate(p);return [w*.5+(q[0]-center[0])*scale,cy+(q[1]-center[1])*scale,q[2]]};
 const geom={};for(const [id,o] of Object.entries(scene)){
  geom[id]={o,p:o.vertices.map(project),center:project(mean(o.vertices))};
 }
 // These fixed screen positions identify computational bodies, not actual recorded locations.
 const active=new Map(b.actors.map(a=>[a.actor,a]));const speakers=new Set(b.messages.filter(m=>m.actor!=='OUTSIDE_K').map(m=>m.actor));const artists=new Set(b.art.map(a=>a.actor));
 const pulse=Math.max(0,1-(now-pulseStart)/1250);const af=small?Math.max(25,h*.08):Math.max(25,w*.048);
 markers=actors.map((a,i)=>{
  const side=i<5?0:1,k=i%5;
  return {a,x:compact?((i+.5)*w/10):(side?w-af:af),y:compact?h-31:h*.20+k*h*.137,st:b.status[a],active:active.get(a),speaking:speakers.has(a),art:artists.has(a)};
 });
 // Actual accepted geometric actions only: faint relation lines from presence marker to its result.
 ctx.save();ctx.setLineDash([2,5]);ctx.lineWidth=.8;
 for(const a of b.art){
  const m=markers.find(x=>x.a===a.actor);if(!m)continue;
  const targets=[...(a.new||[]),...(a.changed||[])].filter(id=>geom[id]);
  for(const id of targets){const point=geom[id].center;ctx.strokeStyle='rgba(30,30,30,'+(0.14+pulse*.23)+')';ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(point[0],point[1]);ctx.stroke()}
 }
 ctx.restore();
 // Geometry is the archived 3D mesh or particle coordinates. No interpolated/invented edits.
 const ordered=Object.values(geom).sort((a,b)=>a.center[2]-b.center[2]);
 for(const {o,p} of ordered){
  if(o.primitive==='PARTICLES'){
   ctx.fillStyle='#202020';for(const q of p){ctx.beginPath();ctx.arc(q[0],q[1],Math.max(1.25,Math.min(2.05,1.4*zoom)),0,Math.PI*2);ctx.fill()}
  } else {
   const edges=new Set();ctx.lineWidth=Math.max(.75,Math.min(1.15,zoom*.87));ctx.strokeStyle='#1b1b1b';ctx.lineJoin='round';ctx.beginPath();
   for(const f of o.faces)for(let i=0;i<3;i++){
    const a=f[i],z=f[(i+1)%3],key=a<z?a+':'+z:z+':'+a;if(edges.has(key))continue;edges.add(key);
    if(p[a]&&p[z]){ctx.moveTo(p[a][0],p[a][1]);ctx.lineTo(p[z][0],p[z][1])}
   }
   ctx.stroke();
  }
 }
 // Documentary pulse: one visual cue per observed review/speech/art settlement, not fictional movement.
 for(const m of markers){
  const inactive=m.st?.lifecycle==='ABANDONED'||m.st?.lifecycle==='COMPLETED';const r=6.2;
  if(m.active&&pulse>0){ctx.strokeStyle='rgba(16,16,16,'+(pulse*.50)+')';ctx.lineWidth=1;ctx.beginPath();ctx.arc(m.x,m.y,r+4+(1-pulse)*9,0,Math.PI*2);ctx.stroke()}
  ctx.lineWidth=1.2;ctx.strokeStyle=m.active?'#202020':inactive?'#c6c6c6':'#8b8b8b';ctx.fillStyle=m.speaking?'#181818':'#fff';ctx.beginPath();ctx.arc(m.x,m.y,r,0,Math.PI*2);ctx.fill();ctx.stroke();
  if(m.art){ctx.lineWidth=1.1;ctx.strokeStyle='#111';ctx.beginPath();ctx.arc(m.x,m.y,r+3,0,Math.PI*2);ctx.stroke()}
  ctx.fillStyle=m.active||m.speaking?'#111':inactive?'#a5a5a5':'#777';ctx.font='11px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText(number(m.a),m.x,m.y+11);
 }
}
let lastViewKey='';
function loop(t){
 if(playing&&measuredRun()){const sec=replayBase+(t-replayStart)/1000*Number($('speed').value);atSecond(sec);const duration=Math.max(run.batches.at(-1).second,(run.report?.chapters||[]).reduce((n,c)=>n+(Number.isFinite(c.seconds)?c.seconds:0),0)||300);if(sec>=duration){if(frame!==run.batches.length-1)setFrame(run.batches.length-1,true);stop()}}else if(playing&&t>=deadline){setFrame(frame+1,true);deadline=t+frameTime()}
 const rect=canvas.getBoundingClientRect(),key=[frame,yaw,pitch,zoom,selectedWork,galleryExpanded,rect.width,rect.height,run?.id].join('|');
 if(key!==lastViewKey||t-pulseStart<1250){draw(t);lastViewKey=key}requestAnimationFrame(loop);
}
function tip(e){
 if(!run)return; const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;const marker=markers.find(m=>Math.hypot(x-m.x,y-m.y)<20);const box=$('actor-tip');
 if(!marker||drag){box.hidden=true;return}
 const body=marker.active;box.textContent=marker.a+' · '+(body?.native_decision||marker.st?.mode||'')+(body?.result==='ART'?' · geometry accepted':'')+(marker.speaking?' · glyph sent':'');
 box.hidden=false;const parent=canvas.parentElement.getBoundingClientRect();box.style.left=(rect.left-parent.left+clamp(marker.x+14,4,Math.max(4,rect.width-box.offsetWidth-4)))+'px';box.style.top=(rect.top-parent.top+clamp(marker.y-9,4,Math.max(4,rect.height-box.offsetHeight-4)))+'px';
}
const pointerDistance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
canvas.addEventListener('pointerdown',e=>{
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);$('actor-tip').hidden=true;
 if(pointers.size===1)drag={x:e.clientX,y:e.clientY,yaw,pitch};
 else if(pointers.size===2){pinch={distance:Math.max(1,pointerDistance()),zoom};drag=null}
});
canvas.addEventListener('pointermove',e=>{
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pinch&&pointers.size>=2)zoom=clamp(pinch.zoom*pointerDistance()/pinch.distance,.5,3.5);
 else if(drag){yaw=drag.yaw+(e.clientX-drag.x)*.009;pitch=clamp(drag.pitch+(e.clientY-drag.y)*.009,-1.3,1.3)}else if(!pointers.size)tip(e)
});
function endPointer(e){
 const d=drag;pointers.delete(e.pointerId);drag=null;
 if(pointers.size<2)pinch=null;else pinch={distance:Math.max(1,pointerDistance()),zoom};
 if(pointers.size===1){const p=pointers.values().next().value;drag={...p,yaw,pitch}}
 else if(!pointers.size&&e.type==='pointerup'&&d&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)tip(e);
}
canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);canvas.addEventListener('lostpointercapture',e=>{if(pointers.has(e.pointerId))endPointer(e)});
canvas.addEventListener('pointerleave',()=>{$('actor-tip').hidden=true});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0015),.5,3.5)},{passive:false});
$('work-select').onchange=e=>{selectedWork=e.target.value;zoom=1;$('actor-tip').hidden=true};
function expandGallery(expanded){
 galleryExpanded=expanded;document.body.classList.toggle('gallery-expanded',expanded);
 $('gallery-focus').setAttribute('aria-pressed',String(expanded));
 $('gallery-focus').firstChild.textContent=expanded?'Close expanded view ':'Expand ';
 $('actor-tip').hidden=true;
}
$('gallery-focus').onclick=()=>expandGallery(!galleryExpanded);
$('toggle-chat').onclick=()=>{
 const open=document.querySelector('.conversation').classList.toggle('chat-open');
 $('toggle-chat').setAttribute('aria-expanded',String(open));$('toggle-chat').textContent=open?'Hide':'Show';
 if(open)chat.scrollTop=chat.scrollHeight;
};
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&galleryExpanded&&!document.querySelector('dialog[open]'))expandGallery(false)});
$('zoom-in').onclick=()=>zoom=clamp(zoom*1.22,.5,3.5);$('zoom-out').onclick=()=>zoom=clamp(zoom/1.22,.5,3.5);$('reset-camera').onclick=()=>{yaw=-.67;pitch=.50;zoom=1};
$('watch').onclick=()=>{if(!run)return;stop();dailyMode=false;setFrame(0);$('speed').value='16';start()};
$('play').onclick=()=>playing?stop():start();$('next').onclick=()=>{dailyMode=false;stop();updateEdition();setFrame(frame+1,true)};$('prev').onclick=()=>{dailyMode=false;stop();updateEdition();setFrame(frame-1)};$('restart').onclick=()=>{dailyMode=false;stop();updateEdition();setFrame(0)};
let scrubPending=null;
$('scrub').oninput=e=>{if(!run)return;dailyMode=false;stop();updateEdition();const target=Number(e.target.value);e.target.style.setProperty('--progress',(target/Math.max(1,run.batches.length-1)*100)+'%');if(scrubPending!==null)cancelAnimationFrame(scrubPending);scrubPending=requestAnimationFrame(()=>{scrubPending=null;setFrame(target)})};
$('scrub').onchange=e=>{if(scrubPending!==null){cancelAnimationFrame(scrubPending);scrubPending=null;setFrame(Number(e.target.value))}};$('speed').onchange=()=>{if(playing){replayBase=measuredRun()?run.batches[frame].second:0;replayStart=performance.now();deadline=performance.now()+frameTime()}};
$('show-tokens').onclick=()=>{const showing=$('show-tokens').getAttribute('aria-pressed')==='true';$('show-tokens').setAttribute('aria-pressed',String(!showing));chat.classList.toggle('show-names',!showing);chat.scrollTop=chat.scrollHeight};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){}};
if(!document.fullscreenEnabled)$('fullscreen').hidden=true;
window.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||!run||/INPUT|SELECT|BUTTON/.test(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();playing?stop():start()}else if(e.key==='ArrowRight'){stop();setFrame(frame+1)}else if(e.key==='ArrowLeft'){stop();setFrame(frame-1)}});
$('daily-mode').onclick=enterDaily;$('report-mode').onclick=report;$('close-report').onclick=()=>$('report').close();
function setAboutLevel(academic){
 $('about-simple-mode').setAttribute('aria-pressed',String(!academic));
 $('about-academic-mode').setAttribute('aria-pressed',String(academic));
 $('about-simple').hidden=academic;
 $('about-academic').hidden=!academic;
 $('about-scroll').scrollTop=0;
}
$('about-mode').onclick=()=>{setAboutLevel(false);$('about').showModal()};
$('close-about').onclick=()=>$('about').close();
$('about-simple-mode').onclick=()=>setAboutLevel(false);
$('about-academic-mode').onclick=()=>setAboutLevel(true);
$('archive-mode').onclick=showCalendar;
$('close-archive').onclick=()=>$('archive').close();
$('month-prev').onclick=()=>{calendarMonth=moveMonth(calendarMonth,-1);drawCalendar()};
$('month-next').onclick=()=>{calendarMonth=moveMonth(calendarMonth,1);drawCalendar()};
function showEntrance(){
 let entered=false;try{entered=sessionStorage.getItem('white-room-entered-v2')==='1'}catch(e){}if(!entered)$('entrance').showModal();else if(run)$('watch').click();
}
function enterExhibition(watch=false){
 try{sessionStorage.setItem('white-room-entered-v2','1')}catch(e){}
 $('entrance').close();if(watch&&run)$('watch').click();
}
$('enter-quiet').onclick=()=>{RoomSound.disable();enterExhibition(true)};
$('enter-scheduled').onclick=()=>enterExhibition(false);
$('enter-sound').onclick=async()=>{
 const b=$('enter-sound');b.disabled=true;
 const ok=await RoomSound.enable();b.disabled=false;
 if(ok)enterExhibition(true);else $('entrance-audio-note').textContent='Your browser has not started the audio. Tap Watch with sound again, or watch quietly and enable sound inside.';
};
$('entrance').addEventListener('cancel',e=>{e.preventDefault();enterExhibition()});
function selectedDateURL(date){
 const url=new URL(location.href);
 if(date&&date!==nowDay())url.searchParams.set('date',date);else url.searchParams.delete('date');
 history.replaceState(null,'',url);
 $('research-link').href='research.html'+(date&&date!==nowDay()?'?return='+encodeURIComponent(date):'');
}
async function init(){try{
 toggleControls(false);$('archive-mode').disabled=true;$('daily-mode').disabled=true;
 const results=await Promise.all(['assets/encounters.json','assets/exhibitions.json'].map(async u=>{const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw Error('catalogue unavailable');return r.json()}));
 [data,catalogue]=results;currentDay=nowDay();todayEntry=catalogue.daily.find(e=>e.release_utc===currentDay)||null;
 $('archive-mode').disabled=false;$('daily-mode').disabled=false;
 const params=new URLSearchParams(location.search),requested=params.get('date'),entry=catalogue.daily.find(e=>e.release_utc===requested&&e.release_utc<=currentDay);
 if(params.get('archive')==='1'){
  const past=catalogue.daily.filter(e=>e.release_utc<=currentDay&&e.kind!=='multi-room').at(-1);
  if(past)await selectRun(past.id);else emptyRoom();showCalendar();
 }else if(entry&&entry.release_utc!==currentDay)await selectRun(entry.id);else await enterDaily();
 dailyClock(false);requestAnimationFrame(loop);if(params.get('archive')!=='1')showEntrance();
 setInterval(()=>{dailyClock();if(nowDay()!==currentDay)location.reload()},1000);
 if(!todayEntry)setInterval(async()=>{try{const r=await fetch('assets/exhibitions.json',{cache:'no-cache'});if(r.ok){const updated=await r.json();if(updated.daily.some(e=>e.release_utc===nowDay()))location.reload()}}catch(e){}},60000);
 }catch(e){$('loading').textContent='Verified recordings unavailable. No simulated encounter is displayed.';console.error(e);}}
init();
