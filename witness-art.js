import {layout} from './witness-layout.js?v=32'
import {size} from './etching.js?v=24'

const {PI,sin,cos,min,max,hypot}=Math, TAU=2*PI
const limit=(v,a,b)=>min(b,max(a,v))
const plus=(a,b,t=1)=>({x:a.x+b.x*t,y:a.y+b.y*t})
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
const polar=(a,r,t)=>plus(a,{x:cos(t),y:sin(t)},r)
const direction=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
const normal=(a,b)=>{const d=hypot(b.x-a.x,b.y-a.y)||1;return {x:(a.y-b.y)/d,y:(b.x-a.x)/d}}
const rot=i=>TAU*i*0.61803398875
// One shared texture, with SVGs rasterised at several native pixel sizes.
// This keeps fine strokes visible without switching textures for every sign.
let texture
export function loadPrints(canon){
 if(texture)return texture
 const entries=Object.entries(canon)
 const page=document.createElement('canvas')
 page.width=1024;page.height=Math.ceil(entries.length/4)*98
 const ctx=page.getContext('2d')
 texture=Promise.all(entries.map(([key,v],i)=>new Promise((resolve,reject)=>{
    const img=new Image()
    img.onload=()=>{
      const formats=[]
      let x=i%4*256,y=Math.floor(i/4)*98
      for(const px of [6,9,13,18,26,36,52,76]){
        const h=Math.round(px*29/28)
        ctx.drawImage(img,x,y,px,h)
        if(px<=13)ctx.drawImage(img,x,y,px,h)
        formats.push({page,x,y,px,h})
        x+=px+2
      }
      resolve([key,formats])
    }
    img.onerror=()=>reject(Error('Missing glyph '+key))
    img.src=v.asset
 }))).then(Object.fromEntries).catch(err=>{texture=null;throw err})
 return texture
}
function cubic(a,b,c,d,t){
 const q=1-t,s=q*q*q,u=3*q*q*t,v=3*q*t*t,z=t*t*t
 return {x:s*a.x+u*b.x+v*c.x+z*d.x,y:s*a.y+u*b.y+v*c.y+z*d.y}
}
function bow(a,b,lift){
 const n=normal(a,b)
 return [a,plus(mix(a,b,.32),n,lift),plus(mix(a,b,.68),n,lift),b]
}
function slot(p,roster,actor){
 const i=roster.indexOf(actor)
 return i<0?p:polar(p,p.r*.81,TAU*i/roster.length-PI/2)
}
function local(p,roster,m){
 const a=slot(p,roster,m.actor),q=direction(p,a),r=p.r
 if(m.type==='out'){
   const angle=a===p?rot(m.order):q+.94
   return [a,polar(p,.46*r,angle-1.8),polar(p,.81*r,angle-.62),polar(p,r,angle)]
 }
 if(m.signal===m.actor){
  return [a,polar(p,.85*r,q-1.14),polar(p,.85*r,q+1.14),a]
 }
 if(m.signal==='ALL'){
   const angle=a===p?rot(m.order):q
   return [a,polar(p,1.25*r,angle+1.65),polar(p,1.14*r,angle+3.4),polar(p,r*.82,angle+4.68)]
 }
 const b=slot(p,roster,m.signal)
 // A curved path between the actual two roster positions. Bias tangential
 // routes inward and long chords away from the room number.
 const side=(p.x-(a.x+b.x)/2)*(a.y-b.y)+(p.y-(a.y+b.y)/2)*(b.x-a.x)
 const dist=hypot(b.x-a.x,b.y-a.y)
 return bow(a,b,(dist<1.27*r?(side>=0?1:-1):(side>=0?-1:1))*r*(.34+.22*(.5+.5*sin(rot(m.order)))))
}
function portals(s,p){
 const unique=[...new Set(s.arrivals.map(m=>m.from))]
 return new Map(unique.map((id,i)=>{
  const slots=s.rosters.get(p.id)?.length||1
  const q=polar(p,p.r*1.34,TAU*(i/unique.length+.5/slots)-PI/2)
  return [id,{...q,r:limit(p.r*.075,9,17)}]
 }))
}
// A cross-room arc is generated exclusively for a confirmed delivery.
// The outward original ends on its own membrane, even for pending routes.
function crossing(a,b,ordinal,world){
 const r=max(a.r,b.r),angle=direction(a,b)
 if(!world){
   const first=polar(a,.94*a.r,angle),last=polar(b,.95*b.r,angle+PI)
   return bow(first,last,(.26+.15*ordinal)*r)
 }
 const {w,h,obstacles}=world
 const mid={x:w/2,y:h/2}
 const near=normal(a,b),centre=mix(a,b,.5)
 const inner=(mid.x-centre.x)*near.x+(mid.y-centre.y)*near.y
 const large=min(a.r,b.r)>r*.85
 // Vary the arch so opposite directions and repeated copies have separate lanes.
 const sign=inner>=0?1:-1
 const aim=large?(inner>=0?2.15:1.48)+ordinal*.5:.95+ordinal*.46
 let best,least=Infinity
 for(const side of [sign,-sign])for(const lift of [aim,aim+.5,aim-.42,.55,.25]){
  const tilt=side*min(.88,.18+.33*lift)
  const first=polar(a,.98*a.r,angle+tilt),last=polar(b,.98*b.r,angle+PI-tilt)
  const path=bow(first,last,r*side*lift)
  let cost=Math.abs(lift-aim)*.29+(side===sign?0:.6)
  for(let j=1;j<18;j++){
    const p=cubic(...path,j/18)
    cost+=max(0,(.32*r-min(p.x,w-p.x,p.y,h-p.y))/r)*6
    cost+=max(0,(1.4*r-hypot(p.x-mid.x,p.y-mid.y))/r)*6
    for(const other of obstacles)if(other!==a&&other!==b)
     cost+=max(0,(other.r+.2*r-hypot(p.x-other.x,p.y-other.y))/r)*3
    if(cost>least)break
  }
  if(cost<least){least=cost;best=path}
 }
 return best
}
export function scorePaths(s,map,focus,world){
 const portalsById=focus?portals(s,map.get(focus)):null
 const used=new Map()
 return s.tracks.map(m=>{
  let path,r
  if(m.type==='arrival'){
   const a=focus?portalsById.get(m.from):map.get(m.from),b=map.get(m.to)
   const k=m.from+'-'+m.to,ix=used.get(k)||0
   used.set(k,ix+1)
   path=crossing(a,b,ix,focus?null:world)
   r=max(a.r,b.r)
  }else{
   const p=map.get(m.from)
   path=local(p,s.rosters.get(m.from)||[],m);r=p.r
  }
  let distance=0
  const points=[path[0]]
  for(let j=1;j<=72;j++){
   const a=points.at(-1),b=cubic(...path,j/72)
   distance+=hypot(b.x-a.x,b.y-a.y)
   points.push(b)
  }
  const id=m.type==='arrival'?m.delivery+77:m.order
  const scale=m.type==='arrival'?(focus?1.24:1.72):m.type==='out'?1.23:1
  const head=limit(r*(focus?.126:.252),focus?15:7.2,focus?29:17)*scale
  const small=limit(distance/(m.glyphs.length*.9),head*.48,head*.88)
  return {m,path,points,head,small,id,period:3.7+.87*sin(rot(id))+(focus?1:0)}
 })
}
function line(g,path){
 const [a,b,c,d]=path
 g.beginPath();g.moveTo(a.x,a.y);g.bezierCurveTo(b.x,b.y,c.x,c.y,d.x,d.y);g.stroke()
}
function disc(g,p,r,fill,stroke,width=.8){
 g.beginPath();g.arc(p.x,p.y,r,0,TAU)
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
}
function label(g,p,text,font,halo=false){
 g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#101010'
 if(halo){g.strokeStyle='white';g.lineWidth=2.7;g.strokeText(text,p.x,p.y+.65)}
 g.fillText(text,p.x,p.y+.65)
}
function membrane(g,p,t,focus=false){
 const {x,y,r,id}=p,seed=rot(Number(id)),n=focus?16:r>22?9:5,steps=focus?150:70
 // An etched, gently breathing boundary. Its pulses are exhibition time.
 for(let j=0;j<n;j++){
   const v=j/(n-1),phase=seed+.58*t+v*3.3
   g.beginPath()
   for(let i=0;i<steps;i++){
    const a=i*TAU/steps,b=a+.025*sin(3*a+phase)
    const radius=r*((.88+.098*v)+.036*sin(a*3+phase)+.022*sin(5*a-seed+t*.32)+.015*sin(7*a+phase*1.15))
    const X=x+radius*cos(b),Y=y+radius*sin(b)
    if(i===0)g.moveTo(X,Y);else g.lineTo(X,Y)
   }
   g.closePath()
   if(!j){g.fillStyle='#fff';g.fill()}
   g.lineWidth=j===n-1?(focus?1.1:.88):(focus?.55:.47)
   g.strokeStyle=j===n-1?'#171717':focus?'#626262':'#838383';g.stroke()
 }
}
function stream(g,v,t,prints,large,dpi){
 const {m,id,period,points,head,small}=v
 const count=m.glyphs.length,turn=t/period+((.618034*id)%1)
 // The leading sign trails its full phrase. Looping is one repeated view,
 // never an additional send. Dense phrases split into fine parallel strands.
 for(let j=0;j<count;j++){
   const u=(turn+1-j/count)%1,where=u*72,ix=Math.floor(where),a=points[ix],b=points[ix+1]
   const density=count>=8?1:0,spread=small*density*(count>20?1.38:.68)
   const offset=spread*sin(PI*u)*sin(j*2.39996+.78*t+id)
   const p=plus(mix(a,b,where-ix),normal(a,b),offset)
   const power=j===0?1:.25+.75*(.5+.5*cos(j*2.4+id+t*1.6))**3
   const w=j?small*(.84+.35*power):head
   if(j===0&&w>=9)disc(g,p,w*.42,'rgba(255,255,255,.93)')
   g.globalAlpha=j?(large?.69:.58)+power*.31:1
   const target=w*dpi
   const im=prints[m.glyphs[j]][target<7?0:target<11?1:target<15?2:target<22?3:target<31?4:target<45?5:target<64?6:7]
   g.drawImage(im.page,im.x,im.y,im.px,im.h,p.x-w/2,p.y-w*29/56,w,w*29/28)
 }
 g.globalAlpha=1
}
export function field(canvas,show,prints,onRoom){
 let shape='',map,targets=[],paths=[],focus=null,s,peers
 function render(score,room,t,age){
  const {g,w,h}=size(canvas,2.5)
  if(!w||!h)return
  const dpi=min(2.5,devicePixelRatio||1)
  const key=w+'x'+h
  if(shape!==key||focus!==room||s!==score){
   s=score;focus=room;shape=key
   if(focus){
    const p={x:w/2,y:h/2,r:min(w,h)*(s.arrivals.length?.336:.389),id:focus}
    map=new Map([[focus,p]]);peers=portals(s,p)
   }else{
    map=layout(show,w,h)
    for(const [id,p] of map)p.id=id
   }
   targets=s.stage.frame.rooms.filter(r=>!focus||r.id===focus).map(r=>map.get(r.id))
   paths=scorePaths(s,map,focus,{w,h,obstacles:targets})
  }
  const zoom=!!focus
  const add=new Set(s.stage.added.map(a=>a.id))
  const progress=1-(1-limit(age/1.65,0,1))**3
  const positioned=p=>{
    if(zoom||!add.has(p.id)||progress>=1)return p
    const r=s.stage.added.find(a=>a.id===p.id),parent=map.get(r.birth)||p
    return {...mix(parent,p,progress),id:p.id,r:p.r*progress}
  }
  if(!zoom){
   const links=new Set()
   for(const e of s.stage.frame.edges){
    const k=[e.from,e.to].sort().join('/')
    if(links.has(k))continue
    links.add(k)
    const a=positioned(map.get(e.from)),b=positioned(map.get(e.to))
    g.lineWidth=.72;g.strokeStyle='#aaa'
    line(g,bow(a,b,.065*min(a.r,b.r)))
   }
  }
  for(const p of targets){
   const q=positioned(p)
   if(q.r<1)continue
   membrane(g,q,t,zoom)
  }
  for(const v of paths){
   g.lineWidth=zoom?.95:v.m.type==='arrival'?.93:.65
   g.strokeStyle=v.m.type==='arrival'?'#494949':v.m.type==='out'?'#888':'#b9b9b9'
   if(v.m.type==='out')g.setLineDash([2,3])
   line(g,v.path)
   if(v.m.type==='out')g.setLineDash([])
  }
  for(const v of paths)stream(g,v,t,prints,zoom,dpi)
  if(zoom)for(const [id,p] of peers){
    disc(g,p,p.r,'#fff','#111')
    label(g,p,id,'500 '+max(10,p.r*.88)+'px monospace')
  }
  for(const orig of targets){
   const p=positioned(orig)
   if(p.r<4)continue
   const roster=s.rosters.get(p.id)||[]
   for(const actor of roster){
    const a=slot(p,roster,actor)
    disc(g,a,zoom?limit(p.r*.018,2.4,4.5):limit(p.r*.045,1,2.8),'#101010','#fff',zoom?1.1:.55)
    if(zoom){
     const pos=polar(p,p.r*1.14,direction(p,a)),font=limit(p.r*.084,10,14)
     label(g,pos,actor.replace('LOTS-','').replace('-', '·'),'500 '+font+'px monospace',true)
    }
   }
   if(!zoom){
     const font=limit(p.r*.36,9,16)
     disc(g,p,min(.69*p.r,font*.93),'rgba(255,255,255,.97)')
     label(g,p,p.id,'600 '+font+'px Arial')
   }
  }
  if(!zoom){
   const mid={x:w/2,y:h/2}
   const gap=min(...targets.map(p=>hypot(p.x-mid.x,p.y-mid.y)-1.1*p.r))
   if(gap>35){
    const scale=min(1.25,gap/76)
    label(g,{...mid,y:mid.y-scale*8},String(s.sends.length),'600 '+(scale*53)+'px Arial')
    label(g,{...mid,y:mid.y+scale*29},s.sends.length===1?'MESSAGE':'MESSAGES','500 '+max(10,scale*12)+'px monospace')
   }
  }
 }
 function hit(e){
   const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top
   let best=null,dist=Infinity
   for(const p of targets){
    const d=hypot(x-p.x,y-p.y)
    if(d<max(20,p.r*1.08)&&d<dist){best=p.id;dist=d}
   }
   return best
 }
 canvas.onclick=e=>{const id=hit(e);if(focus||id)onRoom(focus?null:id)}
 canvas.onpointermove=e=>{canvas.style.cursor=focus?'zoom-out':hit(e)?'zoom-in':'default'}
 return {render,destroy(){canvas.onclick=canvas.onpointermove=null}}
}
