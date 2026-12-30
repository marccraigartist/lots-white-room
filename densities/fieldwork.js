importScripts('create.js')
function field(evidence,keys,lang=true){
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
 let [bend,wave,bell,bulk,fins,veil,snout,tail,horn,spots,legs,coil]=genes
 let body=arr(41,i=>{
 let u=i/40,phase=u*PI*(1+wave*2)
 let x=(u-.5)*704,y=(bend*122-61)*sin(phase)+32*cos(phase*1.4+coil*5)
 let w=8+(38+bulk*93)*sin(PI*(.01+.98*u)**(.55+bell))**1.35*(1-.47*u)
 let r=signal(i,4),z=60*sin(phase+1)*(coil-.5)*2
 if(second){
 let close=evidence.slice().sort((a,b)=>abs(a.x-x)-abs(b.x-x)).slice(0,3)
 let weight=0,Y=0,W=0,R=0
 for(let p of close){let v=1/(16+(p.x-x)**2);weight+=v;Y+=v*p.y;W+=v*p.w;R+=v*p.r}
 let mix=.94*Math.exp(-abs(close[0].x-x)/117)
 y+=(Y/weight-y)*mix;w+=(W/weight/.78-w)*mix;r+=(R/weight-r)*mix
 }
 return {x,y,w,r,z}
 })
 let result={body,genes,log,marks}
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
self.onmessage=({data})=>self.postMessage(field(data.evidence,data.keys||crypto.getRandomValues(new Uint8Array(12)),data.lang))
