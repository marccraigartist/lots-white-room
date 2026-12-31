importScripts('create.js','tree12.js');
// Model units: 10 square units = 1800 mm². Constant nominal sheet thickness 1 mm.
const MM=Math.sqrt(180), U=60,V=44, ROUNDS=8, N=233, HO=900;
const BASE=[12,128,0,128,0,0,0,0,0,0,128,128];
const FORM=[ 'curl','width','bend','twist','rib count','rib depth','ruffle','flute count','swirl','waist','length','orientation'];
const TRAIN=[[0,0],[1.1,.65],[2.4,-.7]], HOLD=[[0,0],[.55,1.05],[1.9,-.95],[2.9,.4],[4.2,.8]];
const TAU=[2,5,8], RHO=1050, GRAVITY=9.81, FILM=.001;
const clip=(x,a,b)=>Math.max(a,Math.min(b,x)), sum=x=>x.reduce((s,v)=>s+v,0);
function check(x,m){if(!x)throw Error(m)}
function meshFor(bytes,uN=U,vN=V){
 const g=bytes.map(b=>b/255), pts=[],faces=[];
 const length=1.7+2.1*g[10], width=.45+.6*g[1], wave=2+Math.floor(6*g[4]), flute=2+Math.floor(4*g[7]);
 let area=0;
 for(let i=0;i<=uN;i++)for(let j=0;j<=vN;j++){
  const u=i/uN,t=u*T,b=2*j/vN-1;
  const A=.06+2.65*g[0]*(.85+.15*cos(t+g[8]*T));
  const a=A*b, radius=width*(1-.42*g[9]*sin(PI*u)**2)/A;
  const delta=Math.min(width,radius)*(.18*g[5]*cos(t*wave+3*b)+.09*g[6]*b**6*sin(t*wave+2*b)+.1*g[7]*cos(a*flute+t));
  const r=radius+delta;
  const Y=r*sin(a), Z=radius-r*cos(a);
  const spin= (g[3]-.5)*2.5*t + .8*g[8]*sin(t)+T*g[11];
  pts.push([(u-.5)*length,Y*cos(spin)-Z*sin(spin)+.32*g[2]*sin(t),Y*sin(spin)+Z*cos(spin)+.18*g[2]*cos(t)]);
  if(i&&j){let k=pts.length-1;faces.push([k-vN-2,k-1,k],[k-vN-2,k,k-vN-1])}
 }
 const weights=new Float64Array(pts.length),edges=Array.from({length:pts.length},()=>[]);
 for(const [a,b,c] of faces){
  const p=pts[a],q=pts[b],r=pts[c], x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],X=r[0]-p[0],Y=r[1]-p[1],Z=r[2]-p[2];
  const w=.5*hypot(y*Z-z*Y,z*X-x*Z,x*Y-y*X);area+=w;weights[a]+=w/3;weights[b]+=w/3;weights[c]+=w/3;
  for(const [i,j] of [[a,b],[b,c],[c,a]]){if(!edges[i].includes(j))edges[i].push(j);if(!edges[j].includes(i))edges[j].push(i)}
 }
 check(area>0&&Number.isFinite(area),'area');
 const factor=Math.sqrt(10/area),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const p of pts)for(let k=0;k<3;k++){lo[k]=min(lo[k],p[k]);hi[k]=max(hi[k],p[k])}
 let radius=0;
 for(const p of pts){for(let k=0;k<3;k++)p[k]=(p[k]-(lo[k]+hi[k])/2)*factor;radius=max(radius,hypot(...p))}
 const stride=vN+1, edgeDist=(i,j)=>hypot(...pts[i].map((x,k)=>x-pts[j][k]))*MM;
 let rim=Infinity, bend=Infinity;
 for(let i=0;i<=uN;i++)rim=min(rim,edgeDist(i*stride,i*stride+vN));
 // Discrete circumradius along the two parameter directions; not a solid-thickness certificate.
 function curve(a,b,c){
  const p=pts[a],q=pts[b],r=pts[c], x=q.map((v,k)=>v-p[k]),y=r.map((v,k)=>v-p[k]);
  const cp=hypot(x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]);
  if(cp>1e-10)bend=min(bend,edgeDist(a,b)*edgeDist(b,c)*edgeDist(a,c)/(2*cp*MM*MM));
 }
 for(let i=0;i<=uN;i++)for(let j=0;j<=vN;j++){
  let n=i*stride+j;
  if(i>0&&i<uN)curve(n-stride,n,n+stride);
  if(j>0&&j<vN)curve(n-1,n,n+1);
 }
 const size=hi.map((x,k)=>(x-lo[k])*factor*MM),valid=rim>=2&&bend>=1.25&&size[0]>=20&&size[0]<=85&&Math.max(size[1],size[2])<=65;
 check(Math.abs(sum(Array.from(weights))/area-1)<1e-9,'quadrature conservation');
 return {pts,faces,radius,edges,weights,area,uN,vN,quality:{rimMm:rim,bendMm:bend,sizeMm:size,valid,areaMm2:1800,nominalThicknessMm:1}};
}
function drain(mesh,tau,orientation,count,show=false){
 const {pts,edges,weights,vN,uN,area}=mesh, n=pts.length, [roll,tilt]=orientation;
 const up=[sin(tilt),cos(tilt)*cos(roll),cos(tilt)*sin(roll)];
 const y=pts.map(p=>p[0]*up[0]+p[1]*up[1]+p[2]*up[2]);
 const down=new Int32Array(n).fill(-1), slopes=new Float64Array(n), limit=clip(tau/(RHO*GRAVITY*FILM),0,1), stride=vN+1;
 for(let i=0;i<n;i++)for(const j of edges[i]){
  const h=y[i]-y[j];if(h<=1e-10)continue;
  const s=h/hypot(...pts[i].map((x,k)=>x-pts[j][k]));
  if(s>slopes[i]){slopes[i]=s;down[i]=j}
 }
 const boundary=i=>i<stride||i>=n-stride||i%stride===0||i%stride===vN;
 const fill=new Uint32Array(n),paths=[],total=area;let id=0,cumulative=weights[0],held=0;
 for(let s=0;s<count;s++){
  while(cumulative<(s+.5)*total/count&&id<n-1)cumulative+=weights[++id];
  let i=id,path=[],stuck=false;
  for(let hops=0;;hops++){
   check(hops<=n,'strict descent');
   if(show)path.push(pts[i]);
   if(boundary(i))break;
   if(slopes[i]<=limit||down[i]<0){
    const cap=Math.max(1,Math.ceil(count*weights[i]/total*(1+2*limit)));
    stuck=fill[i]++<cap;if(stuck)held++;break;
   }
   check(y[down[i]]<y[i],'downhill');i=down[i];
  }
  if(show)paths.push({path,stuck})
 }
 check(held>=0&&held<=count,'portion conservation');
 return {held,count,paths,tau,orientation};
}
function evaluate(b,orientations=TRAIN,u=28,v=20,count=N){
 const m=meshFor(b,u,v); if(!m.quality.valid)return {score:-1,quality:m.quality,values:[]};
 const values=orientations.flatMap(o=>TAU.map(t=>drain(m,t,o,count).held/count));
 return {score:Math.round(500*(sum(values)/values.length+Math.min(...values))),quality:m.quality,values};
}
function mutate(g,bytes){
 const p=g.slice(),k=1+bytes[0]%4,used=new Set();
 for(let i=0;i<k;i++){
  let axis=bytes[1+i*2]%12,raw=bytes[2+i*2],delta=(raw%81)-40;
  p[axis]=raw>=192?((raw-192)*4):clip(p[axis]+(delta||1),0,255);used.add(axis);
 }
 return {p,axes:[...used]};
}
function random(seed){
 let h=2166136261;for(const c of seed)h=Math.imul(h^c.charCodeAt(0),16777619);if(!h)h=1;
 return ()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return h&255};
}
function runDiscovery(seed){
 check(/^[0-9a-f]{24}$/.test(seed),'seed');
 const deck=Deal12.order(seed),people=seed.match(/../g).map((s,i)=>{let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);a.mail=a.memory;return a});
 check(new Set(deck).size===12,'distinct K');
 let g=BASE.slice(), best=evaluate(g),initial=best.score,control=g.slice(),controlBest=best, glyphs=new Set(),log=[],trials=[],audit=[],stages=[meshFor(g).pts],rng=random(seed+'matched-control'),tested=0;
 const trace=run=>run.steps.forEach(s=>s.path.forEach(o=>glyphs.add(language.names[o.g])));
 for(let round=0;round<ROUNDS;round++){
  const inbox=people.map(a=>({memory:a.memory,tape:a.tape.slice(),mail:a.mail,index:a.index}));
  const options=[];
  for(let i=0;i<12;i++){
   const a=people[i], initialRun=execute(a.tape,[a.memory,inbox[(i+1)%12].mail,round,i,best.score&255,a.goal,a.mail,deck[i]]);
   trace(initialRun);
   // First round ring ensures every LOT sends/receives. Later each chooses its peer.
   const peer=round===0?(i+1)%12:(i+1+initialRun.r[0]%11)%12;
   const other=inbox[peer],pulse=Deal12.pulse(deck[i],a.memory,other.memory,other.mail);
   const k=Math.round(127*(1+pulse));
   const syn=synth(a,other,other.mail,k,round);
   trace(syn.maker);trace(syn.run);
   const run=execute(syn.program,[a.memory,other.mail,k,round,best.score&255,a.goal,g[initialRun.r[2]%12],a.index]);
   trace(run);
   a.tape=run.next;a.memory=crossWord(a.memory,run.r[5]);a.mail=run.stream.at(-1);a.goal=run.r[6];
   const choice=run.r[0]&15;
   const mutation=mutate(g,[...run.r,...run.stream,...run.next]);
   const p=mutation.p;
   const offer=choice!==0;
   let value=null;
   if(offer){value=evaluate(p);if(value.score>=0&&!meshFor(p).quality.valid)value.score=-1;tested++;
    const q=mutate(control,Array.from({length:9},rng)).p,c=evaluate(q);if(c.score>=0&&!meshFor(q).quality.valid)c.score=-1;
    // Control generation uses round-start incumbent, just as the LOTS candidates do.
    options.push({i,p,value,axes:mutation.axes,control:q,c});
   }
   audit.push({round:round+1,lot:i+1,peer:peer+1,K:deck[i],pulse,tape:a.tape.slice(),message:a.mail,offered:offer,genes:offer?p:null,axes:offer?mutation.axes:[],score:value?.score??null,quality:value?.quality??null,controlGenes:offer?options.at(-1).control:null,controlScore:offer?options.at(-1).c.score:null});
  }
  const chosen=options.reduce((a,b)=>!a||b.value.score>a.value.score?b:a,null);
  const ctrl=options.reduce((a,b)=>!a||b.c.score>a.c.score?b:a,null);
  if(ctrl&&ctrl.c.score>controlBest.score){control=ctrl.control;controlBest=ctrl.c}
  const prior=best.score,accepted=!!chosen&&chosen.value.score>prior;
  log.push(accepted?chosen.i:-1);
  if(accepted){g=chosen.p;best=chosen.value}
  trials.push({lot:chosen?.i??0,pts:meshFor(chosen&&chosen.value.score>=0?chosen.p:g).pts,score:chosen?.value.score??-1,prior,axes:chosen?.axes??[],accepted,offers:options.length,all:options.map(o=>({lot:o.i+1,score:o.value.score}))});
  stages.push(meshFor(g).pts);
  check(best.score>=prior,'incumbent monotonic');
 }
 const final=meshFor(g),baseline=meshFor(BASE),training=best,hold=evaluate(g,HOLD,U,V,HO),controlHold=evaluate(control,HOLD,U,V,HO),baseHold=evaluate(BASE,HOLD,U,V,HO);
 const tests=TAU.map(t=>drain(final,t,[0,0],HO,true));
 check(audit.length===96&&audit.slice(0,12).every(x=>x.peer!==x.lot),'encounters');
 return {mesh:{pts:final.pts,faces:final.faces,radius:final.radius},stages,trials,deck,g,log,initial,score:best.score,glyphs:glyphs.size,tests,seed,audit,tested,controlScore:controlBest.score,training,hold,controlHold,baseHold,quality:final.quality,genes:FORM,baseGenes:BASE,controlGenes:control};
}
self.onmessage=({data:seed})=>{try{postMessage(runDiscovery(seed))}catch(e){throw e}};
