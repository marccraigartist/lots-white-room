/* Museum of Broken Knowledge: free encounter edition.
 * The existing 47-glyph VM is the decision engine. The host defines a finite
 * material interface and budget, not a success objective. No evaluator feedback.
 */
importScripts('create.js','tree12.js')
const ACTIONS=['Rest','Retire','Observe','Grow','Fork','Join','Membrane','Coil','Propose','Prune','Reframe']
const MAX_TURNS=16, MAX_NODES=180
const hash8=a=>a.reduce((n,x)=>(Math.imul(n^x,16777619)>>>0),2166136261).toString(16).padStart(8,'0')
function freeEncounter({seed,p,index}){
 const clay=p.sig.map(([len,code,degree,factor],i)=>{
  const a=artist(code,i),b=p.sig[(i+11)%12],c=p.sig[(i+1)%12]
  const h=Math.round(127*(1+Deal12.pulse(i,code,b[1],c[1])))
  return execute(bootstrap(a),[len&255,code,degree,Math.round(factor*97)&255,h,b[1],c[1],i]).r
 })
 const deck=Deal12.order(seed),agents=seed.match(/../g).map((s,i)=>{
  let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);a.active=true;a.open=true;a.last=i;a.own=[i];a.signal=a.memory;return a
 })
 const nodes=agents.map((a,i)=>({id:i,owner:-1,parent:null,active:true,open:true,anchor:i}))
 const glyphs=new Set(),events=[],encounters=[],proposals=[]
 const count=r=>{for(const s of r.steps)for(const o of s.path)glyphs.add(language.names[o.g])}
 const prior=agents.map(a=>a.memory)
 // One synchronous, compulsory information encounter per LOT; no creation.
 agents.forEach((a,i)=>{
  const left=prior[(i+11)%12],right=prior[(i+1)%12],rule=deck[i]
  const w=Deal12.pulse(rule,a.memory,left,right),h=Math.round(127*(1+w))
  const before=hash8(a.tape),r=execute(a.tape,[h,left,right,clay[i][0],clay[i][1],a.goal,a.memory,i]);count(r)
  a.tape=r.next;a.memory=crossWord(a.memory,r.r[3]);a.signal=r.r[5];a.goal=crossWord(a.goal,r.r[7]);a.open=!!(r.r[6]&1)
  encounters.push({lot:i+1,rule,left,right,h,before,after:hash8(a.tape),memory:a.memory,purpose:a.goal,message:a.signal})
 })
 const encode=s=>p.pool.length?[p.pool.indexOf(s)]:Array.from(s,Number)
 const start=index===10?[1,1]:index===11?[1,1,1,1]:encode(p.bad)
 // The correct answer is deliberately not read until all actions have finished.
 let reason='Observation ceiling reached'
 const live=()=>nodes.filter(n=>n.active)
 const pick=(a,arr,b)=>arr.length?arr[b%arr.length]:null
 for(let round=0;round<MAX_TURNS;round++){
  if(!agents.some(a=>a.active)){reason='All LOTS retired by their own decisions';break}
  const order=agents.filter(a=>a.active).map(a=>a.index).sort((a,b)=>(agents[a].signal^round)-(agents[b].signal^round)||a-b)
  for(const i of order){
   let a=agents[i],old=a.tape,available=live(),own=available.filter(n=>n.owner===i||n.id===i)
   // Ambient material state, not a compulsory new social encounter.
   let field=(available.length*13+own.length*37+events.length)&255
   let input=[a.memory,a.goal,field,clay[i][round%8],round,i,a.signal,old.at(-1)]
   let gen=execute(old,input);count(gen)
   let trials=[]
   for(let j=0;j<3+gen.r[0]%4;j++){
    let state=input.slice();state[6]^=gen.stream[j%gen.stream.length];state[7]^=j*37
    let r=execute(old,state);count(r)
    // Langlands rule acts on this LOT's own state. Social information enters
    // only when the LOT chooses to observe or uses a permitted shared anchor.
    let w=Deal12.pulse(deck[i],a.memory,r.r[2],r.r[5]),h=Math.round(127*(1+w))
    let genes=r.r.concat(r.stream,r.next).map(x=>x&255)
    let action=(genes[0]+h+genes[5])%ACTIONS.length
    // Assessment comes from the incumbent mutable program, not repair success.
    let assess=execute(old,[genes[0],action,h,a.goal,field,genes[3],genes[5],a.memory]);count(assess)
    let priority=assess.r[gen.r[3]%8]^assess.stream.at(-1)
    trials.push({action,priority,genes,r,assess,w})
   }
   let t=trials.reduce((x,y)=>x.priority<=y.priority?x:y),g=t.genes
   a.memory=crossWord(t.assess.r[0],t.r.r[3]);a.signal=t.assess.r[5]
   a.tape=t.r.next;a.open=!!(t.assess.r[6]&1)
   let event={id:events.length,round,lot:i+1,kind:ACTIONS[t.action],genes:g.slice(0,24),rule:deck[i],weight:t.w,
    before:hash8(old),after:hash8(a.tape),purpose:a.goal,memory:a.memory,open:a.open,
    alternatives:trials.map(q=>({kind:ACTIONS[q.action],privatePriority:q.priority})),selected:trials.indexOf(t)}
   // Every material action is optional. Geometry is a trace of these decisions.
   if(t.action===1){a.active=false;event.outcome='retired'}
   else if(t.action===0)event.outcome='no mark'
   else if(t.action===2){
    let peer=agents[(i+1+g[9]%11)%12]
    let signal=peer.signal
    let observation=execute(a.tape,[a.memory,signal,field,a.goal,round,peer.index,i,g[7]]);count(observation)
    a.tape=observation.next;a.memory=crossWord(a.memory,observation.r[2]);event.peer=peer.index+1;event.observed=signal;event.outcome='observed public signal'
   }else if(t.action===10){
    a.goal=crossWord(a.goal,t.assess.r[3]);event.newPurpose=a.goal;event.outcome='purpose revised'
   }else if(t.action===8){
    let b=start.slice(),k=g[9]%b.length
    b[k]=index>=10?g[10]%5-2:g[10]%(p.pool.length||10)
    if(g[11]%3===0&&b.length>1)b[(k+1)%b.length]=index>=10?g[12]%5-2:g[12]%10
    event.proposal=b;proposals.push({event:event.id,lot:i+1,b});event.outcome='local proposal; not scored during decisions'
   }else if(t.action===9){
    let leaves=own.filter(n=>n.owner===i&&!nodes.some(m=>m.active&&(m.parent===n.id||m.target===n.id)))
    let n=pick(a,leaves,g[12])
    if(n){n.active=false;event.node=n.id;event.outcome='withdrew own unshared tip';if(a.last===n.id)a.last=n.parent??i}
    else event.outcome='no removable unshared tip'
   }else if(nodes.length>=MAX_NODES){event.outcome='material ceiling; no mark'}
   else {
    let source=(t.action===4?pick(a,own,g[11]):own.find(n=>n.id===a.last))||pick(a,own,g[11])||nodes[i]
    event.from=source.id
    if(t.action===5){
     // Link only to inert porcelain or to a tip whose owner has offered it.
     let choices=available.filter(n=>n.id!==source.id&&(n.owner===-1||(n.owner!==i&&agents[n.owner].open&&n.open)))
     let target=pick(a,choices,g[13])
     if(target){event.target=target.id;event.outcome=target.owner===-1?'attached to porcelain':'connected to offered peer tip'}
     else event.outcome='no available consensual target'
    }
    if(t.action!==5||event.target!==undefined){
     if(t.action===6&&g[15]&1){
      let possibilities=available.filter(n=>n.id!==source.id&&(n.owner===-1||n.owner===i||agents[n.owner]?.open&&n.open))
      const q=pick(a,possibilities,g[14]);if(q)event.target=q.id
     }
     const node={id:nodes.length,owner:i,parent:source.id,target:event.target,active:true,open:a.open}
     nodes.push(node);a.own.push(node.id);a.last=node.id;event.node=node.id
     event.outcome=event.outcome||'material added'
    }
   }
   event.after=hash8(a.tape);event.memory=a.memory;events.push(event)
  }
 }
 // Audit ONLY. These results never enter the agents' inputs or geometry.
 function check(b){
  if(index===10)return [1,-1].map(x=>b[+(x<0)]*x-Math.abs(x))
  if(index===11)return [[1,0],[0,1]].flatMap(([m,g])=>[b[0]*m+b[1]*g-m,b[2]*m+b[3]*g-m-g])
  return encode(p.fix).map((v,i)=>+(v!==b[i]))
 }
 for(const q of proposals){q.residual=check(q.b);q.error=q.residual.reduce((s,e)=>s+Math.abs(e),0)}
 return {version:'free-encounter-1',seed,index,deck,clay,encounters,events,nodes,proposals,glyphs:[...glyphs].sort(),reason,limits:{turns:MAX_TURNS,nodes:MAX_NODES,vmTicks:24},agents:agents.map(a=>({lot:a.index+1,active:a.active,memory:a.memory,purpose:a.goal,tapeHash:hash8(a.tape)}))}
}
self.onmessage=({data})=>{try{postMessage(freeEncounter(data))}catch(e){postMessage({error:String(e.stack||e)})}}
