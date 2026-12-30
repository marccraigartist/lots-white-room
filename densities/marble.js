importScripts('create.js','catalog.js')
function origin(){
 const N=160,M=N*N,mid=(N-1)/2,field=new Uint8Array(N*M),ids=new Uint32Array(144*108*96);let count=0
 for(let k=0;k<field.length;k++){
 let x=k%N-mid,y=Math.floor(k/N)%N-mid,z=Math.floor(k/M)-mid
 if(abs(x)<72&&abs(y)<54&&abs(z)<48){
 field[k]=1;ids[count++]=k
 }}
 return {N,field,ids}
}
const channels=['A volume','X volume','local A','local X','boundary','x','y','z','last cut','own cut','round','peer','contact body','cut volume','loose chips','neighbours']
const traceOf=q=>q.steps.flatMap(s=>s.path.map(p=>p.g))
const bytesOf=q=>q.r.concat(q.stream,q.next)
function exchange(seed,send=()=>{}){
 const {field,N,ids}=origin(),total=ids.length,M=N*N,initial=field.slice(),history=[],cap=64
 send({initial,N,total,cap,names:language.names,channels,source:GLN.commit})
 let live=ids.slice()
 let people=seed.match(/../g).map((m,i)=>{let a=artist(parseInt(m,16),i);a.tape=bootstrap(a);a.msg=a.memory;a.moved=0;a.live=true;return a})
 let amount=total,forward=0,back=0,claims=new Uint8Array(field.length),pool=[]
 const point=i=>[i%N,Math.floor(i/N)%N,Math.floor(i/M)]
 const index=p=>p[0]+N*p[1]+M*p[2]
 const ratio=(x,n)=>Math.round(x*255/Math.max(n,1))
 // A programme emits a sequence of cross-sections. No library of finished cutters.
 const label=new Int32Array(field.length),queue=new Uint32Array(total),stamp=new Uint32Array(field.length)
 const neighbours=[1,-1,N,-N,M,-M];let serial=0
 function finish(){
 // Subtractive edge dressing. A detached piece cannot be restored.
 let chips=[],size=0,best=0,n=0
 for(let j of live)if(field[j]===1){
 let m=0
 for(let i=-2;i<=2;i++)m+=(field[j+i]===1)+(field[j+i*N]===1)+(field[j+i*M]===1)
 if(m<11)chips.push(j)
 }
 for(let j of chips)field[j]=2
 label.fill(0)
 for(let id of live)if(field[id]===1&&!label[id]){
 let head=0,tail=1;queue[0]=id;label[id]=++n
 while(head<tail){
 let j=queue[head++]
 for(let d of neighbours)if(field[j+d]===1&&!label[j+d]){label[j+d]=n;queue[tail++]=j+d}
 }
 if(tail>size){size=tail;best=n}
 }
 if(n>1)for(let j of live)if(field[j]===1&&label[j]!==best){field[j]=2;chips.push(j)}
 return chips
 }
 function tool(v,P,axis,inward,round){
 let ax=axis,b=(ax+1)%3,c=(ax+2)%3,dir=inward
 let k=1+v[2]%9,t=v[3]%9-4,pz=v[4]&1?[t-k/2,t+k/2]:[t]
 let through=v[0]%10===0&&amount>total*.26,shrink=Math.pow(amount/total,.95)
 let shear=[(v[5]-128)/380,(v[6]-128)/380],len=through?156:Math.round(3+(8+v[7]%22)*shrink)
 let knots=arr(3,j=>arr(4,i=>v[8+j*4+i]))
 let hit=[],Q=P.slice(),tag=++serial
 for(let l=-len+1;l<len;l++){
 let f=Math.abs(l)/len,g=1-f
 let [r,h,x,y]=knots[0].map((a,i)=>(a*g*g+2*knots[1][i]*g*f+knots[2][i]*f*f)/255)
 Q[ax]=P[ax]+dir*l
 if(Q[ax]<1||Q[ax]>=N-1)continue
 let envelope=through?1:Math.sqrt(1-f*f);if(through&&l<0)continue
 r=(through?9+16*r:4+(10+r*32)*shrink)*envelope
 h=(through?9+16*h:4+(10+h*32)*shrink)*envelope
 for(let z of pz){
 let X=P[b]+l*(shear[0]+z*.038)+(x-.5)*Math.min(18,Math.abs(l)),Y=P[c]+l*shear[1]+(y-.5)*Math.min(18,Math.abs(l))
 for(let j=Math.max(1,Math.ceil(X-r));j<=Math.min(N-2,X+r);j++){
 let w=h*Math.sqrt(Math.max(0,1-((j-X)/r)**2))
 let id=Q[ax]*[1,N,M][ax]+j*[1,N,M][b],stride=[1,N,M][c]
 for(let m=Math.max(1,Math.ceil(Y-w));m<=Math.min(N-2,Y+w);m++){
 let q=id+m*stride
 if(field[q]===1&&stamp[q]!==tag){stamp[q]=tag;hit.push(q)}
 }
 }
 }
 }
 return {shape:{ax,dir,pz,k,t,shear,len,knots,through},hit}
 }
 for(let round=1;round<=cap&&people.some(a=>a.live);round++){
 let active=people.filter(a=>a.live),moves=[]
 for(let a of active){
 let i=a.index,peer=people[(i+1+a.memory%11)%12]
 let scout=execute(a.tape,[a.memory,peer.msg,a.goal,round,i,a.msg,a.moved&255,4]),v=bytesOf(scout)
 let pos=(v[0]*65536+v[1]*256+v[2])%total,side=field[ids[pos]]
 while(field[ids[pos]]!==1)pos=(pos+7919)%total
 let id=ids[pos],axis=v[3]%3,sign=v[4]&1?1:-1,delta=[1,N,M][axis]*sign
 while(field[id+delta]===1)id+=delta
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
 let trial=execute(plan.next,obs),out=bytesOf(trial),{shape,hit}=tool(out,P,axis,-sign,round)
 let features=[hit.length&255,(hit.length>>8)&255,side,shape.len,shape.knots.length,shape.ax,peer.msg,la,lx,edge,a.memory,out[0]]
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
 // Try the agreed cuts together. Reject the batch if it destroys the last connected core.
 for(let id of pool)field[id]=2
 let chips=pool.length?finish():[]
 let rejected=amount-pool.length-chips.length<total*.095
 if(rejected){
 for(let id of chips)field[id]=1
 for(let id of pool){field[id]=1;claims[id]=0}
 
 pool=[]
 }else{
 for(let id of pool){moves[claims[id]-1].moved++;claims[id]=0}
 forward=pool.length;back=chips.length
 for(let id of chips)pool.push(id)
 amount-=pool.length;live=live.filter(id=>field[id]===1)
 }
 for(let o of moves){
 let feedback=[o.moved&255,o.moved>>8,o.support,ratio(amount,total),forward&255,back&255,o.message,o.memory]
 let reflection=execute(o.result,feedback)
 o.stopReading=reflection.r[o.stopChannel]
 o.finish=(o.stopReading&o.stopMask)===(o.stopTarget&o.stopMask)
 o.reflection=traceOf(reflection)
 let a=people[o.i];a.tape=reflection.next;a.memory=o.memory;a.msg=o.message;a.live=!o.finish;a.moved=o.moved
 delete o.hit;delete o.next;delete o.result
 }
 history.push({round,moves,forward,back,rejected,amount,changes:Uint32Array.from(pool),active:people.filter(a=>a.live).length})
 send({row:history.at(-1)})
 pool=[]
 }
 return {N,total,initial,history,cap,names:language.names,channels,source:GLN.commit}
}
self.onmessage=e=>{exchange(e.data.seed,d=>self.postMessage(d));self.postMessage({done:true})}
