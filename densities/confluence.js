importScripts('create.js','tree12.js')
self.onmessage=({data:seed})=>{

 let rng=Array.from(seed).reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619),2166136261)
 function random(){rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return (rng>>>0)/4294967296}
 const frames=[],bonds=[],seen=new Set(),parent=Array.from({length:144},(_,i)=>i)
 const find=i=>parent[i]===i?i:parent[i]=find(parent[i])
 const run=(tape,input)=>{
 let out=execute(tape,input)
 for(let s of out.steps)for(let o of s.path)seen.add(o.g)
 return out
 }
 const byte=x=>Math.round(127+127*Math.tanh(x)), dist=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]))
 const rotate4=(p,t)=>{
 let [x,y,z,w]=p,a=x*cos(t)+w*sin(t),b=w*cos(t)-x*sin(t)
 let f=2.9/(2.9-b)
 return [a*f,y*f,z*f]
 }
 const rooms=Array.from({length:12},(_,id)=>{
 let seed=Array.from({length:24},()=>Math.floor(random()*16).toString(16)).join('')
 let centre=[(id%4-1.5)*3.45+random()-.5,(Math.floor(id/4)-1)*3.52+random()-.5,random()*2-1]
 const deck=Deal12.order(seed),actors=seed.match(/../g).map((s,i)=>{
 let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);a.mail=a.memory;return a
 })
 let pos=actors.map((a,i)=>{
 let t=T*i/12,k=a.memory/255,r=run(a.tape,[a.memory,deck[i],i,0,1,2,3,4]).r
 return [cos(t*(1+deck[0]%3))*.84,sin(t*(1+deck[0]%3))*.84,k*1.7-.85,r[4]/138-.9].map((x,j)=>x+.46*(r[j]/128-1))
 })

 return {pos,centre,deck,actors}
 })
 function project(points,t,centre){
 return points.map(p=>[...rotate4(p,t).map((x,j)=>x+centre[j]),p[3]])
 }
 function weld(points){
 let groups=new Map()
 parent.forEach((_,i)=>{let k=find(i);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i)})
 for(let group of groups.values())if(group.length>1){
 let common=[0,1,2].map(j=>group.reduce((a,i)=>a+points[i][j],0)/group.length)
 for(let i of group)points[i]=[...common,points[i][3]]
 }
 return points
 }
 let clusters=rooms.map((_,i)=>i),mail=rooms.flatMap(r=>r.actors.map(a=>a.mail)),previous
 for(let n=0;n<96;n++){
 let inputs=mail.slice()
 for(let {i,j} of bonds){inputs[i]=crossWord(inputs[i],mail[j]);inputs[j]=crossWord(inputs[j],mail[i])}
 let t=.138*(n+1)
 let packet=rooms.map(({deck,actors,pos,centre},id)=>{
 let proposed=actors.map((a,i)=>{

 let left=inputs[id*12+(i+11)%12],right=inputs[id*12+(i+1)%12]
 let w=Deal12.pulse(deck[i],a.memory,left,right),r=run(a.tape,[inputs[id*12+i],left,right,byte(w),n,...pos[i].slice(0,3).map(byte)])
 let q=pos[i].map((x,j)=>{
 let v=r.stream[(j+1)%r.stream.length]/127.5-1
 return 1.42*Math.tanh((x*.95+.53*v+.19*w+.17*pos[(i+1)%12][(j+1)%4])/1.42)
 })
 let m=Math.max(1,Math.hypot(...q)/1.94);q=q.map(x=>x/m)
 return {q,r,w}
 })

 return {proposed,plan:project(proposed.map(o=>o.q),t,centre)}
 })
 let plan=packet.flatMap(x=>x.plan)
 // Contacts use free proposed sites in common 3D coordinates, before any camera transform.
 let candidates=[]
 for(let i=0;i<144;i++)for(let j=(Math.floor(i/12)+1)*12;j<144;j++){
 let a=i/12|0,b=j/12|0
 if(clusters[a]===clusters[b])continue
 let d=dist(plan[i].slice(0,3),plan[j].slice(0,3))
 if(d<=.42)candidates.push({i,j,a,b,d,n})
 }
 for(let edge of candidates.sort((x,y)=>x.d-y.d)){
 let {i,j,a,b}=edge,from=clusters[b],to=clusters[a]
 if(from===to)continue
 clusters=clusters.map(c=>c===from?to:c)
 parent[find(i)]=find(j);bonds.push(edge)
 }
 weld(plan)
 let pos=previous||rooms.flatMap(r=>project(r.pos,0,r.centre))
 let choices=[]
 rooms.forEach((room,id)=>{
 let {actors,pos,centre}=room,{proposed}=packet[id]
 let shadows=plan.slice(id*12,id*12+12).map(p=>p.slice(0,3).map((x,j)=>x-centre[j])),body=pos.map(p=>rotate4(p,t))
 let decisions=proposed.map(({q,r,w},i)=>{
 let a=actors[i],p=pos[i],j=(i+1)%12
 function decide(x){
 let result=execute(r.next,[...x.map(byte),byte(dist(x,body[i])),byte(dist(x,shadows[j])),a.memory,byte(w),r.stream.at(-1)])
 let key=result.stream.reduce((s,v)=>rot(s,1)^v,0)
 return {result,choice:key%5}
 }
 let {result,choice}=decide(shadows[i])
 for(let s of result.steps)for(let o of s.path)seen.add(o.g)
 let next=p.map((x,k)=>{
 let d=q[k]-x
 return [q[k],x,x-.64*d,x+.76*(q[(k+1)%4]-p[(k+1)%4]),.55*q[k]+.45*proposed[j].q[k]][choice]
 })
 let norm=Math.max(1,Math.hypot(...next)/1.94)
 if(choice===0||choice===1)norm=1
 a.memory=crossWord(a.memory,result.r[2]);a.tape=result.next;a.mail=result.stream.at(-1)
 return {next:next.map(x=>x/norm),choice,w}
 })
 let next=decisions.map(d=>d.next)

 room.pos=next;choices.push(...decisions.map(d=>d.choice))
 })
 // Free groups drift together as rigid groups. A joined pair keeps its separation.
 let groups=new Set(clusters)
 if(groups.size>1){
 for(let g of groups){
 let members=rooms.filter((_,i)=>clusters[i]===g)
 let best=Infinity,target
 for(let r of members)rooms.forEach((o,j)=>{
 if(clusters[j]===g)return
 let d=dist(o.centre,r.centre)
 if(d<best){best=d;target=r.centre.map((x,k)=>o.centre[k]-x)}
 })
 for(let r of members)r.centre=r.centre.map((x,k)=>x+target[k]*Math.min(.17,.142/best)/Math.sqrt(members.length))
 }
 }
 let next=weld(rooms.flatMap(r=>project(r.pos,t,r.centre)))
 frames.push({pos,next,plan,choices,count:bonds.length})
 previous=next
 mail=rooms.flatMap(r=>r.actors.map(a=>a.mail))
 }
 postMessage({frames,bonds,decks:rooms.map(r=>r.deck),glyphs:seen.size})
}
