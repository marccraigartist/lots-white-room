importScripts('create.js')
function space(seed){
 const team=seed.match(/../g).map((s,i)=>{let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);a.mail=a.memory;return a})
 const history=[],parts=[],byte=k=>team.reduce((n,a)=>n+a.tape[k],0)&255
 const quiet=byte(0),grid=2+byte(1)%9,rise=(byte(2)-128)/190,style=byte(3)%5
 for(let r=1;r<=32;r++){
 let live=parts.filter(p=>!p.end),mail=team.map(a=>a.mail)
 let batch=team.map((a,i)=>{
 let peer=(i+1+a.memory%11)%12,pool=live.filter(p=>p.i===peer||p.i===i)
 let pick=pool.length&&a.memory%4?pool:live
 let p=pick[(a.memory+mail[peer])%pick.length],base=p?p.tip:[0,0,0]
 let neighbours=live.filter(t=>hypot(...t.tip.map((x,j)=>x-base[j]))<2).length
 let obs=[a.memory,mail[peer],live.length&255,neighbours&255,r,i,p?.i??255,quiet]
 let q=execute(a.tape,obs),v=q.r.concat(q.stream,q.next),g=q.steps.flatMap(s=>s.path.map(x=>language.names[x.g]))
 a.memory=crossWord(a.memory,v[1]);a.mail=v[8];a.tape=q.next
 let action=v[0]<=quiet*.84+26?'rest':p&&v[3]<48?'remove':p&&v[3]<85?'open':'extend'
 return {i,peer,base,target:p?.id,action,v:v.slice(0,18),g}
 })
 for(let o of batch){
 let {v,i,action,base,target,peer}=o,p=parts[target]
 if(action==='rest')continue
 if(action!=='extend'){
 if(p.end||action==='open'&&p.open){o.action='defer';continue}
 if(action==='remove')p.end=r;else p.open=r
 continue
 }
 let b=batch[peer].v
 let weights=[v,b].map(t=>({n:1+t[4]%4,x:(t[5]-128)/128,z:1+t[6]/256}))
 let rank=0,span=0,shift=0
 for(let {n,x,z} of weights){rank+=n;span+=n*z*2**(-x);shift+=n*(z+x)}
 span/=rank;shift/=rank
 let angle=(p?.angle||0)+Math.round((shift-1.5)*grid)*PI/grid
 let length=span*(1+v[7]/150),dy=rise*length+(v[1]%5-2)*.46
 let tip=[base[0]+cos(angle)*length,base[1]+dy,base[2]+sin(angle)*length]
 let type=v[2]%3?style:v[9]%5
 o.id=parts.length
 parts.push({id:o.id,r,i,base,tip,angle,length,dy,rank,weights,shift,span,type,w:.36+v[10]/145,h:.35+v[11]/115})
 }
 history.push({r,batch,count:parts.filter(p=>!p.end).length})
 if(batch.every(o=>['defer','rest'].includes(o.action)))break
 }
 return {history,parts,quiet,grid,rise,style}
}
self.onmessage=e=>self.postMessage(space(e.data.seed))
