importScripts('create.js','tree12.js');
// SCIENTIFIC EDITION v1. Frozen pre-registered computational specification.
const VERSION=1,MM=Math.sqrt(180),U=60,V=44,ROUNDS=4,GRAVITY=9.81;
const BASE=[12,128,0,128,0,0,0,0,0,0,128,128].map(Number);
const FORM=['curl','width','bend','twist','rib count','rib depth','ruffle','flute count','swirl','waist','length','orientation'];
const ARMS=['A · LOTS+K+feedback','B · LOTS−K','C · LOTS−feedback','D · conventional'];
const PHYSICS={areaM2:.0018,wallM:.001,durationS:6,train:{u:14,v:10,dt:1},fine:{u:28,v:20,dt:.5},display:{u:32,v:24,dt:.25},fluids:[{rho:1030,mu:.10,tau:.1,h:.0008},{rho:1050,mu:.35,tau:.8,h:.0008},{rho:1080,mu:1,tau:2,h:.001}],surfaceTensionIllustrative:.045};
const TRAIN=[[0,0],[PI,0],[PI/2,0],[3*PI/2,0],[0,PI/2],[0,-PI/2]];
const clip=(x,a,b)=>Math.max(a,Math.min(b,x)),sum=x=>x.reduce((s,v)=>s+v,0);
function check(x,m){if(!x)throw Error(m)}
const scoreByte=s=>Math.round(clip(s,0,1000)*255/1000);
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

// A 12-cell quality-diversity archive allows less successful but morphologically
// distinct ancestors to survive. Same parent-choice mechanism for random control.
const niche=g=>Math.min(3,g[0]>>6)*3+Math.min(2,Math.floor(g[3]*3/256));
function retain(archive,g,score){if(score<0)return;const id=niche(g),old=archive[id];if(!old||score>old.score)archive[id]={g:g.slice(),score}}
function parentOf(archive,g,score,a,b){const options=archive.filter(Boolean);return (a&1)&&options.length?options[b%options.length]:{g,score}}
// Bingham plane-film flux (m²/s per metre of width), gravity-only component.
// The yielded depth a is nonnegative; q is the integral of no-slip velocity
// plus the plug contribution. This is a lubrication approximation, not full CFD.
function flux(h,G,mu,tau){
 if(h<=0||G<=0)return 0;
 const a=Math.max(0,h-tau/G);
 return G*a*a*(3*h-a)/(6*mu)
}
function network(m){
 const n=m.pts.length, scale=MM/1000, p=m.pts.map(v=>v.map(x=>x*scale)),area=Float64Array.from(m.weights,x=>x/m.area*PHYSICS.areaM2),norm=Array.from({length:n},()=>[0,0,0]),emap=new Map();
 function edge(i,j,ar){
  if(i>j)[i,j]=[j,i];const key=i*n+j;let e=emap.get(key);
  if(!e){const v=p[j].map((x,k)=>x-p[i][k]),L=hypot(...v);e={i,j,v,L,w:0};emap.set(key,e)}
  e.w+=2*ar/(3*e.L);
 }
 for(const [i,j,k] of m.faces){
  const a=p[j].map((x,h)=>x-p[i][h]),b=p[k].map((x,h)=>x-p[i][h]),c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],ar=hypot(...c)/2;
  for(const h of [i,j,k])for(let d=0;d<3;d++)norm[h][d]+=c[d];
  edge(i,j,ar);edge(j,k,ar);edge(k,i,ar)
 }
 for(const v of norm){const l=hypot(...v)||1;for(let k=0;k<3;k++)v[k]/=l}
 const stride=m.vN+1,rim=[];
 function addRim(i,inner,neighbors){
  const v=p[i].map((x,k)=>x-p[inner][k]),L=hypot(...v);
  const w=neighbors.filter(j=>j>=0&&j<n).reduce((s,j)=>s+hypot(...p[i].map((x,k)=>x-p[j][k]))/2,0);
  if(w>0)rim.push({i,v,L,w})
 }
 for(let i=0;i<=m.uN;i++)for(let j=0;j<=m.vN;j++){
  const k=i*stride+j;
  if(i===0)addRim(k,k+stride,[j>0?k-1:-1,j<m.vN?k+1:-1]);
  if(i===m.uN)addRim(k,k-stride,[j>0?k-1:-1,j<m.vN?k+1:-1]);
  if(j===0)addRim(k,k+1,[i>0?k-stride:-1,i<m.uN?k+stride:-1]);
  if(j===m.vN)addRim(k,k-1,[i>0?k-stride:-1,i<m.uN?k+stride:-1]);
 }
 const E=[...emap.values()],M=E.length+rim.length,I=new Int32Array(M),J=new Int32Array(M),W=new Float64Array(M),L=new Float64Array(M),X=new Float64Array(M),Y=new Float64Array(M),Z=new Float64Array(M);
 [...E,...rim].forEach((e,k)=>{I[k]=e.i;J[k]=e.j??-1;W[k]=e.w;L[k]=e.L;X[k]=e.v[0];Y[k]=e.v[1];Z[k]=e.v[2]});
 return {n,p,area,norm,I,J,W,L,X,Y,Z,M};
}
// Gravity-only upwind graph transport. Hydrostatic thickness gradients,
// substrate curvature and capillarity are intentionally omitted. Since gravity
// only permits strict downhill edges, each implicit time step is solved in
// topological height order. Outflow is an implicit local mass balance.
function simulate(net,f,orientation,dt,frames=false){
 const {n,area,I,J,W,L,X,Y,Z,M}=net,[roll,tilt]=orientation,up=[sin(tilt),cos(tilt)*cos(roll),cos(tilt)*sin(roll)];
 const rhoG=f.rho*GRAVITY,vol=Float64Array.from(area,x=>x*f.h),total=sum(Array.from(vol)),height=net.p.map(p=>p[0]*up[0]+p[1]*up[1]+p[2]*up[2]),order=Array.from({length:n},(_,i)=>i).sort((a,b)=>height[b]-height[a]),out=Array.from({length:n},()=>[]),steps=Math.round(PHYSICS.durationS/dt);
 for(let e=0;e<M;e++){
  const i=I[e],j=J[e],drop=-(X[e]*up[0]+Y[e]*up[1]+Z[e]*up[2]);
  if(abs(drop)<1e-12||j<0&&drop<=0)continue;
  const src=drop>0?i:j,dst=drop>0?j:i,G=rhoG*abs(drop)/L[e];
  if(dst>=0)check(height[src]>height[dst],'strict descent');
  // q = c*a²*(2h+b); derivative = 6*c*a*h.
  out[src].push({dst,b:f.tau/G,c:G*W[e]/(6*f.mu)})
 }
 let lost=0,maxResidual=0,maxH=f.h,maxRootError=0,rootCount=0;
 const shots=frames?[Array.from(vol,(v,i)=>v/area[i])]:null,curve=[1];
 for(let t=0;t<steps;t++){
  for(const i of order){
   const edges=out[i],available=vol[i],A=area[i];if(!edges.length||available<=0)continue;
   const h0=available/A;let h=h0,lo=0,hi=h0;
   // Safeguarded Newton solve for A*h + dt*sum(q(h)) = available.
   for(let k=0;k<14;k++){
    let F=A*h-available,dF=A;
    for(const e of edges){const a=h-e.b;if(a>0){F+=dt*e.c*a*a*(2*h+e.b);dF+=dt*6*e.c*a*h}}
    if(abs(F)<=Math.max(1e-19,available*1e-8))break;
    if(F>0)hi=h;else lo=h;
    const trial=h-F/dF;h=trial>lo&&trial<hi?trial:(lo+hi)/2
   }
   const rates=edges.map(e=>{const a=Math.max(0,h-e.b);return e.c*a*a*(2*h+e.b)}),rate=sum(rates);
   if(rate<=0)continue;
   const emitted=clip(available-A*h,0,available);
   maxRootError=max(maxRootError,abs(emitted-dt*rate)/Math.max(total,1e-20));rootCount++;
   vol[i]=available-emitted;
   for(let e=0;e<edges.length;e++){const d=emitted*rates[e]/rate,j=edges[e].dst;if(j<0)lost+=d;else vol[j]+=d}
  }
  let remaining=0;for(let i=0;i<n;i++){check(vol[i]>=0,'nonnegative liquid');remaining+=vol[i];maxH=max(maxH,vol[i]/area[i])}
  const residual=abs(remaining+lost-total)/total;maxResidual=max(maxResidual,residual);check(residual<1e-9,'mass conservation');
  curve.push(clip(remaining/total,0,1));if(frames)shots.push(Array.from(vol,(v,i)=>v/area[i]))
 }
 return {fraction:curve.at(-1),initialMassG:total*f.rho*1000,retainedMassG:curve.at(-1)*total*f.rho*1000,drainedMassG:lost*f.rho*1000,maxResidual,maxRootError,rootCount,limiter:0,maxH,curve,shots,dt};
}
// Validation directions and fluid parameter perturbations never enter the optimizer.
// Seeded, distinct from training, deterministic for reproducibility.
function validationCases(seed){
 const r=random(seed+'sealed-validation-v1'),cases=[];
 for(let i=0;i<8;i++){
  const roll=(i+.17+r()/255*.64)*T/8,tilt=Math.asin((i%2?1:-1)*(.25+.55*r()/255));
  const f=PHYSICS.fluids[i%3],scale=()=>.85+.3*r()/255;
  cases.push({o:[roll,tilt],f:{rho:f.rho,mu:f.mu*scale(),tau:f.tau*scale(),h:f.h*scale()}})
 }
 return cases
}
const trainCases=TRAIN.flatMap(o=>PHYSICS.fluids.map(f=>({o,f})));
function evaluate(g,cases=trainCases,res=PHYSICS.train){
 const m=meshFor(g,res.u,res.v);if(!m.quality.valid)return {score:-1,mean:0,worst:0,quality:m.quality,values:[],limiter:0,residual:0};
 const net=network(m),results=cases.map(({o,f})=>simulate(net,f,o,res.dt)),values=results.map(x=>x.fraction),mean=sum(values)/values.length,worst=min(...values);
 return {score:Math.round(500*(mean+worst)),mean,worst,quality:m.quality,values,rootError:max(...results.map(x=>x.maxRootError)),residual:max(...results.map(x=>x.maxResidual)),maxH:max(...results.map(x=>x.maxH))};
}
function benchmark(){
 const h=.001,G=1000,mu=.2;
 check(abs(flux(h,G,mu,0)-G*h**3/(3*mu))<1e-14,'Newtonian analytic limit');
 check(flux(h,G,mu,2)===0,'unyielded analytic limit');
 check(flux(h,G,mu,0)>flux(h,G,mu,.5),'yield monotonic');
 const m=meshFor(BASE,16,12),n=network(m),f=PHYSICS.fluids[1],a=simulate(n,f,[.5,.5],.5),b=simulate(n,f,[.5,.5],.25);
 check(a.maxResidual<1e-9&&b.maxResidual<1e-9,'mass balance test');
 return {newtonian:true,unyielded:true,massError:max(a.maxResidual,b.maxResidual),dtSensitivity:abs(a.fraction-b.fraction)};
}
// Fickian 1D slab, constant diffusivity and fixed boundary concentration;
// parameter scenarios, not calibrated cooking times. Identical for all equal-thickness sheets.
function hydration(t,D,thickness=PHYSICS.wallM){
 let s=0;for(let j=0;j<60;j++){let k=2*j+1;s+=Math.exp(-k*k*PI*PI*D*t/(thickness*thickness))/(k*k)}
 return clip(1-8*s/(PI*PI),0,1)
}
function initialArm(seed,i){
 const people=i===3?[]:seed.match(/../g).map((s,j)=>{let a=artist(parseInt(s,16),j);a.tape=bootstrap(a);a.mail=a.memory;a.feedback=128;a.decision=0;return a});
 const g=BASE.slice(),best=evaluate(g),archive=Array(12).fill(null);retain(archive,g,best.score);
 return {g,best,archive,people,glyphNames:[],total:0,changed:0}
}
function armStep(seed,id,previous,gen){
 const deck=Deal12.order(seed),state=previous||initialArm(seed,id);
 const g0=state.g.slice(),people=state.people.map(a=>Object.assign(artist(a.memory,a.index),a,{tape:a.tape.slice()})),archive=state.archive.map(x=>x?{g:x.g.slice(),score:x.score}:null);
 let g=g0,best=state.best,traceSet=new Set(state.glyphNames),audit=[],rounds=[],changed=0;
 const rng=random(seed+'conventional-'+gen),trace=run=>run.steps.forEach(s=>s.path.forEach(o=>traceSet.add(language.names[o.g])));
 const feedback=id!==2,lan=id!==1;
 for(let round=0;round<ROUNDS;round++){
  const pass=((gen-1)*ROUNDS+round)&255,inbox=people.map(a=>({...a,tape:a.tape.slice()})),options=[];
  for(let i=0;i<12;i++){
   let p,parent,axes=[],offer=true,record={gen,round:round+1,lot:id===3?null:i+1,arm:id};
   if(id===3){
    parent=parentOf(archive,g,best.score,rng(),rng());const m=mutate(parent.g,Array.from({length:9},rng));p=m.p;axes=m.axes;
   }else{
    const a=people[i],priorTape=a.tape.slice(),F=feedback?a.feedback:128,D=feedback?a.decision:0,S=feedback?scoreByte(best.score):128;
    const run0=execute(a.tape,[a.memory,inbox[(i+1)%12].mail,pass,i,S,a.goal,F,D]);trace(run0);
    const peer=gen===1&&round===0?(i+1)%12:(i+1+run0.r[0]%11)%12,other=inbox[peer];
    const pulse=lan?Deal12.pulse(deck[i],a.memory,other.memory,other.mail):0,K=lan?Math.round(127*(1+pulse)):127;
    const syn=synth(a,other,other.mail,K,pass);trace(syn.maker);trace(syn.run);
    parent=parentOf(archive,g,best.score,run0.r[3],run0.r[4]);
    const inputs=[a.memory,other.mail,K,pass,S,F,parent.g[run0.r[2]%12],D],run=execute(syn.program,inputs);trace(run);
    a.tape=run.next;a.memory=crossWord(a.memory,run.r[5]);a.mail=run.stream.at(-1);a.goal=run.r[6];
    const m=mutate(parent.g,[...run.r,...run.stream,...run.next]);offer=(run.r[0]&15)!==0;p=offer?m.p:parent.g.slice();axes=offer?m.axes:[];
    Object.assign(record,{peer:peer+1,K:lan?deck[i]:null,Kbyte:K,pulse,inputs,priorTape,priorFeedback:F,priorDecision:D})
   }
   // Refusal consumes an equally costed evaluation of the unchanged parent.
   const value=evaluate(p);if(value.score>=0&&!meshFor(p,32,24).quality.valid)value.score=-1;
   const differs=p.some((x,k)=>x!==parent.g[k]);if(differs)changed++;
   Object.assign(record,{offered:offer,changed:differs,axes,parentGenes:parent.g.slice(),parentScore:parent.score,genes:p.slice(),score:value.score});
   options.push({i,p,value,record});audit.push(record)
  }
  const prior=best.score,chosen=options.reduce((a,b)=>b.value.score>a.value.score?b:a),accepted=chosen.value.score>prior;
  if(accepted){g=chosen.p;best=chosen.value}
  for(const o of options)retain(archive,o.p,o.value.score);
  for(const o of options){
   const rec=o.record,won=accepted&&chosen.i===o.i;rec.accepted=won;
   if(id!==3){
    const a=people[o.i],change=rec.score<0?-127:clip(rec.score-rec.parentScore,-127,127);
    a.feedback=feedback?128+change:128;a.decision=feedback?(won?3:!rec.offered?0:rec.score<0?1:2):0;
    const react=execute(a.tape,[a.memory,a.feedback,a.decision,feedback?scoreByte(best.score):128,feedback?scoreByte(prior):128,a.mail,pass,a.goal]);
    trace(react);a.tape=react.next;a.memory=crossWord(a.memory,react.r[5]);a.mail=react.stream.at(-1);a.goal=react.r[6];
    Object.assign(rec,{feedback:a.feedback,decision:a.decision,nextTape:a.tape.slice(),message:a.mail})
   }
  }
  rounds.push({round:round+1,prior,score:best.score,accepted,lot:id===3?null:chosen.i+1,genes:g.slice()});
  check(best.score>=prior,'monotone training')
 }
 return {g:g.slice(),best,archive,people:people.map(({index,memory,goal,tape,mail,feedback,decision})=>({index,memory,goal,tape:tape.slice(),mail,feedback,decision})),glyphNames:[...traceSet].sort(),total:(state.total||0)+12*ROUNDS,changed:(state.changed||0)+changed,audit,rounds};
}
function modelView(g,sauce=1,direction=[0,0]){
 const m=meshFor(g,PHYSICS.display.u,PHYSICS.display.v),net=network(m),f=PHYSICS.fluids[sauce],sim=simulate(net,f,direction,PHYSICS.display.dt,true);
 return {mesh:{pts:m.pts,faces:m.faces,radius:m.radius},sim,quality:m.quality,f};
}
function generation(seed,previous){
 check(/^[0-9a-f]{24}$/.test(seed),'seed');if(previous)check(previous.seed===seed&&previous.version===VERSION,'checkpoint identity');
 const gen=(previous?.gen||0)+1,cases=validationCases(seed),arms=[],reports=[];
 for(let i=0;i<4;i++){
  const st=armStep(seed,i,previous?.arms[i],gen),{audit,rounds,...next}=st;
  check(audit.length===12*ROUNDS,'matched budgets');
  const validation=evaluate(st.g,cases,PHYSICS.train),fine=evaluate(st.g,cases,PHYSICS.fine),timeFine=evaluate(st.g,cases,{...PHYSICS.train,dt:PHYSICS.fine.dt});
  reports.push({name:ARMS[i],g:st.g,training:st.best,validation,fine,timeFine,gridDelta:abs(fine.score-timeFine.score),dtDelta:abs(timeFine.score-validation.score),glyphs:st.glyphNames.length,niches:st.archive.filter(Boolean).length,total:st.total,changed:st.changed,rounds,audit});
  arms.push(next)
 }
 const row={gen,arms:reports.map(x=>({g:x.g,train:x.training.score,validation:x.validation.score,fine:x.fine.score,dtDelta:x.dtDelta,gridDelta:x.gridDelta,total:x.total,changed:x.changed,niches:x.niches}))};
 const baseline=previous?.baseline||{train:evaluate(BASE),validation:evaluate(BASE,cases,PHYSICS.train),fine:evaluate(BASE,cases,PHYSICS.fine)};
 const history=[...(previous?.history||[]),row],checkpoint={version:VERSION,seed,gen,arms,history,baseline};
 return {seed,gen,deck:Deal12.order(seed),reports,history,checkpoint,baseline,benchmark:previous?.benchmark||benchmark(),protocol:PHYSICS,hydration:[1e-10,3e-10,1e-9].map(D=>({D,uptake5min:hydration(300,D),uptake10min:hydration(600,D)}))};
}
self.onmessage=({data})=>{
 if(data.kind==='view'){postMessage({kind:'view',id:data.id,...modelView(data.g,data.sauce,data.direction)});return}
 postMessage({kind:'generation',...generation(data.seed,data.checkpoint||null)})
};
