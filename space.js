import {size,reduce} from './etching.js'
const {sin,cos,PI,hypot,min,max}=Math,tau=2*PI
const mix=(a,b,t)=>a+(b-a)*t
function circle(g,x,y,r,fill,stroke){
 g.beginPath();g.arc(x,y,r,0,tau)
 if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.stroke()}
}
// Packet locations and room placement are schematic. The links, memberships,
// decisions, objects and message order are taken from the settled frames.
function network(frames,w,h){
 const maps=[],unit=min(w,h)
 for(const f of frames){
   const last=maps.at(-1)||new Map(),n=f.rooms.length
   const radius=min(unit*.156,Math.sqrt(w*h/n)*.298,unit/Math.sqrt(n)*.36)
   const R=room=>radius*(.66+min(1,Math.sqrt(room.residents||0)/3.2)*.34)
   const nodes=f.rooms.map((room,i)=>{
     const u=tau*i/n-PI*.5,q=last.get(room.id)||last.get(room.birth)
     const x=q?q.x+cos(i*2.4)*.2:w*(.5+.32*cos(u)),y=q?q.y+sin(i*2.4)*.2:h*(.5+.32*sin(u))
     return {id:room.id,x,y,r:R(room),room}
   })
   const map=new Map(nodes.map(p=>[p.id,p]))
   for(let k=0;k<105;k++){
     for(const e of f.edges){
       const a=map.get(e.from),b=map.get(e.to);if(!a||!b)continue
       const x=b.x-a.x,y=b.y-a.y,d=hypot(x,y)||1,s=(d-(a.r+b.r)*1.58)/d*.023*(1-k/105)
       a.x+=x*s;b.x-=x*s;a.y+=y*s;b.y-=y*s
     }
     for(const [i,a] of nodes.entries()){
       for(let j=0;j<i;j++){
         const b=nodes[j],x=b.x-a.x,y=b.y-a.y,d=hypot(x,y)||1
         const s=max(0,(a.r+b.r)*(1.29+.35*(1-k/105))-d)*.5/d
         a.x-=x*s;b.x+=x*s;a.y-=y*s;b.y+=y*s
       }
       const margin=a.r*1.25+3
       a.x=max(margin,min(w-margin,a.x));a.y=max(margin,min(h-margin,a.y))
     }
   }
   maps.push(map)
 }
 return maps
}
export function ribbon(g,p,seed,t,power,dark,muted){
 const {x,y,r}=p
 g.save();g.translate(x,y)
 const teeth=seed%4+2, count=Math.round(16+min(15,power*1.2))
 g.lineWidth=r<26?.6:.83;g.globalAlpha=muted?.37:1
 circle(g,0,0,r*.96,'white')
 for(let j=0;j<count;j++){
   const d=j/count,phase=seed*4+t*.63
   const u0=phase*.52+d*3.6
   g.beginPath()
   for(let l=0;l<=64;l++){
     const u=l*tau/64
     const rad=r*(.52+.51*d+(.09+.025*cos(u0))*sin(teeth*u+u0)+.095*cos(2*u-u0*1.53)+.036*sin(7*u-phase+2*d))
     g.lineTo(cos(u)*rad,sin(u)*rad)
   }
   g.strokeStyle='rgba(8,8,8,'+(.45+d*.5)+')';g.stroke()
 }
 circle(g,0,0,max(10,r*.45),dark?'#111':'white')
 if(p.room?.residents){
   for(let k=0;k<p.room.residents;k++){
    const v=tau*k/p.room.residents+t*.095+seed
    circle(g,cos(v)*r*.75,sin(v)*r*.75,max(1.2,r*.069),'#101010','#fff')
   }
 }
 g.fillStyle=dark?'#fff':'#111';g.textAlign='center';g.textBaseline='middle'
 g.font='500 '+max(12,min(18,r*.44))+'px monospace';g.fillText(p.id.split('-').at(-1),0,.5)
 if(p.room?.works){g.lineWidth=1;circle(g,.76*r,-.69*r,max(3.5,r*.12),'black','#fff')}
 g.restore()
}
function line(g,a,b,ink,width=.7,bend=.14){
 const cx=(a.x+b.x)/2+(a.y-b.y)*bend,cy=(a.y+b.y)/2+(b.x-a.x)*bend
 g.lineWidth=width;g.strokeStyle=ink;g.beginPath();g.moveTo(a.x,a.y);g.quadraticCurveTo(cx,cy,b.x,b.y);g.stroke()
 return s=>({x:mix(mix(a.x,cx,s),mix(cx,b.x,s),s),y:mix(mix(a.y,cy,s),mix(cy,b.y,s),s)})
}
export function centre(g,scene,x,y,extent,t){
 const objects=Object.entries(scene)
 if(!objects.length)return []
 const u=-.8+t*.092,v=.46+.1*sin(.91*t*.2)
 let lo=Infinity,hi=-Infinity,top=Infinity,bot=-Infinity
 const cloud=objects.map(([id,o])=>({id,o,points:o.vertices.map(([a,b,c])=>{
   const r=cos(u)*a-sin(u)*b,s=(sin(u)*a+cos(u)*b)*sin(v)-c*cos(v)
   lo=min(r,lo);hi=max(r,hi);top=min(s,top);bot=max(s,bot);return [r,s]
 })}))
 const scale=extent/max(1,hi-lo,bot-top)
 const markers=[]
 for(const {points,o,id} of cloud){
   const q=points.map(([a,b])=>[x+(a-(hi+lo)*.5)*scale,y+(b-(top+bot)*.5)*scale])
   if(!q.length)continue
   markers.push({work:id,x:q.reduce((a,b)=>a+b[0],0)/q.length,y:q.reduce((a,b)=>a+b[1],0)/q.length,r:extent*.19})
   if(o.primitive==='PARTICLES'){for(const [x,y] of q)circle(g,x,y,1.8,'#111');continue}
   g.lineWidth=.9;g.strokeStyle='#111';g.beginPath()
   for(const face of o.faces){for(const [j,idx] of face.entries()){if(q[idx])j?g.lineTo(...q[idx]):g.moveTo(...q[idx])}g.closePath()}
   g.stroke()
 }
 return markers
}
export function mesh(obj){
 const path=new Path2D(),points=[...obj.dots]
 for(const d of obj.paths){
  path.addPath(new Path2D(d))
  const n=(d.match(/[-+]?(?:\d*\.?\d+)(?:[eE][-+]?\d+)?/g)||[]).map(Number)
  for(let i=0;i<n.length-1;i+=2)points.push([n[i],n[i+1]])
 }
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
 for(const [x,y,s=0] of points){l=min(x-s,l);r=max(x+s,r);t=min(y-s,t);b=max(y+s,b)}
 if(!points.length)return ()=>{}
 return (g,x,y,width)=>{
   g.save();g.translate(x,y)
   const z=width/max(1,r-l,b-t)
   g.scale(z,z);g.translate(-(l+r)/2,-(t+b)/2)
   g.lineWidth=.84/z;g.strokeStyle='#111';g.stroke(path)
   g.fillStyle='black'
   for(const [a,b,s] of obj.dots){g.beginPath();g.arc(a,b,s,0,tau);g.fill()}
   g.restore()
 }
}

export function spaceView(canvas,r,canon,inspect){
 let maps,key,targets=[],current,prog=0,clock=0,hover,moving=false
 const cache={},artCache=new WeakMap()
 function hit(e){
  const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.x,y=e.clientY-rect.y
  let best,dist=Infinity
  for(const p of targets){const d=hypot(p.x-x,p.y-y);if(d<max(20,p.r*1.18)&&d<dist){best=p;dist=d}}
  return best
 }
 canvas.onpointermove=e=>{
  const p=hit(e);hover=p?.id;canvas.style.cursor=p?'pointer':'default'
  canvas.title=p?.work?'View sculpture':p?.member?p.member:p?(r.multi?'Room ':'')+p.id:''
 }
 canvas.onpointerleave=()=>hover=null
 canvas.onclick=e=>{const p=hit(e);if(p)inspect(p)}
 canvas.onkeydown=e=>{if(e.key==='Enter')inspect({})}
 const src=m=>r.multi?m.from:m.actor,dst=m=>r.multi?m.to:m.signal
 function draw(e=current,progress=prog,time=clock,play=moving){
   moving=play
   if(!e||canvas.hidden)return
   current=e;prog=progress;clock=time
   const {w,h,g}=size(canvas)
   if(w<10||h<10)return
   const H=max(80,h-40),unit=min(w,H),t=reduce.matches?0:time
   const phase=reduce.matches||!moving?1:min(1,progress*1.55)
   const fade=phase*phase*(3-2*phase)
   const f=e.f,m=e.out||e.m
   if(e.local){
     const a=e.local,all=a.signal==='ALL',toSelf=a.signal===a.actor
     const roster=e.roster.includes(a.actor)?e.roster:[...e.roster,a.actor]
     const x=w/2,y=H/2,R=unit*.372
     const q=roster.map((id,k)=>{
       const u=k*tau/roster.length-PI/2
       return {id,x:x+cos(u)*R,y:y+sin(u)*R,r:unit*min(.074,1.03/max(1,roster.length))}
     })
     const src=q.find(p=>p.id===a.actor)
     const receivers=q.filter(p=>all?p!==src:p.id===a.signal)
     g.setLineDash([2,4]);g.lineWidth=.8;circle(g,x,y,R,null,'#999');g.setLineDash([])
     const wires=[]
     if(toSelf){
       const u=Math.atan2(y-src.y,x-src.x),d=unit*.135
       const cx=src.x+cos(u)*d,cy=src.y+sin(u)*d
       g.lineWidth=1;circle(g,cx,cy,d,null,'#111')
       wires.push(s=>({x:cx-d*cos(u+tau*s),y:cy-d*sin(u+tau*s)}))
     }else{
       for(const b of receivers){
         for(let j=-2;j<=2;j++)line(g,src,b,'rgba(15,15,15,.23)',.65,.18+.052*j+.04*sin(t))
         wires.push(line(g,src,b,'#111',1,.18+.04*sin(t)))
       }
     }
     const room=e.interior
     if(room.works){
       if(!artCache.has(room.mesh))artCache.set(room.mesh,mesh(room.mesh))
       g.save();g.fillStyle='white';circle(g,x,y,.164*unit,'white')
       artCache.get(room.mesh)(g,x,y,unit*.29);g.restore()
     }
     for(const [j,p] of q.entries()){
       // Display position numbers for readability. The side panel gives exact labels.
       const n=String(j+1).padStart(2,'0')
       ribbon(g,{...p,id:n},j+1,t,1,src===p,false)
       if(receivers.includes(p)){g.lineWidth=1.4;circle(g,p.x,p.y,p.r*1.27,null,'#111')}
     }
     const index=min(a.glyphs.length-1,Math.floor(progress*a.glyphs.length)),token=a.glyphs[index]
     if(!cache[token]){const img=new Image();img.src=canon[token].asset;img.onload=()=>draw();cache[token]=img}
     if(cache[token].naturalWidth){
       for(const path of wires){
         const p=path(.24+.52*(reduce.matches?.5:progress)),d=min(48,unit*(all?.064:.107))
         circle(g,p.x,p.y,d*.63,'white');g.drawImage(cache[token],p.x-d/2,p.y-d/2,d,d)
       }
     }
     targets=q.map((p,j)=>({...p,id:a.from,local:true,member:p.id,position:j+1}))
     if(room.works)targets.push({work:room.id,x,y,r:.165*unit})
     return
   }
   let nodes=[]
   if(r.multi){
     if(key!==w+'/'+H){maps=network(r.frames,w,H);key=w+'/'+H}
     const prev=maps[e.i-1]
     for(const [id,p] of maps[e.i]){
       const a=prev?.get(id),start=a||prev?.get(p.room.birth)||p
       const step=e.kind==='stage'&&e.i>0?fade:1
       const v={...p,x:mix(start.x,p.x,step),y:mix(start.y,p.y,step),r:mix(a?.r||0,p.r,step)}
       if(!a&&step<1){g.lineWidth=1;circle(g,v.x,v.y,p.r*(.2+step*1.65),null,'rgba(0,0,0,'+(1-step)+')')}
       nodes.push(v)
     }
   }else{
     const rad=unit*.091
     for(const [i,id] of r.people.entries()){
       const angle=(i+.5)*tau/r.people.length-PI/2
       nodes.push({id,x:w/2+cos(angle)*min(w*.37,H*.52),y:H/2+sin(angle)*H*.367,r:rad})
     }
   }
   const by=new Map(nodes.map(p=>[p.id,p]))
   const links=r.messages.slice(0,e.count),energy=new Map()
   for(const d of links){
     const a=by.get(src(d)),b=by.get(dst(d));for(const p of [a,b])if(p)energy.set(p.id,1+(energy.get(p.id)||0))
   }
   if(r.multi){
     for(const link of f.edges){
      const a=by.get(link.from),b=by.get(link.to);if(!a||!b)continue
      const shut=link.kind==='CLOSED'
      g.setLineDash(shut?[2,6]:link.kind==='OPEN'?[]:[6,4])
      line(g,a,b,shut?'#cacaca':hover===a.id||hover===b.id?'#111':'#797979',shut?.75:1,.08)
     }
     g.setLineDash([])
   }else{
     g.setLineDash([1,4]);g.strokeStyle='#aaa';g.lineWidth=.8;g.beginPath();g.ellipse(w/2,H/2,min(w*.37,H*.52),H*.367,0,0,tau);g.stroke();g.setLineDash([])
   }
   for(const [i,d] of links.slice(-65).entries()){
    const a=by.get(src(d)),b=by.get(dst(d))
    if(a&&b&&m!==d)line(g,a,b,'rgba(10,10,10,.20)',.72,.14+.085*sin(i*1.7))
   }
   let works=[]
   if(!r.multi){
    works=centre(g,f.scene,w/2,H/2,unit*.435,t)
    if(e.kind==='stage')for(const art of e.arts){
      const a=by.get(art.actor)
      for(const b of works)if(a&&[...art.new||[],...art.changed||[]].includes(b.work)){
       g.setLineDash([3,5]);line(g,a,b,'#555',1,.1);g.setLineDash([])
      }
    }
   }
   let path,from,to
   if(m){
     from=by.get(src(m));to=by.get(dst(m))
     if(from&&m.signal==='OUTSIDE_K'){
       const d=reduce.matches?.6:progress
       // A receding wave denotes the sender reaching beyond its own boundary.
       // The line here names no destination. Only relays draw actual crossings.
       for(let n=0;n<5;n++){
        const a=(d+n*.20)%1
        const radius=from.r*1.14+a*unit*.46
        g.lineWidth=1.25-.7*a
        circle(g,from.x,from.y,radius,null,'rgba(0,0,0,'+(.53*(1-a))+')')
       }
       if(r.multi){
        let angle=Math.atan2(from.y-H/2,from.x-w/2)+PI
        if(!Number.isFinite(angle))angle=0
        to={x:from.x+cos(angle)*unit*.55,y:from.y+sin(angle)*unit*.55,r:0}
       }else{
       const k=min((w/2-6)/Math.abs(from.x-w/2),(H/2-6)/Math.abs(from.y-H/2))
       to={x:w/2+(from.x-w/2)*k,y:H/2+(from.y-H/2)*k,r:0}
       }
     }
     if(from&&to&&m.signal==='OUTSIDE_K'){
       path=s=>({x:mix(from.x,to.x,s),y:mix(from.y,to.y,s)})
     }else if(from&&to){
       for(let i=-4;i<=4;i++)path=line(g,from,to,'rgba(12,12,12,.54)',.67,.1+.023*i+.04*sin(t*1.5))
       path=line(g,from,to,'black',1.35,.1+.04*sin(t*1.5))
     }
   }
   for(const [i,p] of nodes.entries()){
     if(p.r<2)continue
     if(e.kind==='stage'&&e.births?.some(a=>a.room===p.id)){
       for(let j=0;j<3;j++){
         const d=reduce.matches?.55:(progress+j/3)%1
         g.lineWidth=.85;circle(g,p.x,p.y,p.r*(1.15+d),null,'rgba(0,0,0,'+(1-d)+')')
       }
     }
     const source=from===p,recipient=to===p,artist=e.kind==='stage'&&e.arts?.some(a=>a.actor===p.id)
     const withdrawn=f.status?.[p.id]?.lifecycle==='ABANDONED'
     const amount=energy.get(p.id)||0
     ribbon(g,p,i+1,t,amount,source||artist||hover===p.id,withdrawn&&!source&&!recipient)
     if(source||recipient||hover===p.id||artist||e.kind==='stage'&&e.newRooms.some(n=>n.id===p.id)){
       g.lineWidth=recipient?1.9:.9;circle(g,p.x,p.y,p.r*(1.27+.035*sin(t*3)),null,'#111')
     }
   }
   if(path){
     const d=reduce.matches?.5:progress
     const p=path(m.signal==='OUTSIDE_K'&&r.multi?.24+.7*d:.21+.58*d)
     const token=m.glyphs[Math.min(m.glyphs.length-1,Math.floor(progress*m.glyphs.length))]
     if(token){
      if(!cache[token]){const img=new Image();img.src=canon[token].asset;img.onload=()=>draw();cache[token]=img}
      const img=cache[token],d=min(42,max(24,unit*.077))
      if(img.naturalWidth){circle(g,p.x,p.y,d*.64,'white');g.drawImage(img,p.x-d/2,p.y-d/2,d,d)}
     }
   }
   targets=nodes.concat(works)
 }
 const observer=new ResizeObserver(()=>draw());observer.observe(canvas)
 draw.destroy=()=>{observer.disconnect();for(const img of Object.values(cache))img.onload=null}
 return draw
}
