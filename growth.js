// Imprint is a drawing score only. A glyph picks a neighbourhood on a closed
// filament. Neighbours are linked by springs; more distant folds repel at close range.
// Precomputed prefixes make the score reproducible when paused, skipped or rewound.
import {size} from './etching.js'
const {sin,cos,hypot,min,max,PI,floor}=Math,TAU=2*PI
function ring(){
 return Array.from({length:22},(_,i)=>[20*cos(i*TAU/22),20*sin(i*TAU/22)])
}
function settle(P,steps){
 const count=P.length,dx=new Float64Array(count),dy=new Float64Array(count)
 const bins=new Map(),nextSlot=new Int32Array(count)
 for(let cycle=0;cycle<steps;cycle++){
  for(let i=0;i<count;i++){
   const [x,y]=P[i],prev=P[(i+count-1)%count],next=P[(i+1)%count]
   dx[i]=.12*(prev[0]+next[0]-2*x)-.0026*x
   dy[i]=.12*(prev[1]+next[1]-2*y)-.0026*y
  }
  // A spatial grid keeps the neighbourhood test local, including on long replays.
  bins.clear()
  for(let i=0;i<count;i++){
   const a=P[i],cell=floor(a[0]/25)+8192*floor(a[1]/25)
   for(let r=-1;r<=1;r++){
    for(let c=-1;c<=1;c++){
     let j=bins.get(cell+c+8192*r)??-1
     for(;j>=0;j=nextSlot[j]){
      const b=P[j],x=a[0]-b[0],y=a[1]-b[1],d2=x*x+y*y
      if(d2>=625)continue
      const length=Math.sqrt(d2)||.001,span=min(i-j,count-i+j)
      const force=span===1?.34*(6.4-length):span===2?.09*max(0,13-length):.108*(25-length)
      const fx=force*x/length,fy=force*y/length
      dx[i]+=fx;dx[j]-=fx;dy[i]+=fy;dy[j]-=fy
     }
    }
   }
   nextSlot[i]=bins.get(cell)??-1;bins.set(cell,i)
  }
  for(let i=0;i<count;i++){P[i][0]+=dx[i];P[i][1]+=dy[i]}
 }
}
function unfold(P,code,k){
 const n=P.length,ix=floor(n*((code*.61803398875+k*.0217)%1))
 const a=P[ix],b=P[(ix+1)%n],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2
 const norm=hypot(a[0]-b[0],a[1]-b[1])||1,side=code%3===0?-1:1
 const u=(b[1]-a[1])/norm*side,v=(a[0]-b[0])/norm*side
 if(n<348){
  P.splice(ix+1,0,[x+u*2.7,y+v*2.7])
 }else{
  // Keep the mesh bounded. Later signs still displace local arcs.
  for(let j=-6;j<=6;j++){
    const pt=P[(ix+n+j)%n],s=4.5*cos(j*PI/13);pt[0]+=u*s;pt[1]+=v*s
  }
 }
 settle(P,n<180?9:n<348?5:1)
}
function close(g,p){
 const end=p[p.length-1]
 g.beginPath();g.moveTo((p[0][0]+end[0])/2,(p[0][1]+end[1])/2)
 for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];g.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}
 g.closePath()
}
export function growth(canvas){
 const copy=p=>Float32Array.from(p.flat())
 let codes=[],q=ring(),cache=[copy(q)],angle=0,drag,frame,active=false,progress=0
 function score(t){
   const n=Math.ceil(t)
   while(cache.length<=n){
     let i=cache.length-1
     unfold(q,codes[i],i)
     cache.push(copy(q))
   }
   const expand=values=>Array.from({length:values.length/2},(_,i)=>[values[i*2],values[i*2+1]])
   if(!n||n===t)return expand(cache[n])
   const prev=expand(cache[n-1]),after=expand(cache[n]),ix=floor(prev.length*((codes[n-1]*.61803398875+(n-1)*.0217)%1))
   const s=t-n+1
   return after.map(([x,y],k)=>{
      const a=prev[after.length===prev.length?k:k<=ix?k:k-1]
      return [a[0]+(x-a[0])*s,a[1]+(y-a[1])*s]
   })
 }
 function draw(now){
  frame=0;if(!active)return

  const {w,h,g}=size(canvas)
  if(!w||!h)return
  const theta=angle+progress*.004,s=sin(theta),c=cos(theta),t=progress*.024
  const points=score(progress),n=points.length
  let l=Infinity,r=-Infinity,b=-Infinity,a=Infinity
  const path=points.map(([x,y],i)=>{
    const u=x*c-y*s,v=y*c+x*s
    const X=u+.99*sin(v*.065+t),Y=v+1.2*cos(u*.067+t*.8)
    l=min(l,X);r=max(r,X);a=min(a,Y);b=max(b,Y)
    return [X,Y]
  })
  const scale=min(w/(r-l+26),h/(b-a+26))*(.55+.42*(1-Math.exp(-progress/45)))
  g.save();g.translate(w*.5,h*.50);g.scale(scale,scale);g.translate(-(r+l)*.5,-(a+b)*.5)
  const normals=path.map((p,i)=>{
    const a=path[(i+n-1)%n],b=path[(i+1)%n],x=b[0]-a[0],y=b[1]-a[1],d=hypot(x,y)||1
    return [y/d,-x/d]
  })
  // Offset curves trace both sides of the same growing boundary.
  const layers=min(47,Math.round(8+scale*5))
  g.strokeStyle='#090909';g.lineWidth=.74/scale
  for(let j=0;j<=layers;j++){
    const z=j/layers
    const p=path.map(([x,y],i)=>{
     const wave=i/n*TAU,amp=7.6+2*sin(wave*5+t*.83)+.9*cos(wave*11-t)
     const o=amp*cos(z*PI)+1.5*sin(3*wave+t+z*TAU)
     return [x+normals[i][0]*o,y+normals[i][1]*o]
    })
    close(g,p);g.globalAlpha=.45+.54*(.5+.5*cos(z*TAU));g.stroke()
  }
  g.globalAlpha=1;g.fillStyle='black'
  for(let i=0;i<n;i++){
    const p=path[i],normal=normals[i]
    for(let j=0;j<5;j++){
     const rad=(10+6*sin(i*1.59+j*.8)**2)*(j%2?1:-1)
     g.beginPath();g.arc(p[0]+normal[0]*rad,p[1]+normal[1]*rad,(.48+.45*sin(i*2.35+j)**2)/scale,0,TAU);g.fill()
    }
  }
  g.restore()
 }
 function request(){if(active&&!frame)frame=requestAnimationFrame(draw)}
 canvas.onpointerdown=e=>{drag=[e.clientX,angle];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(drag){angle=drag[1]+(e.clientX-drag[0])*.012;request()}}
 canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null}
 canvas.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){angle+=e.key==='ArrowLeft'?-.2:.2;request();e.preventDefault()}}
 new ResizeObserver(request).observe(canvas)
 return {set active(v){active=v;request()},
 setCodes(arr){codes=arr;q=ring();cache=[copy(q)];progress=0},
 at(n){if(progress!==n){progress=min(codes.length,max(0,n));request()}}}
}
