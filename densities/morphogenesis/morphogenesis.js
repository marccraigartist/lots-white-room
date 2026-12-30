/* ALIEN MORPHOGENESIS — a LOTS47 material substrate.
   All anatomy is emitted by executable laws; no species or leaf template. */
'use strict';
if(typeof importScripts==='function')importScripts('lots47-vm.js');
const ABI={rounds:64,cells:360,organisms:80,bridges:100,radius:48};
const ecoByte=n=>n&255,hexlaw=t=>t.map(x=>x.toString(16).padStart(2,'0')).join('');
const glyphTrace=q=>[...new Set(q.steps.flatMap(s=>s.path.map(p=>p.g)))].map(g=>language.names[g]);
const anVa=(a,b)=>a.map((v,i)=>v+b[i]),anVs=(a,b)=>a.map((v,i)=>v-b[i]),anVmul=(a,k)=>a.map(v=>v*k);
const anVdot=(a,b)=>a.reduce((z,v,i)=>z+v*b[i],0),anVcross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const anNorm=a=>Math.hypot(...a),anUnit=a=>{const n=anNorm(a);return n>1e-9?anVmul(a,1/n):[0,1,0]};
const anMixv=(a,b,t)=>anVa(anVmul(a,1-t),anVmul(b,t));
const anBound=(x,a,b)=>Math.max(a,Math.min(b,x));
const anTheta=2*Math.PI;
const anPerp=(d,u)=>{let x=anVs(u,anVmul(d,anVdot(u,d)));if(anNorm(x)<1e-7)x=anVcross(d,Math.abs(d[1])<.9?[0,1,0]:[1,0,0]);return anUnit(x)};
const anTang=(c,t)=>anUnit(anVa(anVmul(anVs(c.m,c.p),1-t),anVmul(anVs(c.q,c.m),t)));
const anCurve=(c,t)=>anMixv(anMixv(c.p,c.m,t),anMixv(c.m,c.q,t),t);
const anMidpoint=c=>anCurve(c,.5);
const bdist=(a,b)=>anNorm(anVs(anMidpoint(a),anMidpoint(b)));
function anProfile(v,parent=null,tip=false){
 // Generic swept membrane: native bytes define radius, taper, cross-section and folds.
 const r0=parent&&tip?anBound(parent.r1,.035,.78):.065+.39*(v[11]/255)**1.5;
 return {r0,r1:.035+.43*(v[6]/255)**1.45,belly:.55+2.25*v[12]/255,
  aspect:.12+.88*v[3]/255,fold:.46*v[14]/255,ribs:2+v[13]%10,
  twist:(v[15]/255-.5)*4.5,shade:v[2]};
}
function growGeometry(parent,v,branch=0,free=false){
 const attached=!free&&(v[10]&7)!==0,tip=(v[9]&3)!==0;
 const t=tip?1:.18+.67*v[8]/255,anchor=anCurve(parent,t),d=anTang(parent,t),u=anPerp(d,parent.u),w=anUnit(anVcross(d,u));
 const yaw=anTheta*v[4]/256+branch*Math.PI,side=anVa(anVmul(u,Math.cos(yaw)),anVmul(w,Math.sin(yaw)));
 let bend=(v[1]/255-.5)*1.75;
 if(!tip||branch)bend+=(branch?-.38:.38)+(v[7]/255-.5)*.95;
 if((v[8]&31)===0)bend+=Math.PI*.82; // explicit emitted reverse-polarity option
 const direction=anUnit(anVa(anVmul(d,Math.cos(bend)),anVmul(side,Math.sin(bend))));
 const p=attached?anchor:anVa(anchor,anVmul(side,.48+.8*v[10]/255));
 const length=.65+2.15*v[5]/255;
 const inD=anUnit(anVa(anVmul(d,.30),anVmul(direction,.70)));
 const q=anVa(p,anVmul(direction,length)),m=anVa(p,anVmul(inD,length*.54));
 const up=anPerp(direction,anVa(anVmul(u,Math.cos(v[15]*anTheta/256)),anVmul(w,Math.sin(v[15]*anTheta/256))));
 return {p,m,q,u:up,attached,anchorT:t,...anProfile(v,parent,attached&&tip)};
}
function seedGeometry(x,dir){const p=[x,0,0],q=anVa(p,anVmul(dir,.42));return {p,m:anMixv(p,q,.5),q,u:anPerp(dir,[1,0,0]),attached:false,anchorT:0,r0:.26,r1:.26,belly:1,aspect:1,fold:0,ribs:2,twist:0,shade:128}}
// The same three finite artistic translations used in the original Alien Botany.
// This is not a computation of the Langlands correspondence.
function langlandsChannels(r,peer){
 const w=1+r[0]%9, weights=(r[6]&1)?[w,-w]:[0];
 const polar=t=>[Math.cos(t),Math.sin(t)], product=([a,b],[c,d])=>[a*c-b*d,a*d+b*c];
 const A=weights.map(n=>polar(n*.24)),B=[polar(r[1]/256*Math.PI*2),polar(peer/256*Math.PI*2)];
 const tensor=A.flatMap(a=>B.map(b=>product(a,b)));
 const factor=tensor.reduce((z,[x,y])=>product(z,[1-.53*x,-.53*y]),[1,0]);
 const fold=Math.min(3.8,Math.hypot(...factor));
 const mean=tensor.reduce((n,z)=>n+z[0],0)/tensor.length;
 return {weights,tensorRank:tensor.length,tensorReal:mean,eulerMagnitude:fold,bytes:[weights.length===1?0:128+w,Math.max(0,Math.min(255,Math.round(127.5*(1+mean)))),Math.round(255*fold/3.8)]};
}
function runMorphogenesis(seed, options={}){
 if(!/^[0-9a-f]{24}$/i.test(seed))throw Error('A seed is exactly twelve hexadecimal bytes.');
 const {langlands=false,...overrides}=options,limits={...ABI,...overrides};
 const math={encounter:{probes:0,used:0},parent:{probes:0,used:0},inheritance:{probes:0,used:0},cell:{probes:0,used:0}};
 function lawExecute(tape,input,peer,stage){
  const probe=execute(tape,input);
  if(!langlands)return probe;
  math[stage].probes++;
  // The first native result decides whether to use the optional channel.
  if(!(probe.r[7]&1))return probe;
  const channel=langlandsChannels(probe.r,peer),observed=input.slice();
  [2,3,6].forEach((k,j)=>observed[k]=ecoByte(observed[k]^channel.bytes[j]));
  const q=execute(tape,observed);math[stage].used++;
  return {...q,gln:{...channel,input:input.slice(),observed}};
 }
 const mathSnapshot=()=>Object.fromEntries(Object.entries(math).map(([k,v])=>[k,{...v}]));

 const agents=seed.match(/../g).map((s,i)=>{const a=artist(parseInt(s,16),i);a.tape=bootstrap(a);return {...a,mail:a.memory,retired:false,visits:0,sleep:0}});
 const organisms=[],cells=new Map(),bridges=new Map(),rounds=[],events=[],births=[];
 let cid=0,bid=0,capHits={cells:0,organisms:0,space:0,bridges:0},end='observation horizon',maxGen=0,maxCells=0,maxOrgs=0,maxBridges=0,materialAdds=0;
 const getLive=()=>organisms.filter(o=>o.cellIds.size>0);
 const emit=(r,type,details)=>events.push({round:r,type,...details});
 function valid(g){return [g.p,g.m,g.q].every(p=>p.every(x=>Number.isFinite(x)&&Math.abs(x)<=limits.radius));}
 function occupiedTip(g){
  // Exclusion at the advancing end, not a prescribed branching pattern.
  // The profile may contact and overlap; no exact collision mechanics are claimed.
  for(const c of cells.values()){
   const clearance=.30+.42*(g.r1+c.r1);
   if([.25,.5,.75,1].some(t=>anNorm(anVs(anCurve(c,t),g.q))<clearance))return true;
  }
  return false;
 }
 function put(o,g,state,parent,round,localLaw=null){
  if(!valid(g)){capHits.space++;return null;}
  if(cells.size>=limits.cells){capHits.cells++;return null;}
  // Continuous material may overlap and contact. Only near-coincident tips are rejected.
  if(occupiedTip(g))return null;
  const c={id:cid++,org:o.id,...g,state:ecoByte(state),parent,born:round,quiescent:false,localLaw:localLaw?localLaw.slice():null};cells.set(c.id,c);o.cellIds.add(c.id);return c;
 }
 function erase(c){
  cells.delete(c.id);organisms[c.org].cellIds.delete(c.id);
  for(const child of cells.values())if(child.parent===c.id)child.attached=false;
  for(const [id,b] of bridges)if(b.a===c.id||b.b===c.id)bridges.delete(id);
 }
 function newOrg(parents,gen,law,color,active,round,founder=false){
  const o={id:organisms.length,parents,gen,law:law.slice(),color:ecoByte(color),active,cellIds:new Set(),born:round,lawVersion:0,founder};organisms.push(o);return o;
 }
 function founder(i){
  const group=agents.slice(i*6,i*6+6),law=Array.from({length:32},(_,j)=>group[j%6].tape[j]);
  const o=newOrg([],0,law,i?153:30,false,0,true);
  put(o,seedGeometry(i?2.5:-2.5,i?[-.1,1,0]:[.1,1,0]),group[0].memory,null,0);
  emit(0,'founder',{organism:o.id,law:hexlaw(law),contributingLOTS:group.map(a=>a.index+1)});
 }
 founder(0);founder(1);
 function reshapeAnchored(c,newM,newU){
  // A connected descendant follows its actual parent contact, never a renderer-only join.
  const moved=new Map([[c.id,{...c,m:newM,u:newU}]]);
  for(const n of cells.values()){
   if(!n.attached||!moved.has(n.parent))continue;
   const parent=cells.get(n.parent),next=moved.get(n.parent);
   const delta=anVs(anCurve(next,n.anchorT),anCurve(parent,n.anchorT));
   moved.set(n.id,{...n,p:anVa(n.p,delta),m:anVa(n.m,delta),q:anVa(n.q,delta)});
  }
  if([...moved.values()].some(g=>!valid(g)))return false;
  for(const [id,g] of moved)Object.assign(cells.get(id),g);
  return true;
 }
 function refreshBridges(){
  for(const [id,b] of bridges){
   const a=cells.get(b.a),d=cells.get(b.b);
   if(!a||!d){bridges.delete(id);continue;}
   const p=anCurve(a,b.aT),q=anCurve(d,b.bT),m=anVa(anMixv(p,q,.5),b.offset);
   if(!valid({p,m,q})||anNorm(anVs(p,q))<.08){bridges.delete(id);continue;}
   Object.assign(b,{p,m,q,u:anPerp(anUnit(anVs(q,p)),a.u)});
  }
 }
 const summaryCell=c=>({...c,localLaw:c.localLaw?hexlaw(c.localLaw):null});
 const snapshot=(r,encounters=[])=>{
  refreshBridges();let live=getLive();maxCells=Math.max(maxCells,cells.size);maxOrgs=Math.max(maxOrgs,live.length);maxBridges=Math.max(maxBridges,bridges.size);
  rounds.push({round:r,encounters,alive:live.length,cells:[...cells.values()].map(summaryCell),bridges:[...bridges.values()].map(b=>({...b})),organisms:live.map(o=>({id:o.id,parents:o.parents,gen:o.gen,active:o.active,color:o.color,count:o.cellIds.size,law:hexlaw(o.law),version:o.lawVersion})),generation:maxGen,retired:agents.filter(a=>a.retired).length,...(langlands?{langlands:mathSnapshot()}: {})});
 };
 snapshot(0);
 for(let r=1;r<=limits.rounds;r++){
  const start=getLive(),old=agents.map(a=>({mail:a.mail,tape:a.tape.slice(),memory:a.memory,goal:a.goal})),trace=[];
  if(!start.length){end='extinction';break;}
  // The first encounter is compulsory for all twelve LOTS. Later participation evolves.
  const plans=agents.map((a,i)=>{
   if(a.retired)return {i,kind:'retired'};
   if(r>1&&a.sleep){a.sleep--;return {i,kind:'resting'};}
   let peer=(i+1+a.memory%11)%12,target=start[(a.memory+i)%start.length],second=start[(old[peer].mail+i)%start.length];
   const input=[a.memory,old[peer].mail,ecoByte(cells.size),ecoByte(start.length),ecoByte(r),i,ecoByte(target.cellIds.size),ecoByte(second.gen)];
   const s=synth(a,old[peer],old[peer].mail,ecoByte(cells.size^start.length^bridges.size),ecoByte(r));
   const q=lawExecute(s.program,input,old[peer].mail,'encounter'),v=q.r.concat(q.stream,q.next);
   a.tape=q.next.slice();a.memory=crossWord(a.memory,q.r[2]);a.mail=q.stream.at(-1);a.visits++;
   if((v[7]&31)===0)a.retired=true;else if((v[7]&7)===1)a.sleep=1+(v[6]&1);
   return {i,peer,target:target.id,second:second.id,v,program:s.program.slice(),law:q.next.slice(),kind:'encounter',chosen:s.chosen,scores:s.alternatives.map(x=>x.score),glyphs:glyphTrace(q),retired:a.retired,sleep:a.sleep,...(langlands?{langlands:q.gln??null}:{})};
  });
  const active=plans.filter(p=>p.kind==='encounter').sort((a,b)=>a.v[8]-b.v[8]||a.i-b.i);
  for(const p of active){
   const {v,i}=p,lot=i+1,current=organisms[p.target];let action='observe',result='no material action';
   if(!current.cellIds.size)result='target no longer present';
   else switch(v[0]&7){
    case 0:case 1:case 2:break;
    case 3:case 4:{
     action='revise law';const prev=hexlaw(current.law),priorActive=current.active;
     current.law=p.law.slice();current.lawVersion++;current.active=!!(v[1]&1);if(v[11]&1)for(const id of current.cellIds)cells.get(id).quiescent=false;
     result=current.active?'law accepted; active':'law accepted; dormant';
     emit(r,'law',{lot,organism:current.id,previous:prev,next:hexlaw(current.law),priorActive,active:current.active,version:current.lawVersion});break;
    }
    case 5:case 6:{
     action='reproduction proposal';const live=getLive(),a=current;let b=a;
     if((v[3]&1)&&live.length>1){const others=live.filter(o=>o.id!==a.id);b=others[v[4]%others.length];}
     const ac=cells.get([...a.cellIds][v[5]%a.cellIds.size]),bc=cells.get([...b.cellIds][v[6]%b.cellIds.size]),dist=bdist(ac,bc);
     const qa=lawExecute(ac.localLaw||a.law,[ac.state,bc.state,ecoByte(a.cellIds.size),ecoByte(b.cellIds.size),ecoByte(r),v[2],ecoByte(Math.round(dist*8)),0xB1],bc.state,'parent');
     const qb=b===a?qa:lawExecute(bc.localLaw||b.law,[bc.state,ac.state,ecoByte(b.cellIds.size),ecoByte(a.cellIds.size),ecoByte(r),v[2],ecoByte(Math.round(dist*8)),0xB1],ac.state,'parent');
     let acceptA=!!(qa.r[0]&1),acceptB=!!(qb.r[0]&1);
     const info={lot,parents:a===b?[a.id]:[a.id,b.id],distance:dist,acceptA,acceptB,...(langlands?{langlandsParents:[qa.gln??null,qb.gln??null]}:{})};
     if(!acceptA||!acceptB){result='parental law declined';emit(r,'refusal',info);break;}
     if(organisms.length>=limits.organisms){capHits.organisms++;result='organism capacity';emit(r,'blocked',{...info,reason:result});break;}
     const mix=lawExecute(p.program,[qa.r[1],qb.r[1],a.gen&255,b.gen&255,ac.state,bc.state,v[11],0xC2],qb.r[1],'inheritance');
     const mv=mix.r.concat(mix.stream,mix.next),donor=(v[9]&1)?bc:ac;
     const g=growGeometry(donor,mv,0,true);
     if(!valid(g)||cells.size>=limits.cells||occupiedTip(g)){
      if(!valid(g))capHits.space++;if(cells.size>=limits.cells)capHits.cells++;result='proposed location unavailable';emit(r,'blocked',{...info,reason:result});break;
     }
     const la=ac.localLaw||a.law,lb=bc.localLaw||b.law,length=Math.max(la.length,lb.length),law=[],inheritance=[];
     for(let j=0;j<length;j++){
      const select=(mix.next[j%mix.next.length]>>(j%8))&1,parent=select?b:a,tape=select?lb:la;
      let gene=tape[j%tape.length],origin=parent.id;
      if((mix.stream[j%mix.stream.length]&(1<<(j%8)))&&(mix.r[j%8]&15)===0){gene=ecoByte(gene^mix.next[(j+1)%mix.next.length]);origin=-1;}
      law.push(gene);inheritance.push(origin);
     }
     const gen=1+Math.max(a.gen,b.gen),child=newOrg(info.parents,gen,law,mix.r[3],!!(mix.r[5]&1),r);
     const c=put(child,g,mix.r[4],null,r);if(!c)throw Error('validated birth failed');
     maxGen=Math.max(maxGen,gen);result='offspring '+(child.id+1)+' · generation '+gen;
     const birth={...info,child:child.id,generation:gen,cell:c.id,inheritance,law:hexlaw(law),parentLaws:[hexlaw(la),hexlaw(lb)],active:child.active,anatomy:summaryCell(c),... (langlands?{langlandsInheritance:mix.gln??null}:{})};
     births.push({round:r,...birth});emit(r,'birth',birth);break;
    }
    case 7:action='activation or dormancy';current.active=!!(v[1]&1);result=current.active?'active':'dormant';emit(r,'activity',{lot,organism:current.id,active:current.active});break;
   }
   p.action=action;p.result=result;
  }
  // Evaluate local developmental laws against the same snapshot. A cell can rewrite
  // its own law and pass that executable tape to a daughter, independently of its organism.
  const initial=[...cells.values()],writes=[],counts={hold:0,quiescent:0,add:0,erase:0,reshape:0,thicken:0,rewrite:0,sever:0,join:0,move:0,edit:0,blocked:0},seen=new Set(),acts=[];
  const mids=new Map(initial.map(c=>[c.id,anMidpoint(c)]));
  for(const c of initial){
   const o=organisms[c.org];if(!o.active||c.quiescent||c.born===r){counts.hold++;continue;}
   let own=0,foreign=0,signal=0,children=0,neighbors=[];
   for(const n of initial){if(n.id===c.id)continue;if(n.parent===c.id&&n.attached)children++;
    const d=anNorm(anVs(mids.get(c.id),mids.get(n.id)));if(d<2.6){neighbors.push({id:n.id,d});if(c.org===n.org)own++;else foreign++;signal^=n.state;}
   }
   for(const b of bridges.values())if(b.a===c.id||b.b===c.id)signal^=b.shade;
   neighbors.sort((a,b)=>a.d-b.d||a.id-b.id);
   const tape=c.localLaw||o.law,obs=[c.state,ecoByte(own),ecoByte(foreign),signal,ecoByte(r-c.born),ecoByte(o.gen^children),ecoByte(Math.round(c.r1*255)),0xD3];
   const q=lawExecute(tape,obs,signal,'cell'),v=q.r.concat(q.stream,q.next),mode=v[0]&15;
   for(const g of q.steps[0].path)seen.add(g.g);
   writes.push({c,o,mode,v,next:q.next,neighbors,children,priority:q.stream.at(-1),gln:!!q.gln});
  }
  writes.sort((a,b)=>a.priority-b.priority||a.c.id-b.c.id);
  for(const w of writes){
   const {c,o,mode,v}=w;if(!cells.has(c.id))continue;let result='hold',targets=[];
   if(mode===0){if(v[7]&1){c.quiescent=true;counts.quiescent++;result='cell dormancy';}else counts.hold++;}
   else if(mode===1||mode===2||mode===15)counts.hold++;
   else if(mode===3){c.state=v[2];c.shade=v[3];counts.edit++;result='state';}
   else if(mode===4||mode===5||mode===6||mode===7||mode===14){
    const n=(mode===6||mode===7)?2:1;
    for(let j=0;j<n;j++){
     // Daughter geometry is selected by different emitted bytes; no organ templates.
     const b=j?Array.from({length:v.length},(_,i)=>v[(i+11)%v.length]):v,g=growGeometry(c,b,j,false);
     const daughter=put(o,g,b[2],c.id,r,(b[7]&1)?(c.localLaw||null):null);
     if(daughter){counts.add++;materialAdds++;targets.push(daughter.id);}else counts.blocked++;
    }
    result=targets.length?'extend':'extension blocked';
   }
   else if(mode===8){
    const u=anPerp(anUnit(anVs(c.q,c.p)),c.u),offset=(v[1]/255-.5)*anNorm(anVs(c.q,c.p))*.75;
    const m=anVa(anMixv(c.p,c.q,.5),anVmul(u,offset));if(reshapeAnchored(c,m,u)){c.twist=(v[4]/255-.5)*5.8;c.fold=.48*v[2]/255;c.ribs=2+v[3]%10;counts.reshape++;result='reshape';}else counts.blocked++;
   }
   else if(mode===9){
    // Change the actual membrane cross-section, not a cosmetic filter.
    c.r0=anBound(c.r0*(.65+v[1]/255*.85),.035,.82);c.r1=anBound(c.r1*(.65+v[2]/255*.85),.035,.82);
    c.aspect=.09+.91*v[3]/255;c.belly=.55+2.25*v[4]/255;c.fold=.46*v[5]/255;counts.thicken++;result='profile';
   }
   else if(mode===10){c.localLaw=w.next.slice();counts.rewrite++;result='local law';}
   else if(mode===11){if(v[7]&1){erase(c);counts.erase++;result='erase';}else{c.quiescent=true;counts.quiescent++;result='cell dormancy';}}
   else if(mode===12){
    // Detach and optionally relocate only an unladen piece; descendants remain in place.
    c.attached=false;counts.sever++;result='detach';
    if(![...cells.values()].some(n=>n.parent===c.id&&n.attached)&&!([...bridges.values()].some(b=>b.a===c.id||b.b===c.id))){
     const diff=anVmul(c.u,(v[1]/255-.5)*1.2),g={...c,p:anVa(c.p,diff),m:anVa(c.m,diff),q:anVa(c.q,diff)};
     if(valid(g)&&![...cells.values()].some(n=>n.id!==c.id&&anNorm(anVs(n.q,g.q))<.14)){Object.assign(c,g);counts.move++;}
    }
   }
   else if(mode===13){
    const neighbors=w.neighbors.filter(n=>cells.has(n.id));
    if(neighbors.length){
     const d=cells.get(neighbors[v[1]%neighbors.length].id);
     const existing=[...bridges.values()].find(b=>(b.a===c.id&&b.b===d.id)||(b.b===c.id&&b.a===d.id));
     if(existing&&(v[2]&1)){bridges.delete(existing.id);counts.sever++;result='release junction';}
     else if(!existing&&bridges.size<limits.bridges){
      const aT=.2+.75*v[4]/255,bT=.2+.75*v[5]/255,p=anCurve(c,aT),q=anCurve(d,bT);
      const offset=anVmul(c.u,(v[6]/255-.5)*.6);const g={id:bid++,a:c.id,b:d.id,aT,bT,offset,org:o.id,p,m:anVa(anMixv(p,q,.5),offset),q,u:anPerp(anUnit(anVs(q,p)),c.u),born:r,...anProfile(v,null,false)};
      // Thin cross-section produces a real emitted membrane instead of a drawn connection.
      g.r0=.035+.13*v[11]/255;g.r1=.035+.13*v[6]/255;
      if(valid(g)&&anNorm(anVs(p,q))>.08&&anNorm(anVs(p,q))<2.4){bridges.set(g.id,g);counts.join++;result='join';targets=[d.id];}else counts.blocked++;
     }else if(!existing)capHits.bridges++;
    }
   }
   if(result!=='hold')acts.push({cell:c.id,mode,result,targets,bytes:v.slice(0,16),...(langlands?{math:w.gln}:{})});
  }
  if(writes.length)emit(r,'development',{...counts,executions:writes.length,glyphs:[...seen].map(g=>language.names[g]),actions:acts});
  for(const p of plans)trace.push(p.kind==='encounter'?{lot:p.i+1,peer:p.peer+1,kind:p.kind,target:p.target,action:p.action,result:p.result,chosen:p.chosen,scores:p.scores,glyphs:p.glyphs,retired:p.retired,sleep:p.sleep,...(langlands?{langlands:p.langlands}:{})}:{lot:p.i+1,kind:p.kind});
  snapshot(r,trace);
  if(!cells.size){end='extinction';break;}
  if(agents.every(a=>a.retired)&&![...cells.values()].some(c=>!c.quiescent&&organisms[c.org].active)){end='all LOTS retired; dormant world';break;}
 }
 const summary={seed,rounds:rounds.length-1,maxCells,maxOrgs,maxBridges,maxGeneration:maxGen,totalBirths:births.length,crossBirths:births.filter(b=>b.parents.length===2).length,cellAdditions:materialAdds,encounters:agents.map(a=>a.visits),end,capHits,finalCells:cells.size,finalOrgs:getLive().length,...(langlands?{langlands:mathSnapshot()}:{})};
 return {seed,mode:langlands?'langlands':'lots47',abi:limits,glyphs:language.names.slice(),summary,rounds,events,births};
}
if(typeof self!=='undefined')self.onmessage=e=>{try{self.postMessage({ok:true,run:runMorphogenesis(e.data.seed,{langlands:e.data.langlands===true})});}catch(e){self.postMessage({ok:false,error:String(e)});}};
