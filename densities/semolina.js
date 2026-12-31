importScripts('create.js','tree12.js')
// One connected sheet, rolled across its width, fluted, pinched and twisted along its length.
function dough(g,U=60,V=44){
 let pts=[],faces=[],area=0
 let waves=3+Math.floor(g[4]*6),folds=2+Math.floor(g[7]*5)
 for(let i=0;i<=U;i++)for(let j=0;j<=V;j++){
 let u=i/U,v=j/V,t=u*T,b=v*2-1,s=t*waves+g[1]*6
 let a=b*(.68+g[0]*3.44)+.3*sin(t*2)*g[8]
 let r=(.41+.36*g[1])*(1+.32*g[2]*cos(a*folds+t)+.19*g[5]*cos(s))*(1-.58*g[9]*sin(PI*u)**4)
 let Y=r*cos(a)+(.08+.32*g[6])*b**6*sin(s+3*b),Z=r*sin(a)+.16*b
 let spin=(g[3]-.5)*t*2.4+g[8]*sin(2*t)+g[11]*T
 let x=(u-.5)*(2.2+g[10]*2.5)+.14*g[6]*sin(a*4)*cos(t)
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
function surface(mesh,N){
 let h=new Float32Array(N*N).fill(-99),s=N/6
 let coords=mesh.pts.map(([x,y,z])=>[x*s+N/2,z*s+N/2,y])
 for(let [i,j,k] of mesh.faces){
 let [x,y,z]=coords[i],[a,b,c]=coords[j],[d,e,f]=coords[k],det=(a-x)*(e-y)-(b-y)*(d-x)
 if(abs(det)<1e-9)continue
 for(let Y=max(0,Math.ceil(min(y,b,e)));Y<=min(N-1,max(y,b,e));Y++)for(let X=max(0,Math.ceil(min(x,a,d)));X<=min(N-1,max(x,a,d));X++){
 let u=((X-x)*(e-y)-(Y-y)*(d-x))/det,v=((Y-y)*(a-x)-(X-x)*(b-y))/det
 if(u>=0&&v>=0&&u+v<=1)h[Y*N+X]=max(h[Y*N+X],z+(c-z)*u+(f-z)*v)
 }
 }
 return {h,N}
}
function pour({h,N},cling,count,trace=false){
 let paths=[],held=0,landed=0,pockets=0
 for(let i=0;i<count;i++){
 let r=1.42*Math.sqrt((i+.5)/count),a=2.399963*i,x=Math.round(N/2+N*r*cos(a)/6),y=Math.round(N/2+N*r*sin(a)/6)
 let path=[],hit=h[y*N+x]>-90,stuck=false
 if(hit)landed++
 for(let step=0;hit&&step<N;step++){
 let z=h[y*N+x],best=0,X=x,Y=y
 if(trace)path.push([(x-N/2)*6/N,z+.023,(y-N/2)*6/N])
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
 if(!dx&&!dy)continue
 let drop=(z-h[(y+dy)*N+x+dx])*N/(6*hypot(dx,dy))
 if(drop>best){best=drop;X=x+dx;Y=y+dy}
 }
 if(best<=cling){stuck=true;held++;if(!best)pockets++;break}
 if(best>3.6)break
 x=X;y=Y
 }
 if(trace)paths.push({path,hit,stuck,x:r*cos(a),z:r*sin(a)})
 }
 return {held,landed,pockets,paths,count}
}
self.onmessage=({data:seed})=>{
 const deck=Deal12.order(seed),people=seed.match(/../g).map((s,i)=>{let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);a.mail=a.memory;return a})
 let g=people.map(a=>a.memory/256),glyphs=new Set(),log=[]
 const test=p=>pour(surface(dough(p),96),.24,233).held
 let score=test(g),initial=score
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
 if(best.score>score){g=best.p;score=best.score;log.push(best.i)}else log.push(-1)
 }
 let mesh=dough(g),field=surface(mesh,192)
 postMessage({mesh,deck,g,log,initial,score,glyphs:glyphs.size,tests:[.08,.24,.48].map(c=>pour(field,c,900,true))})
}
