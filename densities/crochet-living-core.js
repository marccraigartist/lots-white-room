/* Living Confluence: live LOTS47 sessions, irreversible measured contacts,
   continued voluntary encounters, native observations from bound neighbours. */
'use strict';
const LivingConfluence=(()=>{
 const C=CrochetConfluence,E=CrochetEncounter,VERSION='2.0',TOUCH=C.TOUCH,EPS=C.EPS,APPROACH=12,INITIAL_GESTURES=32;
 const add=C.add,sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),copy=p=>p.map(v=>v.slice());
 const key=(r,l)=>r+':'+l;
 function anchoredMesh(state,pose,anchors){
  const mesh=C.mesh(state,pose);
  for(const [loop,v] of anchors){if(!mesh.nodes[loop])throw Error('Protected binding disappeared');mesh.nodes[loop].v=v.slice()}
  return mesh;
 }
 function viewMesh(result,room,view){
  const r=result.rooms[room],anchors=new Map();
  for(const c of view.contacts)for(const end of [c.a,c.b])if(end.room===room)anchors.set(end.loop,end.v);
  return anchoredMesh(E.replay(r.trace.events,view.counts[room],r.trace.limits),r.pose,anchors);
 }
 function run(seed,n=12,rounds=30,progress=()=>{}){
  if(!Number.isInteger(n)||n<1||n>12)throw Error('Room count must be 1–12');
  E.settings(rounds);
  const seeds=C.roomSeeds(seed,n),sessions=seeds.map(s=>E.session(s,{rounds}));
  // Mandatory encounters happen separately. A finite first-encounter time slice
  // leaves the live thread open to further encounters after contact, if consented.
  const mandatory=[];
  for(let j=0;j<12;j++){
   for(const q of sessions){const e=q.step(null,INITIAL_GESTURES);if(!e?.mandatory)throw Error('Mandatory encounter missing')}
   mandatory.push(sessions.map(q=>q.events.length));progress({phase:'initial',complete:j+1,total:12});
  }
  const poses=sessions.map((q,i)=>{const p=C.poseOf(C.layout(q.state),seeds[i]);return {...p,center:[0,0,0],radius:p.radius+Math.hypot(...p.center)}});
  let positions=C.initialPositions(poses),initial=copy(positions),anchors=sessions.map(()=>new Map()),meshes=sessions.map((q,i)=>anchoredMesh(q.state,poses[i],anchors[i]));
  const contacts=[],merges=[],frames=[],parent=Array.from({length:n},(_,i)=>i),adj=Array.from({length:n},()=>new Set()),seen=new Set();
  let continued=0,created=0,postEncounters=0,postRounds=0,firstContact=null;
  const root=i=>parent[i]===i?i:(parent[i]=root(parent[i]));
  function groups(){const map=new Map();meshes.forEach((m,i)=>{if(!m.nodes.length)return;const p=root(i);if(!map.has(p))map.set(p,[]);map.get(p).push(i)});return [...map.values()].sort((a,b)=>a[0]-b[0])}
  const counters=()=>sessions.map(q=>q.events.length);
  function frame(kind,counts=counters(),pos=positions,extra={}){
   frames.push({kind,counts:counts.slice(),positions:copy(pos),contactCount:contacts.length,merged:merges.length,created,postEncounters,postRounds,...extra});
  }
  frame('independent',sessions.map(()=>0));
  for(const counts of mandatory)frame('independent',counts);
  const grewBefore=sessions.reduce((s,q)=>s+q.state.count,0);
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
   return {room:other,who:msg.who,message:msg.message,sense:sense&255,contactCount:contacts.filter(c=>c.a.room===r&&c.b.room===other||c.b.room===r&&c.a.room===other).length};
  }
  // First contact comes before discretionary continuation, not after it.
  joinAvailable();const done=Array(n).fill(false);
  for(let sweep=0;sweep<Math.max(...sessions.map(q=>q.state.limits.visits));sweep++){
   let any=false,oldCounts=meshes.map(m=>m.nodes.length),boundAtStart=adj.map(a=>a.size>0),changed=[];
   for(let r=0;r<n;r++){
    if(done[r])continue;
    const q=sessions[r],e=q.step(neighbor(r));if(!e){done[r]=true;continue}
    any=true;changed.push(r);
    if(boundAtStart[r]){
     postEncounters++;
     let added=e.edits.reduce((t,e)=>t+(e.op==='start'?e.n:e.op==='inc'?2:['dc','dec'].includes(e.op)?1:0),0);
     created+=added;if(added)continued++;
     postRounds+=Math.max(0,e.after.rounds-e.before.rounds);
    }
    if(e.edits.length)meshes[r]=anchoredMesh(q.state,poses[r],anchors[r]);
   }
   if(!any)break;
   // An empty room may begin late; its new material is now eligible to unite.
   // New stitches are sensed by a bound neighbour on the next native encounter.
   reinforce(oldCounts);
   frame(contacts.length?'continued':'independent',counters(),positions,{changed});
   joinAvailable();
   progress({phase:'continued',sweep:sweep+1,created,encounters:postEncounters,bindings:contacts.length});
  }
  for(const q of sessions)E.check(q.state);
  frame('complete');
  const rooms=sessions.map((q,i)=>({room:i+1,seed:seeds[i],trace:q.record(),pose:poses[i]})),finalGroups=groups();
  return {version:VERSION,seed,roomCount:n,roundLimit:rounds,totalLOTS:n*12,rooms,frames,plan:{initial,positions,contacts,steps:merges,groups:finalGroups,nonempty:finalGroups.flat().length,touch:TOUCH},firstContact,initialLoops:grewBefore,postCreated:created,postEncounters,postRounds,postWorkingEncounters:continued,totalLoops:rooms.reduce((s,r)=>s+r.trace.final.count,0),totalRounds:rooms.reduce((s,r)=>s+r.trace.final.rounds,0),totalEncounters:rooms.reduce((s,r)=>s+r.trace.events.length,0)};
 }
 function stateAt(result,i){
  const f=result.frames[Math.max(0,Math.min(result.frames.length-1,i))];
  return {...f,contacts:result.plan.contacts.slice(0,f.contactCount)};
 }
 return {VERSION,TOUCH,EPS,run,viewMesh,stateAt,anchoredMesh};
})();
