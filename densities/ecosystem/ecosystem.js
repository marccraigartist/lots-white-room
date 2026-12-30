/* WHITE ROOM — UNWRITTEN BIOSPHERE
   The original 47-glyph VM supplies all decisions and evolving executable laws.
   This host defines a bounded, sparse 3D world and a small write/encounter ABI.
   No fitness, plant template, mandatory division or mandatory reproduction. */
'use strict';
if (typeof importScripts === 'function') importScripts('lots47-vm.js');
const ABI = {rounds:64, cells:480, organisms:96, radius:42};
const DIRS=[];
for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)if(x||y||z)DIRS.push([x,y,z]);
const ecoByte=n=>n&255, poskey=(x,y,z)=>x+','+y+','+z;
const hexlaw=t=>t.map(x=>x.toString(16).padStart(2,'0')).join('');
const glyphTrace=q=>[...new Set(q.steps.flatMap(s=>s.path.map(p=>p.g)))].map(g=>language.names[g]);
const bdist=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y),Math.abs(a.z-b.z));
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
function runEcosystem(seed, options={}){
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
 const organisms=[], cells=new Map(), occupied=new Map(), rounds=[], events=[], births=[];
 let cid=0, capHits={cells:0,organisms:0,space:0}, end='observation horizon', maxGen=0, maxCells=0,maxOrgs=0;
 const getLive=()=>organisms.filter(o=>o.cellIds.size>0);
 function emit(round,type,details){events.push({round,type,...details});}
 function valid(p){return [p.x,p.y,p.z].every(x=>Math.abs(x)<=limits.radius);}
 function put(o,p,state,form,parent,round){
  if(!valid(p)){capHits.space++;return null;}
  if(occupied.has(poskey(p.x,p.y,p.z)))return null;
  if(cells.size>=limits.cells){capHits.cells++;return null;}
  const c={id:cid++,org:o.id,x:p.x,y:p.y,z:p.z,state:ecoByte(state),form:ecoByte(form),parent,born:round};
  cells.set(c.id,c);occupied.set(poskey(c.x,c.y,c.z),c.id);o.cellIds.add(c.id);return c;
 }
 function erase(c){cells.delete(c.id);occupied.delete(poskey(c.x,c.y,c.z));organisms[c.org].cellIds.delete(c.id)}
 function newOrg(parents,gen,law,color,active,round,founder=false){
  const o={id:organisms.length,parents,gen,law:law.slice(),color:ecoByte(color),active,cellIds:new Set(),born:round,lawVersion:0,founder};organisms.push(o);return o;
 }
 function founder(i){
  // Founder law is an interleave of its six initiating LOTS' own bootstrap tapes.
  const g=agents.slice(i*6,i*6+6),law=Array.from({length:32},(_,j)=>g[j%6].tape[j]);
  const o=newOrg([],0,law,i?155:36,false,0,true);
  put(o,{x:i?3:-3,y:0,z:0},g[0].memory,128,null,0);
  emit(0,'founder',{organism:o.id,law:hexlaw(law),contributingLOTS:g.map(a=>a.index+1)});
 }
 founder(0);founder(1);
 const snapshot=(r,encounters=[])=>{
  let live=getLive();maxCells=Math.max(maxCells,cells.size);maxOrgs=Math.max(maxOrgs,live.length);
  rounds.push({round:r,encounters,alive:live.length,cells:Array.from(cells.values(),c=>[c.id,c.org,c.x,c.y,c.z,c.state,c.form,c.parent,c.born]),organisms:live.map(o=>({id:o.id,parents:o.parents,gen:o.gen,active:o.active,color:o.color,count:o.cellIds.size,law:hexlaw(o.law),version:o.lawVersion})),generation:maxGen,retired:agents.filter(a=>a.retired).length,...(langlands?{langlands:mathSnapshot()}: {})});
 };
 snapshot(0);
 for(let r=1;r<=limits.rounds;r++){
  const start=getLive(), old=agents.map(a=>({mail:a.mail,tape:a.tape.slice(),memory:a.memory,goal:a.goal})), trace=[];
  if(!start.length){end='extinction';break;}
  // Each LOT sees its peer's pre-encounter message; none can see future writes.
  const plans=agents.map((a,i)=>{
   if(a.retired)return {i,kind:'retired'};
   if(r>1&&a.sleep){a.sleep--;return {i,kind:'resting'};}
   let peer=(i+1+a.memory%11)%12;
   let target=start[(a.memory+i)%start.length], second=start[(old[peer].mail+i)%start.length];
   let input=[a.memory,old[peer].mail,ecoByte(cells.size),ecoByte(start.length),ecoByte(r),i,ecoByte(target.cellIds.size),ecoByte(second.gen)];
   // Synthesise and evaluate successor programs with that LOT's incumbent program.
   const s=synth(a,old[peer],old[peer].mail,ecoByte(cells.size^start.length),ecoByte(r));
   const q=lawExecute(s.program,input,old[peer].mail,"encounter"),v=q.r.concat(q.stream,q.next);
   a.tape=q.next.slice();a.memory=crossWord(a.memory,q.r[2]);a.mail=q.stream.at(-1);a.visits++;
   if((v[7]&31)===0)a.retired=true;
   else if((v[7]&7)===1)a.sleep=1+(v[6]&1);
   return {i,peer,target:target.id,second:second.id,v,program:s.program.slice(),law:q.next.slice(),kind:'encounter',chosen:s.chosen,scores:s.alternatives.map(x=>x.score),glyphs:glyphTrace(q),retired:a.retired,sleep:a.sleep,...(langlands?{langlands:q.gln??null}: {})};
  });
  // Resolve all proposals in an order specified by the emitted ecoByte (no growth preference).
  const active=plans.filter(p=>p.kind==='encounter').sort((a,b)=>a.v[8]-b.v[8]||a.i-b.i);
  for(const p of active){
   const {v,i}=p, lot=i+1, current=organisms[p.target];
   let action='observe', result='no material action';
   if(!current.cellIds.size){result='target no longer present';}
   else switch(v[0]&7){
    case 0: case 1: case 2: break;
    case 3: case 4:{
     action='revise law';
     // Law installation includes executable code and the agency's activation/refusal decision.
     const prev=hexlaw(current.law), priorActive=current.active;
     current.law=p.law.slice();current.lawVersion++;current.active=!!(v[1]&1);
     result=current.active?'law accepted; active':'law accepted; dormant';
     emit(r,'law',{lot,organism:current.id,previous:prev,next:hexlaw(current.law),priorActive,active:current.active,version:current.lawVersion});
     break;
    }
    case 5: case 6:{
     action='reproduction proposal';
     let live=getLive(), a=current, b=a;
     if((v[3]&1)&&live.length>1){
      let others=live.filter(o=>o.id!==a.id);b=others[v[4]%others.length];
     }
     const ac=cells.get([...a.cellIds][v[5]%a.cellIds.size]),bc=cells.get([...b.cellIds][v[6]%b.cellIds.size]);
     const dist=bdist(ac,bc);
     // Reproduction is gated by both executable parental laws, not by a fixed fertility rate.
     const qa=lawExecute(a.law,[ac.state,bc.state,ecoByte(a.cellIds.size),ecoByte(b.cellIds.size),ecoByte(r),v[2],ecoByte(dist),0xB1],bc.state,"parent");
     const qb=b===a?qa:lawExecute(b.law,[bc.state,ac.state,ecoByte(b.cellIds.size),ecoByte(a.cellIds.size),ecoByte(r),v[2],ecoByte(dist),0xB1],ac.state,"parent");
     let acceptA=!!(qa.r[0]&1),acceptB=!!(qb.r[0]&1);
     let info={lot,parents:a===b?[a.id]:[a.id,b.id],distance:dist,acceptA,acceptB,...(langlands?{langlandsParents:[qa.gln??null,qb.gln??null]}: {})};
     if(!acceptA||!acceptB){result='parental law declined';emit(r,'refusal',info);break;}
     if(organisms.length>=limits.organisms){capHits.organisms++;result='organism capacity';emit(r,'blocked',{...info,reason:result});break;}
     // LOT chooses placement near a parent. Heritable law is recombined by the LOT's own program.
     const donor=(v[9]&1)?bc:ac,dir=DIRS[v[10]%DIRS.length],p0={x:donor.x+dir[0],y:donor.y+dir[1],z:donor.z+dir[2]};
     if(!valid(p0)||occupied.has(poskey(p0.x,p0.y,p0.z))||cells.size>=limits.cells){
      if(cells.size>=limits.cells)capHits.cells++;if(!valid(p0))capHits.space++;
      result='proposed location unavailable';emit(r,'blocked',{...info,reason:result});break;
     }
     const mix=lawExecute(p.program,[qa.r[1],qb.r[1],a.gen&255,b.gen&255,ac.state,bc.state,v[11],0xC2],qb.r[1],"inheritance");
     const length=Math.max(a.law.length,b.law.length), law=[], inheritance=[];
     for(let j=0;j<length;j++){
      const bitSel=(mix.next[j%mix.next.length]>>(j%8))&1;
      const parent=bitSel?b:a;let gene=parent.law[j%parent.law.length],origin=parent.id;
      // The emitted mask chooses occasional explicit edits, not a host mutation probability.
      if((mix.stream[j%mix.stream.length]&(1<<(j%8)))&&(mix.r[j%8]&15)===0){gene=ecoByte(gene^mix.next[(j+1)%mix.next.length]);origin=-1;}
      law.push(gene);inheritance.push(origin);
     }
     const gen=1+Math.max(a.gen,b.gen),child=newOrg(info.parents,gen,law,mix.r[3],!!(mix.r[5]&1),r);
     const c=put(child,p0,mix.r[4],mix.r[6],null,r);
     if(!c)throw Error('validated birth failed');
     maxGen=Math.max(maxGen,gen);result='offspring '+(child.id+1)+' · generation '+gen;
     const birth={...info,child:child.id,generation:gen,cell:c.id,inheritance,law:hexlaw(law),parentLaws:[hexlaw(a.law),hexlaw(b.law)],active:child.active,...(langlands?{langlandsInheritance:mix.gln??null}: {})};
     births.push({round:r,...birth});emit(r,'birth',birth);
     break;
    }
    case 7:{
     action='activation or dormancy';current.active=!!(v[1]&1);result=current.active?'active':'dormant';
     emit(r,'activity',{lot,organism:current.id,active:current.active});break;
    }
   }
   p.action=action;p.result=result;
  }
  // Each living cell is an execution of its organism's current law in a local material context.
  // Zero, one or two neighbour writes, relocation, erasure, state-only edits, or no action.
  // Evaluate against a snapshot, then resolve writes deterministically.
  const initial=Array.from(cells.values()), oldSpace=new Map(occupied), writes=[];
  let counts={hold:0,add:0,erase:0,move:0,edit:0,blocked:0},seen=new Set();
  for(const c of initial){
   let o=organisms[c.org];
   if(!o.active||c.born===r){counts.hold++;continue;}
   let own=0,foreign=0,signal=0;
   for(const [dx,dy,dz] of DIRS){
    let t=oldSpace.get(poskey(c.x+dx,c.y+dy,c.z+dz));
    if(t!==undefined){let n=cells.get(t);if(n.org===c.org)own++;else foreign++;signal^=n.state;}
   }
   let q=lawExecute(o.law,[c.state,own,foreign,signal,ecoByte(r-c.born),ecoByte(o.gen),ecoByte(c.x^c.y^c.z),0xD3],signal,"cell");
   const v=q.r,mode=v[0]&7;
   for(const g of q.steps[0].path)seen.add(g.g);
   let dir=DIRS[v[1]%26],p={x:c.x+dir[0],y:c.y+dir[1],z:c.z+dir[2]};
   writes.push({c,o,mode,v,p,priority:q.stream.at(-1)});
  }
  writes.sort((a,b)=>a.priority-b.priority||a.c.id-b.c.id);
  for(const w of writes){
   const {c,o,mode,v,p}=w;
   if(!cells.has(c.id))continue;
   if(mode===0||mode===1){counts.hold++;continue;}
   if(mode===2||mode===7){c.state=v[2];c.form=v[3];counts.edit++;continue;}
   if(mode===6){erase(c);counts.erase++;continue;}
   if(mode===5){
    if(valid(p)&&!occupied.has(poskey(p.x,p.y,p.z))){
     occupied.delete(poskey(c.x,c.y,c.z));Object.assign(c,p);occupied.set(poskey(c.x,c.y,c.z),c.id);counts.move++;
    }else counts.blocked++;
    continue;
   }
   let destinations=[p];if(mode===4){const d=DIRS[v[4]%26];destinations.push({x:c.x+d[0],y:c.y+d[1],z:c.z+d[2]});}
   for(const d of destinations)if(put(o,d,v[2],v[3],c.id,r))counts.add++;else counts.blocked++;
  }
  if(writes.length)emit(r,'development',{...counts,executions:writes.length,glyphs:[...seen].map(g=>language.names[g])});
  for(const p of plans)trace.push(p.kind==='encounter'?{lot:p.i+1,peer:p.peer+1,kind:p.kind,target:p.target,action:p.action,result:p.result,chosen:p.chosen,scores:p.scores,glyphs:p.glyphs,retired:p.retired,sleep:p.sleep,...(langlands?{langlands:p.langlands}: {})}: {lot:p.i+1,kind:p.kind});
  snapshot(r,trace);
  if(!cells.size){end='extinction';break;}
  if(agents.every(a=>a.retired)&&!getLive().some(o=>o.active)){end='all LOTS retired; dormant world';break;}
 }
 const summary={seed,rounds:rounds.length-1,maxCells,maxOrgs,maxGeneration:maxGen,totalBirths:births.length,crossBirths:births.filter(b=>b.parents.length===2).length,cellAdditions:events.filter(e=>e.type==='development').reduce((a,b)=>a+b.add,0),encounters:agents.map(a=>a.visits),end,capHits,finalCells:cells.size,finalOrgs:getLive().length,...(langlands?{langlands:mathSnapshot()}: {})};
 return {seed,abi:limits,glyphs:language.names.slice(),summary,rounds,events,births};
}
if(typeof self!=='undefined')self.onmessage=e=>{try{self.postMessage({ok:true,run:runEcosystem(e.data.seed,{langlands:e.data.langlands===true})});}catch(e){self.postMessage({ok:false,error:String(e)});}};
