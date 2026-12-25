'use strict';
// Read-only public exhibition projection of the archived FOAM11 settlement record.
(()=>{
 const el=id=>document.getElementById(id),net=el('foam-network'),detail=el('foam-detail-canvas');
 let glyphs={},record=null,index=0,selected=null,timer=null,playing=false,delivery=null,delivered=0,deliveryCursor=0,points=new Map(),fresh=new Set(),resize=null;
 const multi=document.body.dataset.edition==='multi-room',rehearsal=document.body.dataset.edition==='rehearsal',exhibition=multi||rehearsal,pace=el('foam-pace'),today=()=>new Date().toISOString().slice(0,10);
 const label=id=>'Room '+id,mode=()=>pace?.value||'fast';
 let openingDate=null,allRooms=[],timed=false,clockBase=0,clockStart=0,pulseStart=0,pulseRAF=0;
 const arrivalDelay=()=>mode()==='study'?1800:Math.max(150,Math.min(700,25000/Math.max(1,record.deliveries.length)));
 const stageDelay=()=>mode()==='study'?2300:Math.max(250,Math.min(900,8500/record.frames.length));
 const getFrame=()=>record.frames[index];
 const through=(entries,b)=>entries.filter(e=>e.barrier<=b);
 const currentDeliveries=()=>record.deliveries.filter(e=>e.barrier===getFrame().barrier);
 function setupCanvas(c){
  const {width:w,height:h}=c.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);
  const width=Math.round(w*dpr),height=Math.round(h*dpr);
  if(c.width!==width||c.height!==height){c.width=width;c.height=height}
  const ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);return{ctx,w,h};
 }
 const meshCache=new WeakMap();
 function roomPath(room){let cached=meshCache.get(room);if(!cached){cached=new Path2D();for(const p of room.mesh.paths)cached.addPath(new Path2D(p));meshCache.set(room,cached)}return cached}
 function drawNetwork(){
  if(!record)return;
  const {ctx,w,h}=setupCanvas(net),frame=getFrame(),all=frame.rooms,n=all.length;
  if(!w||!h)return;
  const cols=n<=6?Math.min(3,n):Math.min(w<460?4:5,Math.ceil(Math.sqrt(n*w/h))),rows=Math.ceil(n/cols),cellW=w/cols,cellH=h/rows,rad=Math.max(7,Math.min(61,cellW*.37,cellH*.34));
  points=new Map(all.map((r,i)=>[r.id,{x:(i%cols+.5)*cellW,y:(Math.floor(i/cols)+.44)*cellH,r:rad}]));
  function line(a,b,color,width,dash=[],arrow=false){
   if(!a||!b)return;const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<1)return;
   const vx=dx/len,vy=dy/len,padx=rad/Math.max(Math.abs(vx),Math.abs(vy))+3,ax=a.x+vx*padx,ay=a.y+vy*padx,bx=b.x-vx*padx,by=b.y-vy*padx;
   if(padx*2>=len)return;
   ctx.beginPath();ctx.setLineDash(dash);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();ctx.setLineDash([]);
   if(arrow){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx-vx*7-vy*3,by-vy*7+vx*3);ctx.lineTo(bx-vx*7+vy*3,by-vy*7-vx*3);ctx.closePath();ctx.fill();
    const progress=Math.min(1,Math.max(0,(performance.now()-pulseStart)/Math.max(120,arrivalDelay()*.85)));ctx.beginPath();ctx.arc(ax+(bx-ax)*progress,ay+(by-ay)*progress,3.6,0,Math.PI*2);ctx.fill();}
  }
  for(const r of frame.rooms)if(r.birth)line(points.get(r.birth),points.get(r.id),'#c3c3c3',1,[1,4]);
  for(const e of frame.edges)line(points.get(e.from),points.get(e.to),e.kind==='CLOSED'?'#ddd':'#a9a9a9',e.kind==='MESH_GATE'?1.7:.8,e.kind==='CLOSED'?[1,4]:e.kind==='MESH_GATE'?[4,3]:e.kind==='PREDICATE'?[2,3]:[]);
  if(delivery)line(points.get(delivery.from),points.get(delivery.to),'#111',2.5,[],true);
  for(const room of frame.rooms){
   const p=points.get(room.id),active=selected===room.id||delivery?.from===room.id||delivery?.to===room.id,f= fresh.has(room.id);
   ctx.fillStyle='#fff';ctx.strokeStyle=active||f?'#111':room.active?'#888':'#d1d1d1';ctx.lineWidth=active||f?2.3:1;ctx.fillRect(p.x-rad,p.y-rad,2*rad,2*rad);ctx.strokeRect(p.x-rad,p.y-rad,2*rad,2*rad);
   if(f){ctx.strokeStyle='#b4b4b4';ctx.lineWidth=.8;ctx.strokeRect(p.x-rad-3,p.y-rad-3,2*rad+6,2*rad+6)}
   // Recorded room mesh in miniature. Dots show counts only, NOT native positions.
   if(room.works&&rad>12){ctx.save();const sc=rad*1.28/240;ctx.translate(p.x-120*sc,p.y-120*sc);ctx.scale(sc,sc);ctx.strokeStyle='#222';ctx.lineWidth=3;ctx.fillStyle='#222';ctx.stroke(roomPath(room));for(const [x,y,r] of room.mesh.dots){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}ctx.restore();}
   const count=Math.min(room.residents,60),dotRad=Math.max(.8,Math.min(2.5,rad*.072)),perSide=Math.max(1,Math.ceil(count/4));
   ctx.fillStyle='#111';
   for(let i=0;i<count;i++){const side=Math.floor(i/perSide),t=((i%perSide)+.5)/perSide,u=(t-.5)*rad*1.55,pad=rad*.78;const dx=side===0?u:side===1?pad:side===2?u:-pad,dy=side===0?-pad:side===1?u:side===2?pad:u;ctx.beginPath();ctx.arc(p.x+dx,p.y+dy,dotRad,0,Math.PI*2);ctx.fill()}
   if(!room.works&&rad>13){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 '+Math.max(10,Math.min(16,rad*.36))+'px Arial';ctx.fillText(room.id,p.x,p.y)}
   ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle='#222';ctx.font=(active||f?'600 ':'')+Math.max(9,Math.min(13,cellW*.13))+'px Arial';ctx.fillText(room.id+' · '+room.residents+' LOTS',p.x,p.y+rad+5);
  }
 }
 function animatePulse(){if(pulseRAF)cancelAnimationFrame(pulseRAF);if(matchMedia('(prefers-reduced-motion: reduce)').matches){drawNetwork();return}const step=()=>{drawNetwork();if(delivery&&performance.now()-pulseStart<arrivalDelay())pulseRAF=requestAnimationFrame(step);else pulseRAF=0};step()}
 function drawDetail(){
  const {ctx,w,h}=setupCanvas(detail),room=getFrame().rooms.find(r=>r.id===selected);
  if(!room){el('foam-detail-meta').textContent='Tap a room to inspect its recorded sculpture.';return;}
  el('foam-detail-meta').textContent=label(room.id)+' · '+room.residents+' LOTS · '+room.works+' recorded '+(room.works===1?'work':'works')+(room.birth?' · born from '+label(room.birth):'');
  if(!room.works){ctx.fillStyle='#777';ctx.font='13px Arial';ctx.textAlign='center';ctx.fillText('No recorded work in this room',w/2,h/2);return}
  const scale=Math.min(w,h)/240;ctx.translate((w-240*scale)/2,(h-240*scale)/2);ctx.scale(scale,scale);ctx.strokeStyle='#111';ctx.lineWidth=1.2;ctx.fillStyle='#111';
  ctx.stroke(roomPath(room));
  for(const [x,y,r] of room.mesh.dots){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
 }
 function choose(id){
  selected=id;for(const b of el('foam-room-buttons').children)b.setAttribute('aria-pressed',String(b.dataset.room===id));drawNetwork();drawDetail();
 }
 function stage(i,manual=true){
  index=Math.max(0,Math.min(record.frames.length-1,i));const frame=getFrame(),prior=new Set((record.frames[index-1]?.rooms||frame.rooms).map(r=>r.id));
  fresh=new Set(frame.rooms.filter(r=>!prior.has(r.id)).map(r=>r.id));delivery=null;if(pulseRAF){cancelAnimationFrame(pulseRAF);pulseRAF=0}if(!manual&&fresh.size)RoomSound.birth?.();
  deliveryCursor=manual?currentDeliveries().length:0;delivered=through(record.deliveries,frame.barrier).length-(manual?0:currentDeliveries().length);
  el('foam-rooms').textContent=frame.rooms.length;el('foam-controllers').textContent=frame.controllers;el('foam-delivered').textContent=delivered;el('foam-seek').value=index;
  el('foam-prev').disabled=index===0;el('foam-next').disabled=index===record.frames.length-1;
  const births=record.births.filter(b=>b.barrier===frame.barrier).length,changes=record.changes.filter(c=>c.barrier===frame.barrier).length;
  if(el('foam-growth'))el('foam-growth').textContent=index===0?'Each dot is one LOTS. Lines are recorded connections.':fresh.size?fresh.size+' new '+(fresh.size===1?'room':'rooms')+' created · '+frame.rooms.length+' now present':'Barrier '+frame.barrier+' · '+frame.rooms.length+' rooms · '+frame.edges.length+' recorded routes';
  el('foam-event').textContent=index===0?'Opening · '+frame.rooms.length+' connected rooms': 'Barrier '+frame.barrier+' · '+(fresh.size?fresh.size+' new '+(fresh.size===1?'room':'rooms')+' · ':'')+(births?births+' artwork '+(births===1?'controller':'controllers')+' instantiated · ':'')+changes+' accepted architecture '+(changes===1?'change':'changes');
  el('foam-glyphs').replaceChildren();
  if(!frame.rooms.some(r=>r.id===selected))selected=frame.rooms.find(r=>r.works>0)?.id||null;
  const frag=document.createDocumentFragment();for(const r of frame.rooms){const b=document.createElement('button');b.type='button';b.dataset.room=r.id;b.textContent=r.id;b.title=label(r.id)+' · '+r.works+' works';b.setAttribute('aria-pressed',String(r.id===selected));b.onclick=()=>choose(r.id);frag.append(b)}
  el('foam-room-buttons').replaceChildren(frag);drawNetwork();drawDetail();
 }
 function highlight(d,ordinal,count=true,audible=true){
  delivery=d;pulseStart=performance.now();if(count)delivered++;el('foam-delivered').textContent=delivered;
  el('foam-event').textContent='Delivered · '+label(d.from)+' → '+label(d.to)+' · '+d.actor;
  el('foam-glyphs').replaceChildren(...d.glyphs.map(token=>{const img=document.createElement("img");img.className="research-glyph";img.alt=token;img.title=token;img.src=glyphs[token]?.asset||"";return img}));el('foam-glyphs').scrollLeft=0;if(audible){animatePulse();RoomSound.cue()}else drawNetwork();
 }
 function stopFoam(){playing=false;clearTimeout(timer);timer=null;el('foam-play').textContent='Play'}
 function stepCurrent(){
  if(!playing)return;
  const events=currentDeliveries();
  if(deliveryCursor<events.length){highlight(events[deliveryCursor],deliveryCursor);deliveryCursor++;timer=setTimeout(stepCurrent,arrivalDelay())}
  else timer=setTimeout(nextStage,stageDelay());
 }
 function nextStage(){
  if(!playing)return;
  if(index>=record.frames.length-1){stopFoam();return}
  stage(index+1,false);timer=setTimeout(stepCurrent,stageDelay());
 }
 function clockStep(){
  if(!playing)return;
  const dayMode=mode()==='day',now=new Date(),daySeconds=(now.getUTCHours()*3600+now.getUTCMinutes()*60+now.getUTCSeconds()),duration=timed?record.frames.at(-1).second:record.frames.length-1;
  const elapsed=dayMode?duration*Math.min(1,daySeconds/72000):clockBase+(performance.now()-clockStart)/1000;
  let i=0;while(i+1<record.frames.length&&(timed?record.frames[i+1].second:i+1)<=elapsed)i++;
  if(i!==index||dayMode&&deliveryCursor===0){const oldIds=new Set(getFrame().rooms.map(r=>r.id));stage(i,true);if(getFrame().rooms.some(r=>!oldIds.has(r.id)))RoomSound.birth?.();const events=currentDeliveries();if(events.length)highlight(events.at(-1),events.length-1,false)}
  if(!dayMode&&elapsed>=duration){stopFoam();return}
  timer=setTimeout(clockStep,dayMode?1000:80);
 }
 function startFoam(){
  if(!record)return;
  if(playing){stopFoam();return}
  if(mode()!=='day'&&index===record.frames.length-1&&deliveryCursor>=currentDeliveries().length)stage(0,false);
  playing=true;el('foam-play').textContent='Pause';
  if(mode()==='fast'||mode()==='study'){timer=setTimeout(deliveryCursor<currentDeliveries().length?stepCurrent:nextStage,index===0?2200:50);return}
  if(mode()==='native'&&!timed){stopFoam();return}
  clockBase=timed?getFrame().second:0;clockStart=performance.now();timer=setTimeout(clockStep,0);
 }
 if(pace)pace.onchange=()=>{if(!record)return;stopFoam();if(mode()==='day')startFoam();};
 el('foam-play').onclick=startFoam;
 let seekRAF=null;
 el('foam-seek').oninput=e=>{if(!record)return;stopFoam();if(pace&&mode()==='day')pace.value='fast';const target=Number(e.target.value);if(seekRAF!==null)cancelAnimationFrame(seekRAF);seekRAF=requestAnimationFrame(()=>{seekRAF=null;stage(target);const events=currentDeliveries();if(events.length)highlight(events.at(-1),events.length-1,false,false)})};
 el('foam-prev').onclick=()=>{if(record){stopFoam();stage(index-1)}};
 el('foam-next').onclick=()=>{if(record){stopFoam();stage(index+1)}};
 window.addEventListener('pagehide',()=>{stopFoam();resize?.disconnect();resize=null});
 net.addEventListener('click',e=>{if(!record)return;const r=net.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;for(const room of getFrame().rooms){const p=points.get(room.id);if(p&&Math.abs(x-p.x)<p.r+6&&Math.abs(y-p.y)<p.r+6){choose(room.id);break}}});
 const controls=enabled=>{for(const id of ['foam-play','foam-seek','foam-prev','foam-next','foam-pace','foam-report'])if(el(id))el(id).disabled=!enabled};
 function validate(r){return r&&Array.isArray(r.frames)&&r.frames.length>0&&Array.isArray(r.births)&&Array.isArray(r.changes)&&Array.isArray(r.deliveries)&&r.frames.every((f,i)=>Number.isFinite(f.barrier)&&(i===0||f.barrier>r.frames[i-1].barrier)&&Array.isArray(f.rooms)&&f.rooms.length>0&&Array.isArray(f.edges)&&f.rooms.every(room=>typeof room.id==='string'&&room.mesh&&Array.isArray(room.mesh.paths)&&Array.isArray(room.mesh.dots)))&&r.deliveries.every(d=>Array.isArray(d.glyphs)&&typeof d.from==='string'&&typeof d.to==='string'&&Number.isFinite(d.barrier))}
 async function dailyRecord(){
  openingDate=new URLSearchParams(location.search).get('date')||today();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(openingDate)||openingDate>today())throw Error('Not yet released');
  const response=await fetch('assets/exhibitions.json',{cache:'no-cache'});if(!response.ok)throw Error('Catalogue unavailable');
  const catalogue=await response.json(),e=catalogue.daily.find(x=>x.release_utc===openingDate&&x.kind==='multi-room');
  if(!e)throw Error('No verified multi-room recording is available for '+openingDate);
  if(!/^assets\/recordings\/[a-z0-9-]+\.json$/.test(e.file)||!e.sha256||!e.ledger_head)throw Error('Incomplete catalogue receipt');
  const file=await fetch(e.file,{cache:'no-cache'});if(!file.ok)throw Error('Recording unavailable');
  const bytes=await file.arrayBuffer(),digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
  if(digest!==e.sha256)throw Error('Recording checksum mismatch');
  const r=JSON.parse(new TextDecoder().decode(bytes));if(r.id!==e.id||r.release_utc!==e.release_utc||r.ledger_head!==e.ledger_head||r.complete!==true||!(r.verification||r.report?.verification))throw Error('Recording identity mismatch');
  return r;
 }
 function installReport(){
  const first=record.frames[0],last=record.frames.at(-1),opening=first.rooms.length,ending=last.rooms.length;
  const content=el('multi-report-content');
  const text=(tag,value)=>{const node=document.createElement(tag);node.textContent=value;content.append(node)};
  text('p','The encounter began with '+opening+' rooms and '+record.nativeBodies+' LOTS. Each body could encounter others, communicate through glyphs and reshape the architecture under the native rules.');
  const firstGrowth=record.frames.find((f,i)=>i>0&&f.rooms.length>record.frames[i-1].rooms.length);
  if(firstGrowth)text('p','At recorded barrier '+firstGrowth.barrier+', the number of rooms reached '+firstGrowth.rooms.length+'. This is the first recorded expansion: the space available for encounters had itself changed.');
  text('p','By the final recorded barrier, '+ending+' rooms were present. The record contains '+record.changes.length+' accepted architecture changes, '+record.deliveries.length+' delivered copies of messages and '+last.controllers+' artwork controllers. '+(ending>opening?'The space expanded during the encounter.':ending<opening?'The space contracted during the encounter.':'The opening and closing room counts were the same.'));
  const narrative=typeof record.report==='string'?record.report:record.report?.narrative||record.report?.overview||record.report?.story;
  if(typeof narrative==='string'&&narrative.trim()){text('h3','Recorded session report');text('p',narrative)}
  text('p','The recorded experiment, not an animation invented for the gallery, determines these events. Artwork controllers are recorded computational structures, not additional native LOTS.');
  el('foam-report').onclick=()=>el('multi-report').showModal();el('multi-report-close').onclick=()=>el('multi-report').close();
 }
 async function init(){
  controls(false);
  const returnDate=new URLSearchParams(location.search).get('return');
  if(!multi&&/^\d{4}-\d{2}-\d{2}$/.test(returnDate||''))el('foam-close').href='index.html?date='+encodeURIComponent(returnDate);
  el('foam-event').textContent=multi?'Checking dated recording…':'Opening recorded FOAM experiment…';
  try{
   const [r,canon]=await Promise.all([multi?dailyRecord():fetch('assets/foam11-exhibition.json').then(r=>{if(!r.ok)throw Error('Missing research projection');return r.json()}),fetch('assets/encounters.json')]);
   if(!canon.ok||!validate(r))throw Error('Invalid recording projection');
   record=r;glyphs=(await canon.json()).glyphs;
   allRooms=[...new Map(record.frames.flatMap(f=>f.rooms.map(r=>[r.id,r]))).values()];
   timed=record.frames.every((f,i)=>Number.isFinite(f.second)&&f.second>=0&&(i===0||f.second>=record.frames[i-1].second))&&record.frames.at(-1).second>record.frames[0].second;
   el('foam-seek').max=record.frames.length-1;
   if(el('foam-native'))el('foam-native').textContent=record.nativeBodies;
   if(multi){
    el('foam-title').textContent=record.title||'The White Rooms';
    el('edition-multi-date').textContent=openingDate+' · Verified daily recording';
    el('edition-multi-intro').textContent=record.frames[0].rooms.length+' rooms. '+record.nativeBodies+' computational bodies. The rooms can change, grow and pass glyph messages between them. Watch what actually happened.';
    el('multi-entrance-intro').textContent=el('edition-multi-intro').textContent+' No artistic response is prescribed.';
    pace.querySelector('option[value=native]').disabled=!timed;
    el('foam-timing-note').textContent=(timed?'Recorded-time mode uses measured barrier times. ':'Recorded-time mode is unavailable: barrier times were not captured. ')+'Quick replay uses exhibition pacing; UTC-day mode distributes the timeline across the first 20 hours UTC. Positions are schematic. Tap any room to inspect its recorded sculpture.';
    pace.querySelector('option[value=day]').disabled=openingDate!==today();
    installReport();
   }else if(rehearsal){
    el('edition-multi-date').textContent='23 December 2026 · FOAM 11 · rehearsal';
    el('edition-multi-intro').textContent='Six connected white rooms. Ten LOTS in each. The exhibition unfolds using the actual recorded experiment, as a rehearsal for Christmas.';
    installReport();
   }
   controls(true);stage(0,false);resize=new ResizeObserver(()=>{drawNetwork();drawDetail()});resize.observe(net);resize.observe(detail);
   if(exhibition){
    const d=el('multi-entrance');d.showModal();
    el('multi-quiet').onclick=()=>{RoomSound.disable();d.close();startFoam()};
    el('multi-sound').onclick=async()=>{const b=el('multi-sound');b.disabled=true;const ok=await RoomSound.enable();b.disabled=false;if(ok){d.close();startFoam()}else el('multi-audio-status').textContent='Audio could not start. Tap again, or watch quietly.'};
   }
  }catch(e){record=null;controls(false);el('foam-event').textContent=multi?'No verified daily multi-room recording available. No other date is substituted.':'The recorded FOAM projection could not be opened.';if(multi){el('edition-multi-date').textContent=openingDate||'Daily exhibition';el('edition-multi-intro').textContent=e.message;}console.error(e)}
 }
 init();
})();
