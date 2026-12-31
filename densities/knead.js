importScripts('create.js','tree12.js')
// One connected sheet, rolled across its width, fluted, pinched and twisted along its length.
function dough(g,U=60,V=44){
 let pts=[],faces=[],area=0
 let waves=3+Math.floor(g[4]*6),folds=2+Math.floor(g[7]*5)
 for(let i=0;i<=U;i++)for(let j=0;j<=V;j++){
 let u=i/U,v=j/V,t=u*T,b=v*2-1,s=t*waves+g[1]*6
 let a=b*(1.98+g[0]*2.5)+.3*sin(t*2)*g[8]
 let r=(.41+.36*g[1])*(1+.32*g[2]*cos(a*folds+t)+.19*g[5]*cos(s))*(1-.58*g[9]*sin(PI*u)**4)
 let Y=r*cos(a)+(.08+.32*g[6])*b**6*sin(s+3*b),Z=r*sin(a)+.16*b
 let spin=(g[3]<.5?-1:1)*(.38+abs(g[3]-.5)*2.25)*t+g[8]*sin(2*t)+g[11]*T
 let x=(u-.5)*(1.55+g[10]*1.9)+.14*g[6]*sin(a*4)*cos(t)
 let y=Y*cos(spin)-Z*sin(spin)+.5*g[2]*cos(t)
 let z=Y*sin(spin)+Z*cos(spin)+.38*g[5]*sin(t)
 pts.push([x,y,z])
 if(i&&j){let k=pts.length-1;faces.push([k-V-2,k-1,k],[k-V-2,k,k-V-1])}
 }
 for(let [a,b,c] of faces){
 let p=pts[a],q=pts[b],r=pts[c],x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],X=r[0]-p[0],Y=r[1]-p[1],Z=r[2]-p[2]
 area+=.5*hypot(y*Z-z*Y,z*X-x*Z,x*Y-y*X)
 }
 let factor=Math.sqrt(10/area),lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x)
 pts.forEach(p=>p.forEach((x,i)=>{lo[i]=min(lo[i],x);hi[i]=max(hi[i],x)}))
 let radius=0
 for(let p of pts){for(let k=0;k<3;k++)p[k]=(p[k]-(lo[k]+hi[k])/2)*factor;radius=max(radius,hypot(...p))}
 return {pts,faces,radius}
}
function dip({pts,faces},limit,count,show=false){
 let n=pts.length,down=new Int32Array(n).fill(-1),slopes=new Float64Array(n),weight=new Float64Array(n)
 function connect(i,j){
 let [x,y,z]=pts[i],[a,b,c]=pts[j]
 if(y<b){let k=i;i=j;j=k}
 let m=abs(y-b)/Math.max(.00001,hypot(x-a,z-c))
 if(m>slopes[i]){slopes[i]=m;down[i]=j}
 }
 for(let [i,j,k] of faces){
 connect(i,j);connect(j,k);connect(k,i)
 let [x,y,z]=pts[i],[a,b,c]=pts[j],[d,e,f]=pts[k]
 let w=hypot((b-y)*(f-z)-(c-z)*(e-y),(c-z)*(d-x)-(a-x)*(f-z),(a-x)*(e-y)-(b-y)*(d-x))
 weight[i]+=w;weight[j]+=w;weight[k]+=w
 }
 let fill=new Uint16Array(n),total=weight.reduce((a,b)=>a+b),id=0,sum=weight[0],paths=[],held=0
 for(let s=0;s<count;s++){
 while(sum<(s+.5)*total/count&&id<n-1)sum+=weight[++id]
 let i=id,path=[],stuck=false
 while(true){
 if(show)path.push(pts[i])
 let rim=i<45||i>=n-45||i%45===0||i%45===44
 if(slopes[i]<=limit&&(!rim||down[i]<0)){
 stuck=!rim&&fill[i]++<Math.ceil(count*(.003+.012*limit))
 if(stuck)held++
 break
 }
 i=down[i]
 }
 if(show)paths.push({path,stuck})
 }
 return {held,count,paths}
}
self.onmessage=({data:seed})=>{
 const deck=Deal12.order(seed),people=seed.match(/../g).map((s,i)=>{let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);a.mail=a.memory;return a})
 let g=people.map(a=>a.memory/256),glyphs=new Set(),log=[]
 const test=p=>dip(dough(p),.24,233).held
 let score=test(g),initial=score,stages=[dough(g).pts],trials=[]
 for(let n=0;n<8;n++){
 let mail=people.map(a=>a.mail)
 let options=people.map((a,i)=>{
 let left=mail[(i+11)%12],right=mail[(i+1)%12],w=Deal12.pulse(deck[i],a.memory,left,right)
 let run=execute(a.tape,[a.memory,left,right,Math.round(127*(1+w)),n,score,Math.floor(255*g[i]),i])
 run.steps.forEach(s=>s.path.forEach(o=>glyphs.add(language.names[o.g])))
 a.tape=run.next;a.memory=crossWord(a.memory,run.r[5]);a.mail=run.stream.at(-1)
 let p=g.slice();p[i]=(run.r[3]+a.mail+Math.round(127*(1+w)))%256/256
 return {p,i,score:test(p)}
 })
 let best=options.reduce((a,b)=>a.score>=b.score?a:b)
 trials.push({lot:best.i,pts:dough(best.p).pts,score:best.score,prior:score,all:options.map(x=>x.score)})
 if(best.score>score){g=best.p;score=best.score;log.push(best.i)}else log.push(-1)
 stages.push(dough(g).pts)
 }
 let mesh=dough(g)
 postMessage({mesh,stages,trials,deck,g,log,initial,score,glyphs:glyphs.size,tests:[.08,.24,.48].map(c=>dip(mesh,c,900,true))})
}
