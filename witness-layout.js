// A single plate for the whole chapter. Only the renderer reveals new rooms.
// Use equal distances along a rounded orbit so every original room has space,
// even on a wide canvas. Smaller satellites grow from their recorded origin.
const {cos,sin,PI,sign,min,max,hypot}=Math, tau=2*PI
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
function orbit(n,rx,ry){
 const samples=[],out=[]
 let total=0
 // A slightly squared ellipse leaves the corners for the second generation.
 const shape=x=>sign(x)*Math.abs(x)**.78
 for(let i=0;i<=240;i++){
   const t=tau*i/240,p={x:rx*shape(sin(t)),y:-ry*shape(cos(t))}
   if(i)total+=dist(samples[i-1],p)
   samples.push({...p,s:total})
 }
 let j=1
 for(let i=0;i<n;i++){
   const s=total*i/n
   while(samples[j].s<s)j++
   const a=samples[j-1],b=samples[j],f=(s-a.s)/(b.s-a.s)
   out.push({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f})
 }
 return out
}
export function layout(show,w,h){
 const rooms=show.allRooms
 if(!rooms.length||w<=0||h<=0)return new Map()
 // Keep horizontal and vertical branches close enough to read in panorama.
 const width=min(w,h*2.05),height=min(h,w*2.05)
 const points=plate(rooms,width,height,min(1,Math.sqrt(42/rooms.length)))
 for(const p of points.values()){
    p.x+=(w-width)/2
    p.y+=(h-height)/2
 }
 return points
}
function plate(rooms,width,height,scale,retries=3){
 const ids=new Set(rooms.map(r=>r.id))
 const roots=rooms.filter(r=>!ids.has(r.birth))
 if(!roots.length)roots.push(rooms[0])
 const n=roots.length,W=width/2,H=height/2
 let lo=0,hi=min(W,H)/5.38,ring
 // Find the largest orbit that leaves both the spaces between rooms
 // and an outer gallery around the perimeter.
 for(let i=0;i<11;i++){
   const r=(lo+hi)/2
   const points=orbit(n,W-2.35*r,H-2.35*r)
   if(points.some((p,j)=>points.slice(0,j).some(q=>dist(p,q)<r*2.52)))hi=r
   else {lo=r;ring=points}
 }
 const R=(lo||hi)*scale,children=new Map(),points=new Map()
 ring??=orbit(n,W-R*2.35,H-R*2.35)
 for(const room of rooms){
   if(!children.has(room.birth))children.set(room.birth,[])
   children.get(room.birth).push(room)
 }
 const count=id=>children.get(id)?.length||0
 roots.forEach(({id},i)=>points.set(id,{x:W+ring[i].x,y:H+ring[i].y,r:R}))
 // Keep branches with descendants together. Prefer the negative space
 // inside the ring for longer branches, leaving the perimeter for leaves.
 const queue=roots.slice().sort((a,b)=>count(b.id)-count(a.id))
 for(let i=0;i<queue.length;i++){
   const id=queue[i].id,p=points.get(id)
   const sub=(children.get(id)||[]).slice().sort((a,b)=>count(b.id)-count(a.id))
   const q=queue[i].birth&&points.get(queue[i].birth)
   const aim=q?Math.atan2(p.y-q.y,p.x-q.x):Math.atan2(p.y-H,p.x-W)
   const branches=sub.filter(c=>count(c.id)>0).length
   for(const [j,c] of sub.entries()){
     if(points.has(c.id))continue
     const r=R*.43
     const preferred=aim+(j<branches?PI+.78*(j-(branches-1)/2):.78*(j-(sub.length+branches-1)/2))
     let best=null,loss=Infinity
     for(let k=0;k<48;k++){
       const a=preferred+k*tau/48,d=p.r+r+R*.49
       const x=p.x+d*cos(a),y=p.y+d*sin(a)
       const gap=min(x,width-x,y,height-y)-1.04*r
       let cost=.17*(1-cos(a-preferred))+8*max(0,.20-gap/R)**2
       cost+=10*max(0,2.05+(1.04*r-hypot(x-W,y-H))/R)**2
       for(const v of points.values()){
          if(v===p)continue
          const sep=(Math.sqrt((x-v.x)**2+(y-v.y)**2)-1.04*(r+v.r))/R
          cost+=14*max(0,.41-sep)**2
          if(cost>=loss)break
       }
       if(cost<loss){loss=cost;best={x,y,r}}
     }
     points.set(c.id,best)
     queue.push(c)
   }
 }

 // Enforce clearance at dense junctions without breaking the primary orbit.
 const all=[...points.values()],circle={x:W,y:H,r:R*1.83}
 const pairs=[]
 for(let i=n;i<all.length;i++){
   pairs.push([all[i],circle,0])
   for(let j=0;j<i;j++)pairs.push([all[i],all[j],j<n?0:.5])
 }
 const pad=R*.18
 for(let step=0;step<50;step++){
   let loss=0
   for(const [a,b,share] of pairs){
     const D=(a.r+b.r)*1.04+R*.33
     const x=a.x-b.x,y=a.y-b.y,ds=x*x+y*y
     if(ds>=D*D)continue
     const d=Math.sqrt(ds)||.001,v=D/d-1
     loss=max(loss,D-d)
     a.x+=x*v*(1-share);a.y+=y*v*(1-share)
     if(share){b.x-=x*v*share;b.y-=y*v*share}
   }
   for(let i=n;i<all.length;i++){
     const a=all[i],m=a.r*1.04+pad
     a.x=max(m,min(width-m,a.x));a.y=max(m,min(height-m,a.y))
   }
   if(step>0&&loss<.025)break
 }
 // If a later chapter has much denser families, allow another fitting pass.
 if(retries&&pairs.some(([a,b])=>b!==circle&&dist(a,b)<(a.r+b.r)*1.04+R*.135))
   return plate(rooms,width,height,scale*.88,retries-1)
 return points
}
