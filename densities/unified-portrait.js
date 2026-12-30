importScripts('create.js')
function origin(){
 const N=160,M=N*N,mid=(N-1)/2,field=new Uint8Array(N*M),ids=new Uint32Array(144*108*96);let count=0
 for(let k=0;k<field.length;k++){
 let x=k%N-mid,y=Math.floor(k/N)%N-mid,z=Math.floor(k/M)-mid
 if(abs(x)<72&&abs(y)<54&&abs(z)<48){
 field[k]=1;ids[count++]=k
 }}
 return {N,field,ids}
}
// The evolving 32-byte tapes run on the existing WHITE ROOM LOTS47 machine.
function unifiedPortrait(seed,send=()=>{},subject=true){
 if(!/^[0-9a-f]{24}$/.test(seed))throw Error('Expected 12 seed bytes')
 const {N,field,ids}=origin(),total=ids.length,cap=64,M=N*N
 const point=id=>[id%N,Math.floor(id/N)%N,Math.floor(id/M)]
 const index=([x,y,z])=>x+N*y+M*z
 const inside=p=>p.every(q=>q>=0&&q<N)
 const pack=q=>q.r.concat(q.stream,q.next)
 const trace=q=>q.steps.flatMap(s=>s.path.map(p=>p.g))
 const fold=(tapes)=>arr(32,j=>tapes.reduce((val,t,i)=>val^rot(t[(j+i)%32],i%8),0))
 const stamp=new Uint32Array(field.length)
 let tag=0,remaining=total,live=ids,previous=0,frontier=[]
 const faces=[1,-1,N,-N,M,-M]
 function rememberFrontier(cut){for(let id of cut)for(let k=0;k<6;k++){let q=id+faces[k];if(field[q]===1)frontier.push(q*6+(k^1))}}
 // Each probe is a programme-built set of rays, distances and a reducer.
 function probe(tape,mem,mail,round){
 let design=execute(tape,[mem,mail,round,remaining&255,remaining>>8&255,remaining>>16,previous&255,previous>>8&255])
 let v=pack(design),pos=(v[0]*65536+v[1]*256+v[2])%live.length
 let id=live[pos],axis=v[3]%3,dir=v[4]&1?1:-1,step=[1,N,M][axis]*dir
 if(frontier.length){
  const valid=frontier.filter(f=>field[Math.floor(f/6)]===1);frontier=valid
  if(valid.length){let f=valid[(v[0]*65536+v[1]*256+v[2])%valid.length];id=Math.floor(f/6);let k=f%6;axis=Math.floor(k/2);dir=k%2?-1:1}
  else while(field[id+step]===1)id+=step
 }else while(field[id+step]===1)id+=step
 let P=point(id),rays=[],scan=design.next,reading=[...P,axis,dir&255,mem,mail,round]
 for(let j=0;j<2+v[5]%5;j++){
 let code=execute(scan,reading),u=pack(code)
 let vector=u.slice(0,3).map(x=>x-128),scale=Math.max(1,...vector.map(Math.abs))
 let bits=arr(8,k=>{
 let d=u[3+k]%112+1,p=P.map((x,i)=>x+Math.round(d*vector[i]/scale))
 return inside(p)?field[index(p)]:0
 })
 let result=execute(code.next,bits.map((b,k)=>b^reading[k]))
 rays.push({vector,distances:u.slice(3,11).map(x=>x%112+1),bits})
 reading=result.r;scan=result.next
 }
 return {P,axis,dir,rays,reading,tape:scan,trace:trace(design)}
 }
 // Each tool is a fresh finite set expression. A stroke may add, mask
 // or subtract from its footprint, never restore actual stone.
 function sculpt(tape,obs,contact){
 let {P,axis,dir}=contact,ax=axis,b=(ax+1)%3,c=(ax+2)%3
 let v=pack(execute(tape,obs)),parts=[],hit=[],Q=P.slice(),mark=++tag
 let steps=1+v[0]%5,code=tape
 for(let j=0;j<steps;j++){
 let q=execute(code,obs);code=q.next
 let w=pack(q),op=j?w[1]%4:0
 let center=j?w[2]%85:0,length=9+w[3]%56,rx=6+w[4]%29,ry=6+w[5]%29
 let bx=(w[6]-128)/205,by=(w[7]-128)/205,offset=j?(w[8]-128)/6:0
 let exponent=1+w[9]%4,turn=(w[10]-128)/46
 let part={op,center,length,rx,ry,bx,by,offset,exponent,turn}
 parts.push(part)
 let idTag=++tag
 for(let l=Math.max(0,center-length);l<=center+length;l++){
 Q[ax]=P[ax]-dir*l
 if(Q[ax]<0||Q[ax]>=N)break
 let t=(l-center)/length,h=Math.sqrt(Math.max(0,1-t*t))
 if(!h)continue
 let R=h*rx,H=h*ry,X=P[b]+l*bx+offset*Math.cos(turn*t),Y=P[c]+l*by+offset*Math.sin(turn*t)
 let base=Q[ax]*[1,N,M][ax],db=[1,N,M][b],dc=[1,N,M][c]
 for(let x=Math.max(0,Math.ceil(X-R));x<=Math.min(N-1,X+R);x++){
 let radius=H*Math.pow(Math.max(0,1-Math.abs((x-X)/R)**exponent),1/exponent)
 for(let y=Math.max(0,Math.ceil(Y-radius));y<=Math.min(N-1,Y+radius);y++){
 let id=base+x*db+y*dc
 if(field[id]!==1)continue
 let has=stamp[id]===mark
 if(op===2){if(has)stamp[id]=idTag;continue}
 if(op===1||op===3&&has){stamp[id]=0;continue}
 if(!has){stamp[id]=mark;hit.push(id)}
 }
 }
 }
 if(op===2){hit=hit.filter(id=>stamp[id]===idTag);for(let id of hit)stamp[id]=mark}
 else if(op)hit=hit.filter(id=>stamp[id]===mark)
 obs=q.r.slice();obs[j]^=hit.length&255
 }
 return {hit,parts}
 }
 let people=seed.match(/../g).map((hex,i)=>{
 let a=artist(parseInt(hex,16),i),tape=bootstrap(a)
 return {i,tape,mem:a.memory,mail:0,inbox:[],tag:0}
 })
 // K commissions these live LOTS as the subject (not a face, map or mesh).
 // Each LOT's own program addresses eight bytes within a 12-member snapshot.
 // Own tape is available to itself; the other 11 tapes are equally addressable.
 // No portrait-likeness scoring or preferred geometry is supplied.
 function snapshot(){return people.map(a=>({tape:a.tape.slice(),mem:a.mem,mail:a.mail,retired:!!a.retired}))}
 function reflect(a,states,round){
  let own=states[a.i],tape=a.tape,log=[],obs=[a.i,own.mem,own.mail,round,subject?1:0,12,tape[0],tape[31]]
  for(let j=0;j<4;j++){
   let chooser=execute(tape,obs),u=pack(chooser),peer=u[0]%12,start=u[1]%35
   let s=states[peer],bytes=[...s.tape,s.mem,s.mail,+s.retired]
   let reading=subject?arr(8,k=>bytes[(start+k)%bytes.length]):arr(8,()=>0)
   let response=execute(chooser.next,reading)
   log.push({peer,start,reading,chooseTrace:trace(chooser),readTrace:trace(response)})
   obs=response.r;tape=response.next
  }
  return {tape,obs,log}
 }
 // Commission 02: one actual connection between surrounding space and newly
 // exposed interior per LOT, followed by entirely optional activity.
 // The compulsory phase has no fixed shape. Candidate tools come from LOTS47.
 const initial=field.slice(),subjects=snapshot(),rows=[],encounters=[],connectionChanges=[]
 const steps=[1,-1,N,-N,M,-M],checkStamp=new Uint32Array(field.length)
 let checkTag=0
 // The commission admits only one continuous negative-space body. The first
 // cut must itself be face-connected and open to the outside. Subsequently
 // every added component must meet the existing body by at least nine voxel
 // faces. Only compulsory cuts must expose a previously enclosed cell.
 function connected(hit,mandatory=true){
  if(!hit.length)return null
  const mark=++checkTag,seen=++checkTag,first=remaining===total
  let interior=-1,opening=-1,components=0,interfaces=[]
  for(let id of hit){
   checkStamp[id]=mark
   if(steps.every(d=>field[id+d]===1))interior=id
   else if(steps.some(d=>first?field[id+d]===0:field[id+d]===2))opening=id
  }
  if(mandatory&&(interior===-1||opening===-1))return null
  for(const id of hit){
   if(checkStamp[id]!==mark)continue
   components++;let q=[id],attachment=0,exterior=0;checkStamp[id]=seen
   for(let k=0;k<q.length;k++)for(const d of steps){
    let p=q[k]+d
    if(field[p]===2)attachment++
    if(field[p]===0)exterior++
    if(checkStamp[p]===mark){checkStamp[p]=seen;q.push(p)}
   }
   if(first){if(components!==1||!exterior)return null}
   else if(attachment<9)return null
   interfaces.push({size:q.length,attachment,exterior})
  }
  return {opening,interior,reachable:hit.length,components,interfaces,connected:true}
 }
 // Order is selected by the 12 original programmes, not by a visual curator.
 let order=people.map(a=>{
  let q=execute(a.tape,[a.i,a.mem,a.mail,12,0,a.tape[0],a.tape[31],1])
  return {i:a.i,rank:q.r[0],trace:trace(q)}
 }).sort((a,b)=>b.rank-a.rank||a.i-b.i)
 let mandatoryMoves=Array(12),mandatoryStates=[]
 for(let o of order){
  let a=people[o.i],states=snapshot(),refl=reflect(a,states,0)
  let c=probe(refl.tape,refl.obs[0],refl.obs[1],0)
  c.reflection=refl.log
  a.lastContact=c;encounters[a.i]=c;mandatoryStates[a.i]=states
  let generator=execute(c.tape,c.reading),code=generator.next,options=[],best=null
  // Search up to four batches of four glyph-generated alternatives. A batch ends
  // once it contains any admissible opening. No cut is edited by the constraint.
  for(let j=0;j<64;j++){
   if(j>0&&j%16===0&&!best){
    const reconsider=execute(code,generator.r);c=probe(reconsider.next,reconsider.r[0],reconsider.r[1],0);c.reflection=refl.log
    a.lastContact=c;encounters[a.i]=c;generator=execute(c.tape,c.reading);code=generator.next
   }
   let obs=generator.r.slice();obs[0]^=j;obs[1]^=a.i
   let gen=execute(code,obs);code=gen.next
   let tool=sculpt(gen.next,gen.r,c),n=tool.hit.length,certificate=connected(tool.hit)
   let rating=execute(c.tape,[n&255,n>>8&255,n>>16,tool.parts.length,...gen.r.slice(0,4)])
   let rank=rating.r[generator.r[0]%8]
   options.push({size:n,rank,parts:tool.parts,trace:trace(gen),certificate})
   if(certificate&&(!best||rank>best.rank))best={j,rank,gen,tool,certificate}
   if(j%4===3&&best)break
  }
  if(!best)throw Error('LOT '+(a.i+1)+' did not produce a valid opening within the 64-attempt limit; commission incomplete')
  let cut=best.tool.hit
  for(let id of cut){if(field[id]!==1)throw Error('duplicate mandatory cut');field[id]=2;connectionChanges.push(id)}
  rememberFrontier(cut);remaining-=cut.length;previous=cut.length;live=live.filter(id=>field[id]===1)
  let update=execute(best.gen.next,[cut.length&255,cut.length>>8&255,cut.length>>16,remaining&255,remaining>>8&255,...best.gen.r.slice(0,3)])
  a.tape=update.next;a.mem=update.r[0];a.mail=update.r[1]
  mandatoryMoves[a.i]={i:a.i,contact:c,status:'compulsory connection',mode:1,active:true,reflection:refl.log,participationScores:[],group:[a.i],sent:[],inbox:[],options,chosen:best.j,permit:true,moved:cut.length,trace:trace(best.gen),certificate:best.certificate,cut:Array.from(cut),evaluator:{register:generator.r[0]%8}}
 }
 let charter=fold(people.map(a=>a.tape))
 let compulsory={round:1,compulsory:true,order,moves:mandatoryMoves,subjectStates:mandatoryStates,rule:{register:0,mask:0,target:0,reading:0,port:0,bit:0},end:'',amount:remaining,changes:Uint32Array.from(connectionChanges)}
 send({initial,N,total,cap,encounters,names:language.names,subject:subject?'LOTS47 self-portrait / one continuous sculpture':'masked-subject control',subjectInitial:subjects})
 rows.push(compulsory);send({row:compulsory})
 for(let round=2;round<=cap;round++){
 let states=snapshot()
 let moves=people.map((a,i)=>{
 if(a.retired)return {i,contact:a.lastContact,mode:3,status:'retire',active:false,reflection:[],participationScores:[],mask:0,listen:0,identity:8+i,msg:[],sent:[],inbox:[],tape:a.tape,trace:[],retiredBefore:true}
 let refl=reflect(a,states,round),statusNames=['rest','use last contact','new encounter','retire']
 let judge=execute(refl.tape,refl.obs),choices=(round===1?[0,1,3]:[0,1,2,3]).map(mode=>{
  let x=refl.obs.slice();x[0]=mode;let proposal=execute(judge.next,x)
  let score=execute(refl.tape,proposal.r);return {mode,score:score.r[judge.r[0]%8],tape:proposal.next,trace:trace(proposal)}
 })
 let chosen=choices.reduce((best,c)=>c.score>best.score?c:best),mode=a.retired?3:chosen.mode
 if(mode===3)a.retired=true
 let active=mode===1||mode===2
 let contact=mode===2?probe(chosen.tape,refl.obs[0],refl.obs[1],round):a.lastContact
 if(mode===2)a.lastContact=contact
 let q=execute(mode===2?contact.tape:chosen.tape,mode===2?contact.reading:refl.obs),v=pack(q)
 let mask=active?(v[0]<<8|v[1])&4095:0,listen=active?(v[2]<<8|v[3])&4095:0
 let band=v[4]&7,identity=(v[5]&1)?band:8+i
 let msg=v.slice(6,10)
 return {i,contact,mode,status:statusNames[mode],active,reflection:refl.log,participationScores:choices.map(({mode,score,trace})=>({mode,score,trace})),mask,listen,identity,msg,sent:[],inbox:[],tape:q.next,trace:trace(q)}
 })
 for(let a of moves)for(let b of moves)if(a!==b&&(a.mask>>b.i&1)&&(b.listen>>a.i&1)){
 a.sent.push(b.i);b.inbox.push(a.i)
 }
 let groups=new Map()
 for(let a of moves){
 if(a.retiredBefore){a.signal=arr(8,()=>0);a.protocol=a.tape;continue}
 if(!groups.has(a.identity))groups.set(a.identity,[])
 groups.get(a.identity).push(a)
 let tape=a.tape,obs=a.contact.reading
 for(let k of a.inbox){
 let m=moves[k].msg,q=execute(tape,obs.map((x,j)=>x^m[j%4]))
 tape=q.next;obs=q.r
 }
 a.signal=obs;a.protocol=tape
 }
 // A collective constitution is rebuilt from all twelve contributions.
 let council=execute(fold([charter,...moves.filter(a=>!a.retiredBefore).map(a=>a.protocol)]),moves.reduce((acc,a)=>acc.map((x,i)=>x^a.signal[i]),arr(8,()=>0)))
 charter=council.next
 let law=pack(council),register=law[0]%8,width=1+law[1]%6,mask=(1<<width)-1,target=law[2]&mask
 let vote=execute(charter,[round,remaining&255,remaining>>8&255,remaining>>16,previous&255,previous>>8&255,groups.size,law[3]])
 let finish=(vote.r[register]&mask)===target,allRetired=people.every(a=>a.retired)
 let rule={register,mask,target,reading:vote.r[register],trace:trace(vote),charter}
 let changes=[]
 for(let group of groups.values()){
 let shared=fold(group.map(a=>a.protocol))
 for(let a of group){
 let planner=execute(shared,a.signal),v=pack(planner)
 let options=[],best,judge=planner.next
 a.group=group.map(o=>o.i)
 a.evaluator={tape:judge,ports:v.slice(0,8).map(x=>x%12),register:v[8]%8}
 if(!finish&&!allRetired&&a.active){
 for(let j=0;j<=1+v[9]%3;j++){
 let obs=planner.r.slice();obs[0]^=j;obs[1]^=a.i
 let gen=execute(planner.next,obs)
 let tool=j?sculpt(gen.next,gen.r,a.contact):{parts:[],hit:[]}
 let n=tool.hit.length,features=[n&255,n>>8&255,n>>16,tool.parts.length,gen.r[0],gen.r[1],gen.r[2],gen.r[3],a.signal[0],a.signal[1],j,group.length]
 let rating=execute(judge,a.evaluator.ports.map(p=>features[p]))
 let rank=rating.r[a.evaluator.register]
 const certificate=j?connected(tool.hit,false):null,valid=j===0||!!certificate
 options.push({size:n,rank,parts:tool.parts,trace:trace(gen),certificate,valid})
 if(valid&&(!best||rank>best.rank))best={rank,j,hit:tool.hit,gen}
 }
 }
 a.options=options;a.chosen=best?.j??null
 let proposal=best?.gen||planner
 let assembly=execute(fold([charter,shared,proposal.next]),proposal.r.map((x,i)=>x^a.signal[i]))
 a.decision=assembly.r[law[4]%8]
 a.permit=!!(a.decision&(1<<(law[5]%8)))
 a.governance=trace(assembly)
 a.hit=a.active&&a.permit&&best?best.hit:[]
 a.trace=trace(proposal)
 a.next=assembly.next
 }
 }
 rule.port=law[4]%8;rule.bit=law[5]%8
 for(let a of moves){
 a.moved=0
 if(a.retiredBefore){a.group=[a.i];a.chosen=null;a.permit=false;a.options=[];continue}
 for(let id of a.hit)if(field[id]===1){field[id]=2;changes.push(id);a.moved++}
 delete a.hit
 }
 rememberFrontier(changes);remaining-=changes.length;previous=changes.length
 if(previous)live=live.filter(id=>field[id]===1)
 for(let a of moves){
 if(a.retiredBefore)continue
 let result=execute(a.next,[a.moved&255,a.moved>>8&255,a.moved>>16,a.decision,previous&255,remaining>>8&255,...a.signal.slice(0,2)])
 let p=people[a.i];if(!p.retired){p.tape=result.next;p.mem=result.r[0];p.mail=result.r[1]}
 delete a.next
 }
 let end=allRetired?'retired':finish?'settled':remaining===0?'empty':round===cap?'cap':''
 let row={round,moves,rule,end,amount:remaining,subjectState:states,changes:Uint32Array.from(changes)}
 rows.push(row);send({row})
 if(end)break
 }
 return {rows,initial,encounters,total,final:field}
}
self.onmessage=e=>{try{unifiedPortrait(e.data.seed,d=>{
 if(!d.row?.compulsory){self.postMessage(d);return}
 let r=d.row,amount=r.amount+r.changes.length
 r.order.forEach((o,k)=>{
  let a=r.moves[o.i],moves=Array(12).fill(null);moves[o.i]=a;amount-=a.moved
  self.postMessage({row:{round:1,compulsory:true,actor:o.i,connection:k+1,order:r.order,moves,subjectState:r.subjectStates[o.i],amount,rule:r.rule,end:'',changes:Uint32Array.from(a.cut)}})
 })
 });self.postMessage({done:true})}catch(err){self.postMessage({error:err.message})}}
