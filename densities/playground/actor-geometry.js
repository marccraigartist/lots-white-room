/* The Fourth Playground IV: the actual shadow is the body centreline.
   No vertex displacement, invented core path, or selected-component omission.
   All cladding/supports are explicitly authored concept layers. */
(function(G){
'use strict';
const M=G.PlayModel,add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const H=s=>{let h=2166136261;for(let c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
function componentInfo(graph){
 const adj=new Map(),pts=new Map();for(let e of graph.edges){let a=M.key(e.a),b=M.key(e.b);pts.set(a,e.a);pts.set(b,e.b);for(let [u,v] of [[a,b],[b,a]]){if(!adj.has(u))adj.set(u,[]);adj.get(u).push(v)}}
 const seen=new Set(),components=[];for(let k of adj.keys()){if(seen.has(k))continue;let q=[k];seen.add(k);for(let i=0;i<q.length;i++)for(let v of adj.get(q[i]))if(!seen.has(v)){seen.add(v);q.push(v)}components.push(q)}
 components.sort((a,b)=>b.length-a.length);return {adj,pts,components};
}
function section(graph,projection,seed,prior=[]){
 if(!graph.edges.length)return null;const {pts,components}=componentInfo(graph),p=projection,big=components[0];
 // Opposing extreme source vertices of the largest component are the two seam ports.
 // Prefer a greater separation in z if x ties: no modification of source geometry.
 const cmp=(a,b)=>{let u=M.project(pts.get(a),p),v=M.project(pts.get(b),p);return u[0]-v[0]||u[2]-v[2]||u[1]-v[1]||a.localeCompare(b)};
 const sorted=big.slice().sort(cmp),entry=pts.get(sorted[0]),exit=pts.get(sorted.at(-1)),offset4=prior.length?sub(prior.at(-1).exit4,entry):[0,0,0,0];
 const entry4=add(entry,offset4),exit4=add(exit,offset4);
 return {seed,projection,index:prior.length,offset4,entry,exit,entry4,exit4,sourceEdges:graph.edges.length,sourceVertices:graph.vertices.length,components:components.length,largest:big.length,seam:prior.length?{shared4:entry4,prior:prior.length-1,translation:offset4}:null};
}
function union(sections,graphs){
 let edges=new Map(),vertices=new Map(),faces=new Map();
 for(let i=0;i<sections.length;i++){let s=sections[i],g=graphs[i],offset=s.offset4;
  for(let e of g.edges){let a=add(e.a,offset),b=add(e.b,offset),id=M.edgeKey(a,b),rec=edges.get(id);
   if(!rec){rec={id,a,b,sources:[],owners:[]};edges.set(id,rec)}rec.sources.push({section:s.index,edge:e.id});for(let o of e.owners||[])if(!rec.owners.includes(o))rec.owners.push(o);vertices.set(M.key(a),a);vertices.set(M.key(b),b)}
  for(let f of g.faces||[]){let q=f.map(v=>add(v,offset)),id=q.map(M.key).sort().join('|');if(!faces.has(id))faces.set(id,q)}
 }
 const list=[...edges.values()],vs=[...vertices.values()],info=componentInfo({edges:list});
 return {edges:list,vertices:vs,faces:[...faces.values()],components:info.components.length,largest:info.components[0]?.length||0,sourceEdges:sections.reduce((n,s)=>n+s.sourceEdges,0)};
}
// Coalesce strictly collinear chains, only at degree-two vertices; exact union is unchanged.
// Each run records every unit edge and every original 4D lattice point traversed.
function runs(graph){
 const adj=new Map(),points=new Map(),lookup=new Map();
 for(let e of graph.edges){let a=M.key(e.a),b=M.key(e.b);points.set(a,e.a);points.set(b,e.b);lookup.set(e.id,e);for(let [u,v] of [[a,b],[b,a]]){if(!adj.has(u))adj.set(u,[]);adj.get(u).push({v,id:e.id})}}
 const used=new Set(),out=[];
 for(let e of graph.edges){if(used.has(e.id))continue;const start=M.key(e.a),end=M.key(e.b),axis=e.a.findIndex((v,i)=>v!==e.b[i]);let ids=[e.id],path=[start,end];used.add(e.id);
  function walk(from,prev,front){let here=from,back=prev;while(adj.get(here).length===2){let next=adj.get(here).find(q=>q.v!==back);if(!next||used.has(next.id))break;let a=points.get(here),b=points.get(next.v);if(a.findIndex((v,i)=>v!==b[i])!==axis)break;
   used.add(next.id);if(front){ids.unshift(next.id);path.unshift(next.v)}else{ids.push(next.id);path.push(next.v)}back=here;here=next.v}}
  walk(start,end,true);walk(end,start,false);
  out.push({a:points.get(path[0]),b:points.get(path.at(-1)),axis,edgeIds:ids,points:path.map(k=>points.get(k)),length:ids.length})
 }
 return out;
}
// Find genuine, complete axis-aligned 4D rectangular cycles of any side length.
// Intervals are integer runs along one line; every unit boundary edge is explicitly checked.
// Only a bounded visual selection of cycles is clad; this selection never removes source geometry.
function rectangles(graph){
 const lines=[new Map(),new Map(),new Map(),new Map()],edgeIds=new Set(graph.edges.map(e=>e.id)),out=[],seen=new Set();
 const fixed=(p,axis)=>p.filter((_,i)=>i!==axis).join(',');
 for(let e of graph.edges){let a=e.a,b=e.b,axis=a.findIndex((v,i)=>v!==b[i]),k=fixed(a,axis),rec=lines[axis].get(k);
  if(!rec){rec={point:a.slice(),starts:[]};lines[axis].set(k,rec)}rec.starts.push(Math.min(a[axis],b[axis]))}
 for(let map of lines)for(let rec of map.values()){let s=[...new Set(rec.starts)].sort((a,b)=>a-b),iv=[];for(let x of s){let last=iv.at(-1);if(last&&x<=last[1])last[1]=Math.max(last[1],x+1);else iv.push([x,x+1])}rec.iv=iv;delete rec.starts}
 const contains=(rec,a,b)=>!!rec&&rec.iv.some(v=>v[0]<=a&&v[1]>=b);
 const check=(corners)=>{const ids=[];for(let i=0;i<4;i++){let a=corners[i].slice(),b=corners[(i+1)%4],axis=a.findIndex((v,j)=>v!==b[j]),dir=Math.sign(b[axis]-a[axis]);while(a[axis]!==b[axis]){let q=a.slice();q[axis]+=dir;let id=M.edgeKey(a,q);if(!edgeIds.has(id))return null;ids.push(id);a=q}}return ids};
 for(let A=0;A<4;A++)for(let B=A+1;B<4;B++){
  const groups=new Map();
  for(let rec of lines[A].values()){let k=rec.point.filter((_,i)=>i!==A&&i!==B).join(',');if(!groups.has(k))groups.set(k,{horizontal:[],vertical:[]});groups.get(k).horizontal.push(rec)}
  for(let rec of lines[B].values()){let k=rec.point.filter((_,i)=>i!==A&&i!==B).join(',');if(groups.has(k))groups.get(k).vertical.push(rec)}
  for(let group of groups.values()){
   let rows=group.horizontal.sort((a,b)=>a.point[B]-b.point[B]),cols=group.vertical.sort((a,b)=>a.point[A]-b.point[A]);
   for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
    let r=rows[i],s=rows[j],lo=r.point[B],hi=s.point[B];if(lo===hi)continue;
    for(let v of r.iv)for(let w of s.iv){let left=Math.max(v[0],w[0]),right=Math.min(v[1],w[1]);if(left>=right)continue;let eligible=cols.filter(c=>c.point[A]>=left&&c.point[A]<=right&&contains(c,lo,hi));if(eligible.length<2)continue;
     // Include immediate cells and the containing four-sided frame; not every possible nested rectangle.
     let pairs=eligible.slice(1).map((_,k)=>[eligible[k],eligible[k+1]]);if(eligible.length>2)pairs.push([eligible[0],eligible.at(-1)]);
     for(let [l,h] of pairs){let x=l.point[A],y=h.point[A];if(x===y)continue;let corners=[[x,lo],[y,lo],[y,hi],[x,hi]].map(([a,b])=>{let p=r.point.slice();p[A]=a;p[B]=b;return p}),key=corners.map(M.key).sort().join('|');
      if(seen.has(key))continue;let boundary=check(corners);if(!boundary)continue;seen.add(key);out.push({corners,axes:[A,B],sideUnits:[y-x,hi-lo],square:y-x===hi-lo,boundary,area:(y-x)*(hi-lo)})}
    }
   }
  }
 }
 return out.sort((a,b)=>b.area-a.area||a.corners.map(M.key).join('|').localeCompare(b.corners.map(M.key).join('|')))
}

function frame(graph,projection){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let v of graph.vertices){let p=M.project(v,projection);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}}
 const scale=6.2/Math.max(1,...hi.map((v,j)=>v-lo[j])),origin=lo.map((v,j)=>(v+hi[j])/2);
 return {projection,scale,origin};
}
function project(p,fr){return mul(sub(M.project(p,fr.projection),fr.origin),fr.scale)}
const mesh=()=>({faces:[],lines:[]}),merge=(...ms)=>({faces:ms.flatMap(m=>m.faces),lines:ms.flatMap(m=>m.lines)});
const C={core:'#293d3a',horizontal:'#a57948',walk:'#e5bd7b',edge:'#334c47',ladder:'#6db6c4',slide:'#ed804b',slideEdge:'#f5ad65',climb:'#58a398',net:'#2b8785',netRope:'#e9d3a3',pole:'#f0ba58',poleDark:'#a77a36',support:'#a0aaa0',joint:'#b5bcb2',frontier:'#f2b14e'};
function body(graph,fr,ledger,sectionIndex=0){
 if(!ledger||ledger.version!=='native-play-v6')throw Error('Native decision ledger required');
 const decisions=new Map(ledger.records.map(r=>[r.id,r]));
 const ballots=ledger.records.filter(r=>r.votes.length),steps=new Map(ballots.map((r,i)=>[r.id,(i+1)/Math.max(1,ballots.length)]));let currentDecision=null;
 const rs=runs(graph),core=mesh(),skin=mesh(),supports=mesh(),roles={frame:0,walk:0,ladder:0,slide:0,pole:0,net:0,climb:0,squares:0,rectangles:0},p3=new Map(graph.vertices.map(v=>[M.key(v),project(v,fr)])),deg=new Map(),adj=new Map();
 for(let e of graph.edges)for(let [p,q] of [[e.a,e.b],[e.b,e.a]]){let k=M.key(p);deg.set(k,(deg.get(k)||0)+1);if(!adj.has(k))adj.set(k,[]);adj.get(k).push(q)}
 let ground=Infinity;for(let p of p3.values())ground=Math.min(ground,p[1]);ground-=.10;
 const rod=(m,a,b,r,c,tag,run)=>{if(len(sub(a,b))>1e-10)m.lines.push({a,b,r,c,tag,run,sectionIndex,decisionStep:steps.get(currentDecision)??1})};
 const face=(m,p,c,tag,run)=>m.faces.push({p,c,tag,run,sectionIndex,decisionStep:steps.get(currentDecision)??1});
 const quad=(m,a,b,c,d,col,tag,run)=>face(m,[a,b,c,d],col,tag,run);
 const radius=clamp(fr.scale*.92,.011,.021),module=fr.scale*4;
 // Surface widths are fixed globally to the first section scale. Neither scale nor origin changes when extended.

 const runRecords=[],pathJunctions=new Map(),rectanglesFound=rectangles(graph),rectanglesClad=[];
 for(let i=0;i<rs.length;i++){
  const r=rs[i],a=p3.get(M.key(r.a)),b=p3.get(M.key(r.b)),d=sub(b,a),length=len(d),h=Math.hypot(d[0],d[2]),slope=Math.atan2(Math.abs(d[1]),h||1e-12)*180/Math.PI;
  const decision=decisions.get('r'+i);if(!decision||!decision.menu.includes(decision.role))throw Error('Missing run decision');const role=decision.role;currentDecision=decision.id;
  roles[role]++;
  if(role==='walk')for(let q of [r.a,r.b]){let k=M.key(q);if(!pathJunctions.has(k))pathJunctions.set(k,[]);pathJunctions.get(k).push(i)}
  const record={id:i,source:r,worldA:a,worldB:b,role,decision:decision.id,slopeDegrees:slope,length};runRecords.push(record);
  // This is the exact shadow. Each solid core is coaxial with the original unit-edge chain.
  rod(core,a,b,role==='pole'?radius*1.75:role==='frame'?radius:radius*1.35,role==='pole'?C.pole:role==='frame'?C.core:C.edge,'core',i);core.lines.at(-1).role=role;
  if(role==='frame')continue;
  if(role==='pole'){
   // Smooth coaxial pole, with small ring sleeves at the existing endpoints; no new centreline.
   rod(skin,a,b,radius*1.65,C.pole,'pole',i);
   for(let p of [a,b]){for(let j=0;j<12;j++){let t=j*Math.PI/6,u=(j+1)*Math.PI/6,R=radius*2.1;rod(skin,add(p,[R*Math.cos(t),0,R*Math.sin(t)]),add(p,[R*Math.cos(u),0,R*Math.sin(u)]),radius*.31,C.poleDark,'pole',i)}}
   continue
  }
  const horiz=h>1e-8?unit([d[0],0,d[2]]):[1,0,0],side=[-horiz[2],0,horiz[0]],w=role==='walk'?clamp(module*2.75,.095,.18):role==='slide'?clamp(module*2.3,.085,.16):clamp(module*2,.068,.135),sideV=mul(side,w),aL=sub(a,sideV),aR=add(a,sideV),bL=sub(b,sideV),bR=add(b,sideV);
  if(role==='slide'){
   // Segmented concave cross section, a continuous straight native centreline at its lowest point.
   const band=12,cross=(p,j)=>{let u=-1+2*j/band;return add(add(p,mul(sideV,u)),[0,.060*u*u,0])};
   for(let j=0;j<band;j++)quad(skin,cross(a,j),cross(a,j+1),cross(b,j+1),cross(b,j),j===0||j===band-1?C.slideEdge:C.slide,'slide',i);
   for(let j of [0,band])rod(skin,cross(a,j),cross(b,j),radius*.70,C.slideEdge,'slide',i);
   for(let p of [a,b])for(let j=0;j<band;j++)rod(skin,cross(p,j),cross(p,j+1),radius*.34,C.poleDark,'slide',i);
  }else if(role==='walk'){
   // Deck/chute midpoint lies on the native line, including every intermediate node.
   const col=C.walk,ed=C.edge;
   quad(skin,aL,aR,bR,bL,col,role,i);
   rod(skin,aL,bL,radius*.72,ed,role,i);rod(skin,aR,bR,radius*.72,ed,role,i);
   for(let sign of [-1,1]){let A=add(a,mul(sideV,sign)),B=add(b,mul(sideV,sign)),lift=role==='slide'?.026:.095;
    let U=add(A,[0,lift,0]),V=add(B,[0,lift,0]);quad(skin,A,B,add(B,[0,-.025,0]),add(A,[0,-.025,0]),C.edge,role,i);
    if(role==='walk'){rod(skin,U,V,radius*.65,C.edge,role,i);rod(skin,add(A,[0,lift*.47,0]),add(B,[0,lift*.47,0]),radius*.27,C.edge,role,i);let n=Math.max(1,Math.ceil(length/.30));for(let j=0;j<=n;j++){let t=j/n,p=mix(A,B,t);rod(skin,p,add(p,[0,lift,0]),radius*.40,C.edge,role,i)}}
   }
   if(role==='walk'){let n=Math.min(160,Math.max(1,Math.ceil(length/.075)));for(let j=1;j<n;j++)rod(skin,mix(aL,bL,j/n),mix(aR,bR,j/n),radius*.13,C.horizontal,role,i)}
  }else{
   const col=role==='ladder'?C.ladder:C.climb;rod(skin,aL,bL,radius*.72,C.edge,role,i);rod(skin,aR,bR,radius*.72,C.edge,role,i);
   const n=Math.max(2,Math.min(140,Math.ceil(length/Math.max(.07,module*1.8))));
   for(let j=0;j<=n;j++){let t=j/n,L=mix(aL,bL,t),R=mix(aR,bR,t);rod(skin,L,R,radius*.48,col,role,i);
    if(role==='climb'&&j>0){rod(skin,mix(aL,bL,(j-1)/n),R,radius*.27,C.netRope,role,i);rod(skin,mix(aR,bR,(j-1)/n),L,radius*.27,C.netRope,role,i)}
   }
  }
  // Non-source supports are optional and tagged separately; they are not native edges.
  if(role==='walk'||role==='slide'){const n=Math.max(1,Math.ceil(length/1.1));for(let j=0;j<n;j++){let q=mix(a,b,(j+.5)/n),bottom=[q[0],ground,q[2]];if(q[1]-ground>.13)rod(supports,bottom,q,radius*1.25,C.support,'support',i)}}
 }
 // Genuine native four-sided chambers. Small rectangles retain an open border;
 // larger ones acquire rope lattices. No rectangle is inferred from projected crossings.
 const limit=Math.max(16,Math.min(100,Math.ceil(graph.edges.length/65)));
 for(let [i,r] of rectanglesFound.slice(0,limit).entries()){
  const decision=decisions.get('s'+i);if(!decision||!decision.menu.includes(decision.role))throw Error('Missing frame decision');if(decision.role==='frame')continue;currentDecision=decision.id;
  let q=r.corners.map(p=>p3.get(M.key(p)));if(q.some(p=>!p))continue;
  let [a,b,c,d]=q,u=len(sub(b,a)),v=len(sub(d,a)),horizontal=q.every(p=>Math.abs(p[1]-a[1])<1e-10),tag='square';
  const n=Math.max(2,Math.min(20,Math.ceil(u/.15))),m=Math.max(2,Math.min(20,Math.ceil(v/.15))),idx=rectanglesClad.length;
  // Distinct open rectangular frames and woven rope panels. Both are authored skins.
  for(let j=0;j<4;j++)rod(skin,q[j],q[(j+1)%4],radius*1.08,C.net,tag,null);
  if(decision.role==='net'){
   for(let j=1;j<n;j++){let t=j/n;rod(skin,mix(a,b,t),mix(d,c,t),radius*.31,C.netRope,tag,null)}
   for(let j=1;j<m;j++){let t=j/m;rod(skin,mix(a,d,t),mix(b,c,t),radius*.32,C.net,tag,null)}
  }
  // A modest square horizontal deck only where there is a genuine complete level boundary.
  const platform=decision.role==='deck'&&horizontal;
  if(platform){for(let j=0;j<m;j++){let t0=(j+.07)/m,t1=(j+.93)/m;quad(skin,mix(a,d,t0),mix(b,c,t0),mix(b,c,t1),mix(a,d,t1),C.walk,tag,null)}}
  roles.net++;if(r.square)roles.squares++;else roles.rectangles++;
  rectanglesClad.push({...r,platform,worldCorners:q,decision:decision.id,cladding:platform?'level slatted surface':decision.role==='net'?'rope panel':'open frame'});
 }
 currentDecision=null;
 // Widen only genuine path junctions into small centered landing plates. No projected crossing is a connection.
 for(let [k,rs] of pathJunctions)if(rs.length>=2){let p=p3.get(k),R=clamp(module*2.75,.095,.18),q=[];for(let i=0;i<12;i++)q.push(add(p,[R*Math.cos(i*Math.PI/6),0,R*Math.sin(i*Math.PI/6)]));face(skin,q,C.walk,'walk',null)}
 // Junction sleeves centred exactly at real branching vertices. No invented path.
 for(let [k,d] of deg)if(d>=3){let p=p3.get(k);if(!p)continue;let R=radius*1.15;const q=12;for(let j=0;j<q;j++){let a=j*2*Math.PI/q,b=(j+1)*2*Math.PI/q;rod(skin,add(p,[R*Math.cos(a),0,R*Math.sin(a)]),add(p,[R*Math.cos(b),0,R*Math.sin(b)]),radius*.36,C.joint,'joint',null)}}
 // All exact source edges remain in the audit; coalescence never removes an interval.
 return {core,skin,supports,runRecords,rectanglesFound:rectanglesFound.length,rectanglesClad,roles,ground,frame:fr,covered:rs.reduce((n,r)=>n+r.edgeIds.length,0),total:graph.edges.length};
}
function audit(graph,b,fr){
 const source=new Set(graph.edges.map(e=>e.id)),seen=new Set(),verts=new Set(),expected=new Set(graph.vertices.map(M.key));let errors=0,dupes=0,missing=0,coreErrors=0;
 if(b.runRecords.length!==b.core.lines.length)coreErrors++;
 for(let rec of b.runRecords){const r=rec.source,core=b.core.lines[rec.id],a=r.points[0],z=r.points.at(-1),dir=Math.sign(z[r.axis]-a[r.axis]);
  if(!core||JSON.stringify(core.a)!==JSON.stringify(project(a,fr))||JSON.stringify(core.b)!==JSON.stringify(project(z,fr)))coreErrors++;
  if(r.points.length!==r.edgeIds.length+1||!dir)errors++;
  for(let j=0;j<r.points.length;j++){let q=r.points[j];verts.add(M.key(q));if(q.some((v,k)=>v!==a[k]+(k===r.axis?dir*j:0)))errors++;
   if(j){let id=M.edgeKey(r.points[j-1],q);if(id!==r.edgeIds[j-1]||!source.has(id))errors++;if(seen.has(id))dupes++;seen.add(id)}}
 }
 for(let id of source)if(!seen.has(id))missing++;
 let missingVertices=0;for(let id of expected)if(!verts.has(id))missingVertices++;
 let rectangleErrors=0;for(let r of b.rectanglesClad||[]){const check=[];for(let i=0;i<4;i++){let a=r.corners[i].slice(),z=r.corners[(i+1)%4],axis=a.findIndex((v,j)=>v!==z[j]);if(axis<0||a.some((v,j)=>j!==axis&&v!==z[j])){rectangleErrors++;continue}let dir=Math.sign(z[axis]-a[axis]);while(a[axis]!==z[axis]){let q=a.slice();q[axis]+=dir;let id=M.edgeKey(a,q);if(!source.has(id))rectangleErrors++;check.push(id);a=q}}if(JSON.stringify(check)!==JSON.stringify(r.boundary))rectangleErrors++;if(r.worldCorners.some((p,i)=>JSON.stringify(p)!==JSON.stringify(project(r.corners[i],fr))))rectangleErrors++}
 return {valid:!errors&&!dupes&&!missing&&!coreErrors&&!missingVertices&&!rectangleErrors&&verts.size===expected.size,rectangleErrors,covered:seen.size,sourceEdges:source.size,vertices:verts.size,sourceVertices:expected.size,missing,dupes,errors,coreErrors,missingVertices}
}
function combine(parts){const roles={frame:0,walk:0,ladder:0,slide:0,pole:0,net:0,climb:0,squares:0,rectangles:0};for(let b of parts)for(let k in roles)roles[k]+=b.roles[k];return {core:merge(...parts.map(b=>b.core)),skin:merge(...parts.map(b=>b.skin)),supports:merge(...parts.map(b=>b.supports)),roles,rectanglesFound:parts.reduce((n,b)=>n+b.rectanglesFound,0),rectanglesClad:parts.reduce((n,b)=>n+b.rectanglesClad.length,0),covered:parts.reduce((n,b)=>n+b.covered,0),ground:parts.reduce((a,b)=>Math.min(a,b.ground),Infinity)}}
G.FaithfulPlay={section,union,componentInfo,runs,rectangles,frame,project,body,audit,combine,merge,mesh,H,C};
})(globalThis);
