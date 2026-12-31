importScripts('create.js','tree12.js')
self.onmessage=({data:seed})=>{
 const deck=Deal12.order(seed),agents=seed.match(/../g).map((s,i)=>{
 let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);a.mail=a.memory;return a
 })
 // A/B unembossed, A/B decorative, A/B micro. Thickness, bulk, porosity,
 // grammage, approximate retained handfeel and tensile index within each stock.
 const stock=[[102,6.01,89.2,16.9,100,100],[112,6.71,90.3,16.7,100,100],[101,5.99,89.2,16.9,89,92],[111,6.62,90.2,16.7,87,100],[203,12.01,94.6,16.9,91,90],[258,15.44,95.8,16.7,88,98]]
 const glyphs=new Set(),cl=x=>min(1,max(0,x))
 function evaluate(layers){
 let rows=layers.map(i=>stock[i]),n=rows.length,tot=k=>rows.reduce((s,x)=>s+x[k],0),face=rows[0],thick=tot(0),mass=tot(3)
 let air=rows.reduce((s,x)=>s+x[0]*x[2]/100,0)
 let scores=[(face[4]-87)/13,air/990,tot(5)/400,face[0]<150?1:.35,1-thick/1050,tot(1)/n/16,tot(2)/n/96,rows.filter(x=>x[0]>150).length/n,1-Math.abs(n-3)/2,tot(5)/n/100,1-(n-2)/2,1-mass/82]
 return {layers,thick,mass,air,scores:scores.map(cl)}
 }
 let best=evaluate([0,4]),trace=[],weights=agents.map(a=>.4+a.memory/255),ink=[]
 const utility=x=>x.scores.reduce((s,v,i)=>s+v*weights[i],0)
 for(let round=0;round<24;round++){
 let mail=agents.map(a=>a.mail)
 let proposed=agents.map((a,i)=>{
 let left=mail[(i+11)%12],right=mail[(i+1)%12],w=Deal12.pulse(deck[i],a.memory,left,right)
 let r=execute(a.tape,[a.memory,left,right,Math.round(127*(w+1)),round,Math.round(best.scores[i]*255),best.layers.length,best.layers[0]])
 for(let s of r.steps)for(let o of s.path)glyphs.add(language.names[o.g])
 a.tape=r.next;a.memory=crossWord(a.memory,r.r[2]);a.mail=r.stream.at(-1)
 let v=r.r.concat(r.stream),b=best.layers.slice(),j=v[1]%b.length
 if(v[3]%4===0&&b.length<4)b.push(v[2]%6)
 else if(v[3]%4===1&&b.length>2)b.splice(j,1)
 else b[j]=(v[4]+Math.round(127*(1+w)))%6
 ink[i]=[v[2],v[6],v[7],w,a.mail]
 return evaluate(b)
 })
 // Each voter compares the common slate with its own property, then the group total.
 let votes=proposed.map(()=>0)
 for(let i=0;i<12;i++){
 let k=0,val=-1
 proposed.forEach((x,j)=>{let q=x.scores[i]+.07*utility(x);if(q>val){k=j;val=q}})
 votes[k]+=weights[i]
 }
 let win=votes.indexOf(max(...votes))
 best=proposed[win];trace.push({win,layers:best.layers})
 }
 postMessage({best,trace,deck,ink,stock,count:glyphs.size})
}
