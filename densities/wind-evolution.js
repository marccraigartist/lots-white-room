/* WHITE ROOM — bounded evolutionary wind-tunnel screening. SI units.
   Native LOTS47 and Langlands numerical inputs from original room.
   Reduced-order pressure-panel model, NOT CFD or certification. */
importScripts('create.js','tree12.js');
const N=12, G=36, rho=1.225, E=45e9, allowable=400e6, ribDensity=1600, ribBudget=.32, radiusBudget=.65, fabricBudget=1.85;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), sum=a=>a.reduce((s,x)=>s+x,0), avg=a=>sum(a)/a.length, norm=a=>Math.hypot(...a), dot=(a,b)=>sum(a.map((x,i)=>x*b[i])), minus=(a,b)=>a.map((x,i)=>x-b[i]), plus=(a,b)=>a.map((x,i)=>x+b[i]), times=(a,s)=>a.map(x=>x*s), xp=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d], mix=(a,b,t)=>a+(b-a)*t;
function RNG(seed){let h=2166136261;for(const c of seed)h=Math.imul(h^c.charCodeAt(0),16777619);return ()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return(h>>>0)/4294967296}}
const bounds=[[.52,.78],[.12,.46],[0,.085],[.0036,.0066],[-.035,.055],[.045,.14]];
function dimensions(d){return d.map(row=>row.map((v,k)=>mix(...bounds[k],v)))}
function budget(g){
 g=g.map(r=>r.map(x=>clamp(x)));let d=dimensions(g);
 let scale=radiusBudget/Math.sqrt(avg(d.map(x=>x[0]**2)));
 // Radius RMS fixed exactly. Preserve shared ribs, not individually clipped after scaling.
 d.forEach(r=>r[0]*=scale);
 let mass=sum(d.map(([r,h,v,diam])=>ribDensity*Math.PI*diam**2/4*Math.hypot(r,h)));
 if(mass>ribBudget){let s=Math.sqrt(ribBudget/mass);d.forEach(r=>r[3]*=s);mass=ribBudget}
 return {g,d,mass};
}
function geometry(design,rad=3,ang=2){
 let tris=[],panels=[],area=0,vent=0;
 const d=design.d;
 function vertex(i,t,u,cap){let a=d[i],b=d[(i+1)%N],m=k=>mix(a[k],b[k],t);
   let end=.37+m(5)/m(0)*clamp(m(2)/.005);
   let radial=cap?u*end:.37+.63*u;
   let th=(i+t)*T/N,r=radial*m(0),y=-m(1)*radial**1.65 + m(4)*sin(PI*t)*radial**3;
   if(cap)y+=m(2)*radial/end;
   return [r*cos(th),y,r*sin(th)]
 }
 for(let i=0;i<N;i++){
   vent+=d[i][2]*T/N*.37*d[i][0];
   for(let cap of [false,true]){
    let grid=arr(rad+1,j=>arr(ang+1,k=>vertex(i,k/ang,j/rad,cap)));
    panels.push({i,cap,grid});
    for(let j=0;j<rad;j++)for(let k=0;k<ang;k++){
     const q=[grid[j][k],grid[j][k+1],grid[j+1][k+1],grid[j+1][k]];
     for(let v of [[q[0],q[1],q[2]],[q[0],q[2],q[3]]]){
      let normal=xp(minus(v[1],v[0]),minus(v[2],v[0])),a=norm(normal)/2;
      if(a<1e-10)continue;normal=times(normal,1/(2*a));if(normal[1]<0)normal=times(normal,-1);
      tris.push({i,v,n:normal,a,p:times(plus(plus(v[0],v[1]),v[2]),1/3)});area+=a;
     }
    }
   }
 }
 return {tris,panels,area,vent};
}
// Normal momentum flux model: pressure difference proportional to signed normal velocity squared.
// Suction and vent relief are deliberately bracketed empirical assumptions, not solved airflow.
function loads(design,mesh,s){
 const {d}=design, {speed,az,tilt,coef,suction,relief}=s;
 const w=[cos(az)*cos(tilt),sin(tilt),sin(az)*cos(tilt)],q=.5*rho*speed**2;
 const ventFactor=1-relief*clamp(mesh.vent/(.085*T*.37*radiusBudget));
 let F=[0,0,0],H=[0,0,0],mom=arr(N,()=>[0,0,0]),tip=arr(N,()=>[0,0,0]),ribLoad=arr(N,()=>0);
 for(let t of mesh.tris){
  let mu=dot(w,t.n),pressure=q*(coef*mu*Math.abs(mu)+suction*t.n[1])*ventFactor;
  let f=plus(times(t.n,pressure*t.a),times(w,.015*q*t.a));F=plus(F,f);
  H=plus(H,xp(plus(t.p,[0,.64,0]),f));
  for(let i of [t.i,(t.i+1)%N]){
   let e=[cos(i*T/N),0,sin(i*T/N)],L=d[i][0],a=clamp(dot(t.p,e),0,L),part=times(f,.5),trans=minus(part,times(e,dot(part,e)));
   mom[i]=plus(mom[i],xp(times(e,a),trans));ribLoad[i]+=norm(trans);
   let I=PI*d[i][3]**4/64;
   tip[i]=plus(tip[i],times(trans,a*a*(3*L-a)/(6*E*I)));
  }
 }
 let stress=arr(N,i=>norm(mom[i])*d[i][3]/2/(PI*d[i][3]**4/64)),disp=tip.map(norm);
 let ratios=arr(N,i=>Math.max(1.5*stress[i]/allowable,disp[i]/.16,Math.max(0,tip[i][1])/(.8*d[i][1])));
 const pull=norm(F),torque=norm(H),risk=Math.max(...ratios,pull/90,torque/45);
 return {q,F,H,pull,torque,stress,disp,tip,ratios,risk,ventFactor};
}
const rainSamples=arr(61,i=>{let a=i*2.3999632297,r=.27*Math.sqrt((i+.5)/61);return [r*cos(a),r*sin(a)]});
function deform(p,i,t,design,loads){
 let d=design.d,rad=norm([p[0],p[2]])/mix(d[i][0],d[(i+1)%N][0],t);
 return plus(p,arr(3,k=>mix(loads.tip[i][k],loads.tip[(i+1)%N][k],t)*Math.min(rad,1)**2));
}
function observed(mesh,design,l,s){
 let hits=new Uint8Array(rainSamples.length),vx=s.speed*cos(s.az)/s.fall,vz=s.speed*sin(s.az)/s.fall;
 let highest=new Float32Array(rainSamples.length).fill(-2);
 for(let tr of mesh.tris){
  let v=tr.v.map(p=>{
   let angle=Math.atan2(p[2],p[0]);if(angle<0)angle+=T;
   let f=(angle-tr.i*T/N+T)%T/(T/N);if(f>2)f=0;
   let [x,y,z]=deform(p,tr.i,clamp(f),design,l);
   // Head plane 0.48 m below crown. Trace rain upstream along wind.
   return [x+vx*(y+.48),z+vz*(y+.48),y]
  });
  let [a,b,c]=v,dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;
  if(Math.abs(det)<1e-10)continue;
  let xmin=Math.min(...v.map(p=>p[0])),xmax=Math.max(...v.map(p=>p[0])),zmin=Math.min(...v.map(p=>p[1])),zmax=Math.max(...v.map(p=>p[1]));
  if(xmin>.27||xmax<-.27||zmin>.27||zmax<-.27)continue;
  for(let j=0;j<rainSamples.length;j++){let [x,z]=rainSamples[j];if(x<xmin||x>xmax||z<zmin||z>zmax)continue;
   let u=((x-a[0])*ey-(z-a[1])*ex)/det,vv=(dx*(z-a[1])-dy*(x-a[0]))/det;
   if(u>=0&&vv>=0&&u+vv<=1){let y=a[2]+u*(b[2]-a[2])+vv*(c[2]-a[2]);if(y>=-.48){hits[j]=1;highest[j]=Math.max(highest[j],y)}}
  }
 }
 return {cover:sum([...hits])/hits.length,highest:[...highest],samples:rainSamples};
}
function cases(seed,hold=false){
 const r=RNG(seed+(hold?'/holdout-v1':'/train-v1')), n=hold?24:12;
 return arr(n,i=>({speed:i%2?6+4*r():hold?16+4*r():20,az:(Math.floor(i/2)+.15+.7*r())*T/(n/2),tilt:(r()-.5)*.55,coef:.9+.7*r(),suction:.05+.18*r(),relief:.25+.45*r(),fall:5+4*r()}))
}
function evaluate(g,scenes,detail=false){
 let des=budget(g),mesh=detail?geometry(des,6,4):geometry(des),records=[],risks=[],rain=[],by=arr(N,()=>0);
 for(let s of scenes){
  let l=loads(des,mesh,s),rainTest=observed(mesh,des,l,s),cv=rainTest.cover;
  risks.push(l.risk);if(s.speed<=10)rain.push(cv);
  l.ratios.forEach((v,i)=>by[i]=Math.max(by[i],v));
  records.push({s,risk:l.risk,pull:l.pull,torque:l.torque,stress:Math.max(...l.stress)/1e6,deflection:Math.max(...l.disp),cover:cv,pass:l.risk<=1});
 }
 let worst=Math.max(...risks),coverage=Math.min(...rain),material=Math.max(0,mesh.area/fabricBudget-1);
 // Training loss fixed before exploration. Penalize failure, keep rainy head coverage in objective.
 let loss=1.7*worst+.4*avg(risks)+4*Math.max(0,worst-1)+3*(1-coverage)+.8*(1-avg(rain))+15*material+.15*des.mass/ribBudget;
 return {g:des.g,d:des.d,mass:des.mass,area:mesh.area,vent:mesh.vent,loss,worst,coverage,meanRain:avg(rain),pass:records.filter(x=>x.pass).length,by,records:detail?records:undefined};
}
const initial=()=>arr(N,()=>[.5,.34,0,.62,0.39,.4]);
function createAgents(seed){return seed.match(/../g).map((s,i)=>{let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);return {...a,mail:a.memory,success:0,failed:0,feedback:0,previous:arr(6,()=>0),step:.19}})}
function fitRun(seed,gens=G,send=()=>{}){
 const training=cases(seed),deck=Deal12.order(seed),people=createAgents(seed),random=RNG(seed+'/random-control'),glyphs=new Set();
 let controlAgents=arr(N,()=>({step:.19,previous:arr(6,()=>0)}));
 let base=evaluate(initial(),training),lots=base,ctrl=base,logs=[],path=[{generation:0,lots,ctrl}];
 for(let gen=1;gen<=gens;gen++){
  let mails=people.map(a=>a.mail),parent=lots,control=ctrl,choices=[],randomChoices=[];
  for(let i=0;i<N;i++){
   let a=people[i],l=mails[(i+11)%N],r=mails[(i+1)%N],pulse=Deal12.pulse(deck[i],a.memory,l,r);
   let input=[a.memory,l,r,Math.round(127*(pulse+1)),Math.round(clamp(parent.by[i]/2)*255),a.feedback&255,gen&255,Math.round(parent.coverage*255)];
   let run=execute(a.tape,input);for(let step of run.steps)for(let o of step.path)glyphs.add(language.names[o.g]);
   a.tape=run.next;a.mail=run.stream.at(-1);a.memory=crossWord(a.memory,run.r[3]);
   // Gate-produced bytes choose magnitude, active dimensions and direction. Failure feedback
   // enters the next execution; successful mutation vectors are inherited, failed ones shrink.
   let delta=arr(6,k=>((run.r[k]/127.5-1)*.78+.22*pulse)*a.step + .28*a.previous[k]);
   let mask=run.r[6]|1;delta=delta.map((v,k)=>(mask>>k)&1?v:0);
   let g=parent.g.map((row,j)=>j===i?row.map((v,k)=>clamp(v+delta[k])):row.slice());
   let candidate=evaluate(g,training),gain=parent.loss-candidate.loss;
   choices.push({i,candidate,gain,delta,inputs:input,output:run.r,pulse});
   // Matched control: same mutation budget, host topology, candidate count, selection rule.
   let ca=controlAgents[i],rm=Math.floor(random()*256)|1,rd=arr(6,k=>(rm>>k)&1?(.78*(2*random()-1)+.22*(2*random()-1))*ca.step+.28*ca.previous[k]:0);
   let rr=control.g.map((row,j)=>j===i?row.map((v,k)=>clamp(v+rd[k])):row.slice());
   let rc=evaluate(rr,training);randomChoices.push({i,candidate:rc,delta:rd,gain:control.loss-rc.loss});
  }
  let best=choices.reduce((b,c)=>c.candidate.loss<b.candidate.loss?c:b),rb=randomChoices.reduce((b,c)=>c.candidate.loss<b.candidate.loss?c:b);
  if(best.gain>1e-9)lots=best.candidate;
  if(rb.candidate.loss<ctrl.loss)ctrl=rb.candidate;
  for(let c of choices){let a=people[c.i];a.feedback=Math.round(clamp(.5+c.gain/2)*255);
   if(c.gain>0){a.previous=c.delta;a.success++;a.step=clamp(a.step*1.04,.05,.28)}else{a.previous=times(a.previous,-.35);a.failed++;a.step=clamp(a.step*.98,.05,.28)}
   a.memory=crossWord(a.memory,a.feedback);
  }
  for(let c of randomChoices){let a=controlAgents[c.i];if(c.gain>0){a.previous=c.delta;a.step=clamp(a.step*1.04,.05,.28)}else{a.previous=times(a.previous,-.35);a.step=clamp(a.step*.98,.05,.28)}}
  logs.push({gen,selected:lots===parent?null:best.i+1,controlSelected:ctrl===control?null:rb.i+1,lots:lots.loss,random:ctrl.loss,proposals:choices.map(c=>({lot:c.i+1,score:c.candidate.loss,gain:c.gain,delta:c.delta,inputs:c.inputs,output:c.output,pulse:c.pulse})),controlProposals:randomChoices.map(c=>({lot:c.i+1,score:c.candidate.loss,delta:c.delta,gain:c.gain}))});
  path.push({generation:gen,lots,ctrl});
  send({type:'generation',generation:gen,total:gens,lots,ctrl,base,glyphs:glyphs.size,winner:logs.at(-1).selected,deck,agents:people.map(a=>({success:a.success,failed:a.failed}))});
 }
 // Holdout is constructed and evaluated only after the run. No validation feedback.
 const holdout=cases(seed,true),final={base:evaluate(base.g,holdout,true),lots:evaluate(lots.g,holdout,true),random:evaluate(ctrl.g,holdout,true)},coarse={base:evaluate(base.g,holdout),lots:evaluate(lots.g,holdout),random:evaluate(ctrl.g,holdout)};
 return {type:'done',seed,generations:gens,deck,glyphs:[...glyphs],training,holdout,base,lots,ctrl,final,coarse,logs,path,agents:people.map(a=>({success:a.success,failed:a.failed,tape:a.tape,memory:a.memory}))};
}
self.onmessage=e=>{
 try{let {type,seed,gens,g,scenario}=e.data;
  if(type==='start')self.postMessage(fitRun(seed,gens,x=>self.postMessage(x)));
  else if(type==='probe'){
   let des=budget(g),mesh=geometry(des,6,4),l=loads(des,mesh,scenario),r=observed(mesh,des,l,scenario);
   self.postMessage({type:'probe',id:e.data.id,design:des,mesh:mesh.panels,load:l,rain:r,scenario});
  }
 }catch(e){self.postMessage({type:'error',message:String(e.stack||e)})}
};
