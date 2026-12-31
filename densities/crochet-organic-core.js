/* THE LIVING SHADOW: seven live K channels, opt-in cycles and persistent contact. */
'use strict';
const LivingConfluence=(()=>{
 const C=CrochetConfluence,E=CrochetEncounter,VERSION='4.0',TOUCH=C.TOUCH,EPS=C.EPS,APPROACH=8,INITIAL_GESTURES=32,SWEEPS=4;
 const add=C.add,sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),copy=p=>p.map(v=>v.slice());
 const key=(r,l)=>r+':'+l;
 function anchoredMesh(state,pose,anchors){
  const mesh=OrganicGeometry.mesh(state,pose);
  for(const [loop,v] of anchors){if(!mesh.nodes[loop])throw Error('Protected binding disappeared');if(Math.sqrt(C.dist2(mesh.nodes[loop].v,v))>EPS)throw Error('Protected geometry moved');mesh.nodes[loop].v=v.slice()}
  return mesh;
 }
 function viewMesh(result,room,view){
  const r=result.rooms[room],anchors=new Map();
  for(const c of view.contacts)for(const end of [c.a,c.b])if(end.room===room)anchors.set(end.loop,end.v);
  return anchoredMesh(E.replay(r.trace.events,view.counts[room],r.trace.limits),r.pose,anchors);
 }
 function run(seed,n=12,rounds=30,cycles=6,mask=127,progress=()=>{}){
  if(!Number.isInteger(n)||n<1||n>12)throw Error('Room count must be 1–12');
  E.settings(rounds,cycles);if(!Number.isInteger(mask)||mask<0||mask>127)throw Error('Invalid K mask');
  const seeds=C.roomSeeds(seed,n),sessions=seeds.map(s=>E.session(s,{rounds,cycles}));
  const poses=seeds.map(s=>({...C.poseOf([],s),center:[0,0,0]}));
  let positions=C.initialPositions(poses),initial=copy(positions),anchors=sessions.map(()=>new Map()),meshes=sessions.map((q,i)=>anchoredMesh(q.state,poses[i],anchors[i]));
  const meshTokens=sessions.map(()=>''),contacts=[],merges=[],frames=[],parent=Array.from({length:n},(_,i)=>i),adj=Array.from({length:n},()=>new Set()),seen=new Set();
  let continued=0,created=0,postEncounters=0,postRounds=0,firstContact=null,cycle=1,kCount=0,kDistinct=new Set(),lastK=null,cycleRecords=[],initialLoops=0,encounterCount=0;
  function refresh(r){const q=sessions[r],token=q.state.count+':'+q.state.history.length+':'+q.state.turns;
   if(token!==meshTokens[r]){meshes[r]=anchoredMesh(q.state,poses[r],anchors[r]);meshTokens[r]=token}
  }
  const root=i=>parent[i]===i?i:(parent[i]=root(parent[i]));
  function groups(){const map=new Map();meshes.forEach((m,i)=>{if(!m.nodes.length)return;const p=root(i);if(!map.has(p))map.set(p,[]);map.get(p).push(i)});return [...map.values()].sort((a,b)=>a[0]-b[0])}
  const counters=()=>sessions.map(q=>q.events.length);
  function frame(kind,counts=counters(),pos=positions,extra={}){
   const g=groups(),people=sessions.reduce((o,q)=>{const t=q.counts();for(const k in t)o[k]+=t[k];return o},{ready:0,waiting:0,withdrawn:0});
   frames.push({kind,cycle,counts:counts.slice(),positions:copy(pos),contactCount:contacts.length,merged:merges.length,created,postEncounters,postRounds,kCount,kDistinct:kDistinct.size,cycleRank:contacts.length-g.flat().length+g.length,components:g.length,people,lastK,...extra});
  }
  function bind(a,b,kind){
   if(a.room>b.room)[a,b]=[b,a];
   const k=key(a.room,a.id)+'|'+key(b.room,b.id);if(seen.has(k))return false;
   const A=meshes[a.room].nodes[a.id],B=meshes[b.room].nodes[b.id];
   const distance=Math.sqrt(C.dist2(add(A.v,positions[a.room]),add(B.v,positions[b.room])));
   if(distance>TOUCH+EPS)throw Error('Binding outside contact radius');
   const item={kind,frame:frames.length,a:{room:a.room,loop:a.id,v:A.v.slice()},b:{room:b.room,loop:b.id,v:B.v.slice()},distance};
   contacts.push(item);seen.add(k);
   for(const e of [item.a,item.b]){anchors[e.room].set(e.loop,e.v);sessions[e.room].protect()}
   adj[a.room].add(b.room);adj[b.room].add(a.room);
   if(firstContact===null)firstContact={frame:frames.length,count:sessions.reduce((s,q)=>s+q.state.count,0)};
   return true;
  }
  function joinAvailable(){
   let g=groups();
   while(g.length>1){
    const m=C.closest(g,meshes,positions),A=g[m.i],B=g[m.j],before=copy(positions);
    const d=Math.sqrt(m.d2),gap=Math.max(0,d-TOUCH),axis=d>EPS?mul(sub(m.b.v,m.a.v),1/d):[0,0,0];
    const ma=A.reduce((s,r)=>s+meshes[r].nodes.length,0),mb=B.reduce((s,r)=>s+meshes[r].nodes.length,0);
    const va=mul(axis,gap*mb/(ma+mb)),vb=mul(axis,-gap*ma/(ma+mb));
    for(const i of A)positions[i]=add(positions[i],va);
    for(const i of B)positions[i]=add(positions[i],vb);
    const after=copy(positions),counts=counters(),moving=A.concat(B);
    if(gap>EPS)for(let j=1;j<APPROACH;j++)frame('approach',counts,before.map((p,i)=>add(p,mul(sub(after[i],p),j/APPROACH))),{moving});
    if(!bind(m.a,m.b,'component'))throw Error('New component binding duplicated');
    parent[root(B[0])]=root(A[0]);
    merges.push({frame:frames.length,before,after,groupsBefore:g,groupsAfter:groups(),contact:contacts.length-1,closestDistanceBefore:d,counts});
    frame('binding',counts,after,{moving});
    g=groups();progress({phase:'binding',merges:merges.length,total:n-1});
   }
  }
  // New crochet may create fresh inter-room seam contacts even after components
  // are already joined. One nearest new contact per room pair per sweep avoids
  // representing dense touching surfaces by thousands of redundant bindings.
  function reinforce(oldCounts){
   if(!oldCounts.some((c,i)=>meshes[i].nodes.length>c))return 0;
   const grid=new Map(),cell=TOUCH,cellOf=v=>v.map(x=>Math.floor(x/cell)),bucket=v=>v.join(','),fresh=[];
   for(let r=0;r<n;r++)if(meshes[r].nodes.length)for(const p of meshes[r].nodes){
    const q={room:r,id:p.id,v:add(p.v,positions[r])},cellKey=bucket(cellOf(q.v));if(!grid.has(cellKey))grid.set(cellKey,[]);grid.get(cellKey).push(q);
    if(p.id>=oldCounts[r])fresh.push(q);
   }
   const best=new Map();
   for(const a of fresh){let [x,y,z]=cellOf(a.v);
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++)for(const b of grid.get(bucket([x+dx,y+dy,z+dz]))??[]){
     if(a.room===b.room||root(a.room)!==root(b.room))continue;
     const A=a.room<b.room?a:b,B=a.room<b.room?b:a,pair=A.room+':'+B.room;
     if(seen.has(key(A.room,A.id)+'|'+key(B.room,B.id)))continue;
     const d2=C.dist2(a.v,b.v);if(d2>(TOUCH+EPS)**2||d2>=(best.get(pair)?.d2??Infinity))continue;
     best.set(pair,{a:A,b:B,d2});
    }
   }
   let made=0;for(const p of best.values())if(bind(p.a,p.b,'new-stitch'))made++;return made;
  }
  function neighbor(r){
   // Local encounter with a directly bound room, not a global broadcast.
   const candidates=[...adj[r]].sort((a,b)=>a-b);if(!candidates.length)return null;
   const other=candidates[sessions[r].events.length%candidates.length],q=sessions[other],msg=q.lastMessage();
   const sense=E.sense(q.state).reduce((a,b)=>a^b,0)^((q.state.count>>8)&255)^candidates.length;
   const material=q.events.findLast(e=>e.geometry&&e.edits.some(x=>['start','dc','inc','dec'].includes(x.op)));
   return {room:other,who:msg.who,message:msg.message,sense:sense&255,shape:material?.geometry.shape.slice()??OrganicGeometry.zero(),contactCount:contacts.filter(c=>c.a.room===r&&c.b.room===other||c.b.room===r&&c.a.room===other).length};
  }
  // Actual sampled negative space in the local projection. This is not a
  // simulated light source; it is a structural projection-occupancy measurement.
  function shadow(r){
   const nodes=meshes[r].nodes;if(!nodes.length)return {voidArea:1,projectionOverlap:0,shadowAspect:0,edgeLength:0};
   const lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];
   for(const p of nodes){for(let k=0;k<2;k++){lo[k]=Math.min(lo[k],p.v[k]);hi[k]=Math.max(hi[k],p.v[k])}}
   const w=Math.max(.001,hi[0]-lo[0]),h=Math.max(.001,hi[1]-lo[1]),N=16;
   const cell=p=>{const x=Math.floor((p[0]-lo[0])/w*(N-1e-8)),y=Math.floor((p[1]-lo[1])/h*(N-1e-8));return x<0||x>=N||y<0||y>=N?-1:y*N+x};
   const bins=new Set(),other=new Set();let len=0,nedge=0;
   const stride=Math.max(1,Math.floor(nodes.length/768));
   for(let i=0;i<nodes.length;i+=stride){const p=nodes[i],j=cell(p.v);if(j>=0)bins.add(j);for(const par of p.parents){len+=Math.sqrt(C.dist2(p.v,nodes[par].v));nedge++}}
   for(const j of adj[r]){const ns=meshes[j].nodes,step=Math.max(1,Math.floor(ns.length/384));for(let i=0;i<ns.length;i+=step){const p=cell(add(ns[i].v,sub(positions[j],positions[r])));if(p>=0&&bins.has(p))other.add(p)}}
   return {voidArea:1-bins.size/(N*N),projectionOverlap:other.size/Math.max(1,bins.size),shadowAspect:Math.min(w,h)/Math.max(w,h),edgeLength:nedge?len/nedge:0};
  }
  function reader(r){
   const q=sessions[r],before=q.state.count;
   return ({who,memory,lastMessage,previousK,stage,cycle:cy})=>{
    refresh(r);
    const s=q.state,ss=E.summary(s),incident=contacts.filter(c=>c.a.room===r||c.b.room===r),g=groups().find(g=>g.includes(r))??[],groupEdges=contacts.filter(c=>g.includes(c.a.room)&&g.includes(c.b.room)).length;
    const rim=s.rings.at(-1)??[],front=s.partial.length?s.partial:rim,last=q.events.at(-1),sample=front.slice(-64);
    const tension=sample.length?sample.reduce((a,b)=>a+b.t,0)/sample.length:128;
    const d={who,cycle:cy,loops:ss.count,rim:ss.rim,rounds:ss.rounds,partial:ss.partial,turns:ss.turns,
     degree:adj[r].size,bindings:incident.length,cycles:g.length?groupEdges-g.length+1:0,components:g.length?1:0,
     delta:stage==='after'?s.count-before:last?last.after.count-last.before.count:0,
     increases:sample.filter(p=>p.op==='inc').length,decreases:sample.filter(p=>p.op==='dec').length,tension,
     bindingLength:incident.length?incident.reduce((t,c)=>t+c.distance,0)/incident.length:0,
     memory,lastMessage,previousK,...shadow(r),...OrganicGeometry.measure(meshes[r])};
    const vector=ShadowInputs.vector(r,d),K={sequence:++kCount,room:r,who,cycle:cy,stage,vector,mask,measured:d};kDistinct.add(vector.join(','));
    lastK=K;return K;
   }
  }
  function visit(r,who,mandatory,sweep){
   const q=sessions[r],old=meshes.map(m=>m.nodes.length),bound=adj[r].size>0;
   const e=q.step(who,{neighbor:mandatory?null:neighbor(r),readK:reader(r),gestureCeiling:mandatory?INITIAL_GESTURES:q.state.limits.maxGestures,mandatory,sweep});
   if(!e)return false;
   encounterCount++;refresh(r);
   if(bound){
    postEncounters++;const made=e.edits.reduce((t,e)=>t+(e.op==='start'?e.n:e.op==='inc'?2:['dc','dec'].includes(e.op)?1:0),0);
    created+=made;if(made)continued++;postRounds+=Math.max(0,e.after.rounds-e.before.rounds);
   }
   // Formation of new material is evaluated immediately after each native
   // encounter. During the compulsory opening, rooms remain isolated.
   if(!mandatory&&e.edits.length){const newSeams=reinforce(old);if(newSeams)frame('seam',counters(),positions,{changed:[r]});joinAvailable()}
   return true;
  }
  frame('independent');
  for(let j=0;j<12;j++){
   for(let r=0;r<n;r++)visit(r,j,true,0);
   frame('independent');progress({phase:'initial',complete:j+1,total:12});
  }
  // The opening sculptures determine a nonoverlapping initial placement.
  for(let r=0;r<n;r++)poses[r].radius=meshes[r].nodes.reduce((m,p)=>Math.max(m,Math.hypot(...p.v)),1);
  positions=C.initialPositions(poses);initial=copy(positions);
  for(const f of frames)f.positions=copy(initial);
  initialLoops=sessions.reduce((s,q)=>s+q.state.count,0);
  joinAvailable();
  for(cycle=1;cycle<=cycles;cycle++){
   const before=encounterCount,startingLoops=sessions.reduce((t,q)=>t+q.state.count,0),startK=kCount,startBindings=contacts.length;
   for(const q of sessions)q.beginCycle(cycle);
   if(cycle>1){
    let invitations=0;
    for(let j=0;j<12;j++)for(let r=0;r<n;r++)if(sessions[r].invite(j,neighbor(r),reader(r)))invitations++;
    frame('cycle-start',counters(),positions,{invitations});
   }
   // A ready LOTS previously chose to return; a dormant LOTS has to elect to
   // return; a withdrawn LOTS is never presented with another encounter.
   for(let sweep=1;sweep<=SWEEPS;sweep++){
    let performed=false;
    for(let j=0;j<12;j++){
     let changed=[];
     for(let r=0;r<n;r++)if(visit(r,j,false,sweep)){changed.push(r);performed=true}
     if(changed.length)frame(contacts.length?'continued':'independent',counters(),positions,{changed});
    }
    if(!performed)break;
   }
   const people=sessions.reduce((o,q)=>{const t=q.counts();for(const k in t)o[k]+=t[k];return o},{ready:0,waiting:0,withdrawn:0});
   cycleRecords.push({cycle,loops:sessions.reduce((t,q)=>t+q.state.count,0),newLoops:sessions.reduce((t,q)=>t+q.state.count,0)-startingLoops,encounters:encounterCount-before,kInputs:kCount-startK,newBindings:contacts.length-startBindings,people});
   frame('cycle-end');progress({phase:'cycle',cycle,total:cycles,created,encounters:postEncounters,bindings:contacts.length,kCount,people});
   if(people.withdrawn===n*12)break;
  }
  cycle=Math.min(cycle,cycles);
  for(const q of sessions)E.check(q.state);
  frame('complete');
  const rooms=sessions.map((q,i)=>({room:i+1,seed:seeds[i],trace:q.record(),pose:poses[i]})),finalGroups=groups();
  return {version:VERSION,seed,roomCount:n,roundLimit:rounds,cycleLimit:cycles,cyclesCompleted:cycleRecords.length,cycleRecords,mask,K:{labels:ShadowInputs.labels,source:ShadowInputs.source,rules:ShadowInputs.rules,topics:ShadowInputs.topics,fingerprints:ShadowInputs.fingerprints,count:kCount,distinct:kDistinct.size},totalLOTS:n*12,rooms,frames,plan:{initial,positions,contacts,steps:merges,groups:finalGroups,nonempty:finalGroups.flat().length,touch:TOUCH},firstContact,initialLoops,postCreated:created,postEncounters,postRounds,postWorkingEncounters:continued,totalLoops:rooms.reduce((s,r)=>s+r.trace.final.count,0),totalRounds:rooms.reduce((s,r)=>s+r.trace.final.rounds,0),totalEncounters:rooms.reduce((s,r)=>s+r.trace.events.length,0)};
 }
 function stateAt(result,i){
  const f=result.frames[Math.max(0,Math.min(result.frames.length-1,i))];
  return {...f,contacts:result.plan.contacts.slice(0,f.contactCount)};
 }
 return {VERSION,TOUCH,EPS,run,viewMesh,stateAt,anchoredMesh};
})();
