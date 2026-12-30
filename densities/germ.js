importScripts('create.js')
function germ(seed){
 const people=seed.match(/../g).map((x,i)=>{let a=artist(parseInt(x,16),i);a.tape=bootstrap(a);a.mail=a.memory;return a})
 const {cos,sin,PI,hypot}=Math,turn=2*PI
 const unit=p=>{let n=hypot(...p)||1;return p.map(x=>x/n)}
 const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
 const mul=([a,b],[c,d])=>[a*c-b*d,a*d+b*c]
 const polar=a=>[cos(a),sin(a)]
 const hash=(k)=>people.reduce((n,a)=>n+a.tape[k],0)%256
 let traits=Array.from({length:16},(_,i)=>hash(i)),[flare,curl,slant,habit,skin,rate,breadth,twist]=traits
 let nodes=[{p:[0,0,0],d:[0,-1,0],u:[1,0,0],phase:0,r:0,owner:0,parent:-1,size:1,weight:0,depth:0,children:[]}],tips=[0],history=[],limit=48
 for(let r=1;r<=limit&&tips.length;r++){
 let old=people.map(a=>a.mail)
 let batch=people.map((a,i)=>{
 let peer=(i+1+a.memory%11)%12,j=tips[(a.memory+i)%tips.length],host=nodes[j]
 let obs=[a.memory,old[peer],tips.length&255,nodes.length&255,r,i,host.depth,old[host.owner]]
 let plan=execute(a.tape,obs),b=plan.r,best,scores=[]
 for(let k=0;k<2+b[2]%3;k++){
 let q=execute(plan.next,obs.map((x,j)=>x^plan.stream[(j+k)%plan.stream.length]^k)),v=q.r.concat(q.stream,q.next).slice(0,24)
 let evaln=execute(a.tape,[v[0],v[1],v[2],v[3],host.owner,old[peer],a.goal,r])
 let score=evaln.r[b[3]%8]^b[4];scores.push(score)
 if(!best||score>best.score)best={q,v,score,k}
 }
 let {q,v,k}=best
 a.tape=q.next;a.memory=crossWord(a.memory,v[2]);a.mail=q.stream.at(-1)
 return {i,peer,v,k,scores,trace:q.steps.flatMap(s=>s.path.map(p=>p.g)),parents:[]}
 })
 let next=[],start=nodes.length
 for(let j of tips){
 let mother=nodes[j],i=(mother.owner+mother.depth+batch[mother.owner].v[5])%12,lot=batch[i],v=lot.v,other=batch[lot.peer].v
 lot.parents.push(j)
 let crowd=0
 for(let l=0;l<nodes.length;l++){
 let p=nodes[l].p
 if((p[0]-mother.p[0])**2+(p[1]-mother.p[1])**2+(p[2]-mother.p[2])**2<3.7)crowd++
 }
 if(nodes.length+2>860){next.push(j);continue}
 if(r>1&&v[8]%13===0){next.push(j);continue}
 let w=1+v[0]%9
 let pair=v[6]<42+rate*.36||r===1
 // Restriction, followed by pairwise multiplication of unit complex phases.
 let weights=pair?[w,-w]:[0]
 let A=weights.map(n=>polar(n*.24)),B=[polar(v[1]/256*turn),polar(other[2]/256*turn)]
 let prod=A.flatMap(a=>B.map(b=>mul(a,b)))
 let X=.53
 let val=prod.reduce((z,[x,y])=>mul(z,[1-X*x,-X*y]),[1,0])
 let excess=Math.min(3.8,hypot(...val))
 let normal=cross(mother.d,mother.u)
 mother.division=r;mother.weights=weights;mother.excess=excess
 for(let branch=0;branch<2;branch++){
 let n=weights[branch]||0,side=branch?-1:1
 let az=mother.phase+.12+(twist/255)*2.6+(v[9]/255-.5)*.8
 let radial=mother.u.map((x,k)=>cos(az)*x+sin(az)*normal[k])
 let moving=pair||branch===0
 let angle=moving?(pair?(.17+flare/245)*(1+.36*cos(n)):(v[3]/255-.5)*(.24+curl/200)):1.15
 let d=unit(mother.d.map((x,k)=>x*cos(angle)+side*radial[k]*sin(angle)+(k===1?(slant-127)/640:0)))
 let u=unit(cross(cross(d,mother.u),d))
 let len=moving?.62+v[4]/255*.92:0
 let p=mother.p.map((x,k)=>x+d[k]*len)
 let owner=(i+v[branch+10]+branch)%12
 let grows=moving&&(r<4||other[branch+12]>16+crowd*3+tips.length*1.45)
 let node={parent:j,children:[],p,d,u,phase:az,owner,r,depth:mother.depth+1,weight:n,size:.55+v[15]/340,fold:excess,moving,lot:i,branch,style:v[16],bud:v[17],rib:3+v[18]%9}
 mother.children.push(nodes.length)
 if(grows)next.push(nodes.length)
 nodes.push(node)
 }
 }
 tips=next
 history.push({r,batch,tips:tips.length,created:nodes.length-start,count:nodes.length,live:(nodes.length+1)/2})
 if(nodes.length>=859)break
 }
 return {traits,nodes,history,names:language.names,limit}
}
self.onmessage=e=>self.postMessage(germ(e.data.seed))
