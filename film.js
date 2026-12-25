// A schematic reading of the checked stage. No pixels, timings or coordinates
// from this viewer enter the experiment. The clock never moves between stages.
import {size,reduce} from './etching.js?v=25'
import {layout} from './stage-art.js?v=35'
import {mesh} from './space.js?v=19'
const {sin,cos,PI,min,max,hypot}=Math,T=PI*2
const mix=(a,b,f)=>a+(b-a)*f
const clip=v=>max(0,min(1,v))
const ease=v=>{v=clip(v);return v*v*(3-2*v)}
const between=(a,b,f)=>({x:mix(a.x,b.x,f),y:mix(a.y,b.y,f)})
const polar=(o,r,angle)=>({x:o.x+cos(angle)*r,y:o.y+sin(angle)*r})
const dark='#0a0a0a'
function disk(g,p,r,fill,ink,width=.8){
 g.beginPath();g.arc(p.x,p.y,max(0,r),0,T)
 if(fill){g.fillStyle=fill;g.fill()}
 if(ink){g.strokeStyle=ink;g.lineWidth=width;g.stroke()}
}
function line(g,a,b,ink='#111',width=1){
 g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y)
 g.lineWidth=width;g.strokeStyle=ink;g.stroke()
}
function badge(g,p,id,r,invert=false){
 if(!id)return
 disk(g,p,r,invert?dark:'#fff',invert?null:'#ccc',.46)
 g.fillStyle=invert?'white':dark
 g.font='500 '+min(24,max(9,r*.94))+'px ui-monospace, Consolas, monospace'
 g.textAlign='center';g.textBaseline='middle';g.fillText(id,p.x,p.y+.45)
}
// Each room is a family of related, slowly slipping contours. Finer lines
// appear only when the camera pulls a room forward.
function skin(g,p,r,id,t,weight=1){
 if(r<.75)return
 const n=r>60?112:r>23?68:34,layers=r>60?32:r>23?16:6
 const phase=+id*2.143,teeth=3+(+id%3)
 const base=r>24?.70:.59
 g.save();g.translate(p.x,p.y);g.lineJoin='round'
 for(let i=layers;i>=0;i--){
   const f=i/layers
   const a=phase+t*.53+f*3.9, b=phase*.7-t*.4+f*1.9
   g.beginPath()
   for(let j=0;j<n;j++){
     const q=j*T/n
     const radius=r*(base+(1-base)*f)*(
      1+.085*sin(teeth*q+a)+.062*cos(2*q+b)+.021*sin(8*q-a)+.014*cos(11*q+b))
     g.lineTo(radius*cos(q),radius*sin(q))
   }
   g.closePath()
   if(i===layers){g.fillStyle='white';g.fill()}
   g.strokeStyle='rgba(4,4,4,'+min(1,weight*(.51+.4*f))+')'
   g.lineWidth=(r<22?.62:.73)+(i===layers?.42:0)
   g.stroke()
 }
 g.restore()
}
function ripple(g,o,r,phase,strength=1){
 const f=clip(phase)
 if(!f||f===1)return
 g.save();g.globalAlpha*=strength*(1-f)
 for(let j=0;j<4;j++)disk(g,o,r*(.92+f*(.45+j*.14)),null,dark,.8)
 g.restore()
}
// Multiple fibres are one path, not multiple transmissions. The glyph sits
// on the central curve, and a pending copy never crosses the short gate.
function fibres(g,a,b,t,amount=1,scale=1){
 const dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy)||1
 const centre=between(a,b,.5)
 const bend=.077*sin(t*.65+a.x*.009)
 const curve=k=>({x:centre.x-dy*k,y:centre.y+dx*k})
 const pos=(f,k=bend)=>between(between(a,curve(k),f),between(curve(k),b,f),f)
 g.save()
 for(let i=-10;i<=10;i++){
   const z=i/10
   const k=bend+.18*z*scale*(1+.33*cos(t*1.45+z*4.7))
   const c=curve(k)
   const tip=pos(amount,k)
   const ctl=between(a,c,amount)
   g.beginPath();g.moveTo(a.x,a.y);g.quadraticCurveTo(ctl.x,ctl.y,tip.x,tip.y)
   g.strokeStyle=i?'rgba(8,8,8,.36)':dark
   g.lineWidth=i?.54:1;g.stroke()
 }
 g.restore()
 return {pos:f=>pos(f),normal:{x:-dy/d,y:dx/d}}
}
function gate(g,l,f,v){
 const p=l.pos(f)
 const a={x:l.normal.x*v,y:l.normal.y*v}
 line(g,{x:p.x-a.x,y:p.y-a.y},{x:p.x+a.x,y:p.y+a.y},dark,2)
}
function roomMap(g,stage,maps,t,highlight){
 const map=maps[stage.no],old=maps[stage.no-1]
 const fresh=new Map(stage.added.map((r,i)=>[r.id,i])),nodes=new Map()
 const fade=ease((t-.12)/1.9)
 for(const [id,n] of map){
   const parent=n.room.birth||stage.edits.find(c=>c.to===id)?.from
   const start=old.get(id)||old.get(parent)||n
   const added=fresh.has(id),idx=fresh.get(id)||0
   const when=.14+1.23*idx/max(1,stage.added.length-1)
   const progress=added?ease((t-when)/.85):fade
   const pulse=added?sin(PI*progress):0
   nodes.set(id,{...between(start,n,progress),id,r:added?n.r*(progress+pulse*.21):mix(start.r,n.r,progress),
     age:added?(t-when-.55)/.78:0,birth:added,parent,progress})
 }
 const seen=new Set()
 for(const edge of (t<.13?stage.prev:stage.frame).edges){
   const key=[edge.from,edge.to].sort().join('/')
   if(seen.has(key))continue
   seen.add(key)
   const a=nodes.get(edge.from),b=nodes.get(edge.to)
   if(!a||!b||a.r<1||b.r<1)continue
   if(edge.kind!=='OPEN')g.setLineDash([2,4])
   line(g,a,b,'#777',.75);g.setLineDash([])
 }
 for(const p of nodes.values()){
   if(!p.birth||p.progress<=.01||p.age>=1)continue
   const a=nodes.get(p.parent)
   if(a&&p.progress<1)fibres(g,a,p,t,1,.95)
   ripple(g,p,p.r,p.age)
 }
 for(const p of nodes.values()){
   if(p.r<1)continue
   const marked=p.id===highlight.from||highlight.type==='birth'&&highlight.to.includes(p.id)
   skin(g,p,p.r,p.id,t)
   if(p.r>9)badge(g,p,p.id,min(p.r*.69,13),p.birth||marked)
   else disk(g,p,p.r*.44,p.birth||marked?dark:'white')
 }
 return nodes
}
function expandedBirth(g,h,o,u,t,motion){
 const f=ease((t-.45)/1.55)
 const r=u*(.32+.062*f)
 const child=h.to[0]
 if(!['NEST','EMBED'].includes(h.change?.op)){
   const a={x:o.x-u*(.025+.20*f),y:o.y+u*.035}
   const b=between(a,{x:o.x+u*.268,y:o.y-u*.064},f)
   fibres(g,a,b,t,1,2)
   skin(g,a,u*(.298-.084*f),h.from,t);badge(g,a,h.from,min(24,u*.078),true)
   if(f>.02){
     skin(g,b,u*.15*f,child,t)
     if(f>.45)badge(g,b,child,min(22,u*.068)*f)
     ripple(g,b,u*.15,(t-1.45)/1.62)
   }
   return
 }
 const parent={x:o.x,y:o.y+.005*u}
 skin(g,parent,r,h.from,t)
 const position=polar(parent,r*.79,-PI*.5+.038*sin(t))
 badge(g,position,h.from,min(23,u*.063),true)
 const centre=between(parent,polar(parent,u*.052,.3*sin(t*.3)),f)
 const newR=u*(.16*f+.031*sin(PI*f))
 if(newR>1){
   ripple(g,centre,newR,(t-1.35)/1.55)
   if(motion&&t>2.9)ripple(g,centre,newR,((t-2.9)*.32)%1,.43)
   skin(g,centre,newR,child,t)
   if(f>.42)badge(g,centre,child,min(24,u*.069)*f,true)
 }
}


// Room interiors are the actual projected ensemble at the selected stage.
// A room's mesh is never attributed to a particular artwork controller.
export function film(canvas,show,canon){
 const images=new Map(),drawings=new WeakMap()
 let highlight,stage,clock=0,paused=false,still=reduce.matches,dead=false,last=null,handle=0,maps,view
 function glyph(g,name,p,r){
   const img=images.get(name)
   if(!img?.naturalWidth||r<=0)return
   disk(g,p,r*.61,'white')
   g.drawImage(img,p.x-r*.5,p.y-r*.518,r,r*58/56)
 }
 function renderedWork(g,id,p,width){
   const data=stage.frame.rooms.find(r=>r.id===id)?.mesh
   if(!data)return
   if(!drawings.has(data))drawings.set(data,mesh(data))
   drawings.get(data)(g,p.x,p.y,width)
 }
 function source(g,h,p,r,t){
   skin(g,p,r,h.from,t)
   if(h.work){
     renderedWork(g,h.work,p,r*.87)
     badge(g,polar(p,r*.8,-PI/2),h.from,min(22,r*.24),true)
   }else badge(g,p,h.from,min(25,r*.38),true)
 }
 // Show the recorded address, without implying a reply or a second sender.
 // IDs are stable even when a LOTS has moved to a different room.
 function localAddress(g,m,o,u,t,phase){
   const all=m.signal==='ALL',self=m.actor===m.signal
   const id=name=>name.replace(/^LOTS-/,'')
   const centre={x:o.x,y:o.y-.027*u}
   let origin,sign
   if(all){
     origin=centre
     for(const scale of [.75,.88,1])disk(g,centre,u*(.035+.116*phase)*scale,null,'#888')
     sign=polar(centre,u*(.081+.035*phase),-PI/2)
   }else if(self){
     const r=.117*u
     origin=polar(centre,r,PI)
     disk(g,centre,r,null,dark)
     sign=polar(centre,r,PI+T*(.15+.7*phase))
   }else{
     origin=polar(centre,.185*u,PI)
     const target=polar(centre,.185*u,0)
     const path=fibres(g,origin,target,t,1,.66)
     disk(g,target,.028*u,'white',dark,1.5)
     sign=path.pos(.28+.44*phase)
   }
   disk(g,origin,.027*u,dark)
   glyph(g,m.glyphs[0],sign,.115*u)
   g.font='500 '+min(18,max(10,u*.038))+'px ui-monospace, Consolas, monospace'
   g.textAlign='center';g.textBaseline='middle';g.fillStyle=dark
   g.fillText(id(m.actor)+' → '+(all?'ALL':self?'SELF':id(m.signal)),o.x,o.y+.154*u,.425*u)
 }
 function scene(g,h,o,u,t,moving,aspect){
   if(h.type==='birth')return expandedBirth(g,h,o,u,t,moving)
   const m=h.message,token=m?.glyphs[0]
   const arrival=m?.type==='arrival',local=m?.type==='local'
   const pending=m?.doors?.filter(d=>d.status==='pending')||[]
   const blocked=m?.doors?.find(d=>d.status==='blocked')
   const activeArrival=arrival&&h.to.length
   const phase=ease((t-.5)/2.18)
   const wide=min(1.3,max(1,aspect))
   if(!m||local){
     if(h.to.length&&!m){
       const a={x:o.x-u*.26,y:o.y},b={x:o.x+u*.26,y:o.y}
       const cable=fibres(g,a,b,t,1,1.75)
       if(h.change.op==='CLOSE')gate(g,cable,.5,.07*u*phase)
       source(g,h,a,u*.184,t)
       skin(g,b,u*.157,h.to[0],t)
       badge(g,b,h.to[0],min(22,u*.062))
     }else{
       const r=.389*u
       skin(g,o,r,h.from,t)
       badge(g,polar(o,r*.8,-PI/2),h.from,min(24,r*.19),true)
       if(local&&h.type==='send')localAddress(g,m,o,u,t,phase)
       else if(token)glyph(g,token,between(polar(o,r*.34,PI),o,phase),.223*u)
       else if(h.work)renderedWork(g,h.work,o,(.24+.116*phase)*u)
     }
     return
   }
   if(!activeArrival&&!pending.length){
     // A send alone only reaches the rim. No destination appears until
     // its matching copy is actually present in a later frame.
     const a={x:o.x-.177*u*wide,y:o.y}
     const b={x:o.x+.31*u*wide,y:o.y}
     const l=fibres(g,a,b,t,1,1.34)
     source(g,h,a,.222*u,t)
     const stop=blocked&&!h.to.length
     if(stop)gate(g,l,.992,u*.099)
     else{
       for(let k=0;k<28;k++){
         const f=k/27
         g.beginPath();g.lineWidth=.67
         g.strokeStyle='rgba(5,5,5,'+(.8-.55*f)+')'
         const x=b.x+u*.096*f
         g.moveTo(x,b.y-u*(.21+.03*cos(4*f+t)))
         g.bezierCurveTo(x+u*.109,b.y-.07*u,x-.09*u,b.y+.07*u,x,b.y+u*(.21+.03*sin(4*f-t)))
         g.stroke()
       }
     }
     glyph(g,token,l.pos(.33+.478*phase),u*(.04+.123*phase))
     ripple(g,l.pos(.81),u*.08,(t-2.26)/1.5)
     return
   }
   // A two-way split reads from left to right. Larger fans move out
   // radially so even the smallest portrait display can hold four rooms.
   const ids=activeArrival?h.to:pending.map(d=>d.to),n=ids.length
   const pair=n<=2
   const centre=pair?{x:o.x-u*.21*wide,y:o.y}:o
   const core=u*(pair?.19:n>7?.155:.174)
   const cards=[]
   for(let i=0;i<n;i++){
     const id=ids[i],angle=T*i/n-PI/4
     const r=u*(pair?.139:min(n===4?.096:.081,.9/n))
     const dist=n===4?.454:.391
     const b=pair?{x:o.x+u*.253*wide,y:o.y+u*(n>1?i*.494-.247:0)}:
      {x:o.x+cos(angle)*u*dist*wide,y:o.y+sin(angle)*u*dist}
     const progress=ease((t-.34-i*.16)/1.98)
     const cable=fibres(g,centre,b,t,activeArrival?1:.734,pair?1.34:.88)
     if(!activeArrival)gate(g,cable,.734,u*.044)
     const q=activeArrival?progress*(pair?.69:.728):progress*.592
     const p=cable.pos(q)
     cards.push({id,b,r,p,progress,i})
   }
   source(g,h,centre,core,t)
   for(const {id,b,r,p,progress,i} of cards){
     const pulseStart=2.13+i*.16
     if(activeArrival){
       skin(g,b,r,id,t)
       if(r>9)badge(g,b,id,min(22,max(9,r*.415)),progress>.95)
       ripple(g,b,r,(t-pulseStart)/1.37)
     }else{
       g.save();g.setLineDash([2,4]);disk(g,b,r*.8,'white','#777');g.restore()
       if(r>9)badge(g,b,id,min(18,max(9,r*.45)))
     }
     const mark=u*(pair?.129:min(.104,.72/n))
     if(progress>.18)glyph(g,token,p,mark*ease((progress-.18)/.46))
   }
 }
 function paint(){
   if(!stage||dead||document.hidden)return
   const {w,h,g}=size(canvas)
   if(w<1||h<1)return
   const u=min(w,h),o={x:w*.5,y:h*.5}
   const motion=!still
   const t=motion?clock:12
   const transition=stage.added.length?2.08:.14
   const camera=highlight.type==='quiet'?0:ease((t-transition)/1.05)
   g.lineCap='round'
   if(camera<1){
     if(view!==w+'x'+h){maps=layout(show.stages,w,h);view=w+'x'+h}
     const target=maps[stage.no].get(highlight.from)||o
     const scale=1+.82*camera*camera
     g.save()
     g.translate(o.x,o.y);g.scale(scale,scale)
     g.translate(-mix(o.x,target.x,camera),-mix(o.y,target.y,camera))
     g.globalAlpha=1-ease(camera*1.5)
     roomMap(g,stage,maps,t,highlight)
     g.restore()
   }
   if(camera>0){
     const f=.61+.39*camera
     g.save();g.globalAlpha=ease(camera*1.28)
     g.translate(o.x,o.y);g.scale(f,f);g.translate(-o.x,-o.y)
     scene(g,highlight,o,u,max(0,t-transition-.63),motion,w/h)
     g.restore()
   }
 }
 function tick(now){
   handle=0
   if(dead||paused||!stage||document.hidden||still)return
   if(last==null||now-last>=32){
     if(last!==null)clock+=min(.16,max(0,now-last)*.001)
     last=now;paint()
   }
   handle=requestAnimationFrame(tick)
 }
 function resume(){
   if(dead)return
   cancelAnimationFrame(handle);last=null;paint()
   if(!paused&&stage&&!document.hidden&&!still)handle=requestAnimationFrame(tick)
 }
 function play(h,explicit=false){
   if(dead)return
   highlight=h;stage=show.stages[h.no]
   if(!stage)throw Error('Unknown highlighted round')
   const name=h.message?.glyphs[0]
   if(name&&!images.has(name)){
     const entry=canon[name],src=entry?.asset||entry
     if(typeof src==='string'){
       const img=new Image()
       images.set(name,img)
       img.onload=paint
       img.src=src.startsWith('PHN2')||src.startsWith('PD94')?'data:image/svg+xml;base64,'+src:src
     }
   }
   const m=h.message
   const address=m?.type==='local'&&h.type==='send'?' '+m.actor+' addressed '+(m.signal==='ALL'?'everyone':m.signal===m.actor?'itself':m.signal)+'.':''
   canvas.setAttribute('aria-label','Round '+h.no+'. '+h.text+address)
   still=!explicit&&reduce.matches
   clock=paused&&!explicit?12:0;paused=false;resume()
 }
 const resize=new ResizeObserver(paint);resize.observe(canvas)
 document.addEventListener('visibilitychange',resume)
 function preference(){still=reduce.matches;resume()}
 reduce.addEventListener?.('change',preference)
 return {
   play,
   pause(v=true){
     if(!v&&paused&&still){still=false;clock=0}
     paused=!!v;resume()
   },
   replay(){if(highlight)play(highlight,true)},
   destroy(){
     dead=true;cancelAnimationFrame(handle);resize.disconnect()
     document.removeEventListener('visibilitychange',resume)
     reduce.removeEventListener?.('change',preference)
     for(const img of images.values())img.onload=null
   }
 }
}
