import {size,reduce} from './etching.js'
import {mesh,ribbon} from './space.js?v=19'
import {isArrival,isOut} from './stage-data.js?v=22'
const {cos,sin,PI,min,max,hypot}=Math,T=PI*2
const polar=(centre,d,t)=>({x:centre.x+d*sin(t),y:centre.y-d*cos(t)})
const mix=(a,b,v)=>a+(b-a)*v
const point=(a,b,v)=>({x:mix(a.x,b.x,v),y:mix(a.y,b.y,v)})
const clamp=v=>max(0,min(1,v))
const ease=v=>1-(1-clamp(v))**3
// Select the actual members at emission, before anyone moved. A broadcast
// is an address to the whole room, never a list of confirmed individual reads.
export function localRoute(data,m){
 if(m?.type!=='local')return null
 const artists=data.rosters?.find(v=>v.barrier===m.barrier&&v.room===m.from)?.artists
 if(!artists)return null
 const origin=artists.indexOf(m.actor),art=/^Artwork \d+$/.test(m.actor)
 const all=m.signal==='ALL',dest=artists.indexOf(m.signal)
 if(origin<0&&!(art&&all)||!all&&dest<0)return null
 return {artists,origin,art,kind:all?'all':origin===dest?'self':'direct',dest}
}
// Retain the positions of existing rooms as far as possible. Every new
// centre grows from its documented origin. Coordinates are exhibition design.
export function layout(stages,w,h){
 const u=min(w,h),mid={x:w*.5,y:h*.5}
 const maps=[]
 for(const s of stages){
   const rooms=s.frame.rooms,prev=maps.at(-1),n=rooms.length
   const radius=u*min(.117,.398/Math.sqrt(n),n===12?.082:1)
   const map=new Map()
   for(const [i,r] of rooms.entries()){
     const a=prev?.get(r.id),b=prev?.get(r.birth)
     const orbit=T*i/n
     const root=polar(mid,u*(n<=6?.306:.361),orbit)
     if(n>6){
       root.x=mid.x+(root.x-mid.x)*min(1.4,max(1,w/h*.92))
       root.y=mid.y+(root.y-mid.y)*min(1.62,max(1,h/w*.96))
     }
     const initial=a||(b?polar(b,u*.16,Math.atan2(b.x-mid.x,mid.y-b.y)+1.44*sin(2.4*i)):root)
     map.set(r.id,{id:r.id,x:initial.x,y:initial.y,r:radius*(.8+.2*min(1,r.residents/7)),room:r})
   }
   const nodes=[...map.values()]
   for(let iter=0;iter<150;iter++){
     for(let i=0;i<n;i++){
       const a=nodes[i]
       for(let j=0;j<i;j++){
         const b=nodes[j],dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy)||.01
         const k=max(0,(a.r+b.r)*(1.32+.15*(1-iter/150))-d)*.51/d
         a.x-=dx*k;b.x+=dx*k;a.y-=dy*k;b.y+=dy*k
       }
     }
     for(const a of nodes){
       const m=a.r*1.28+3
       a.x=min(w-m,max(m,a.x));a.y=min(h-m,max(m,a.y))
     }
   }
   maps.push(map)
 }
 return maps
}
export function canvasShow(canvas,show,atlas,onClick){
 let s,focus,msg,clock=0,moment=0,last=0,previous,when=0,maps,extent='',targets=[],hover,still=false
 const works=new WeakMap(),icons={}
 const drawPiece=(g,obj,x,y,width)=>{
   if(!works.has(obj))works.set(obj,mesh(obj))
   works.get(obj)(g,x,y,width)
 }
 function find(ev){
   const rect=canvas.getBoundingClientRect()
   const x=ev.clientX-rect.x,y=ev.clientY-rect.y
   let best,dist=Infinity
   for(const p of targets){
     const d=hypot(p.x-x,p.y-y)
     if(d<max(19,p.r*1.15)&&d<dist){best=p;dist=d}
   }
   return best
 }
 canvas.addEventListener('pointermove',ev=>{
   const a=find(ev);hover=a?.id;canvas.style.cursor=a?'pointer':'default'
   canvas.title=a?a.work?'Sculpture close-up':'Room '+a.id:''
 })
 canvas.addEventListener('pointerleave',()=>hover=null)
 canvas.addEventListener('click',ev=>{const a=find(ev);if(a)onClick(a)})
 function render(now){
   if(!s||document.hidden)return
   const {w,h,g}=size(canvas)
   if(!w||!h)return
   const u=min(w,h),mid={x:w/2,y:h/2}
   const fixed=reduce.matches||still
   const age=fixed?1.7:(now-when)*.001,progress=fixed?.42:clamp((now-moment)/1700)
   const t=clock
   targets=[]
   function path(a,b,ink='#bbb',width=.8,dash=[],bend=0){
     g.beginPath();g.strokeStyle=ink;g.lineWidth=width;g.setLineDash(dash)
     const c={x:(a.x+b.x)/2+(b.y-a.y)*bend,y:(a.y+b.y)/2-(b.x-a.x)*bend}
     g.moveTo(a.x,a.y);g.quadraticCurveTo(c.x,c.y,b.x,b.y);g.stroke();g.setLineDash([])
     return v=>point(point(a,c,v),point(c,b,v),v)
   }
   function circle(p,r,fill,ink,width=1){
     g.beginPath();g.arc(p.x,p.y,r,0,T)
     if(fill){g.fillStyle=fill;g.fill()}if(ink){g.lineWidth=width;g.strokeStyle=ink;g.stroke()}
   }
   function stamp(pos,packet=msg,sz=min(34,max(20,u*.061))){
     if(!packet?.glyphs?.length)return
     // Let the receiving room number or addressee show through at rest.
     // The complete sequence remains in the message strip. A still view
     // keeps a sign on the path, away from either end.
     const opacity=fixed?1:clamp((1820-(now-moment))/310)
     if(!opacity)return
     const code=packet.glyphs[min(packet.glyphs.length-1,Math.floor(progress*packet.glyphs.length))]
     const im=icons[code]
     g.save();g.globalAlpha=opacity
     circle(pos,sz*.62,'white','#111',.64)
     if(im?.naturalWidth)g.drawImage(im,pos.x-sz/2,pos.y-sz/2,sz,sz)
     g.restore()
   }
   const glide=progress*progress*(3-2*progress)
   function send(a,b,packet=msg,sz){
     const line=path(a,b,'#111',1.4,[],.12)
     stamp(line(.12+.76*glide),packet,sz)
   }
   function localFlow(route,posts,r){
     const a=route.art?mid:posts[route.origin]
     const b=posts[route.dest],dot=max(3.5,u*.011)
     const radius=min(32,max(19,u*.075))
     if(!a)return
     let pos
     if(route.kind==='all'){
       // One wavefront for a local broadcast. Clip the wave to this room.
       g.save();g.beginPath();g.arc(mid.x,mid.y,r,0,T);g.clip()
       const distance=(route.art?1:2)*r
       for(const v of [glide,glide-.055,glide-.12]){
         if(v>0)circle(a,v*distance,null,'rgba(0,0,0,'+(.74*(1-v))+')',1.2)
       }
       g.restore()
       pos=route.art?polar(mid,r*.7*glide,PI/2):point(a,mid,.12+.83*glide)
     }else if(route.kind==='self'){
       const centre=point(a,mid,.38),angle=Math.atan2(a.x-centre.x,centre.y-a.y)
       circle(centre,r*.38,null,'#fff',4)
       circle(centre,r*.38,null,'#111',1.25)
       pos=polar(centre,r*.38,angle+T*(.09+.82*glide))
     }else{
       // Curve short hops inward so that even neighbouring dots are legible.
       const middle=point(a,b,.5),dist=hypot(b.x-a.x,b.y-a.y)
       const sign=(b.y-a.y)*(mid.x-middle.x)-(b.x-a.x)*(mid.y-middle.y)<0?-1:1
       const bend=sign*max(.21,(r*.91-dist*.45)/max(1,dist))
       path(a,b,'white',4,[],bend)
       const arc=path(a,b,'#111',1.5,[],bend)
       pos=arc(.09+.82*glide)
       circle(b,dot*1.65,'white','#111',1.65)
       circle(b,dot*2.4,null,'#111',.8)
     }
     circle(a,dot*1.75,'#111','white',1.3)
     if(route.kind==='self')circle(a,dot*2.4,null,'#111',.84)
     stamp(pos,msg,radius)
   }
   const route=m=>m?.doors?.filter(d=>d.status==='delivered')||[]
   function node(p,dark=false){
     ribbon(g,p,+p.id,t,3,dark||hover===p.id,!p.room.active)
     targets.push(p)
   }
   function halo(p){
     for(let j=0;j<3;j++){
       const v=(j/3+t*.38)%1
       circle(p,p.r*(1.13+v*.56),null,'rgba(0,0,0,'+(.6*(1-v))+')',.85)
     }
   }
   function blocked(a,b){
     const p=point(a,b,.52),ang=Math.atan2(b.y-a.y,b.x-a.x)
     path(a,p,'#222',1.2,[2,3])
     circle(p,7,'white','#111',1)
     path({x:p.x-4*sin(ang),y:p.y+4*cos(ang)},{x:p.x+4*sin(ang),y:p.y-4*cos(ang)},'#111',2.2)
   }
   if(!focus){
     if(extent!==w+' '+h){maps=layout(show.stages,w,h);extent=w+' '+h}
     const map=maps[s.no],old=maps[previous??s.no]||map,points=new Map()
     for(const [id,pos] of map){
       const existed=old.get(id),origin=existed||old.get(pos.room.birth)||pos
       const amt=ease((age-(existed?0:.04*(+id%7)))*1.13)
       const r=mix(existed?.r||0,pos.r,amt)
       points.set(id,{...pos,...point(origin,pos,amt),r})
     }
     const seen=new Set()
     for(const e of s.frame.edges){
       const a=points.get(e.from),b=points.get(e.to)
       const key=[e.from,e.to].sort().join()
       if(!a||!b||seen.has(key))continue
       seen.add(key)
       const other=s.frame.edges.find(f=>f.to===e.from&&f.from===e.to)
       const closed=e.kind==='CLOSED'&&other?.kind==='CLOSED'
       const open=e.kind==='OPEN'&&other?.kind==='OPEN'
       path(a,b,closed?'#ccc':open?'#777':'#555',open?.79:1,closed?[1,6]:open?[]:[4,3],.07)
     }
     const travelling=[]
     if(msg?.type==='group'){
       const lanes=new Map()
       for(const m of msg.copies){
         const a=points.get(m.from),b=points.get(m.to)
         if(!a||!b)continue
         const key=m.from+'>'+m.to,k=lanes.get(key)||0
         lanes.set(key,k+1)
         const segment=path(a,b,'#222',1,[],.12+.16*k)
         travelling.push([segment(.12+.76*glide),m,min(17,max(11,u*.031))])
       }
     }
     const active=points.get(msg?.from)
     const arrivals=isArrival(msg)?[msg.to]:route(msg).map(d=>d.to)
     if(active&&arrivals.length)for(const id of arrivals){
       const b=points.get(id)
       if(!b)continue
       if(isOut(msg))send(active,point(active,b,.49))
       else{
         const segment=path(active,b,'#111',1.65,[],.19)
         travelling.push([segment(.15+.7*glide),msg])
       }
     }
     if(isOut(msg)&&active)for(const d of msg.doors)if(d.status==='blocked'&&points.has(d.to))blocked(active,points.get(d.to))
     for(const [id,p] of points){
       if(p.r<3)continue
       const fresh=s.added.some(r=>r.id===id)
       if(p===active||id===msg?.to||msg?.copies?.some(a=>a.to===p.id))halo(p)
       if(fresh&&age<1.25)circle(p,p.r*(1+age*.94),null,'rgba(0,0,0,'+clamp(1-age/1.25)+')')
       node(p,p===active||id===msg?.to||(!msg&&fresh))
     }
     // Draw the moving signs above the network, including short crossings.
     for(const args of travelling)stamp(...args)
     return
   }
   const here=s.frame.rooms.find(r=>r.id===focus)
   if(!here){
     g.setLineDash([2,5]);circle(mid,u*.265,null,'#aaa');g.setLineDash([])
     g.fillStyle='#555';g.font='15px monospace';g.textAlign='center';g.fillText('Room '+focus,mid.x,mid.y+4);return
   }
   const neighbours=new Set()
   for(const e of s.frame.edges){
     if(e.from===focus)neighbours.add(e.to)
     if(e.to===focus)neighbours.add(e.from)
   }
   // An incoming copy can have come through a link which is now closed.
   if(isArrival(msg))neighbours.add(msg.from)
   for(const m of msg?.copies||[])neighbours.add(m.from)
   const gates=[...neighbours].sort(),offset=PI*.74
   const r=u*.279
   const links=gates.map((id,k)=>{
     const p=polar(mid,.422*u,T*k/gates.length+offset)
     const row=s.frame.rooms.find(z=>z.id===id)
     const edge=s.frame.edges.find(e=>e.from===focus&&e.to===id)
     path(p,polar(mid,r,T*k/gates.length+offset),'#777',.9,edge?.kind==='OPEN'?[]:[3,3])
     return {...p,id,r:min(u*.065,u*.9/max(1,gates.length)),room:row||{active:true}}
   })
   for(let j=0;j<14;j++){
     g.beginPath()
     for(let k=0;k<=110;k++){
       const a=k*T/110
       const rr=r*(.941+.0088*j+.044*sin(3*a+.27*t+j*.23)+.034*cos(5*a-.39*t+j*.42)+.023*sin(11*a+t*.27))
       const p=polar(mid,rr,a);if(k)g.lineTo(p.x,p.y);else g.moveTo(p.x,p.y)
     }
     g.strokeStyle='rgba(0,0,0,'+(.18+.033*j)+')';g.lineWidth=.77;g.stroke()
   }
   const local=localRoute(show.data,msg)
   const number=local?local.artists.length:here.residents
   const posts=Array.from({length:number},(_,j)=>polar(mid,r,T*j/number))
   for(const p of posts)circle(p,max(3,u*.009),'#111','#fff')
   const wSize=u*(here.pieces.length>1?.235:.34)
   if(here.works){
     const count=here.pieces.length
     here.pieces.forEach((obj,i)=>{
       const p=count===1?mid:polar(mid,r*.47,i*T/count+PI*.5)
       drawPiece(g,obj,p.x,p.y,min(wSize,u*.46/Math.sqrt(count)))
       targets.push({...p,id:'art',work:true,index:i,r:wSize*.54})
     })
   }else{
     g.textAlign='center';g.textBaseline='middle';g.font='500 '+(u*.118)+'px Helvetica,Arial'
     g.fillStyle='#111';g.fillText(focus,mid.x,mid.y)
   }
   if(msg){
     const d=route(msg)
     if(msg.type==='group'){
       for(const m of msg.copies){
         const a=links.find(p=>p.id===m.from)
         if(a)send(a,point(a,mid,.63),m,min(23,max(14,u*.048)))
       }
     }else if(isArrival(msg)){
       const a=links.find(p=>p.id===msg.from);if(a)send(a,point(a,mid,.63))
     }else if(isOut(msg)){
       const exits=links.filter(l=>d.some(c=>c.to===l.id))
       for(const p of exits)send(point(mid,p,.42),point(mid,p,.87))
       for(const p of links)if(msg.doors.some(d=>d.to===p.id&&d.status==='blocked'))blocked(point(mid,p,.39),p)
       if(!exits.length)halo({...mid,r:r*.99})
     }else if(local){
       localFlow(local,posts,r)
     }else{
       // The incomplete study has no roster, so don't infer positions.
       stamp(mid)
     }
   }
   for(const p of links)node(p,p.id===msg?.from||route(msg).some(m=>m.to===p.id))
 }
 function tick(now){
   if(!document.hidden&&now-last>=49&&!reduce.matches&&!still){
     clock+=min(.1,(now-last)/1000)
     render(now);last=now
   }
   requestAnimationFrame(tick)
 }
 const resize=new ResizeObserver(()=>render(performance.now()));resize.observe(canvas)
 requestAnimationFrame(tick)
 return {update(next,room,m){
    if(next!==s||room!==focus){
      previous=focus===room?s?.no:undefined;when=performance.now()
    }
    s=next;focus=room;msg=m;moment=performance.now()
    const tokens=m?.type==='group'?m.copies.flatMap(c=>c.glyphs):m?.glyphs||[]
    for(const token of tokens)if(!icons[token]){
       const im=icons[token]=new Image();im.onload=()=>render(performance.now());im.src='data:image/svg+xml;base64,'+atlas[token]
    }
    render(moment)
 },freeze(flag){still=flag;render(performance.now())}}
}
