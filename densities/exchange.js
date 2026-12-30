importScripts('create.js','catalog.js')
function origin(){
 const N=112,M=N*N,mid=(N-1)/2,field=new Uint8Array(N*M),ids=[]
 for(let k=0;k<field.length;k++){
 let x=k%N-mid,y=Math.floor(k/N)%N-mid,z=Math.floor(k/M)-mid
 if((abs(x/46)**2.6+abs(y/45)**2.6+abs(z/43)**2.6)<1+.055*sin(x*.14+z*.1)*cos(y*.15)+.025*sin(z*.33-y*.19)){
 field[k]=1;ids.push(k)
 }}
 return {N,field,ids}
}
const channels=['A volume','X volume','local A','local X','boundary','x','y','z','last transfer','own transfer','round','peer','contact body','A to X','X to A','neighbours']
const traceOf=q=>q.steps.flatMap(s=>s.path.map(p=>p.g))
const bytesOf=q=>q.r.concat(q.stream,q.next)
function exchange(seed){
 const {field,N,ids}=origin(),total=ids.length,M=N*N,initial=field.slice(),history=[],cap=64
 let people=seed.match(/../g).map((m,i)=>{let a=artist(parseInt(m,16),i);a.tape=bootstrap(a);a.msg=a.memory;a.moved=0;a.live=true;return a})
 let amount=total,forward=0,back=0,claims=new Uint8Array(field.length),pool=[]
 const point=i=>[i%N,Math.floor(i/N)%N,Math.floor(i/M)]
 const index=p=>p[0]+N*p[1]+M*p[2]
 const ratio=(x,n)=>Math.round(x*255/Math.max(n,1))
 // A programme emits a sequence of cross-sections. No library of finished cutters.
 function tool(v,P,side){
 let ax=v[0]%3,b=(ax+1)%3,c=(ax+2)%3,dir=v[1]&1?1:-1
 let k=1+v[2]%9,t=v[3]%9-4,pz=v[4]&1?[t-k/2,t+k/2]:[t]
 let shear=[(v[5]-128)/195,(v[6]-128)/195],len=9+v[7]%34
 let knots=arr(2+v[8]%5,j=>arr(5,i=>v[(9+j*5+i)%v.length]))
 let hit=[],Q=P.slice()
 for(let l=0;l<len;l++){
 let s=l*(knots.length-1)/len,u=Math.floor(s),f=s-u
 let [r,h,x,y,e]=knots[u].map((a,i)=>(a*(1-f)+knots[u+1][i]*f)/255)
 Q[ax]=P[ax]+dir*l
 if(Q[ax]<1||Q[ax]>=N-1)break
 r=3+r*16;h=3+h*16;e=.65+e*3.6
 for(let z of pz){
 let X=P[b]+l*(shear[0]+z*.085)+(x-.5)*Math.min(14,l),Y=P[c]+l*shear[1]+(y-.5)*Math.min(14,l)
 for(let j=Math.max(1,Math.ceil(X-r));j<=Math.min(N-2,X+r);j++){
 Q[b]=j
 let w=h*Math.pow(Math.max(0,1-Math.pow(Math.abs((j-X)/r),e)),1/e)
 for(let m=Math.max(1,Math.ceil(Y-w));m<=Math.min(N-2,Y+w);m++){
 Q[c]=m;let id=index(Q)
 if(field[id]===side)hit.push(id)
 }
 }
 }
 }
 return {shape:{ax,dir,pz,k,t,shear,len,knots},hit:Array.from(new Set(hit))}
 }
 for(let round=1;round<=cap&&people.some(a=>a.live);round++){
 let active=people.filter(a=>a.live),moves=[]
 for(let a of active){
 let i=a.index,peer=people[(i+1+a.memory%11)%12]
 let scout=execute(a.tape,[a.memory,peer.msg,a.goal,round,i,a.msg,a.moved&255,4]),v=bytesOf(scout)
 let id=ids[(v[0]*65536+v[1]*256+v[2])%total],side=field[id]
 let delta=[1,N,M][v[3]%3]*(v[4]&1?1:-1)
 while(field[id+delta]===side)id+=delta
 let P=point(id),la=0,lx=0,edge=0
 for(let x=-4;x<=4;x+=2)for(let y=-4;y<=4;y+=2)for(let z=-4;z<=4;z+=2){
 let j=id+x+N*y+M*z
 if(field[j]===1)la++
 if(field[j]===2)lx++
 if(field[j]&&field[j]!==field[j+1])edge++
 }
 let sensors=[ratio(amount,total),ratio(total-amount,total),ratio(la,125),ratio(lx,125),ratio(edge,125),...P.map(x=>ratio(x,N)),(forward+back)&255,a.moved&255,round,peer.msg,side,forward&255,back&255,ratio(la+lx,125)]
 let reads=arr(6,j=>v[5+j]%16),entry=GLN.names[(v[11]*256+v[12])%GLN.names.length]
 let input=[...reads.map(k=>sensors[k]),peer.msg,a.memory^entry.length%256]
 let plan=execute(scout.next,input),policy=bytesOf(plan),options=[],chosen
 let metrics=arr(8,j=>policy[1+j]%12),target=policy[9]
 for(let j=0;j<2+policy[0]%3;j++){
 let obs=input.slice();obs[0]^=j;obs[6]^=policy[10+j]
 let trial=execute(plan.next,obs),out=bytesOf(trial),{shape,hit}=tool(out,P,side)
 let features=[hit.length&255,hit.length>>8,side,shape.len,shape.knots.length,shape.ax,peer.msg,la,lx,edge,a.memory,out[0]]
 let judge=execute(plan.next,metrics.map(m=>features[m]))
 let score=Math.abs(target-bytesOf(judge)[policy[14]%8])
 options.push({score,size:hit.length,shape})
 if(!chosen||score<chosen.score)chosen={score,trial,hit,out,j}
 }
 let verdict=execute(chosen.trial.next,[chosen.score,peer.msg,a.memory,side,chosen.hit.length&255,round,a.goal,policy[15]])
 let w=bytesOf(verdict)
 moves.push({i,peer:peer.index,side,P,reads,input,entry,metrics,target,register:policy[14]%8,options,chosen:chosen.j,hit:chosen.hit,
 trace:traceOf(chosen.trial),vote:!!(w[0]&1),bid:w[1],msg:w[2],stopTarget:w[3],stopMask:[7,15,15,31][w[4]%4],stopChannel:w[5]%8,next:verdict.next,moved:0})
 }
 // A second pass lets each participant answer another proposal.
 for(let o of moves){
 let other=moves.find(m=>m.i===o.peer)||moves[(moves.indexOf(o)+1)%moves.length]
 let ballot=execute(o.next,[o.msg,other.msg,o.bid,other.bid,o.side,other.side,o.vote?1:0,other.vote?1:0])
 let w=bytesOf(ballot)
 o.partner=other.i;o.endorse=!!(w[0]&1);o.priority=w[1];
 o.result=ballot.next;o.message=w[3];o.memory=w[4];o.ballot=traceOf(ballot)
 }
 for(let o of moves){
 let voters=moves.filter(m=>m.partner===o.i)
 o.support=voters.filter(m=>m.endorse).length
 o.allow=2*o.support+(o.vote?2:0)>=voters.length+1
 if(o.allow)for(let id of o.hit){
 let old=claims[id]
 if(!old)pool.push(id)
 if(!old||moves[old-1].priority<o.priority)claims[id]=moves.indexOf(o)+1
 }
 }
 forward=back=0
 for(let id of pool){
 let o=moves[claims[id]-1];o.moved++
 if(field[id]===1)forward++;else back++
 field[id]=3-field[id];claims[id]=0
 }
 amount+=back-forward
 for(let o of moves){
 let feedback=[o.moved&255,o.moved>>8,o.support,ratio(amount,total),forward&255,back&255,o.message,o.memory]
 let reflection=execute(o.result,feedback)
 o.stopReading=reflection.r[o.stopChannel]
 o.finish=(o.stopReading&o.stopMask)===(o.stopTarget&o.stopMask)
 o.reflection=traceOf(reflection)
 let a=people[o.i];a.tape=reflection.next;a.memory=o.memory;a.msg=o.message;a.live=!o.finish;a.moved=o.moved
 delete o.hit;delete o.next;delete o.result
 }
 history.push({round,moves,forward,back,amount,changes:Uint32Array.from(pool),active:people.filter(a=>a.live).length})
 pool=[]
 }
 return {N,total,initial,history,cap,names:language.names,channels,source:GLN.commit}
}
self.onmessage=e=>{let d=exchange(e.data.seed);self.postMessage(d,[d.initial.buffer,...d.history.map(h=>h.changes.buffer)])}
