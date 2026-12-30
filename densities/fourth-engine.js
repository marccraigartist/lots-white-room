importScripts('create.js','tree12.js')
self.onmessage=({data:seed})=>{
 const deck=Deal12.order(seed),actors=seed.match(/../g).map((s,i)=>{
 let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);a.mail=a.memory;return a
 })
 const seen=new Set(),run=(tape,input)=>{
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
 let pos=actors.map((a,i)=>{
 let t=T*i/12,k=a.memory/255,r=run(a.tape,[a.memory,deck[i],i,0,1,2,3,4]).r
 return [cos(t*(1+deck[0]%3))*.84,sin(t*(1+deck[0]%3))*.84,k*1.7-.85,r[4]/138-.9].map((x,j)=>x+.46*(r[j]/128-1))
 })
 let frames=[],changed=0
 for(let n=0;n<96;n++){
 let t=.138*(n+1)
 let proposed=actors.map((a,i)=>{
 let left=actors[(i+11)%12].mail,right=actors[(i+1)%12].mail
 let w=Deal12.pulse(deck[i],a.memory,left,right),r=run(a.tape,[a.memory,left,right,byte(w),n,...pos[i].slice(0,3).map(byte)])
 let q=pos[i].map((x,j)=>{
 let v=r.stream[(j+1)%r.stream.length]/127.5-1
 return 1.42*Math.tanh((x*.95+.53*v+.19*w+.17*pos[(i+1)%12][(j+1)%4])/1.42)
 })
 let m=Math.max(1,Math.hypot(...q)/1.94);q=q.map(x=>x/m)
 return {q,r,w}
 })
 let shadows=proposed.map(o=>rotate4(o.q,t)),body=pos.map(p=>rotate4(p,t))
 let decisions=proposed.map(({q,r,w},i)=>{
 let a=actors[i],p=pos[i],j=(i+1)%12
 function decide(x){
 let result=execute(r.next,[...x.map(byte),byte(dist(x,body[i])),byte(dist(x,shadows[j])),a.memory,byte(w),r.stream.at(-1)])
 let key=result.stream.reduce((s,v)=>rot(s,1)^v,0)
 return {result,choice:key%5}
 }
 let {result,choice}=decide(shadows[i]),blind=decide(body[i]).choice
 if(choice!==blind)changed++
 for(let s of result.steps)for(let o of s.path)seen.add(o.g)
 let next=p.map((x,k)=>{
 let d=q[k]-x
 return [q[k],x,x-.64*d,x+.76*(q[(k+1)%4]-p[(k+1)%4]),.55*q[k]+.45*proposed[j].q[k]][choice]
 })
 let norm=Math.max(1,Math.hypot(...next)/1.94)
 if(choice===0||choice===1)norm=1
 a.memory=crossWord(a.memory,result.r[2]);a.tape=result.next;a.mail=result.stream.at(-1)
 return {next:next.map(x=>x/norm),choice,blind,w}
 })
 let next=decisions.map(d=>d.next)
 frames.push({pos,next,plan:proposed.map(o=>o.q),decisions})
 pos=next
 }
 postMessage({frames,deck,changed,glyphs:seen.size})
}
