importScripts('create.js','tree12.js')
self.onmessage=({data:{seed,robot}})=>{
 const deck=Deal12.order(seed),people=seed.match(/../g).map((s,i)=>{let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);return a})
 // Fisher slopes on x >= 0 and x < 0. Robot coefficients for motion and gravity in each channel.
 const start=robot?[1,1,1,1]:[1,1],basis=robot?[[1,0],[0,1]]:[[1],[-1]]
 function residual(b){
 let errors=[]
 for(let [x,g] of basis){
 if(robot)errors.push(b[0]*x+b[1]*g-x,b[2]*x+b[3]*g-(x+g))
 else errors.push(x*b[+(x<0)]-Math.abs(x))
 }
 return errors
 }
 const score=b=>residual(b).reduce((s,e)=>s+Math.abs(e),0)
 let best=start,mail=people.map(a=>a.memory),steps=[],glyphs=new Set()
 for(let n=0;n<5;n++){
 let row=people.map((a,i)=>{
 let left=mail[(i+11)%12],right=mail[(i+1)%12],rule=deck[i]
 let w=Deal12.pulse(rule,a.memory,left,right),h=Math.round(127*(1+w))
 let r=execute(a.tape,[h,left,right,robot?1:0,n,score(best),...Array.from({length:2},(_,j)=>best[(i+j)%best.length]+2)])
 r.steps.forEach(s=>s.path.forEach(o=>glyphs.add(language.names[o.g])))
 a.tape=r.next;a.memory=crossWord(a.memory,r.r[3])
 let v=r.r.concat(r.stream,r.next).slice(0,16),b=best.slice()
 let k=(v[0]+h+i)%b.length
 b[k]=((v[1]+h+left)%5)-2
 if(v[4]%4===0)b[(k+1)%b.length]=v[3]%5-2
 return {i,rule,w,v,b,error:score(b),mail:(h+v[5]+score(b))&255}
 })
 let win=row.reduce((a,b)=>a.error<=b.error?a:b)
 if(win.error<score(best))best=win.b
 mail=row.map(x=>x.mail);steps.push({row,best,error:score(best)})
 }
 postMessage({steps,deck,count:glyphs.size,start,error:score(start)})
}
