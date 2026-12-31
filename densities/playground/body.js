/** FOURTH PLAYGROUND: source graph -> play architecture concept.
 *  The graph remains exact; the authored play vocabulary is a separate design layer.
 *  All display coordinates are dimensionless. No engineering or safety claims.
 */
(function(G){
'use strict';
const M=G.PlayModel, K=M.key, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), lerp=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>a.map((x,i)=>x-b[i]), add=(a,b)=>a.map((x,i)=>x+b[i]), mul=(a,r)=>a.map(x=>x*r), mix=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t));
const len=a=>Math.hypot(...a),norm=a=>mul(a,1/(len(a)||1)),dist=(a,b)=>len(sub(a,b)),xy=(x,y,z)=>[x,y,z];
const C={steel:'#354f4a',dark:'#263c39',wood:'#bb9369',woodlight:'#deb98a',net:'#d7b06d',green:'#6f9b83',teal:'#5e9e9b',yellow:'#e6b15c',orange:'#cc7650',cream:'#e8e3cf',ground:'#d8e0d1',blue:'#7999a1'};
function signature(s){let h=2166136261;for(let c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
function topology(g,projection,seed){
 const adj=new Map(),points=new Map(),owners=new Map();
 for(const e of g.edges){let a=K(e.a),b=K(e.b);points.set(a,e.a);points.set(b,e.b);for(let [p,q] of [[a,b],[b,a]]){if(!adj.has(p))adj.set(p,[]);adj.get(p).push(q);if(!owners.has(p))owners.set(p,new Set());for(let i of e.owners)owners.get(p).add(i)}}
 if(!adj.size)return {stations:[],links:[],componentSize:0,sourceEdges:g.edges.length};
 const seen=new Set(),components=[];
 for(let start of adj.keys()){if(seen.has(start))continue;let q=[start];seen.add(start);for(let i=0;i<q.length;i++)for(let p of adj.get(q[i]))if(!seen.has(p)){seen.add(p);q.push(p)}components.push(q)}
 const big=components.reduce((a,b)=>b.length>a.length?b:a),p3=new Map(big.map(k=>[k,M.project(points.get(k),projection)]));
 let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let p of p3.values())for(let i=0;i<3;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i])}
 // Horizontal coordinates preserve the selected projection's relative plan.
 // Display footprint is scaled to fill a coherent conceptual park.
 const horizontal=Math.max(1,max[0]-min[0],max[2]-min[2]),sc=4.0/horizontal,cx=(min[0]+max[0])/2,cz=(min[2]+max[2])/2;
 const plan=k=>[(p3.get(k)[0]-cx)*sc,0,(p3.get(k)[2]-cz)*sc];
 const xyDist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
 let target=clamp(3+Math.floor(Math.log2(1+big.length)/3),3,6);
 if(big.length<8)target=Math.min(big.length,Math.max(1,Math.floor(big.length/2)));
 // Farthest projected separation, with actual source vertex degree as tie-breaker.
 let chosen=[big.reduce((a,b)=>p3.get(b)[0]<p3.get(a)[0]?b:a)];
 while(chosen.length<target){let best=null,score=-1;for(let k of big){if(chosen.includes(k))continue;let p=plan(k),d=Math.min(...chosen.map(j=>xyDist(p,plan(j))));let rank=d+Math.min(4,adj.get(k).length)*.012;if(rank>score){score=rank;best=k}}
  if(!best||Math.min(...chosen.map(j=>xyDist(plan(best),plan(j))))<.62)break;chosen.push(best)
 }
 // A limited overlap-relaxation is an authored display step, not a graph edit.
 let positions=chosen.map(plan);
 const stations=chosen.map((id,i)=>{
 let p=positions[i],y=p3.get(id)[1],t=(y-min[1])/Math.max(1,max[1]-min[1]);let s=signature(seed+'|'+id),owner=[...owners.get(id)].sort((a,b)=>a-b)[0]??0;
 return {id,source:points.get(id),projected:p3.get(id),position:p,height:.42+.65*t+.09*((s%5)/4),size:.24+.045*(s%4),owner,feature:['slide','net','steps','tunnel','ramp','slide'][(s+owner+i)%6],canopy:(s>>>5)%3,signature:s};
 });
 // A source-graph shortest path supports every body bridge.
 for(let i=0;i<stations.length;i++){let near=Math.min(...stations.filter((_,j)=>j!==i).map(s=>dist(s.position,stations[i].position)));if(Number.isFinite(near))stations[i].size=Math.min(stations[i].size,near*.34)}
 const searches=stations.map(s=>{let queue=[s.id],parent=new Map([[s.id,null]]),distance=new Map([[s.id,0]]);
 for(let i=0;i<queue.length;i++){let a=queue[i];for(let b of adj.get(a))if(!parent.has(b)){parent.set(b,a);distance.set(b,distance.get(a)+1);queue.push(b)}}
 return {parent,distance}});
 const links=[],done=new Set([0]);while(done.size<stations.length){
  let best=null;for(let i of done)for(let j=0;j<stations.length;j++)if(!done.has(j)){
   let d=searches[i].distance.get(stations[j].id);if(d!==undefined&&(!best||d<best.d))best={i,j,d}
  }
  if(!best)break;let {i,j,d}=best,path=[],p=stations[j].id;while(p!==null){path.push(points.get(p));p=searches[i].parent.get(p)}path.reverse();
  links.push({a:i,b:j,sourceLength:d,sourcePath:path});done.add(j)
 }
 // Make the programme legible. Two essential challenge types are selected from the
 // existing stations (never inventing a source vertex); further types derive from K/seed.
 if(stations.length>=2){let hi=stations.reduce((a,b)=>b.height>a.height?b:a);hi.feature='slide';let next=stations.filter(s=>s!==hi).reduce((a,b)=>!a||b.height<a.height?b:a,null);next.feature='net'}
 if(stations.length>=3&&!stations.some(s=>s.feature==='steps'||s.feature==='ramp')){let high=stations.reduce((a,b)=>b.height>a.height?b:a),low=stations.filter(s=>s!==high).reduce((a,b)=>b.height<a.height?b:a);stations.find(s=>s!==high&&s!==low).feature='steps';}
 return {stations,links,sourceEdges:g.edges.length,componentSize:big.length,sourceComponents:components.length,projection,sourceVertices:points.size};
}
function bodyMesh(layout){
 const faces=[],lines=[],colors=C,poly=(p,c,tag='body')=>faces.push({p,c,tag}),rod=(a,b,r,c,tag='body')=>{if(dist(a,b)>1e-8)lines.push({a,b,r,c,tag})};
 const beam=(a,b,side=.035,c=C.steel)=>rod(a,b,side,c);
 const groundY=.012,ring=(x,z,r,h,N=12,phase=0)=>Array.from({length:N},(_,i)=>{let a=phase+i*2*Math.PI/N;return[x+r*Math.cos(a),h,z+r*Math.sin(a)]});
 function plate(x,z,r,y,depth,c,N=12){let top=ring(x,z,r,y,N,Math.PI/12),bottom=ring(x,z,r,y-depth,N,Math.PI/12);
  poly(top,c);for(let j=0;j<N;j++)poly([top[j],top[(j+1)%N],bottom[(j+1)%N],bottom[j]],C.wood);return top}
 function quad(a,b,c,d,color,tag){poly([a,b,c,d],color,tag)}
 function board(center,side,half,forward,deep,h,color){let a=add(add(center,mul(side,-half)),mul(forward,-deep)),b=add(add(center,mul(side,half)),mul(forward,-deep)),c=add(add(center,mul(side,half)),mul(forward,deep)),d=add(add(center,mul(side,-half)),mul(forward,deep));for(let p of [a,b,c,d])p[1]=h;quad(a,b,c,d,color);return[a,b,c,d]}
 const stations=layout.stations,centroid=stations.length?mul(stations.reduce((a,b)=>add(a,b.position),[0,0,0]),1/stations.length):[0,0,0];
 const outward=(s,i)=>{let dir=sub(s.position,centroid);dir[1]=0;if(len(dir)<.12)dir=[Math.cos(i*2.4),0,Math.sin(i*2.4)];return norm(dir)};
 // Footprint is signalled by abstract organic rubber-like islands.
 for(let s of stations){let [x,,z]=s.position;poly(ring(x,z,s.size+.27,.005,18),C.ground,'ground')}
 for(let l of layout.links){
  const A=stations[l.a],B=stations[l.b],d=norm(sub(B.position,A.position)),side=[-d[2],0,d[0]],a=add(A.position,mul(d,A.size*.83)),b=add(B.position,mul(d,-B.size*.83));a[1]=A.height;b[1]=B.height;
  // Bend is derived from the midpoint of the source route relative to its ends;
  // bounded display embellishment, not a structural calculation.
  let route=l.sourcePath,mid=M.project(route[Math.floor(route.length/2)],layout.projection),p0=M.project(route[0],layout.projection),p1=M.project(route.at(-1),layout.projection);
  let bend=clamp((mid[0]-(p0[0]+p1[0])/2)*side[0]+(mid[2]-(p0[2]+p1[2])/2)*side[2],-24,24)/24*.12;
  let width=.17,N=clamp(Math.ceil(dist(a,b)*15),5,32),pts=[];
  const pt=t=>{let p=mix(a,b,t);p=add(p,mul(side,bend*Math.sin(t*Math.PI)));p[1]-=.035*Math.sin(t*Math.PI);return p};
  for(let i=0;i<=N;i++)pts.push(pt(i/N));
  for(let i=0;i<N;i++){let a=pts[i],b=pts[i+1];let ta=add(a,mul(side,-width/2)),ua=add(a,mul(side,width/2)),tb=add(b,mul(side,-width/2)),ub=add(b,mul(side,width/2));quad(ta,ua,ub,tb,i%2?C.wood:C.woodlight);rod(ta,tb,.022,C.dark);rod(ua,ub,.022,C.dark);
   for(let sign of [-1,1]){let p=add(a,mul(side,sign*width/2)),q=add(b,mul(side,sign*width/2)),u=add(p,[0,.18,0]),v=add(q,[0,.18,0]);rod(u,v,.012,C.net);rod(add(p,[0,.09,0]),add(q,[0,.09,0]),.009,C.net);if(i%3===0)rod(p,u,.012,C.steel)}}
  // Conceptual support legs and visual ground path; no structural capacity implied.
  for(let t of [.35,.7]){let p=pt(t);rod([p[0],.02,p[2]],p,.025,C.steel)}
  let ga=[a[0],.008,a[2]],gb=[b[0],.008,b[2]],w=.19;quad(add(ga,mul(side,-w)),add(ga,mul(side,w)),add(gb,mul(side,w)),add(gb,mul(side,-w)),C.ground,'ground')
 }
 for(let i=0;i<stations.length;i++){
  let s=stations[i],p=s.position,[x,,z]=p,h=s.height,r=s.size,dir=outward(s,i),side=[-dir[2],0,dir[0]],center=[x,h,z],accent=[C.teal,C.yellow,C.orange,C.green,C.blue][s.signature%5];
  let deck=plate(x,z,r,h,.045,C.woodlight);
  // Three stout, visually readable support legs with splayed bases.
  for(let j=0;j<4;j++){let t=(j+.5)*Math.PI/2;let top=[x+r*.70*Math.cos(t),h-.035,z+r*.70*Math.sin(t)],foot=[x+r*.98*Math.cos(t),.015,z+r*.98*Math.sin(t)];beam(foot,top,.037,C.steel);poly(ring(foot[0],foot[2],.055,.018,8),C.dark)}
  // Rail openings face attached bridge/access directions.
  let openings=[dir];for(let l of layout.links){if(l.a===i)openings.push(norm(sub(stations[l.b].position,p)));if(l.b===i)openings.push(norm(sub(stations[l.a].position,p)))}
  for(let j=0;j<deck.length;j++){let a=deck[j],b=deck[(j+1)%deck.length],m=norm(sub(mix(a,b,.5),center));if(openings.some(d=>m[0]*d[0]+m[2]*d[2]>.86))continue;
   let u=add(a,[0,.20,0]),v=add(b,[0,.20,0]);rod(a,u,.015,C.steel);rod(u,v,.014,C.steel);rod(add(a,[0,.09,0]),add(b,[0,.09,0]),.008,C.net)}
  // Petal/tensile roof above selected stations. Twist and colour from source signature.
  if(s.canopy!==2||stations.length<3){
   let poleTop=h+.51,top=[x+dir[0]*.04,poleTop+.12,z+dir[2]*.04];
   for(let sign of [-1,1]){let a=add(center,mul(side,sign*r*.7));rod(a,add(a,[0,.49,0]),.023,C.dark)}
   let roof=ring(x,z,r+.085,poleTop,12,(s.signature%12)*Math.PI/12);
   for(let j=0;j<roof.length;j++){let a=roof[j].slice(),b=roof[(j+1)%roof.length].slice();a[1]+=.05*Math.sin(j*Math.PI/3);b[1]+=.05*Math.sin((j+1)*Math.PI/3);poly([top,a,b],j%2?accent:C.green);rod(a,b,.009,C.dark)}
  }
  const start=add(center,mul(dir,r*.88)),L=.53+h*.45,end=add(p,mul(dir,r+L));end[1]=.06;
  if(s.feature==='slide'){
   const width=.23,N=18,slideColor=['#db8c48','#d4ad39','#529d9b'][s.signature%3];function slide(t){let q=mix(start,end,t);q[1]=.06+(h-.06)*(1-t*t*(3-2*t));q=add(q,mul(side,Math.sin(t*Math.PI)*.12*((s.signature&1)?1:-1)));return q}
   for(let j=0;j<N;j++){let a=slide(j/N),b=slide((j+1)/N),la=add(a,mul(side,-width/2)),ra=add(a,mul(side,width/2)),lb=add(b,mul(side,-width/2)),rb=add(b,mul(side,width/2));quad(la,ra,rb,lb,slideColor);for(let sign of [-1,1]){let u=add(a,mul(side,sign*width/2)),v=add(b,mul(side,sign*width/2)),U=add(u,[0,.045,0]),V=add(v,[0,.045,0]);quad(u,v,V,U,C.cream);rod(U,V,.012,C.dark)}}
   rod(slide(.48),[slide(.48)[0],.015,slide(.48)[2]],.025,C.steel)
  }else if(s.feature==='net'){
   let half=.17;for(let j=0;j<=10;j++){let t=j/10,a=mix(start,end,t);a[1]-=.04*Math.sin(Math.PI*t);rod(add(a,mul(side,-half)),add(a,mul(side,half)),.009,C.net)}
   for(let j=0;j<=7;j++){let q=lerp(-half,half,j/7);for(let k=0;k<10;k++){let a=mix(start,end,k/10),b=mix(start,end,(k+1)/10);a[1]-=.04*Math.sin(Math.PI*k/10);b[1]-=.04*Math.sin(Math.PI*(k+1)/10);rod(add(a,mul(side,q)),add(b,mul(side,q)),.009,C.net)}}
   for(let sign of [-1,1])rod(add(start,mul(side,sign*half)),add(end,mul(side,sign*half)),.021,C.steel)
  }else if(s.feature==='tunnel'){
   // A low crawling tunnel, an illustrative path of arch ribs.
   let b=add(p,mul(dir,r+.14)),e=add(p,mul(dir,r+.74));b[1]=e[1]=.02;let prev;
   for(let j=0;j<=8;j++){let c=mix(b,e,j/8),arc=Array.from({length:13},(_,i)=>{let a=i*Math.PI/12;return add(add(c,mul(side,.17*Math.cos(a))),[0,.25*Math.sin(a),0])});for(let k=1;k<arc.length;k++)rod(arc[k-1],arc[k],.013,C.steel);if(prev)for(let k=0;k<arc.length;k++){rod(prev[k],arc[k],.006,C.net);if(k>0&&j%2===0)quad(prev[k-1],prev[k],arc[k],arc[k-1],C.green)}prev=arc}
   // Tunnel is ground-level, a separate visual challenge; the tower gets steps on opposite side.
   let v=mul(dir,-1),a=add(center,mul(v,r*.85)),b2=add(p,mul(v,r+.48));b2[1]=.03;steps(a,b2,side,.11,h)
  }else if(s.feature==='ramp'){
   let w=.15,N=12;for(let j=0;j<N;j++){let a=mix(start,end,j/N),b=mix(start,end,(j+1)/N),l=add(a,mul(side,-w)),r=add(a,mul(side,w)),L=add(b,mul(side,-w)),R=add(b,mul(side,w));quad(l,r,R,L,C.woodlight);rod(l,L,.022,C.steel);rod(r,R,.022,C.steel)}
  }else steps(start,end,side,.11,h);
 }
 function steps(a,b,side,half,h){let n=clamp(Math.ceil(h*12),4,15),forward=norm([b[0]-a[0],0,b[2]-a[2]]),step=dist([a[0],0,a[2]],[b[0],0,b[2]])/n;
  for(let j=0;j<n;j++){let p=mix(a,b,(j+.5)/n),y=mix(a,b,j/n)[1];board(p,side,half,forward,step*.47,y,C.woodlight);if(j>0){let q=mix(a,b,j/n);rod(add([q[0],y,q[2]],mul(side,-half)),add([q[0],y,q[2]],mul(side,half)),.014,C.wood)}}
  for(let sign of [-1,1]){rod(add(a,mul(side,half*sign)),add(b,mul(side,half*sign)),.018,C.steel);rod(add(add(a,mul(side,half*sign)),[0,.17,0]),add(add(b,mul(side,half*sign)),[0,.17,0]),.013,C.dark)}
 }
 return {faces,lines};
}
function build(graph,projection,seed){let layout=topology(graph,projection,seed);return {...layout,mesh:bodyMesh(layout)}}
G.PlayBody={build,topology,bodyMesh,C};
})(globalThis);
