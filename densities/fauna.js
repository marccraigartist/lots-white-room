importScripts('create.js')
function field(evidence,keys,lang=true,avoid=-1){
 const second=Array.isArray(evidence)
 if(second&&!evidence.length)return null
 const agents=Array.from(keys,(k,i)=>{let a=artist(k,i);a.tape=bootstrap(a);a.mail=k;return a})
 let log=[],stress=0,marks=[]
 for(let t=0;t<12;t++){
 const old=agents.map(a=>a.mail),m=second?evidence[t%evidence.length]:null
 const sense=m?[m.x,m.y,m.w,m.r].map(v=>Math.round(v)&255):[stress,t,marks.length,log.at(-1)?.[0].out[0]||0]
 let row=agents.map((a,i)=>{
 let peer=(i+1+a.memory%11)%12
 let q=execute(a.tape,[a.memory,old[peer],i,t,...sense])
 a.tape=q.next;a.memory=crossWord(a.memory,q.r[0]);a.mail=q.stream.at(-1)
 return {peer,out:q.r,g:q.steps.flatMap(s=>s.path.map(x=>language.names[x.g]))}
 })
 log.push(row)
 stress=(row.reduce((s,o)=>s+o.out[1],stress))%256
 if(stress>174)marks.push(4+t*3)
 }
 function signal(n,k){return log[n%12].reduce((s,o)=>s+o.out[k],Math.floor(n/12)*log[n%12][k].out[(k+1)%8])%256/256}
 const genes=arr(12,i=>signal(i,0))
 function model(kind,g){
 let [bend,wave,bell,bulk,fins,veil,snout,tail,horn,spots,legs,coil]=g
 let branches=kind===2?3+Math.floor(legs*6):1
 let body=arr(branches===1?41:branches*8,i=>{
 let u=branches===1?i/40:i%8/7,phase=u*PI*(1+wave*2)
 let x=(u-.5)*704,y=(bend*122-61)*sin(phase)+32*cos(phase*1.4+coil*5)
 let w=8+(38+bulk*93)*sin(PI*(.01+.98*u)**(.55+bell))**1.35*(1-.47*u)
 let r=signal(i,4),z=60*sin(phase+1)*(coil-.5)*2
 if(kind===1){
 let q=u*(1.2+wave)*2*PI+coil*6,R=9+184*u**1.7
 x=R*cos(q);y=R*sin(q);w=5+(44+bulk*19)*u*u;z=55*u
 }else if(kind===2){
 let q=2*PI*Math.floor(i/8)/branches+coil*4+(wave-.5)*u*2,R=26+u*(135+55*bend)
 x=R*cos(q)*(1+bell*.48);y=R*sin(q);w=7+(18+26*bulk)*(1-u);z=36*sin(q+u*3)
 }else if(kind===3||kind===4){
 x=(u-.5)*(300+170*coil);y*=.2;w=13+(kind===3?66:28)*sin(PI*u**(.5+bell))*(.63+.76*bulk)
 }else if(kind===5){
 let q=PI*(u-.5);x=sin(q)*(150+125*bend);y=25-(116+wave*84)*cos(q);w=14+bulk*24;z=60*cos(q)
 }else if(kind===6){
 y=(92+63*bulk)*sin(phase*1.8+coil*4);w=(16+30*veil)*(1.24-u);z*=2
 }
 return {x,y,w,r,z,u}
 })
 return {kind,body,genes:g,branches}
 }
 let kind=Math.floor(signal(3,7)*7)
 if(!second&&kind===avoid)kind=(kind+1+Math.floor(signal(2,2)*6))%7
 let result=model(kind,genes)
 if(second){
 let best=Infinity
 for(let i=0;i<12;i++){
 let g=arr(12,t=>log[t][i].out[4]/256)
 let proposal=model(i<7?i:Math.floor(g[0]*7),g)
 let error=0
 for(let p of evidence){
 let near=Math.min(...proposal.body.map(q=>hypot(q.x-p.x,q.y-p.y,.5*(.78*q.w-p.w))))
 error+=Math.min(near,130)
 }
 let score=error/evidence.length+(g[8]-.5)*105/Math.sqrt(evidence.length)
 if(score<best){result=proposal;best=score}
 }
 for(let p of result.body){
 let dist=q=>hypot(p.x-q.x,p.y-q.y),near=evidence.slice().sort((v,w)=>dist(v)-dist(w))[0]
 let f=.54*Math.exp(-dist(near)/60)
 p.y+=(near.y-p.y)*f;p.x+=(near.x-p.x)*f;p.w+=(near.w/.78-p.w)*f;p.r+=(near.r-p.r)*f
 }
 }
 Object.assign(result,{log,marks})
 let body=result.body
 if(second)return result
 let bones=[],factor=1
 body.forEach((p,i)=>{
 let d=1+Math.floor(signal(i,2)*7),sign=signal(i,3)>.22?1:-1,fr=signal(i,5)>.5?1:-1
 if(lang?d>=3&&sign===1:signal(i,6)>.45){
 factor*=1-fr/4
 bones.push({x:Math.round(p.x+12*signal(i,5)-6),y:Math.round(p.y+16*signal(i,7)-8),w:Math.round(.78*p.w),r:Math.round(p.r*100)/100})
 }
 })
 return {...result,bones,depth:lang?Math.min(1.5,Math.max(.6,1-Math.log(factor)*.1)):1}
}
self.onmessage=({data})=>self.postMessage(field(data.evidence,data.keys||crypto.getRandomValues(new Uint8Array(12)),data.lang,data.avoid))
