import {openingRooms} from './opening.js?v=19'
import {size,reduce} from './etching.js'
import {ribbon,centre,mesh} from './space.js?v=19'

const {cos,sin,min,max,PI}=Math,T=2*PI
const clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const num=i=>String(i).padStart(2,'0')
const $=id=>document.getElementById(id)
const polar=(x,y,d,a)=>({x:x+d*cos(a),y:y+d*sin(a)})
function arc(g,x,y,r,ink='#bbb',w=.7){
 g.lineWidth=w;g.strokeStyle=ink;g.beginPath();g.arc(x,y,r,0,T);g.stroke()
}
function stroke(g,a,b,colour='#888',width=.8){
 g.strokeStyle=colour;g.lineWidth=width;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()
}
export function scenes(r){
 const multi=r.multi,opening=multi?r.frames[0].rooms.length:1
 const pop=multi?r.data.nativeBodies:r.people.length,chapter=r.data.chapter
 const historical=r.item.research&&!r.item.dress&&opening===6
 const art=r.works[0]
 const first=multi?(r.internal?.find(e=>e.local.glyphs.length<=6)||r.internal?.[0])?.local:r.messages.find(m=>m.signal!=='OUTSIDE_K')
 const where=multi?'Room '+art?.id:'Sculpture '+num(art?.num)
 const list=[
  ['Meet one LOTS.', 'A LOTS is a digital artist. It can make a shape, send a sign or do nothing at all. Press Next when you’re ready.', 'One artist',4.6,'arrival'],
  ['One room.',multi?'Look inside one of the twelve White Rooms. Twelve LOTS start here. All must attend five rounds. Nobody has to act. There’s no speaking order.':'One artist for each of twelve positions in SFVFS. Everyone has to turn up. Nobody has to answer.',multi?'The twelve positions of SFVFS':'Twelve positions',5.4,'arrival'],
  ['Inside.', 'The LOTS share 47 signs called glyphs. A message can go to one artist or to everyone in the room. A reply is always optional.',first?(first.from?'Room '+first.from+' · ':'')+'Recorded glyphs · Illustrated positions':'The LOTS alphabet · Example only',5.8,'bytes'],
  ['Who makes the art?', 'The LOTS decide. They can place a sculpture in the middle, reshape it, carry it away or leave the room empty.', art?where+' · Recorded work':'No work recorded',6.25,'mark']
 ]
 if(multi){
  list.push(
   ['Art can act.', 'A sculpture can gain a controller of its own. The controller can send signs or change the sculpture. It has fewer choices than a LOTS.', 'How an artwork can take part',6,'arrival'],
   ['One world.', 'Step back. The twelve rooms form a ring like the artists inside. Each number now marks a room. Each dot is one LOTS. Tap a room to explore.', '12 rooms × 12 LOTS · Two neighbours per room',6,'room'],
   ['Outside Inside.', 'A sign leaves one room. Each door can block it or let a copy through. One step later, everyone in the next room can receive that copy.', 'Outside one room · Inside another',6,'transit'],
   ['Outside Outside?', 'Could a sign travel beyond the whole world? The dotted line marks its edge. Every door leads to another room inside it, even as new rooms appear.', 'An open question · No door leads outside',7,'beyond'],
   ['A new room.', 'A LOTS can open a room next door or inside its own. It moves in first. Others can follow. A sculpture can help decide which signs get through.', 'One possible doorway · Rooms A and B',6,'room'],
   historical?['The rehearsal.', 'The Christmas plan begins with 144 LOTS in twelve rooms. Now watch an earlier recording. It began with 60 LOTS in six rooms. Watch the rooms multiply.', 'Christmas plan shown · Recorded replay next',6,'room']:
   chapter>1?['The next chapter.', 'This ring is where it all began. Today the 144 artists carry on in the rooms they left yesterday. Press Next for each of their five rounds.', 'Chapter '+chapter+' of 8 · Original ring',6,'room']:
   ['Your way in.', 'Enter all twelve rooms. Press Next for each round. Tap one room to follow it, or tap a message to see where it went.', '144 LOTS · Five rounds · One world',6,'room']
  )
 }else list.push(['The recording.', 'Now watch '+pop+' LOTS in one room. A sign sent beyond its edge might reach no one. Look for the waves as it leaves.', 'One room · '+pop+' LOTS',4.6,'room'])
 return {list,art,first,opening}
}

// The introduction illustrates possibilities. It never appends to the replay.
export function introduction(r,canon,icon,finish,exit,short=false,startAt=0,sound){
 const {list,art,first,opening}=scenes(r)
 const guided=!!(r.item.dress||r.data.chapter||r.item.independent)
 if(guided){
   list[0][1]='This is one LOTS. It is a digital artist, a small program that can send a sign, make something or stay quiet.'
   list[1][1]='Twelve LOTS start in each White Room. They share the same space. There is no speaking order.'
   list[1][2]='One dot for each artist'
   list[4][1]='Some sculptures get a small program of their own. It can change the artwork or send a sign. We call it a controller.'
   list[6][1]='A sign can leave its room. A door can stop it or let a copy through. In the next round, the copy can reach everyone next door.'
   list[7][1]='Could a sign go beyond all the rooms? The dotted line marks the edge of this world. There is no door to the other side.'
   list[8][1]='A LOTS can open a room next door or inside its own. It moves in first. A sculpture can even help decide which signs pass through a door.'
   list[9]=['Everyone must turn up.', 'Nobody has to do anything.',r.data.chapter>1?'The same 144 LOTS continue from yesterday. Five rounds. One moment from each.':'144 digital artists. Five rounds. One recorded moment from each.',6,null]
 }
 const canvas=$('lesson'),chapter=$('chapters')
 const shapes=r.multi&&art?art.editions.map(v=>mesh(v.obj)):[]
 const signs=(first?.glyphs||Object.keys(canon).slice(0,6)).map(token=>{
   const img=new Image();img.onload=()=>{if(!playing&&!dead)draw()};img.src=canon[token].asset;return img
 })
 let i=0,t=0,playing=true,held=false,dead=false,frame,last=0,painted=0,drag
 const progress=list.map(([title],j)=>{
   const b=document.createElement('button')
   b.setAttribute('aria-label',title);b.onclick=()=>select(j);b.append(document.createElement('i'));return b
 })
 chapter.replaceChildren(...progress)
 // Positions in the opening configuration are independent of rehearsal frames.
 let roomIndex=-1,artistIndex=-1
 const pick=document.createElement('div')
 pick.className='openPlaces';pick.hidden=true
 canvas.parentElement.append(pick)
 const places=openingRooms.map((room,j)=>{
   const button=document.createElement('button')
   button.type='button'
   button.onclick=()=>choose(j)
   pick.append(button);return button
 })
 function describe(){
   const selected=openingRooms[roomIndex],detail=$('lessonSource')
   $('lessonLabel').textContent='Original arrangement   /   06 of 10'
   detail.replaceChildren()
   const option=(label,fn)=>{
     const b=document.createElement('button')
     b.type='button';b.textContent=label;b.onclick=fn;return b
   }
   $('lessonTitle').textContent=selected?'Room '+selected.id+'.':list[5][0]
   if(!selected){
     $('lessonText').textContent=list[5][1]
     detail.textContent=list[5][2]
   }else{
     $('lessonText').textContent=artistIndex<0?'Now each number is one LOTS. All twelve see the same room at the start of a round. Tap an artist or visit a neighbouring room.':selected.artists[artistIndex].replace('LOTS-','LOTS ')+' can send a sign to one artist or to everyone here. An outward sign can reach rooms '+selected.next.join(' and ')+'. Silence is allowed.'
     detail.append(option('All rooms',()=>openPlace(-1)))
     for(const neighbour of selected.next)detail.append(option('Room '+neighbour,()=>openPlace(openingRooms.findIndex(row=>row.id===neighbour))))
   }
   canvas.setAttribute('aria-label',selected?'Twelve LOTS in room '+selected.id:'The twelve connected White Rooms before registration')
   for(const [j,b] of places.entries()){
     b.setAttribute('aria-label',selected?selected.artists[j].replace('LOTS-','LOTS '):'Enter room '+openingRooms[j].id)
     if(selected)b.setAttribute('aria-pressed',String(j===artistIndex))
     else b.removeAttribute('aria-pressed')
   }
 }
 function openPlace(j){
   roomIndex=j;artistIndex=-1;describe();sound.start('room');draw()
 }
 function choose(j){
   if(roomIndex===-1)openPlace(j)
   else{artistIndex=j;describe();sound.start('arrival');draw()}
 }
 function placeTargets(points,u){
   const d=max(40,min(86,.164*u))
   for(const [k,p] of points.entries()){
     const node=places[k]
     const bounds=[p.x,p.y,d].join('/')
     if(node.dataset.bounds===bounds)continue
     node.dataset.bounds=bounds
     Object.assign(node.style,{left:p.x+'px',top:p.y+'px',width:d+'px',height:d+'px'})
   }
 }
 function centreLabel(g,x,y,u,title,subtitle){
   g.textAlign='center';g.textBaseline='middle';g.fillStyle='#111'
   g.font='500 '+min(40,u*.077)+'px Helvetica, Arial, sans-serif';g.fillText(title,x,y-u*.03)
   g.fillStyle='#555';g.font='400 '+min(16,max(11,u*.034))+'px Helvetica, Arial, sans-serif';g.fillText(subtitle,x,y+u*.056)
 }
 function scene(g,w,h,s,clock){
   const x=w/2,y=h/2,u=min(w,h),R=u*.373,rad=u*.061,a0=-PI/2
   const ring=(k,n=12)=>polar(x,y,R,k*T/n+a0)
   const body=(j,p,r,dark=false)=>ribbon(g,{...p,id:num(j+1),r},j+1,clock,5,dark,false)
   const shape=(p,q,j=0)=>{
     if(!art||q<.01)return
     if(r.multi)shapes[j](g,p.x,p.y,q)
     else centre(g,{example:art.editions[j].obj},p.x,p.y,q,clock)
   }
   if(i===0){
     const amount=ease(s*3),radius=u*(.16+.136*amount)
     for(let j=0;j<3;j++)arc(g,x,y,radius*(1.29+j*.08+sin(clock+j)*.03),'rgba(0,0,0,'+(.21-j*.05)+')')
     // Extra fine contours give the first individual the scale of a portrait.
     body(0,{x,y},radius,true);return
   }
   if(!r.multi&&i===list.length-1){
     const n=r.people.length
     arc(g,x,y,R)
     for(let j=0;j<n;j++)body(j,ring(j,n),rad,j===0)
     return
   }
   if(r.multi&&i>=5){
     const room=(j,pt,r,count=12,dark=false,label=num(j))=>ribbon(g,{...pt,id:label,r,room:{residents:count}},j+1,clock,9,dark,false)
     const packet=(px,py,d,slot)=>{
       const img=signs[slot%signs.length]
       g.fillStyle='#fff';g.beginPath();g.arc(px,py,d*.61,0,T);g.fill()
       if(img?.naturalWidth)g.drawImage(img,px-d/2,py-d/2,d,d)
     }
     if(i===5&&roomIndex>=0){
       const selected=openingRooms[roomIndex]
       const residents=selected.artists.map((id,j)=>ring(j))
       placeTargets(residents,u)
       g.setLineDash([1,4]);arc(g,x,y,R,'#777');g.setLineDash([])
       residents.forEach((pt,j)=>body(j,pt,u*.067,artistIndex===j))
       centreLabel(g,x,y,u,artistIndex<0?'Room '+selected.id:selected.artists[artistIndex].replace('LOTS-','LOTS '),artistIndex<0?'Choose a LOTS':'Opening position')
       return
     }
     if(i===6){
       const a={x:x-u*.286,y},b={x:x+u*.286,y}
       for(let k=-3;k<=3;k++){
         g.beginPath();g.moveTo(a.x,y);g.quadraticCurveTo(x,y+u*k*.03,b.x,y)
         g.strokeStyle='rgba(0,0,0,.30)';g.lineWidth=.82;g.stroke()
       }
       const opening=ease(s*5-.55),d=u*(.009+.092*opening)
       for(const sign of [-1,1])stroke(g,{x,y:y+sign*d},{x,y:y+sign*u*.315},'#111',1.3)
       room(1,a,u*.144,12,true);room(2,b,u*.144)
       if(s>.7)for(let j=0;j<3;j++){
        const v=clamp((s-.7)*5-j*.17)
        if(v>0)arc(g,b.x,y,u*(.16+.103*v),'rgba(0,0,0,'+(1-v)+')')
       }
       packet(x+u*.158*(2*ease((s-.1)/.65)-1),y,.106*u,0)
       return
     }
     if(i===8){
       const z=ease(s*2.6-.5),a={x:x-u*.23*z,y},b={x:x+u*.268*z,y}
       stroke(g,a,b,'#111',1.7)
       // Letters distinguish an illustrative branch from any numbered recording.
       room(1,a,u*(.255-.095*z),z>.55?11:12,true,'A')
       if(z>.18)room(2,b,u*.135*z,z>.55?1:0,false,'B')
       if(z>.65&&art){
         g.fillStyle='white';g.fillRect(x-u*.069,y-u*.085,u*.138,u*.17)
         shape({x,y},.122*u,art.editions.length-1)
       }
       return
     }
     const boundary=i===7,d=u*(boundary?.272:.368)
     const nodes=Array.from({length:12},(_,j)=>polar(x,y,d,j*T/12+a0))
     if(boundary){
       g.setLineDash([1,5]);arc(g,x,y,u*.439,'#111',1.2);g.setLineDash([])
       for(let j=0;j<4;j++){
         const k=(s+j/4)%1
         arc(g,nodes[0].x,nodes[0].y,u*(.06+.105*k),'rgba(0,0,0,'+(1-k)+')')
       }
     }
     if(i===5)placeTargets(nodes,u)
     for(const [j,a] of nodes.entries()){
       const neighbour=openingRooms.findIndex(row=>row.id===openingRooms[j].next[1])
       stroke(g,a,nodes[neighbour],'#777',1)
     }
     for(const [j,pt] of nodes.entries()){
       const z=i===5?1:ease((s*7+.5)-j*.18)
       if(z>.08)room(j+1,pt,u*(boundary?.048:.067)*z,openingRooms[j].artists.length,j===0)
     }
     if(i===5)centreLabel(g,x,y,u,'One world','12 rooms · 144 LOTS')
     else if(boundary)centreLabel(g,x,y,u,'Beyond?','One world')
     else centreLabel(g,x,y,u,'12 × 12','144 LOTS · Five rounds')
     return
   }
   const nodes=Array.from({length:12},(_,j)=>ring(j))
   const p=nodes[9],q=nodes[3]
   g.setLineDash([1,4]);arc(g,x,y,R,'#777');g.setLineDash([])
   if(i===1&&s>.28)centreLabel(g,x,y,u,'One room','12 LOTS')
   if(i===2){
     // A single authentic sequence passes between illustrative positions.
     for(let j=-6;j<=6;j++){
       const bend=(j+3*sin(clock))*u*.011
       g.beginPath();g.moveTo(p.x,p.y);g.quadraticCurveTo(x,y+bend*2,q.x,q.y)
       g.lineWidth=.7;g.strokeStyle='rgba(0,0,0,.33)';g.stroke()
     }
     const n=signs.length,sz=u*.131
     const f=s*(n-.1)
     for(let j=0;j<n;j++){
       const z=reduce.matches?.5+(j-(min(n,5)-1)/2)*.17:(f-j+1.05)/3
       if(z<0||z>1||!signs[j].naturalWidth||(reduce.matches&&j>=5))continue
       const px=p.x+z*2*R,py=y+.033*u*4*z*(1-z)*sin(clock)
       g.save();g.globalAlpha=clamp(min(z,1-z)*6)
       g.fillStyle='white';g.beginPath();g.arc(px,py,sz*.59,0,T);g.fill()
       g.drawImage(signs[j],px-sz/2,py-sz/2,sz,sz);g.restore()
     }
   }
   if(i===3||i===4){
     const z=i===3?ease(s*3):1,c={x:p.x+(x-p.x)*z,y}
     if(i===3){
       g.setLineDash([2,4]);stroke(g,p,{x:x-u*.226,y});g.setLineDash([])
       shape(c,.42*u*z)
     }else{
       const j=art?art.editions.length-1:0
       for(let k=0;k<4;k++){
         const a=(s*1.5+k/4)%1
         arc(g,x,y,u*(.195+.12*a),'rgba(0,0,0,'+(.54*(1-a))+')')
       }
       if(art)shape(c,.346*u,j)
       else arc(g,x,y,u*.13,'black')
       for(const node of [nodes[1],nodes[5],nodes[9]]){
        const a=Math.atan2(node.y-y,node.x-x)
        stroke(g,polar(x,y,.195*u,a),node,'#222')
        const dot=polar(x,y,(.196+.12*((s*2)%1))*u,a)
        g.fillStyle='#111';g.beginPath();g.arc(dot.x,dot.y,3.4,0,T);g.fill()
       }
     }
   }
   for(let j=0;j<12;j++){
     const z=i===1?ease(s*4.4-j*.19):1
     const pos=nodes[j]
     if(i===1&&j===0){
        body(0,{x,y:y-R*z},rad+(u*.296-rad)*(1-z),true)
     }else if(z>.1){
        if(z<1)arc(g,pos.x,pos.y,rad*(z+.47),'rgba(0,0,0,'+(1-z)+')')
        body(j,pos,rad*z,(i===2||i===3)&&j===9)
     }
   }
 }
 function draw(){
   if(dead)return
   const {w,h,g}=size(canvas),duration=list[i][3]
   const loop=i===2||r.multi&&(i===4||i===6||i===7)
   const s=loop?(t%duration)/duration:clamp(t/duration)
   if(w&&h)scene(g,w,h,reduce.matches?(loop?.56:1):s,reduce.matches?0:t)
   progress[i].firstChild.style.transform='scaleX(1)'
 }
 function play(){
   const next=playing?'pause':'play'
   $('holdTour').innerHTML=icon(next)
   $('holdTour').setAttribute('aria-label',playing?'Pause drawing':'Animate drawing')
   cancelAnimationFrame(frame);last=performance.now()
   if(playing&&!held&&!dead&&!(guided&&i===9))frame=requestAnimationFrame(tick)
 }
 function tick(time){
   if(dead||held||!playing)return
   if(!document.hidden)t+=min(.18,clamp((time-last)/1000))
   last=time
   // Drawings may breathe, but the story waits for an explicit Next.
   if(time-painted>=32){draw();painted=time}
   frame=requestAnimationFrame(tick)
 }
 function select(j,initial=false){
   if(j<0||dead)return
   if(j===list.length){finish();return}
   const rule=guided&&j===9
   $('tour').classList.toggle('ruleScene',rule)
   $('skipTour').hidden=rule
   $('holdTour').hidden=rule
   i=j;t=playing?0:list[i][3]*.78
   const [title,copy,source,,effect]=list[i]
   $('lessonLabel').textContent=rule?'The only obligation':(guided?'Meet the LOTS':'Illustration')+'   /   '+num(i+1)+' of '+num(list.length)
   $('lessonTitle').textContent=title;$('lessonText').textContent=copy;$('lessonSource').textContent=source
   canvas.setAttribute('aria-label',title+' '+source)
   roomIndex=artistIndex=-1
   pick.hidden=!(r.multi&&i===5)
   if(!pick.hidden)describe()
   $('prevTour').disabled=i===0
   $('nextTour').textContent=i===list.length-1?(rule?'Start round 1':r.multi&&!short?'Enter rooms':short?'Play 1 min':'Watch now'):'Next'
   progress.forEach((b,k)=>{b.setAttribute('aria-current',String(k===i));b.firstChild.style.transform='scaleX('+(k<i?1:0)+')'})
   if(!initial&&effect)sound.start(effect)
   play();draw()
 }
 $('holdTour').onclick=()=>{playing=!playing;play()}
 $('nextTour').onclick=()=>select(i+1)
 $('prevTour').onclick=()=>select(i-1)
 $('skipTour').onclick=finish;$('exitTour').onclick=exit
 canvas.onpointerdown=e=>{drag=e.clientX}
 canvas.onpointerup=e=>{if(drag!=null&&Math.abs(e.clientX-drag)>55)select(i+Math.sign(drag-e.clientX));drag=null}
 canvas.onpointercancel=()=>drag=null
 const observer=new ResizeObserver(draw);observer.observe(canvas)
 select(startAt,true)
 return {
  hold(v){held=v;play()},
  destroy(){$('tour').classList.remove('ruleScene');$('skipTour').hidden=$('holdTour').hidden=false;dead=true;pick.remove();cancelAnimationFrame(frame);observer.disconnect();canvas.onpointerup=canvas.onpointerdown=canvas.onpointercancel=null}
 }
}
