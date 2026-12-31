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
function frame(graph,projection){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let v of graph.vertices){let p=M.project(v,projection);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}}
 const scale=6.2/Math.max(1,...hi.map((v,j)=>v-lo[j])),origin=lo.map((v,j)=>(v+hi[j])/2);
 return {projection,scale,origin};
}
function project(p,fr){return mul(sub(M.project(p,fr.projection),fr.origin),fr.scale)}
const mesh=()=>({faces:[],lines:[]}),merge=(...ms)=>({faces:ms.flatMap(m=>m.faces),lines:ms.flatMap(m=>m.lines)});
const C={core:'#324d47',horizontal:'#d2a16c',walk:'#e2b47d',edge:'#375c56',ladder:'#cbac70',slide:'#e38c43',slideEdge:'#f0c58a',climb:'#4a9f98',net:'#65a99c',netRope:'#f0d4a2',support:'#a0aaa0',joint:'#657f76',frontier:'#f2b14e'};
function body(graph,fr){
 const rs=runs(graph),core=mesh(),skin=mesh(),supports=mesh(),roles={frame:0,walk:0,ladder:0,slide:0,net:0,climb:0},p3=new Map(graph.vertices.map(v=>[M.key(v),project(v,fr)])),deg=new Map();
 for(let e of graph.edges)for(let p of [e.a,e.b]){let k=M.key(p);deg.set(k,(deg.get(k)||0)+1)}
 let ground=Infinity;for(let p of p3.values())ground=Math.min(ground,p[1]);ground-=.10;
 const rod=(m,a,b,r,c,tag,run)=>{if(len(sub(a,b))>1e-10)m.lines.push({a,b,r,c,tag,run})};
 const face=(m,p,c,tag,run)=>m.faces.push({p,c,tag,run});
 const quad=(m,a,b,c,d,col,tag,run)=>face(m,[a,b,c,d],col,tag,run);
 const radius=clamp(fr.scale*1.1,.014,.025),module=fr.scale*4;
 // Surface widths are fixed globally to the first section scale. Neither scale nor origin changes when extended.
 const long=Math.max(.28,module*7);
 const runRecords=[];
 for(let i=0;i<rs.length;i++){
  const r=rs[i],a=p3.get(M.key(r.a)),b=p3.get(M.key(r.b)),d=sub(b,a),length=len(d),h=Math.hypot(d[0],d[2]),slope=Math.atan2(Math.abs(d[1]),h||1e-12)*180/Math.PI,sig=H(M.edgeKey(r.a,r.b));
  let role='frame';if(length>=long){if(slope<1)role='walk';else if(slope>82)role='ladder';else if(slope>=18&&slope<=55&&length>=long*1.45&&sig%3===0)role='slide';else role='climb'}
  else if(length>=module*2.8&&slope>82)role='ladder';
  roles[role]++;
  const record={id:i,source:r,worldA:a,worldB:b,role,slopeDegrees:slope,length};runRecords.push(record);
  // This is the exact shadow. Each solid core is coaxial with the original unit-edge chain.
  rod(core,a,b,role==='frame'?radius:radius*1.35,role==='frame'?C.core:C.edge,'core',i);
  if(role==='frame')continue;
  const horiz=h>1e-8?unit([d[0],0,d[2]]):[1,0,0],side=[-horiz[2],0,horiz[0]],w=role==='walk'?clamp(module*2.4,.085,.16):role==='slide'?clamp(module*2,.07,.14):clamp(module*1.7,.055,.12),sideV=mul(side,w),aL=sub(a,sideV),aR=add(a,sideV),bL=sub(b,sideV),bR=add(b,sideV);
  if(role==='walk'||role==='slide'){
   // Deck/chute midpoint lies on the native line, including every intermediate node.
   const col=role==='walk'?C.walk:C.slide,ed=role==='walk'?C.edge:C.slideEdge;
   quad(skin,aL,aR,bR,bL,col,role,i);
   rod(skin,aL,bL,radius*.72,ed,role,i);rod(skin,aR,bR,radius*.72,ed,role,i);
   for(let sign of [-1,1]){let A=add(a,mul(sideV,sign)),B=add(b,mul(sideV,sign)),lift=role==='slide'?.026:.095;
    let U=add(A,[0,lift,0]),V=add(B,[0,lift,0]);quad(skin,A,B,V,U,role==='slide'?C.slideEdge:C.edge,role,i);
    if(role==='walk'){rod(skin,U,V,radius*.55,C.edge,role,i);let n=Math.max(1,Math.ceil(length/.30));for(let j=0;j<=n;j++){let t=j/n,p=mix(A,B,t);rod(skin,p,add(p,[0,lift,0]),radius*.40,C.edge,role,i)}}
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
 // A woven square exists only when the exact source has the corresponding 4D lattice cycle.
 for(let f of graph.faces){let a=f.map(p=>p3.get(M.key(p)));if(a.some(q=>!q))continue;roles.net++;for(let j=0;j<=3;j++){let t=j/3;rod(skin,mix(a[0],a[1],t),mix(a[3],a[2],t),radius*.34,C.net,'net',null);rod(skin,mix(a[0],a[3],t),mix(a[1],a[2],t),radius*.34,C.netRope,'net',null)}}
 // Junction sleeves centred exactly at real branching vertices. No invented path.
 for(let [k,d] of deg)if(d>=3){let p=p3.get(k);if(!p)continue;let R=radius*1.15;const q=12;for(let j=0;j<q;j++){let a=j*2*Math.PI/q,b=(j+1)*2*Math.PI/q;rod(skin,add(p,[R*Math.cos(a),0,R*Math.sin(a)]),add(p,[R*Math.cos(b),0,R*Math.sin(b)]),radius*.36,C.joint,'joint',null)}}
 // All exact source edges remain in the audit; coalescence never removes an interval.
 return {core,skin,supports,runRecords,roles,ground,frame:fr,covered:rs.reduce((n,r)=>n+r.edgeIds.length,0),total:graph.edges.length};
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
 return {valid:!errors&&!dupes&&!missing&&!coreErrors&&!missingVertices&&verts.size===expected.size,covered:seen.size,sourceEdges:source.size,vertices:verts.size,sourceVertices:expected.size,missing,dupes,errors,coreErrors,missingVertices}
}
function combine(parts){const roles={frame:0,walk:0,ladder:0,slide:0,net:0,climb:0};for(let b of parts)for(let k in roles)roles[k]+=b.roles[k];return {core:merge(...parts.map(b=>b.core)),skin:merge(...parts.map(b=>b.skin)),supports:merge(...parts.map(b=>b.supports)),roles,covered:parts.reduce((n,b)=>n+b.covered,0),ground:parts.reduce((a,b)=>Math.min(a,b.ground),Infinity)}}
G.FaithfulPlay={section,union,componentInfo,runs,frame,project,body,audit,combine,merge,mesh,H,C};
})(globalThis);
