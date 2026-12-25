// The exhibition records vector projections, without a depth coordinate.
// All transforms here operate on the viewing plane, never on the experiment.
const pad=n=>String(n).padStart(2,'0')
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
const plural=n=>n===1?'1 sculpture':n+' sculptures'
const group=(tag,style,word)=>{
 const x=document.createElement(tag)
 if(style)x.className='wg-'+style
 if(word!=null)x.textContent=word
 return x
}
const control=(word,fn,style='button',alt)=>{
 const b=group('button',style,word)
 b.type='button';b.onclick=fn
 if(alt){b.setAttribute('aria-label',alt);b.title=alt}
 return b
}
const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag)
const attr=(x,attrs)=>{for(const [key,val] of Object.entries(attrs))x.setAttribute(key,val);return x}
const remembered=new WeakMap()
export function projectionBounds(piece){
 if(remembered.has(piece))return remembered.get(piece)
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
 const point=(x,y,r=0)=>{
    left=Math.min(left,x-r);right=Math.max(right,x+r)
    top=Math.min(top,y-r);bottom=Math.max(bottom,y+r)
 }
 for(const path of piece.paths){
   const n=(path.match(/[-+]?(?:\d*\.?\d+)(?:[eE][-+]?\d+)?/g)||[]).map(Number)
   for(let j=0;j+1<n.length;j+=2)point(n[j],n[j+1])
 }
 for(const dot of piece.dots)point(...dot)
 if(!isFinite(left+top+right+bottom))return null
 const margin=Math.max(right-left,bottom-top,.1)*.038
 const box=[left-margin,top-margin,right-left+2*margin,bottom-top+2*margin]
 remembered.set(piece,box)
 return box
}
function vector(piece,name){
 const box=projectionBounds(piece)
 if(!box)return group('span','missing','There is no visible outline in this view.')
 const art=attr(svg('svg'),{viewBox:box.join(' '),preserveAspectRatio:'xMidYMid meet',focusable:false})
 if(name)attr(art,{role:'img','aria-label':name})
 else attr(art,{'aria-hidden':true})
 art.append(attr(svg('path'),{d:piece.paths.join(' '),fill:'none',stroke:'#0c0c0c','vector-effect':'non-scaling-stroke','stroke-linecap':'round','stroke-linejoin':'round'}))
 for(const [cx,cy,r] of piece.dots)art.append(attr(svg('circle'),{cx,cy,r,fill:'#0c0c0c'}))
 return art
}
// Local numbers refer only to one room in one completed round.
export const worksIn=(t,room=null)=>t.frame.rooms.filter(r=>!room||r.id===room)
 .flatMap(r=>r.pieces.map((piece,i)=>({piece,id:r.id,local:i+1})))

// At an unfiltered entrance, start with a legible, detailed projection.
// Prefer the room of a recorded artwork send. This is a curatorial choice,
// never an attribution. Keep the order and all local numbers intact.
export function openingWork(stage,works=worksIn(stage)){
 const voice=[...stage.sends].reverse().find(m=>m.actor.startsWith('Artwork '))?.from
 let index=0,best=-1
 works.forEach(({piece,id},i)=>{
   const box=projectionBounds(piece)
   if(!box)return
   const [, ,w,h]=box
   const score=Math.min(w/h,h/w)*Math.sqrt(piece.paths.length+piece.dots.length)+(voice&&id===voice?100:0)
   if(score>best){best=score;index=i}
 })
 return index
}
export function roomNotes(t,id){
 const notes=[]
 const original=t.frame.rooms.find(r=>r.id===id)
 if(!original)return ['This room had yet to open.']
 for(const m of t.sends.filter(m=>m.from===id&&/^Artwork /.test(m.actor))){
   const subject=m.glyphs.length===1?m.glyphs[0]:'a sequence of '+m.glyphs.length+' signs'
   notes.push('An artwork controller sent '+subject+' from this room.')
 }
 const doors=t.frame.edges.filter(e=>e.from===id&&e.kind==='MESH_GATE').map(e=>e.to)
 if(doors.length)notes.push('A sculpture helped decide which signs could pass to '+(doors.length===1?'Room ':'Rooms ')+doors.join(', ')+'.')
 const exits=t.sends.filter(m=>m.from===id&&m.signal==='OUTSIDE_K')
 const crossings=exits.flatMap(m=>m.doors||[]).filter(d=>d.kind==='MESH_GATE')
 const stopped=crossings.filter(d=>d.status==='blocked').length
 if(stopped)notes.push(stopped===1?'A sculpture rule blocked one crossing.':'Sculpture rules blocked '+stopped+' crossings.')
 return notes
}

export function openGallery(show,{stage=show.stages.length-1,room=null,index=null,onClose=()=>{},onRoom=null}={}){
 const before=document.activeElement,modal=group('dialog','viewer')
 const unit=n=>n?show.unit+' '+n:'Opening'
 let at=show.stages[stage],scope=room,works=worksIn(at,scope)
 let i=clamp(index??(room?0:openingWork(at,works)),0,Math.max(0,works.length-1)),mode='work',destination,rotation=0,zoom=1,x=0,y=0,content
 modal.setAttribute('aria-label','Sculpture gallery')
 const top=group('div','head'),heading=group('div','heading','Sculptures')
 const close=control('×',()=>modal.close(),'close','Close gallery')
 const browse=control('All works',()=>mode==='work'?list('all'):present(true),'browse')
 top.append(browse,heading,close)
 const workArea=group('div','work'),paper=group('div','paper')
 const dock=group('div','dock'),caption=group('div','caption'),title=group('div','title'),number=group('div','label')
 attr(caption,{'aria-live':'polite','aria-atomic':'true'})
 caption.append(number,title)
 const left=control('←',()=>step(-1),'prev','Previous sculpture')
 const right=control('→',()=>step(1),'next','Next sculpture')
 const story=control('Through the rounds',()=>list('room'),'story')
 const inspect=control('Visit room',()=>{destination=[at.no,works[i].id];modal.close()},'room')
 inspect.hidden=!onRoom
 const links=group('div','links')
 links.append(story,inspect)
 const hint=group('span','hint'),touch=matchMedia('(pointer: coarse)')
 const tools=group('div','tools')
 const minus=control('−',()=>scale(zoom/1.5),'zoom','Zoom out')
 const plus=control('+',()=>scale(zoom*1.5),'zoom','Zoom in')
 const reset=control('Fit',()=>resetView(),'fit','Reset view')
 const turn=control('↻',()=>{rotation=(rotation+90)%360;zoom=1;x=y=0;draw()},'turn','Turn projection clockwise')
 tools.append(hint,minus,reset,plus,turn)
 dock.append(left,caption,links,right)
 workArea.append(paper,tools,dock)
 const listArea=group('div','list')
 listArea.hidden=true
 modal.append(top,workArea,listArea)
 const active=new Map()
 let drag
 function draw(){
   if(!content||!paper.clientWidth||!paper.clientHeight)return
   const w=paper.clientWidth,h=paper.clientHeight
   const upright=rotation%180===0
   const fitW=upright?w:h,fitH=upright?h:w
   x=clamp(x,-w*(zoom-1)/2,w*(zoom-1)/2)
   y=clamp(y,-h*(zoom-1)/2,h*(zoom-1)/2)
   content.style.width=fitW+'px';content.style.height=fitH+'px'
   content.style.transform='translate(-50%, -50%) translate('+x+'px,'+y+'px) rotate('+rotation+'deg) scale('+zoom+')'
   paper.classList.toggle('wg-enlarged',zoom>1)
   minus.disabled=zoom<=1;plus.disabled=zoom>=10
   reset.textContent=zoom<=1?'Fit':Math.round(zoom*100)+'%'
   const help=zoom>1?'Drag to move · Tap % to fit':touch.matches?(works.length>1?'Swipe for more · Pinch to zoom':'Pinch to zoom'):(works.length>1?'Arrow keys for more · Scroll to zoom':'Scroll to zoom')
   if(hint.textContent!==help)hint.textContent=help
 }
 function resetView(){rotation=0;zoom=1;x=y=0;draw()}
 function scale(value,anchorX=0,anchorY=0){
   const z=clamp(value,1,10)
   x=anchorX+(x-anchorX)*z/zoom;y=anchorY+(y-anchorY)*z/zoom
   zoom=z;draw()
 }
 function step(n){
    if(works.length<2)return
    i=(i+n+works.length)%works.length;present()
 }
 function present(focus=false){
   mode='work';active.clear();drag=null
   workArea.hidden=false;listArea.hidden=true;listArea.replaceChildren()
   browse.textContent='All works';browse.setAttribute('aria-label','Browse all sculptures in this round')
   heading.textContent='Sculptures'
   const item=works[i]
   if(!item){
     title.textContent='No sculptures here';number.textContent=unit(at.no)
     paper.replaceChildren();content=null;tools.hidden=links.hidden=left.hidden=right.hidden=true
     return
   }
   tools.hidden=links.hidden=false;left.hidden=right.hidden=works.length<=1
   const name='Room '+item.id+' · Work '+pad(item.local)
   title.textContent=name
   number.textContent=unit(at.no)+'   /   '+pad(i+1)+' of '+pad(works.length)+(scope?' here':'')
   content=group('div','projection')
   content.append(vector(item.piece,name+', '+unit(at.no)+', recorded projection'))
   paper.replaceChildren(content)
   resetView()
   if(focus)browse.focus({preventScroll:true})
 }
 function showTiles(t,filter=null){
   const grid=group('div','grid')
   const entries=worksIn(t,filter)
   for(const [j,w] of entries.entries()){
     const b=control(null,()=>{
       scope=filter;at=t;works=entries;i=j;present(true)
     },'thumb')
     b.append(vector(w.piece),group('span','tilelabel',(filter?'':'Room '+w.id+' · ')+'Work '+pad(w.local)))
     if(t===at&&w.piece===works[i]?.piece)b.setAttribute('aria-current','true')
     grid.append(b)
   }
   return grid
 }
 function list(which){
   mode=which
   const all=mode==='all',id=works[i]?.id
   workArea.hidden=true;listArea.hidden=false;listArea.replaceChildren()
   browse.textContent='← Back';browse.setAttribute('aria-label','Back to sculpture')
   heading.textContent=all?'All sculptures':'Room '+id
   const h=group('h2','headline',all?plural(at.art):'Through the rounds')
   attr(h,{tabindex:'-1'})
   listArea.append(group('div','label',all?unit(at.no):'Room '+id),h)
   if(all){
     listArea.append(group('p','text',at.art?'Choose a work to look closer.':'No sculptures were recorded at this point.'),showTiles(at))
   }else{
     listArea.append(group('p','text','Each row shows the room at the end of a round. Numbers refer to that view alone. The recording does not identify a maker for each work or link a particular work to a door or message.'))
     for(const t of show.stages.slice(1)){
       const n=t.frame.rooms.find(r=>r.id===id)?.works
       const line=group('div','row')
       line.append(group('h3','subhead',unit(t.no)+(n===undefined?'':'  ·  '+plural(n))))
       for(const note of roomNotes(t,id))line.append(group('p','text',note))
       if(n)line.append(showTiles(t,id))
       listArea.append(line)
     }
   }
   listArea.scrollTop=0
   h.focus({preventScroll:true})
 }

 function point(e){
   const b=paper.getBoundingClientRect()
   return {x:e.clientX-b.x-b.width/2,y:e.clientY-b.y-b.height/2}
 }
 const pair=()=>{
   const [a,b]=active.values()
   return {d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)/2,y:(a.y+b.y)/2}
 }
 paper.onpointerdown=e=>{
   if(e.button!==0||active.size>=2)return
   paper.setPointerCapture(e.pointerId)
   const p=point(e)
   active.set(e.pointerId,p)
   drag=active.size===1?{p,x,y,swipe:zoom===1}:{p:pair(),x,y,zoom}
 }
 paper.onpointermove=e=>{
   if(!active.has(e.pointerId))return
   const p=point(e);active.set(e.pointerId,p)
   if(active.size===2){
      const t=pair()
      zoom=clamp(drag.zoom*t.d/drag.p.d,1,10)
      x=t.x+(drag.x-drag.p.x)*zoom/drag.zoom;y=t.y+(drag.y-drag.p.y)*zoom/drag.zoom;draw()
   }else if(!drag.swipe){
      x=drag.x+p.x-drag.p.x;y=drag.y+p.y-drag.p.y;draw()
   }
 }
 paper.onpointerup=paper.onpointercancel=paper.onlostpointercapture=e=>{
   if(!active.delete(e.pointerId))return
   if(active.size){drag={x,y,p:active.values().next().value};return}
   const p=point(e),dx=p.x-drag.p.x,dy=p.y-drag.p.y
   if(e.type==='pointerup'&&drag.swipe&&Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.4)step(dx<0?1:-1)
   drag=null
 }
 paper.ondblclick=e=>{
   const p=point(e)
   scale(zoom>1?1:2,p.x,p.y)
 }
 paper.addEventListener('wheel',e=>{
   if(e.ctrlKey||e.metaKey)return
   e.preventDefault();const p=point(e)
   scale(zoom*Math.exp(-e.deltaY*.002),p.x,p.y)
 },{passive:false})
 modal.onkeydown=e=>{
   e.stopPropagation()
   if(e.ctrlKey||e.metaKey||e.altKey)return
   if(mode!=='work'||!works.length)return
   if(e.shiftKey&&zoom>1&&e.key.startsWith('Arrow')){
     const offset={ArrowRight:[-70,0],ArrowLeft:[70,0],ArrowUp:[0,70],ArrowDown:[0,-70]}[e.key]
     if(offset){e.preventDefault();x+=offset[0];y+=offset[1];draw();return}
   }
   const key={ArrowRight:()=>step(1),ArrowLeft:()=>step(-1),'+':()=>scale(zoom*1.5),'=':()=>scale(zoom*1.5),'-':()=>scale(zoom/1.5),'0':resetView,r:()=>turn.click()}[e.key]
   if(typeof key==='function'){e.preventDefault();key()}
 }
 modal.oncancel=e=>{if(mode!=='work'){e.preventDefault();present(true)}}
 const observer=new ResizeObserver(draw)
 modal.onclose=()=>{
    observer.disconnect();modal.remove()
    if(before?.isConnected)before.focus({preventScroll:true})
    onClose();if(destination)onRoom?.(...destination)
 }
 document.body.append(modal)
 modal.showModal()
 present()
 observer.observe(paper)
 close.focus({preventScroll:true})
 return modal
}
