/* CROCHET CONFLUENCE — independent LOTS47 stitch tapes + a contact-only binding law.
   The two imported interpreter/room files are unchanged source snapshots. */
'use strict';
const CrochetConfluence=(()=>{
 const TOUCH=.78, EPS=1e-7, TAU=2*Math.PI, VERSION='1.0';
 const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k);
 const norm=a=>Math.hypot(...a),dist2=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
 const clonePositions=ps=>ps.map(p=>p.slice());
 function roomSeeds(seed,n){
  if(!/^[0-9a-f]{24}$/.test(seed))throw Error('Invalid universe seed');
  const bytes=seed.match(/../g).map(b=>parseInt(b,16));let used=new Set();
  return Array.from({length:n},(_,i)=>{
   let out='',salt=0;
   do{let h=(2166136261^(i+1)*0x9e3779b9^salt++)>>>0;
    for(const b of bytes)h=Math.imul(h^b,16777619)>>>0;
    out='';for(let j=0;j<12;j++){h^=h<<13;h^=h>>>17;h^=h<<5;h=(h+Math.imul(j+1,0x9e3779b9))>>>0;out+=(h>>>24).toString(16).padStart(2,'0')}
   }while(used.has(out));used.add(out);return out;
  });
 }
 // Exactly the stitch-graph layout of the single-room viewer. Geometry is a
 // deterministic surrogate, not a physical yarn simulation.
 function layout(s){
  let rows=s.rings.concat(s.partial.length?[s.partial]:[]),built=[],rad=0,id=0;
  for(let r=0;r<rows.length;r++){
   let row=rows[r],N=row.length,prev=built[r-1],complete=r<s.rings.length;
   if(!r){rad=Math.max(1,N/TAU);built.push(row.map((c,i)=>({x:rad*Math.cos(i*TAU/N),y:rad*Math.sin(i*TAU/N),z:0,a:i*TAU/N,c,parents:[],id:id++})));continue}
   let base=prev.length,expected=complete?N:Math.max(N,Math.round(N*base/Math.max(1,s.cursor)));
   let ideal=expected/TAU,prevR=prev.reduce((z,p)=>z+Math.hypot(p.x,p.y),0)/base;
   let prevZ=prev.reduce((z,p)=>z+p.z,0)/base;
   rad=Math.max(.7,prevR+Math.max(-.85,Math.min(1.05,ideal-prevR)));
   let excess=Math.max(0,ideal-rad),first=prev[row[0].p[0]].a;
   let priorSign=Math.sign(prev[1].a-prev[0].a)||1,firstIndex=row[0].p[0],way=1;
   let other=row.find(c=>c.p[0]!==firstIndex);
   if(other)way=((other.p[0]-firstIndex+base)%base>base/2)?-1:1;
   let sign=priorSign*way,avgT=row.reduce((q,c)=>q+c.t,0)/N;
   let frequency=Math.max(2,Math.min(14,Math.round(Math.sqrt(Math.max(1,expected-base)))));
   let amplitude=Math.min(excess*.46,rad*.32,2.4);
   let ring=row.map((c,i)=>{
    let ps=c.p.map(k=>prev[k]),consumed=((way*(c.p[0]-firstIndex))%base+base)%base;
    let a=first+sign*TAU*(.74*i/expected+.26*consumed/base);
    let neighbours=[row[Math.max(0,i-1)].t,c.t,row[Math.min(N-1,i+1)].t];
    let stretch=(neighbours.reduce((q,v)=>q+v,0)/3-127.5)/127.5;
    let parentHeight=ps.reduce((x,p)=>x+p.z,0)/ps.length;
    let wave=amplitude*Math.sin((a-first)*frequency+(avgT-128)*.006+stretch*.15);
    let radius=Math.max(.6,rad+stretch*.13+wave*.34);
    return {x:radius*Math.cos(a),y:radius*Math.sin(a),z:prevZ+.64+(parentHeight-prevZ)*.78+wave*.48+stretch*.11,a,c,parents:ps,id:id++};
   });
   built.push(ring);
  }
  return built;
 }
 function orient(p,angles){
  const [a,b,c]=angles, [x,y,z]=p, q=x*Math.cos(a)-y*Math.sin(a),r=x*Math.sin(a)+y*Math.cos(a);
  const v=q*Math.cos(b)+z*Math.sin(b),w=-q*Math.sin(b)+z*Math.cos(b);
  return [v,r*Math.cos(c)-w*Math.sin(c),r*Math.sin(c)+w*Math.cos(c)];
 }
 function poseOf(rows,seed){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];let n=0;
  for(const row of rows)for(const p of row){const xyz=[p.x,p.y,p.z];for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],xyz[k]);hi[k]=Math.max(hi[k],xyz[k])}n++}
  const center=n?lo.map((v,i)=>(v+hi[i])/2):[0,0,0],b=seed.match(/../g).map(v=>parseInt(v,16));
  // Room orientation is a deterministic initial condition, not a selected design.
  const angles=[b[0]/256*TAU,(b[4]/255-.5)*Math.PI,(b[8]/255-.5)*Math.PI];
  let radius=1;
  for(const row of rows)for(const p of row)radius=Math.max(radius,norm(sub([p.x,p.y,p.z],center)));
  return {center,angles,radius};
 }
 function mesh(s,pose){
  const rows=layout(s);let nodes=[];
  const transformed=rows.map(row=>row.map(p=>{
   let v=orient(sub([p.x,p.y,p.z],pose.center),pose.angles);
   const q={v,id:p.id,parents:p.parents.map(t=>t.id),op:p.c.op};
   nodes[p.id]=q;return q;
  }));
  return {rows:transformed,nodes,completed:s.rings.length,fastened:s.fastened};
 }
 function initialPositions(poses){
  const n=poses.length;if(n===1)return [[0,0,0]];
  // Separate rooms sufficiently that no actual stitch contact precedes confluence.
  const dirs=poses.map((_,i)=>{const z=1-2*(i+.5)/n,r=Math.sqrt(1-z*z),a=i*Math.PI*(3-Math.sqrt(5));return [r*Math.cos(a),r*Math.sin(a),z]});
  let scale=1;
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)scale=Math.max(scale,(poses[i].radius+poses[j].radius+TOUCH+5)/norm(sub(dirs[i],dirs[j])));
  return dirs.map(d=>mul(d,scale));
 }
 function bounds(points){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of points)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p.v[k]);hi[k]=Math.max(hi[k],p.v[k])}
  return {lo,hi};
 }
 function boxGap(a,b){let d=0;for(let k=0;k<3;k++){let v=Math.max(0,a.lo[k]-b.hi[k],b.lo[k]-a.hi[k]);d+=v*v}return d}
 function kd(points,depth=0){
  if(!points.length)return null;
  let axis=depth%3;
  points.sort((a,b)=>a.v[axis]-b.v[axis]||a.room-b.room||a.id-b.id);
  let mid=points.length>>1;
  return {p:points[mid],axis,left:kd(points.slice(0,mid),depth+1),right:kd(points.slice(mid+1),depth+1)};
 }
 function nearest(tree,q,best){
  if(!tree)return best;
  const d2=dist2(tree.p.v,q.v);if(d2<best.d2){best.d2=d2;best.p=tree.p}
  const delta=q.v[tree.axis]-tree.p.v[tree.axis],first=delta<0?tree.left:tree.right,second=delta<0?tree.right:tree.left;
  nearest(first,q,best);if(delta*delta<=best.d2)nearest(second,q,best);return best;
 }
 function within(tree,q,r2,out){
  if(!tree)return;
  const delta=q.v[tree.axis]-tree.p.v[tree.axis],d2=dist2(q.v,tree.p.v);
  if(d2<=r2)out.push(tree.p);
  if(delta<=0||delta*delta<=r2)within(tree.left,q,r2,out);
  if(delta>=0||delta*delta<=r2)within(tree.right,q,r2,out);
 }
 function pointsFor(group,meshes,positions){
  let out=[];for(const room of group)for(const p of meshes[room].nodes)out.push({v:add(p.v,positions[room]),room,id:p.id});return out;
 }
 function closest(groups,meshes,positions) {
  let data=groups.map(g=>{let points=pointsFor(g,meshes,positions);return {points,box:bounds(points),tree:null}});
  let pairs=[];for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++)pairs.push({i,j,lower:boxGap(data[i].box,data[j].box)});
  pairs.sort((a,b)=>a.lower-b.lower||a.i-b.i||a.j-b.j);
  let best={d2:Infinity};
  for(const pair of pairs){
   if(pair.lower>best.d2)break;
   const {i,j}=pair,rev=data[i].points.length>data[j].points.length,A=data[rev?j:i],B=data[rev?i:j];
   B.tree??=kd(B.points.slice());
   for(const p of A.points){let q=nearest(B.tree,p,{d2:best.d2});if(q.p&&q.d2<best.d2)best={i,j,a:rev?q.p:p,b:rev?p:q.p,d2:q.d2}}
  }
  if(!best.a)throw Error('No nearest stitch pair');return best;
 }
 function mergePlan(meshes,poses,progress=()=>{}){
  let positions=initialPositions(poses),initial=clonePositions(positions),groups=meshes.map((m,i)=>m.nodes.length?[i]:[]).filter(g=>g.length),steps=[],allContacts=[];
  const totalNonempty=groups.length;let step=0;
  while(groups.length>1){
   const match=closest(groups,meshes,positions),A=groups[match.i],B=groups[match.j],before=clonePositions(positions);
   const dist=Math.sqrt(match.d2),gap=Math.max(0,dist-TOUCH),axis=dist>EPS?mul(sub(match.b.v,match.a.v),1/dist):[0,0,0];
   const massA=A.reduce((s,r)=>s+meshes[r].nodes.length,0),massB=B.reduce((s,r)=>s+meshes[r].nodes.length,0);
   const aMove=mul(axis,gap*massB/(massA+massB)),bMove=mul(axis,-gap*massA/(massA+massB));
   for(const r of A)positions[r]=add(positions[r],aMove);
   for(const r of B)positions[r]=add(positions[r],bMove);
   // Only pairs in actual discrete contact become edges. No decorative bridges.
   const P=pointsFor(A,meshes,positions),Q=pointsFor(B,meshes,positions),tree=kd(Q.slice()),contacts=[];
   for(const p of P){let found=[];within(tree,p,(TOUCH+EPS)**2,found);for(const q of found)contacts.push({a:{room:p.room,loop:p.id},b:{room:q.room,loop:q.id},distance:Math.sqrt(dist2(p.v,q.v))})}
   if(!contacts.length)throw Error('No contact at first-touch endpoint');
   if(contacts.some(c=>c.distance>TOUCH+EPS))throw Error('Contact threshold violated');
   contacts.sort((p,q)=>p.a.room-q.a.room||p.a.loop-q.a.loop||p.b.room-q.b.room||p.b.loop-q.b.loop);
   allContacts.push(...contacts);
   const combined=A.concat(B).sort((a,b)=>a-b),after=clonePositions(positions);
   const oldGroups=groups.map(g=>g.slice());
   groups=groups.filter((_,i)=>i!==match.i&&i!==match.j);groups.push(combined);groups.sort((a,b)=>a[0]-b[0]);
   steps.push({step:++step,before,after,groupsBefore:oldGroups,groupsAfter:groups.map(g=>g.slice()),aMove,bMove,closestDistanceBefore:dist,contacts});
   progress({merged:step,total:Math.max(0,totalNonempty-1)});
  }
  // Center the sole sculpture by its exact loop-point bounding box for the final view.
  // No translation here: every stage stays in its original coordinate frame.
  return {initial,steps,contacts:allContacts,groups,positions,nonempty:totalNonempty,touch:TOUCH};
 }
 function run(seed,n=12,rounds=30,progress=()=>{}){
  if(!Number.isInteger(n)||n<1||n>12)throw Error('Room count must be 1–12');
  CrochetEncounter.settings(rounds);
  const seeds=roomSeeds(seed,n),rooms=[],meshes=[],poses=[];
  for(let i=0;i<n;i++){
   progress({phase:'rooms',room:i+1,total:n});
   const trace=CrochetEncounter.run(seeds[i],()=>{},{rounds});
   const state=CrochetEncounter.replay(trace.events,trace.events.length,trace.limits),rows=layout(state),pose=poseOf(rows,seeds[i]);
   rooms.push({room:i+1,seed:seeds[i],trace,pose});poses.push(pose);meshes.push(mesh(state,pose));
  }
  progress({phase:'contacts',merged:0,total:Math.max(0,meshes.filter(m=>m.nodes.length).length-1)});
  const plan=mergePlan(meshes,poses,p=>progress({phase:'contacts',...p}));
  return {version:VERSION,seed,roomCount:n,roundLimit:rounds,totalLOTS:n*12,rooms,plan,
   totalLoops:rooms.reduce((a,r)=>a+r.trace.final.count,0),totalRounds:rooms.reduce((a,r)=>a+r.trace.final.rounds,0),
   totalEncounters:rooms.reduce((a,r)=>a+r.trace.events.length,0),growthFrames:Math.max(...rooms.map(r=>r.trace.events.length))};
 }
 function stateAt(result,frame,segments=12){
  const grow=result.growthFrames;
  if(frame<=grow)return {phase:'growth',built:frame,positions:result.plan.initial,contacts:[],merged:0};
  const delta=frame-grow,idx=Math.min(result.plan.steps.length-1,Math.floor((delta-1)/segments));
  if(idx<0)return {phase:'complete',built:grow,positions:result.plan.initial,contacts:[],merged:0};
  const t=Math.min(1,(delta-idx*segments)/segments),s=result.plan.steps[idx];
  const positions=s.before.map((p,i)=>add(p,mul(sub(s.after[i],p),t)));
  const merged=idx+(t>=1?1:0);
  return {phase:merged===result.plan.steps.length?'complete':'contact',built:grow,positions,contacts:result.plan.steps.slice(0,merged).flatMap(s=>s.contacts),merged,joining:s};
 }
 return {TOUCH,EPS,VERSION,roomSeeds,layout,poseOf,mesh,initialPositions,closest,mergePlan,run,stateAt,dist2,pointsFor,add};
})();
