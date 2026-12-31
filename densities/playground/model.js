/* Exact source topology and integer projections. No engineering certification. */
(function(G){
'use strict';
const projections=[[1,2,3],[-1,2,3],[2,1,-3],[3,-1,2],[2,-3,-1],[-3,-2,1]];
const key=p=>p.join(','), edgeKey=(a,b)=>[key(a),key(b)].sort().join('|');
const project=(p,index=0)=>[4*p[0]+projections[index][0]*p[3],4*p[1]+projections[index][1]*p[3],4*p[2]+projections[index][2]*p[3]];
function graph(r,cycle=r.cycles){
 let edges=new Map(),vertices=new Map(),adj=new Map(),decisions=0,encounters=0,stops=0,removals=0;
 for(let e of r.events){if(e.cycle>cycle)continue;if(e.type==='encounter'){encounters++;continue}decisions++;if(e.choice==='stop')stops++;
 for(let a of e.add){let x=edges.get(a.key)||{a:a.a,b:a.b,owners:new Set()};x.owners.add(e.actor);edges.set(a.key,x)}
 for(let k of e.remove){let x=edges.get(k);if(x){x.owners.delete(e.actor);removals++;if(!x.owners.size)edges.delete(k)}}
 }
 let list=[...edges].map(([id,e])=>({id,a:e.a,b:e.b,owners:[...e.owners].sort((a,b)=>a-b)}));
 for(let e of list){let a=key(e.a),b=key(e.b);vertices.set(a,e.a);vertices.set(b,e.b);if(!adj.has(a))adj.set(a,new Set());if(!adj.has(b))adj.set(b,new Set());adj.get(a).add(b);adj.get(b).add(a)}
 let seen=new Set(),components=0,largest=0;
 for(let a of adj.keys()){if(seen.has(a))continue;components++;let q=[a];seen.add(a);for(let i=0;i<q.length;i++)for(let b of adj.get(q[i]))if(!seen.has(b)){q.push(b);seen.add(b)}largest=Math.max(largest,q.length)}
 let branch=0,ends=0;for(let n of adj.values()){if(n.size>=3)branch++;if(n.size===1)ends++}
 const faces=[];
 // Exact 4D lattice square cycles. They may be interpreted as illustrative net panels,
 // not asserted to be a physically usable or compliant mesh.
 for(let [id,p] of vertices)for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
  let a=p.slice(),b=p.slice(),c=p.slice();a[i]++;b[j]++;c[i]++;c[j]++;
  if(adj.get(id)?.has(key(a))&&adj.get(id)?.has(key(b))&&adj.get(key(a))?.has(key(c))&&adj.get(key(b))?.has(key(c)))faces.push([p,a,c,b]);
 }
 return {edges:list,vertices:[...vertices.values()],faces,decisions,encounters,stops,removals,components,largest,cycles:list.length-vertices.size+components,branch,ends};
}
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// exact integer arithmetic for 3D segments. Returns 'point', 'overlap', or null.
// Projection coefficients and lattice bounds guarantee safe integers here.
function intersection(a,b,c,d){
 let v=sub(b,a),w=sub(d,c),u=sub(c,a),n=cross(v,w);
 if(n.every(x=>x===0)){
  if(cross(v,u).some(x=>x!==0))return null;
  const i=v.findIndex(x=>x!==0);if(i<0)return null;
  let lo=Math.max(Math.min(a[i],b[i]),Math.min(c[i],d[i])),hi=Math.min(Math.max(a[i],b[i]),Math.max(c[i],d[i]));
  return hi<lo?null:hi===lo?'point':'overlap';
 }
 if(dot(u,n)!==0)return null;
 // t = (u×w)·n / |n|², s=(u×v)·n / |n|²
 let den=dot(n,n),t=dot(cross(u,w),n),s=dot(cross(u,v),n);
 if(t<0||t>den||s<0||s>den)return null;return 'point';
}
function screen(g,projection=0){
 let vertices=new Map(),clashes=0,maxCoincident=0;for(let p of g.vertices){let k=key(project(p,projection)),n=vertices.get(k)||0;clashes+=n;vertices.set(k,n+1);maxCoincident=Math.max(maxCoincident,n+1)}
 let segs=g.edges.map(e=>({...e,pa:project(e.a,projection),pb:project(e.b,projection)}));
 const bins=new Map(),checked=new Set(),flagged=new Set();let crossingPairs=0,overlapPairs=0;
 for(let i=0;i<segs.length;i++){
 let e=segs[i],lo=e.pa.map((v,k)=>Math.floor(Math.min(v,e.pb[k])/8)),hi=e.pa.map((v,k)=>Math.floor(Math.max(v,e.pb[k])/8));
 for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){
 let id=x+','+y+','+z,list=bins.get(id)||[];for(let j of list){let pk=i*segs.length+j;if(checked.has(pk))continue;checked.add(pk);let f=segs[j],type=intersection(e.pa,e.pb,f.pa,f.pb);if(!type)continue;
 let common=[key(e.a),key(e.b)].some(k=>k===key(f.a)||k===key(f.b));if(type==='overlap'){overlapPairs++;flagged.add(e.id);flagged.add(f.id)}else if(!common){crossingPairs++;flagged.add(e.id);flagged.add(f.id)}
 }list.push(i);bins.set(id,list)
 }
 }
 let p3=g.vertices.map(p=>project(p,projection)),floor=0,ceil=0;if(p3.length){floor=ceil=p3[0][1];for(let p of p3){floor=Math.min(floor,p[1]);ceil=Math.max(ceil,p[1])}}
 let lowest=p3.filter(p=>p[1]-floor<=.2*Math.max(1,ceil-floor)).length;
 return {projection,vertexCoincidencePairs:clashes,maxCoincident,crossingPairs,overlapPairs,flagged:[...flagged],testedPairs:checked.size,lowestFifthVertices:lowest,projectedVertices:p3.length};
}
function chooseProjection(g){
 // We report all six screening outcomes; default minimises coincident/crossing pairs.
 // This is an explicit designer-defined interpretation, not a LOTS creative vote.
 let options=projections.map((_,i)=>screen(g,i));
 let best=options.reduce((b,a)=>(a.vertexCoincidencePairs+a.crossingPairs+a.overlapPairs)<(b.vertexCoincidencePairs+b.crossingPairs+b.overlapPairs)?a:b);
 return {best:best.projection,options};
}
G.PlayModel={graph,project,screen,chooseProjection,intersection,projections,key,edgeKey};
})(globalThis);
