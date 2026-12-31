/* Fourth Playground III — source paths, boundary gluing, continuous play landscape.
   Author-designed architectural translation. Coordinates are illustrative; not construction-ready. */
(function(G){
'use strict';
const M=G.PlayModel,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,n)=>a.map(x=>x*n),mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),dist=(a,b)=>len(sub(a,b)),flat=a=>[a[0],0,a[2]];
const H=s=>{let h=2166136261;for(let c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const palettes=[
 ['#33504b','#9c7655','#e6b984','#e5a34b','#4f9a95','#e6d6b8','#cddacc'],
 ['#354650','#a78667','#e1c4a2','#df8a55','#7195a7','#f0dfbc','#d9ddd1'],
 ['#34433b','#a48356','#dfba7a','#be6c4e','#729e71','#ead9bd','#d4e1d0'],
 ['#35414c','#947463','#e4bc93','#c6694e','#5e95a0','#dfd7c2','#dce0d5'],
 ['#2d493f','#987b62','#ddc09b','#e0af4f','#5a9293','#e6e0cc','#d3dfd6']
];
function source(graph,projection,seed){
 const adj=new Map(),pts=new Map(),edgeSet=new Set();
 for(let e of graph.edges){let a=M.key(e.a),b=M.key(e.b);pts.set(a,e.a);pts.set(b,e.b);edgeSet.add(e.id);for(let [u,v] of [[a,b],[b,a]]){if(!adj.has(u))adj.set(u,[]);adj.get(u).push(v)}}
 if(!pts.size)return null;
 const seen=new Set(),comps=[];for(let k of pts.keys()){if(seen.has(k))continue;let q=[k];seen.add(k);for(let i=0;i<q.length;i++)for(let v of adj.get(q[i]))if(!seen.has(v)){seen.add(v);q.push(v)}comps.push(q)}
 let big=comps.reduce((a,b)=>a.length>=b.length?a:b),projected=new Map(big.map(k=>[k,M.project(pts.get(k),projection)])),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let p of projected.values())for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}
 let wmin=Infinity,wmax=-Infinity;for(let k of big){wmin=Math.min(wmin,pts.get(k)[3]);wmax=Math.max(wmax,pts.get(k)[3])}
 const scale=4.4/Math.max(1,hi[0]-lo[0],hi[2]-lo[2]),cx=(lo[0]+hi[0])/2,cz=(lo[2]+hi[2])/2;
 const pos=k=>{let p=projected.get(k),w=pts.get(k)[3],h=.33+1.24*(p[1]-lo[1])/Math.max(1,hi[1]-lo[1])+.28*(w-wmin)/Math.max(1,wmax-wmin);return [(p[0]-cx)*scale,h,(p[2]-cz)*scale]};
 // Pick extreme, separated actual vertices, rather than a fixed set of identical towers.
 let axis=hi[0]-lo[0]>=hi[2]-lo[2]?0:2,first=big.reduce((a,b)=>projected.get(a)[axis]<=projected.get(b)[axis]?a:b),last=big.reduce((a,b)=>projected.get(a)[axis]>=projected.get(b)[axis]?a:b);
 let chosen=first===last?[first]:[first,last],hash=H(seed+'|'+big.length+'|'+graph.cycles),target=clamp(4+(hash%5),4,8);
 if(big.length<12)target=Math.min(3,big.length);
 while(chosen.length<target){let kbest=null,best=0;for(let k of big){if(chosen.includes(k))continue;let p=pos(k),d=Math.min(...chosen.map(j=>dist(flat(p),flat(pos(j)))));let score=d+.025*Math.min(5,adj.get(k).length);if(score>best){best=score;kbest=k}}if(!kbest||best<.63)break;chosen.push(kbest)}
 let nodes=chosen.map((id,i)=>({id,source:pts.get(id),p:pos(id),w:pts.get(id)[3],degree:adj.get(id).length,sig:H(seed+'|'+id),i}));
 const bfs=nodes.map(s=>{let q=[s.id],p=new Map([[s.id,null]]),d=new Map([[s.id,0]]);for(let i=0;i<q.length;i++)for(let v of adj.get(q[i]))if(!p.has(v)){p.set(v,q[i]);d.set(v,d.get(q[i])+1);q.push(v)}return {p,d}});
 let links=[],done=new Set([0]);
 while(done.size<nodes.length){let best=null;for(let i of done)for(let j=0;j<nodes.length;j++)if(!done.has(j)){let d=bfs[i].d.get(nodes[j].id);if(d!==undefined&&(!best||d<best.d))best={i,j,d}}
 if(!best)break;let {i,j,d}=best,path=[],p=nodes[j].id;while(p!==null){path.push(pts.get(p));p=bfs[i].p.get(p)}path.reverse();links.push({a:i,b:j,path,length:d});done.add(j)}
 // A simple graph-based tree is always connected. Add at most two alternative source routes where the 4D graph has loops.
 let used=new Set(links.map(l=>[l.a,l.b].sort((a,b)=>a-b).join(','))),extra=graph.cycles>0?Math.min(2,1+(hash%2)):0;
 const pairs=[];for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++)if(!used.has(i+','+j)){let d=bfs[i].d.get(nodes[j].id);if(d!==undefined)pairs.push({i,j,d,ratio:d/Math.max(.1,dist(nodes[i].p,nodes[j].p))})}
 pairs.sort((a,b)=>a.ratio-b.ratio);for(let {i,j,d} of pairs.slice(0,extra)){let path=[],p=nodes[j].id;while(p!==null){path.push(pts.get(p));p=bfs[i].p.get(p)}path.reverse();links.push({a:i,b:j,path,length:d,alternate:true})}
 return {seed,hash,projection,nodes,links,entry:0,exit:nodes.length>1?1:0,componentVertices:big.length,componentKeys:big,sourceComponents:comps.length,sourceEdges:graph.edges.length,wSpan:wmax-wmin,scale,color:palettes[hash%palettes.length]};
}
function place(local,previous=[]){
 let nodes=local.nodes,origin=nodes[local.entry].p,anchor=[0,0,0],angle=0,verticalShift=0,offset4=[0,0,0,0],score=0;
 if(previous.length){
  const prev=previous.at(-1),port=prev.nodes[prev.exit],other=prev.nodes[prev.entry];
  anchor=port.p.slice();verticalShift=anchor[1]-origin[1];offset4=sub(port.global4,nodes[local.entry].source);
  let old=previous.flatMap(s=>s.nodes.map(n=>n.p)),v=flat(sub(port.p,other.p)),dir=Math.atan2(v[2],v[0]),localOut=flat(sub(nodes[local.exit].p,origin)),base=dir-Math.atan2(localOut[2],localOut[0]);
  let best=-Infinity;for(let turn of [0,.35,-.35,.7,-.7,1.05,-1.05,1.57,-1.57]){let a=base+turn,c=Math.cos(a),s=Math.sin(a),rank=0;
   for(let n of nodes.slice(1)){let p=sub(n.p,origin),q=[anchor[0]+p[0]*c-p[2]*s,0,anchor[2]+p[0]*s+p[2]*c],dd=Math.min(...old.map(o=>dist(flat(o),q)));rank+=Math.min(dd,2.6)}
   rank-=Math.abs(turn)*.5;if(rank>best){best=rank;angle=a}}score=best;
 }
 const rot=p=>{let c=Math.cos(angle),s=Math.sin(angle);return [p[0]*c-p[2]*s,p[1],p[0]*s+p[2]*c]};
 function display(p){if(!previous.length)return p.slice();let q=rot(sub(p,origin));return [anchor[0]+q[0],clamp(p[1]+verticalShift,.29,2.3),anchor[2]+q[2]]}
 const out={...local,index:previous.length,offset4,angle,placementScore:score,nodes:nodes.map(n=>({...n,p:display(n.p),global4:add(n.source,offset4)})),links:local.links.map(l=>({...l,globalPath:l.path.map(q=>add(q,offset4))}))};
 if(previous.length){out.nodes[local.entry].p=anchor;out.seam={fromSegment:previous.length-1,fromSource:previous.at(-1).nodes[previous.at(-1).exit].source,toSource:nodes[local.entry].source,shared4:out.nodes[local.entry].global4.slice(),kind:'authored integer translation and vertex identification'}}
 return out
}
function assemble(sections){
 const faces=[],lines=[],mesh={faces,lines},rod=(a,b,r,c,tag='body')=>{if(dist(a,b)>1e-7)lines.push({a,b,r,c,tag})},poly=(p,c,tag='body')=>faces.push({p,c,tag}),quad=(a,b,c,d,col,tag)=>poly([a,b,c,d],col,tag);
 const ring=(p,r,N=20,phase=0)=>Array.from({length:N},(_,i)=>{let a=phase+i*2*Math.PI/N;return [p[0]+r*Math.cos(a),p[1],p[2]+r*Math.sin(a)]});
 const sibling=(s,l,t)=>{let a=s.nodes[l.a].p,b=s.nodes[l.b].p,dir=unit(flat(sub(b,a))),side=[-dir[2],0,dir[0]],d=dist(flat(a),flat(b)),mid=l.path[Math.floor(l.path.length/2)],p0=l.path[0],p1=l.path.at(-1),w=mid[3]-(p0[3]+p1[3])/2;
  let u=M.project(p0,s.projection),v0=M.project(p1,s.projection),m=M.project(mid,s.projection),direction=unit([v0[0]-u[0],0,v0[2]-u[2]]),off=(m[0]-(u[0]+v0[0])/2)*(-direction[2])+(m[2]-(u[2]+v0[2])/2)*direction[0],wave=Math.sin(t*Math.PI),drift=clamp(w/Math.max(4,s.wSpan)+off*s.scale*.35,-1,1)*Math.min(.92,d*.50),v=mix(a,b,t);v=add(v,mul(side,drift*wave));v[1]+=wave*clamp((l.length/Math.max(4,s.componentVertices)-.04)*.9+(s.hash%4===2?.3:0),-.09,.46);return v};
 function ribbon(points,width,col,sideCol,kind='walk',rails=true){
  let N=points.length-1,edges=[],color=col;
  for(let j=0;j<=N;j++){let t=j/N,prev=points[Math.max(0,j-1)],next=points[Math.min(N,j+1)],d=unit(flat(sub(next,prev))),side=[-d[2],0,d[0]],w=typeof width==='function'?width(t):width;let a=add(points[j],mul(side,-w)),b=add(points[j],mul(side,w));edges.push([a,b])}
  for(let i=0;i<N;i++){let [a,b]=edges[i],[c,d]=edges[i+1];quad(a,b,d,c,color,kind);for(let k of [0,1]){let u=edges[i][k],v=edges[i+1][k],U=add(u,[0,-.07,0]),V=add(v,[0,-.07,0]);quad(u,v,V,U,sideCol,kind);rod(u,v,.018,sideCol,kind);if(rails){let up=add(u,[0,.18,0]),vp=add(v,[0,.18,0]);rod(up,vp,.012,sideCol,kind);if(i%3===0)rod(u,up,.011,sideCol,kind)}}}
  return edges
 }
 for(let s of sections){
  const [steel,wood,deck,accent,teal,cream,ground]=s.color,cent=mul(s.nodes.reduce((a,n)=>add(a,n.p),[0,0,0]),1/s.nodes.length),radii=[];
  for(let n of s.nodes){let nearest=Math.min(...s.nodes.filter(q=>q!==n).map(q=>dist(flat(q.p),flat(n.p))));radii.push(clamp(.19+(n.sig%100)/550,.21,Number.isFinite(nearest)?Math.max(.21,Math.min(.46,nearest*.43)):.4))}
  // Low, irregular ground trace records the footprint of each branch.
  for(let l of s.links){let pts=Array.from({length:15},(_,i)=>sibling(s,l,i/14));for(let i=0;i+1<pts.length;i++){let a=pts[i].slice(),b=pts[i+1].slice();a[1]=b[1]=.009;let dir=unit(flat(sub(b,a))),v=mul([-dir[2],0,dir[0]],.23);quad(sub(a,v),add(a,v),add(b,v),sub(b,v),ground,'ground')}}
  for(let n of s.nodes){let p=n.p,r=radii[n.i];poly(ring([p[0],.008,p[2]],r+.31,24,n.sig%12),ground,'ground')}
  // Every branch is a continuous curved play ribbon, not a kit of separate towers.
  for(let l of s.links){
   let a=s.nodes[l.a],b=s.nodes[l.b],d=dist(a.p,b.p),N=clamp(Math.ceil(d*14),9,42),points=Array.from({length:N+1},(_,i)=>sibling(s,l,i/N));
   let broad=.095+(H(l.path[0].join(',')+'|'+l.path.at(-1).join(','))%70)/600;
   let borders=ribbon(points,t=>broad*(1+.38*Math.sin(Math.PI*t)),deck,steel,'walk',true);
   for(let t of (d>1.65?[.28,.72]:[.5])){let p=sibling(s,l,t),v=unit(flat(sub(b.p,a.p))),side=mul([-v[2],0,v[0]],broad*.87),foot=p.slice();foot[1]=.018;let fork=add(p,[0,-Math.min(.33,p[1]*.42),0]);rod(foot,fork,.043,steel,'support');for(let sign of [-1,1]){let q=add(p,mul(side,sign));rod(fork,add(q,[0,-.06,0]),.025,steel,'support')}}
   // A long woven play arch grows directly from selected continuous ribbons.
   if((a.sig^b.sig)%3===0||l.alternate){let prev=null;for(let j=0;j<=12;j++){let t=.12+.76*j/12,p=sibling(s,l,t),next=sibling(s,l,Math.min(1,t+.015)),side=unit([-next[2]+p[2],0,next[0]-p[0]]),r=broad*1.12,h=.21+(.27+.12*Math.sin(t*Math.PI))*Math.sin(Math.PI*j/12),arch=[];for(let k=0;k<=10;k++){let ang=k*Math.PI/10;arch.push(add(add(p,mul(side,r*Math.cos(ang))),[0,h*Math.sin(ang),0]))}for(let k=1;k<arch.length;k++)rod(arch[k-1],arch[k],.013,teal,'weave');if(prev)for(let k=0;k<arch.length;k++){rod(prev[k],arch[k],.006,cream,'weave');if(k>1&&j%3===0)rod(prev[k-1],arch[k],.005,cream,'weave')}prev=arch}}
  }
  for(let n of s.nodes){
   let p=n.p,r=radii[n.i],h=p[1],radial=unit(flat(sub(p,cent)));if(len(radial)<.01)radial=[Math.cos(n.sig),0,Math.sin(n.sig)];let side=[-radial[2],0,radial[0]];
   const seam=s.index>0&&n.i===s.entry;
   if(!seam){
    // Smooth petals meet the paths, rather than repeating towers and roof kits.
    let shape=Array.from({length:24},(_,j)=>{let a=j*2*Math.PI/24,rr=r*(1+.13*Math.sin(3*a+n.sig%7));return add(p,[rr*Math.cos(a),0,rr*Math.sin(a)])});poly(shape,deck,'deck');for(let j=0;j<shape.length;j++){let a=shape[j],b=shape[(j+1)%shape.length];quad(a,b,add(b,[0,-.10,0]),add(a,[0,-.10,0]),wood,'deck')}
    for(let k=0;k<3;k++){let a=k*Math.PI*2/3+(n.sig%30)/10,base=add(p,[Math.cos(a)*r*.73,-h+.018,Math.sin(a)*r*.73]),top=add(p,[Math.cos(a)*r*.42,-.06,Math.sin(a)*r*.42]);rod(base,top,.039,steel,'support')}
    // Asymmetric sculptural shade sail: only at selected nodes, lifted by flowing arches.
    if(n.sig%4===0&&n.i!==s.exit){let top=add(p,[0,.48+r*.65,0]),A=add(top,mul(side,r*1.15)),B=add(top,mul(side,-r*1.05)),C=add(top,mul(radial,r*.95));A[1]-=.13;B[1]-=.27;C[1]+=.16;let D=add(top,mul(radial,-r));D[1]-=.05;for(let q of [A,B,C]){let foot=q.slice();foot[1]=.02;rod(foot,q,.024,steel,'support')}poly([A,C,B],teal,'sail');poly([A,B,D],accent,'sail');rod(A,C,.012,steel,'sail');rod(C,B,.012,steel,'sail')}
   }
   if(seam||n.i===s.exit)continue;
   let kind=(n.sig+s.hash)%4,accessible=s.nodes.filter(q=>q.i!==s.exit&&q.i!==s.entry),higher=accessible.length?accessible.reduce((a,b)=>a.p[1]>=b.p[1]?a:b):n;if(n===higher)kind=0;if(n.i===s.entry)kind=1;
   
   if(n===higher&&s.hash%4===3){
    let center=add(p,mul(side,r+.25)),radius=.40+(n.sig%15)/100,N=32,prev=null;
    for(let k=0;k<=5;k++){let rr=radius*k/5,yy=h+.22*(k/5)**2,layer=ring([center[0],yy,center[2]],rr,N,n.sig%12);
     for(let j=0;j<N;j++){if(k>0){rod(layer[j],layer[(j+1)%N],.009,k===5?steel:cream,'nest');rod(prev[j],layer[j],.008,teal,'nest');if(j%2===0)rod(prev[j],layer[(j+1)%N],.006,cream,'nest')}}prev=layer}
    let q=mix(p,center,.62);ribbon([p,q,center],.12,deck,steel,'walk',true);for(let j=0;j<4;j++){let a=j*Math.PI/2,base=[center[0]+radius*.6*Math.cos(a),.02,center[2]+radius*.6*Math.sin(a)],up=[center[0]+radius*Math.cos(a),h+.22,center[2]+radius*Math.sin(a)];rod(base,up,.029,steel,'support')}
   }
   let start=add(p,mul(radial,r*.72)),L=.62+h*.52,end=add(p,mul(radial,L+r));end[1]=.04;
   let bend=(n.sig&1?1:-1)*(.16+(n.sig%30)/100),P=[];
   for(let j=0;j<=24;j++){let t=j/24,q=mix(start,end,t);q=add(q,mul(side,bend*Math.sin(t*Math.PI)));if(kind===0&&n===higher&&s.hash%4===1){let a=t*Math.PI*1.25*(n.sig&1?1:-1),rr=.18+.64*t;let delta=add(mul(radial,Math.cos(a)*rr-.18),mul(side,Math.sin(a)*rr));q=add(start,delta)}q[1]=kind===0?.04+(h-.04)*(1-t*t*(3-2*t)):h*(1-t)+.04*t;P.push(q)}
   if(kind===0){let E=ribbon(P,t=>.105+.025*Math.sin(t*Math.PI),accent,steel,'slide',false);for(let j=0;j<E.length-1;j++)for(let k of [0,1]){let a=E[j][k],b=E[j+1][k],u=add(a,[0,.055,0]),v=add(b,[0,.055,0]);quad(a,b,v,u,cream,'slide');rod(u,v,.012,steel,'slide')}let q=P[12];rod([q[0],.02,q[2]],q,.028,steel,'support')}
   else if(kind===1){let w=.16;for(let j=0;j<=12;j++){let a=P[j*2],b=add(a,mul(side,-w)),c=add(a,mul(side,w));rod(b,c,.012,cream,'net');if(j>0)for(let k=0;k<=7;k++){let v=mul(side,-w+2*w*k/7);rod(add(P[(j-1)*2],v),add(a,v),.008,teal,'net')}}rod(add(start,mul(side,-w)),add(end,mul(side,-w)),.021,steel,'net');rod(add(start,mul(side,w)),add(end,mul(side,w)),.021,steel,'net')}
   else if(kind===2){for(let j=0;j<12;j++){let a=P[j*2],b=P[j*2+2],d=unit(flat(sub(b,a))),w=mul([-d[2],0,d[0]],.13),c=b.slice();c[1]=a[1];quad(sub(a,w),add(a,w),add(c,w),sub(c,w),deck,'stairs');rod(add(a,w),add(b,w),.022,steel,'stairs');rod(sub(a,w),sub(b,w),.022,steel,'stairs')}}
   else {ribbon(P,.145,deck,steel,'ramp',true)}
  }
  // Distinct open frontier: this is an explicitly retained potential attachment point.
  let port=s.nodes[s.exit].p;for(let j=0;j<24;j++){let a=j*Math.PI/12,b=(j+1)*Math.PI/12;rod(add(port,[.12*Math.cos(a),.023,.12*Math.sin(a)]),add(port,[.12*Math.cos(b),.023,.12*Math.sin(b)]),.013,accent,'port')}
 }
 return mesh
}
function build(graph,projection,seed,prior=[]){let s=source(graph,projection,seed);if(!s)return null;return place(s,prior)}
G.ShadowLandscape={source,place,build,assemble,H};
})(globalThis);
