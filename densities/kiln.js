importScripts('create.js','tree12.js')
self.onmessage=({data:{seed,p,index}})=>{
 // A fixed first encounter forms the vessel. Only the repair council draws a fresh seed.
 const clay=p.sig.map(([len,code,degree,factor],i)=>{
 let a=artist(code,i),b=p.sig[(i+11)%12],c=p.sig[(i+1)%12]
 let h=Math.round(127*(1+Deal12.pulse(i,code,b[1],c[1])))
 return execute(bootstrap(a),[len&255,code,degree,Math.round(factor*97)&255,h,b[1],c[1],i]).r
 })
 const deck=Deal12.order(seed),people=seed.match(/../g).map((s,i)=>{let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);return a})
 const encode=s=>p.pool.length?[p.pool.indexOf(s)]:Array.from(s,Number)
 let start=index===10?[1,1]:index===11?[1,1,1,1]:encode(p.bad)
 function test(b){
 if(index===10)return [1,-1].map(x=>b[+(x<0)]*x-Math.abs(x))
 if(index===11)return [[1,0],[0,1]].flatMap(([m,g])=>[b[0]*m+b[1]*g-m,b[2]*m+b[3]*g-m-g])
 return encode(p.fix).map((v,i)=>+(v!==b[i]))
 }
 const score=b=>test(b).reduce((s,e)=>s+Math.abs(e),0)
 let best=start,mail=people.map(a=>a.memory),steps=[],glyphs=new Set()
 for(let n=0;n<5;n++){
 let row=people.map((a,i)=>{
 let left=mail[(i+11)%12],right=mail[(i+1)%12],rule=deck[i]
 let w=Deal12.pulse(rule,a.memory,left,right),h=Math.round(127*(1+w))
 let r=execute(a.tape,[h,left,right,clay[i][n],n,score(best),best[i%best.length]+2,p.sig[i][1]])
 r.steps.forEach(s=>s.path.forEach(o=>glyphs.add(language.names[o.g])))
 a.tape=r.next;a.memory=crossWord(a.memory,r.r[3])
 let v=r.r.concat(r.stream,r.next),b=best.slice(),k=(v[0]+h+i)%b.length
 let digit=(v[1]+h+left)
 b[k]=index>=10?digit%5-2:digit%(p.pool.length||10)
 return {i,rule,w,b,error:score(b),mail:(h+v[5]+score(b))&255}
 })
 let win=row.reduce((a,b)=>a.error<=b.error?a:b)
 if(win.error<score(best))best=win.b
 mail=row.map(x=>x.mail);steps.push({row,best,error:score(best)})
 }
 postMessage({steps,deck,clay,count:glyphs.size,start,error:score(start)})
}
