importScripts('create.js')
function borough(seed){
 let people=seed.match(/../g).map((s,i)=>{let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);a.mail=a.memory;return a})
 let plots=[],history=[]
 const d=(a,b)=>hypot(a.x-b.x,a.y-b.y)
 function add(i,v,n){
 let best=-1,p
 for(let k=0;k<8;k++){
 let x=19*((v[k]+k*53+i*31)%256/256-.5),y=13*((v[8+k]+k*71+i*13)%256/256-.5)
 let dist=plots.length?min(...plots.map(o=>d({x,y},o))):1
 if(dist>best){best=dist;p={x,y,i,n,id:plots.length,v}}
 }
 plots.push(p)
 }
 people.forEach((a,i)=>add(i,a.tape,0))
 for(let n=1;n<=5;n++){
 let old=people.map(a=>a.mail),row=people.map((a,i)=>{
 let p=plots[plots.length-12+i],near=plots.filter(o=>o!==p).sort((u,v)=>d(u,p)-d(v,p)).slice(0,6)
 let q=execute(a.tape,[a.memory,n,...near.map(o=>old[o.i]^Math.round(d(o,p)*9)&255)])
 a.memory=crossWord(a.memory,q.r[3]);a.mail=q.stream.at(-1);a.tape=q.next
 let v=q.r.concat(q.stream,q.next).slice(0,20)
 if(n===1)p.v=v
 return {i,v,near:near.map(o=>o.id),glyphs:q.steps.flatMap(s=>s.path.map(o=>language.names[o.g]))}
 })
 history.push(row)
 if(n<5)row.forEach(o=>add(o.i,o.v,n))
 else row.forEach(o=>plots[48+o.i].v=o.v)
 }
 for(let p of plots){
 let poly=[[-10,-7],[10,-7],[10,7],[-10,7]]
 for(let b of plots)if(b!==p){
 let h=([x,y])=>(x-(p.x+b.x)/2)*(b.x-p.x)+(y-(p.y+b.y)/2)*(b.y-p.y)
 let cut=[]
 poly.forEach((a,k)=>{
 let c=poly[(k+1)%poly.length],f=h(a),g=h(c)
 if(f<=0)cut.push(a)
 if((f<=0)!=(g<=0))cut.push(a.map((x,j)=>x+(c[j]-x)*f/(f-g)))
 })
 poly=cut
 }
 p.poly=poly;p.near=plots.filter(q=>q!==p).sort((u,v)=>d(u,p)-d(v,p)).slice(0,6).map(q=>q.id)
 let components=[p,...p.near.slice(0,2).map(k=>plots[k])]
 let rank=0,scale=0,shift=0,euler=1
 for(let {v} of components){
 let m=1+v[1]%3,z=.45+v[2]/256,x=v[3]/128-1
 rank+=m;scale+=m*z*2**(-x);shift+=m*(z+x);euler*=(1-z*.42)**m
 }
 p.math=[rank,scale/rank,shift/rank,euler]
 }
 return {plots,history}
}
self.onmessage=e=>self.postMessage(borough(e.data))
