const Territory=(()=>{
'use strict';
const TAU=2*Math.PI,EPS=1e-8,
 add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),
 dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),norm=a=>Math.hypot(...a),unit=a=>mul(a,1/(norm(a)||1)),
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function basis(d){let u=unit(d),s=unit(cross(u,Math.abs(u[2])>.91?[1,0,0]:[0,0,1]));return {u,s,n:unit(cross(u,s))}}

const labels={hand:'Hand',arm:'Arm',neck:'Neck',ear:'Ear',head:'Head'};
const views={
hand:{yaw:.30,pitch:.07,span:7.2,center:[-.18,-.1,.3]},
arm:{yaw:.44,pitch:.05,span:8.8,center:[0,-.85,0]},
neck:{yaw:.18,pitch:.04,span:7.65,center:[0,-.02,.11]},
ear:{yaw:1.10,pitch:.045,span:4.25,center:[.42,.70,.10]},
head:{yaw:.25,pitch:.025,span:4.45,center:[0,.72,.05]}
};
const data={},loaders={};
function bytes(s){const b=atob(s),v=new Uint8Array(b.length);for(let i=0;i<b.length;i++)v[i]=b.charCodeAt(i);return v;}
function array(s,Type){const b=bytes(s);return new Type(b.buffer);}
function scaled(s,Type,factor){return Float32Array.from(array(s,Type),x=>x/factor);}
function setData(d){
 if(data[d.zone])return data[d.zone];
 const mesh=d.mesh;mesh.positions=scaled(mesh.p,Int16Array,5000);mesh.normals=scaled(mesh.n,Int8Array,127);mesh.texcoords=scaled(mesh.uv,Uint16Array,65535);mesh.indices=array(mesh.i,mesh.index32?Uint32Array:Uint16Array);mesh.caps=array(mesh.cap,Uint8Array);delete mesh.p;delete mesh.n;delete mesh.uv;delete mesh.i;delete mesh.cap;
 d.grid.values=bytes(d.grid.values);
 for(let g of d.guides){g.points=scaled(g.p,Int16Array,5000);g.normals=scaled(g.n,Int8Array,127);delete g.p;delete g.n;}
 return data[d.zone]=d;
}
async function load(z){
 if(data[z])return data[z];if(loaders[z])return loaders[z];
 loaders[z]=(async()=>{let r=await fetch('human-'+z+'.json.gz');if(!r.ok)throw Error('Anatomy data unavailable: '+r.status);
 let buf=new Uint8Array(await r.arrayBuffer()),txt;
 if(buf[0]===31&&buf[1]===139){if(!globalThis.DecompressionStream)throw Error('This browser needs gzip streaming support. Please update Safari.');let stream=new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));txt=await new Response(stream).text();}
 else txt=new TextDecoder().decode(buf);
 return setData(JSON.parse(txt));})().catch(e=>{delete loaders[z];throw e});return loaders[z];
}
function territory(z){z=labels[z]?z:'hand';return {...views[z],label:labels[z],scale:data[z]?.scale??1};}
function body(k,r,z='hand'){let d=data[z];if(!d)throw Error('Body not loaded: '+z);let p=d.guides.slice();p.zone=z;p.data=d;return p;}
function working(p){return p.map((_,i)=>i)}
function range(parts,part){let p=parts[part],lo=p.minT??.08;return[parts.zone==='head'?Math.max(.65,lo):parts.zone==='neck'&&part===0?Math.max(.34,lo):lo,parts.zone==='neck'&&part>=1?Math.min(.83,p.maxT??.91):p.maxT??.91]}
function limitT(parts,part,t){let[a,b]=range(parts,part);return clamp(t,a,b);}
function rawDistance(p,parts){
 let g=parts.data.grid,lo=g.lo,s=g.step,[nx,ny,nz]=g.dims,[x,y,z]=p.map((v,i)=>(v-lo[i])/s);
 let ox=x<0?-x:x>nx-1?x-(nx-1):0,oy=y<0?-y:y>ny-1?y-(ny-1):0,oz=z<0?-z:z>nz-1?z-(nz-1):0;
 if(ox||oy||oz)return .61+Math.hypot(ox,oy,oz)*s;
 const ix=Math.min(nx-2,Math.floor(x)),iy=Math.min(ny-2,Math.floor(y)),iz=Math.min(nz-2,Math.floor(z)),a=x-ix,b=y-iy,c=z-iz,ix0=(iz*ny+iy)*nx+ix,v=g.values;
 let v0=(1-a)*v[ix0]+a*v[ix0+1],v1=(1-a)*v[ix0+nx]+a*v[ix0+nx+1],j=ix0+nx*ny,v2=(1-a)*v[j]+a*v[j+1],v3=(1-a)*v[j+nx]+a*v[j+nx+1];
 return (((1-c)*((1-b)*v0+b*v1)+c*((1-b)*v2+b*v3))-128)*g.unit;
}
// Conservative allowance for interpolation and quantization. Negative values are inside the exclusion surface.
function distance(p,parts){return rawDistance(p,parts)-.018;}
function gradient(p,parts){const e=.012,g=[0,1,2].map(i=>{let a=p.slice(),b=p.slice();a[i]+=e;b[i]-=e;return rawDistance(a,parts)-rawDistance(b,parts)});return norm(g)>EPS?unit(g):[0,0,1];}
function outside(p,parts,min=.035){
 p=p.slice();for(let i=0;i<32;i++){let d=distance(p,parts);if(d>=min-.00001)return p;let n=gradient(p,parts);p=add(p,mul(n,Math.max(.002,min-d)*1.04));}
 if(distance(p,parts)<min-.00001){let n=gradient(p,parts);for(let j=0;j<120&&distance(p,parts)<min-.00001;j++)p=add(p,mul(n,.035));}
 return p;
}
function interp(g,arr,t,angle){
 const y=clamp(t,0,1)*24,y0=Math.min(23,Math.floor(y)),fy=y-y0,x=((angle%TAU+TAU)%TAU)/TAU*48,x0=Math.floor(x)%48,x1=(x0+1)%48,fx=x-Math.floor(x),i=(y0*48+x0)*3,j=(y0*48+x1)*3,k=i+48*3,l=j+48*3;
 return [0,1,2].map(q=>(1-fy)*((1-fx)*arr[i+q]+fx*arr[j+q])+fy*((1-fx)*arr[k+q]+fx*arr[l+q]));
}

// Nearest-triangle exclusion. The decoded display mesh itself is the obstacle.
const CLEAR=.003,SEATING=.005,cache=new Map(),siteCache=new Map();
function triDistance2(p,a,b,c){
 let ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d1=dot(ab,ap),d2=dot(ac,ap);
 if(d1<=0&&d2<=0)return dot(ap,ap);
 let bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);
 if(d3>=0&&d4<=d3)return dot(bp,bp);
 let vc=d1*d4-d3*d2;
 if(vc<=0&&d1>=0&&d3<=0){let q=sub(p,add(a,mul(ab,d1/(d1-d3||1))));return dot(q,q)}
 let cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);
 if(d6>=0&&d5<=d6)return dot(cp,cp);
 let vb=d5*d2-d1*d6;
 if(vb<=0&&d2>=0&&d6<=0){let q=sub(p,add(a,mul(ac,d2/(d2-d6||1))));return dot(q,q)}
 let va=d3*d6-d5*d4;
 if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0){let q=sub(p,add(b,mul(sub(c,b),(d4-d3)/((d4-d3)+(d5-d6)||1))));return dot(q,q)}
 let den=va+vb+vc;if(Math.abs(den)<1e-20)return Math.min(dot(ap,ap),dot(bp,bp),dot(cp,cp));
 let q=sub(p,add(a,add(mul(ab,vb/den),mul(ac,vc/den))));return dot(q,q);
}
function closestTri(p,a,b,c){
 let ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d1=dot(ab,ap),d2=dot(ac,ap);
 if(d1<=0&&d2<=0)return a;
 let bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);
 if(d3>=0&&d4<=d3)return b;
 let vc=d1*d4-d3*d2;
 if(vc<=0&&d1>=0&&d3<=0){return add(a,mul(ab,d1/(d1-d3||1)))}
 let cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);
 if(d6>=0&&d5<=d6)return c;
 let vb=d5*d2-d1*d6;
 if(vb<=0&&d2>=0&&d6<=0){return add(a,mul(ac,d2/(d2-d6||1)))}
 let va=d3*d6-d5*d4;
 if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0){return add(b,mul(sub(c,b),(d4-d3)/((d4-d3)+(d5-d6)||1)))}
 let den=va+vb+vc;if(Math.abs(den)<1e-20)return [a,b,c].sort((u,v)=>dot(sub(p,u),sub(p,u))-dot(sub(p,v),sub(p,v)))[0];
 return add(a,add(mul(ab,vb/den),mul(ac,vc/den)));
}
function bvh(d){
 if(d.bvh)return d.bvh;let m=d.mesh,P=m.positions,I=m.indices,tri=[];
 for(let i=0;i<I.length;i+=3){let a=Array.from(P.subarray(I[i]*3,I[i]*3+3)),b=Array.from(P.subarray(I[i+1]*3,I[i+1]*3+3)),c=Array.from(P.subarray(I[i+2]*3,I[i+2]*3+3)),lo=a.map((v,k)=>Math.min(v,b[k],c[k])),hi=a.map((v,k)=>Math.max(v,b[k],c[k]));if(norm(cross(sub(b,a),sub(c,a)))>1e-10)tri.push({a,b,c,lo,hi,n:unit(cross(sub(b,a),sub(c,a))),mid:mul(add(lo,hi),.5)})}
 function build(t){let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let e of t)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],e.lo[k]);hi[k]=Math.max(hi[k],e.hi[k])}if(t.length<=10)return{lo,hi,t};let w=sub(hi,lo),k=w.indexOf(Math.max(...w));t.sort((a,b)=>a.mid[k]-b.mid[k]);let n=t.length>>1;return{lo,hi,l:build(t.slice(0,n)),r:build(t.slice(n))}}
 return d.bvh=build(tri);
}
function boxDistance2(p,n){let d=0;for(let k=0;k<3;k++){let x=p[k]<n.lo[k]?n.lo[k]-p[k]:p[k]>n.hi[k]?p[k]-n.hi[k]:0;d+=x*x}return d}
function clearPoint(p,r,parts){let r2=r*r;function visit(n){if(boxDistance2(p,n)>=r2)return true;if(n.t){for(let t of n.t)if(boxDistance2(p,t)<r2&&triDistance2(p,t.a,t.b,t.c)<r2)return false;return true}return visit(n.l)&&visit(n.r)}return visit(bvh(parts.data))}
// Exact distance and capsule-vs-triangle support. None of these routines changes the anatomy.
function nearest(p,parts){
 let best=Infinity,hit=null;
 function visit(n){if(boxDistance2(p,n)>=best)return;if(n.t){for(let t of n.t){if(boxDistance2(p,t)>=best)continue;let q=closestTri(p,t.a,t.b,t.c),v=sub(p,q),d=dot(v,v);if(d<best){best=d;hit={point:q,n:t.n}}}return}
 let l=boxDistance2(p,n.l),r=boxDistance2(p,n.r);if(l<r){visit(n.l);visit(n.r)}else{visit(n.r);visit(n.l)}}
 visit(bvh(parts.data));return {...hit,distance:Math.sqrt(best)};
}
function exactDistance(p,parts){return nearest(p,parts).distance}
function pointSeg2(p,a,b){let ab=sub(b,a),t=clamp(dot(sub(p,a),ab)/Math.max(1e-14,dot(ab,ab)),0,1),q=sub(p,add(a,mul(ab,t)));return dot(q,q)}
function segSeg2(a,b,c,d){let u=sub(b,a),v=sub(d,c),w=sub(a,c),A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,w),F=dot(v,w),det=A*C-B*B;let m=Math.min(pointSeg2(a,c,d),pointSeg2(b,c,d),pointSeg2(c,a,b),pointSeg2(d,a,b));if(det>1e-14){let s=(B*F-C*D)/det,t=(A*F-B*D)/det;if(s>=0&&s<=1&&t>=0&&t<=1){let q=sub(add(a,mul(u,s)),add(c,mul(v,t)));m=Math.min(m,dot(q,q))}}return m}
function segTri2(p,q,a,b,c){let d=sub(q,p),n=cross(sub(b,a),sub(c,a)),den=dot(n,d);if(Math.abs(den)>1e-12){let t=dot(n,sub(a,p))/den;if(t>=0&&t<=1&&triDistance2(add(p,mul(d,t)),a,b,c)<1e-14)return 0}
 return Math.min(triDistance2(p,a,b,c),triDistance2(q,a,b,c),segSeg2(p,q,a,b),segSeg2(p,q,b,c),segSeg2(p,q,c,a))}
function capsuleClear(a,b,r,parts){
 let r2=r*r,lo=a.map((v,i)=>Math.min(v,b[i])-r),hi=a.map((v,i)=>Math.max(v,b[i])+r);
 function box(n){for(let i=0;i<3;i++)if(lo[i]>n.hi[i]||hi[i]<n.lo[i])return false;return true}
 function visit(n){if(!box(n))return true;if(n.t){for(let t of n.t){if(box(t)&&segTri2(a,b,t.a,t.b,t.c)<r2)return false}return true}return visit(n.l)&&visit(n.r)}
 return visit(bvh(parts.data));
}
// All attachment nodes have one common seating radius per territory. This preserves joined strands.
function radius(edge,parts){return .063*territory(parts.zone).scale}
function safe(p,r,parts){return rawDistance(p,parts)>.007&&clearPoint(p,r+CLEAR,parts)}
function lift(p,r,parts){
 if(safe(p,r,parts))return p.slice();
 let q=p.slice();
 for(let i=0;i<20;i++){let h=nearest(q,parts),n=unit(sub(q,h.point));if(rawDistance(q,parts)<0||norm(n)<EPS)n=gradient(q,parts);if(norm(n)<EPS)n=h.n;
  if(dot(n,gradient(q,parts))<-.15)n=gradient(q,parts);
  q=add(q,mul(n,Math.max(.007,r+CLEAR+SEATING-h.distance)));if(safe(q,r,parts))return q;
 }
 let v=outside(q,parts,r+CLEAR+SEATING);return safe(v,r,parts)?v:null;
}
function sitePoint(s,parts){return seatedSite(s,parts,0)}
function seatedSite(s,parts,height=0,support=radius(null,parts)){
 let key=parts.zone+'|'+s.part+'|'+s.t.toFixed(7)+'|'+s.angle.toFixed(7)+'|'+height.toFixed(6)+'|'+support.toFixed(6),old=siteCache.get(key);if(old)return old;
 let g=parts[s.part],t=limitT(parts,s.part,s.t),a=interp(g,g.points,t,s.angle),n=unit(interp(g,g.normals,t,s.angle)),h=nearest(a,parts),r=support,target=r+CLEAR+SEATING+height;
 // Use the outward anatomical guide normal, blended with the local triangle.
 if(dot(h.n,n)<0)h.n=mul(h.n,-1);
 n=unit(add(mul(n,.65),mul(h.n,.35)));if(norm(n)<EPS)n=h.n;
 let q=add(h.point,mul(n,target));
 if(!safe(q,r,parts))q=lift(q,r,parts);
 if(!q){q=outside(add(h.point,mul(n,target+.045)),parts,target);q=lift(q,r,parts)||q;}
 // A bad guide can point into a fold; retain the nearest safe exterior seating point.
 if(safe(q,r,parts)&&height<.001){let lo=0,hi=1,delta=sub(q,h.point);for(let i=0;i<10;i++){let m=(lo+hi)*.5,c=add(h.point,mul(delta,m));if(rawDistance(c,parts)>.007&&clearPoint(c,r+CLEAR+SEATING*.65,parts))hi=m;else lo=m}q=add(h.point,mul(delta,hi));}
 if(siteCache.size>16000)siteCache.clear();siteCache.set(key,q);return q;
}
function certifiedChord(a,b,r,parts){
 if(!safe(a,r,parts)||!safe(b,r,parts))return false;
 // Exact swept capsule exclusion; unlike midpoint bounding spheres this remains tight near contact.
 return capsuleClear(a,b,r+CLEAR,parts);
}
function dimensions(edge,parts,t){
 let base=radius(null,parts),m=edge.morph||{own:0,peer:0,blend:.1,phase:0,gain:1,energy:1,lex:0},f=Alchemy.shape(m,t);
 // All families share the same attachment envelope at t=0 and t=1.
 let w=base*clamp(f.width,.68,3.25),h=base*clamp(f.depth,.26,2.55);
 return {...f,w,h,r:Math.max(w,h)};
}
function routeSegment(a,b,r,parts,depth=0){
 if(certifiedChord(a.p,b.p,r,parts))return [a,b];
 if(depth>=6)return null;
 let mid=lerp(a.p,b.p,.5),q=lift(mid,r,parts);
 if(!q||norm(sub(q,a.p))<.0001||norm(sub(q,b.p))<.0001)return null;
 if(norm(sub(q,mid))>1.3)return null;
 let m={p:q,t:(a.t+b.t)*.5,r:Math.max(a.r,b.r)};
 let left=routeSegment(a,m,r,parts,depth+1);if(!left)return null;
 let right=routeSegment(m,b,r,parts,depth+1);return right?left.concat(right.slice(1)):null;
}
function projectedSeat(p,r,height,parts){
 let h=nearest(p,parts),g=gradient(p,parts),n=h.n;if(dot(n,g)<0)n=mul(n,-1);n=unit(add(mul(n,.60),mul(g,.40)));
 let q=add(h.point,mul(n,r+CLEAR+SEATING+height));return lift(q,r,parts)||q;
}
function roughCurve(edge,parts){
 let p=sitePoint(edge.a,parts),q=sitePoint(edge.b,parts),n=edge.wrap?84:48,points=[],base=radius(null,parts),scale=territory(parts.zone).scale,ds=Array.from({length:n+1},(_,i)=>dimensions(edge,parts,i/n));
 if(!safe(p,base,parts)||!safe(q,base,parts))return null;
 let strength=edge.shapeScale??1;
 if(strength<1)ds=ds.map((f,i)=>{let bell=Math.sin(Math.PI*i/n),w=base+(f.w-base)*strength,h=base*.98+(f.h-base*.98)*strength;return {...f,w,h,r:Math.max(w,h),lateral:f.lateral*strength,axial:f.axial*strength,relief:f.relief*strength,twist:f.twist*strength,facets:f.facets*strength}});
 function support(j){return Math.max(ds[Math.max(0,j-1)].r,ds[j].r,ds[Math.min(n,j+1)].r)}
 if(edge.a.part===edge.b.part){
  let d=((edge.b.angle-edge.a.angle+Math.PI)%TAU+TAU)%TAU-Math.PI;if(edge.wrap)d+=edge.wrap*TAU;
  for(let j=0;j<=n;j++){let t=j/n,f=ds[j],bell=Math.sin(Math.PI*t);
   let ang=edge.a.angle+t*d+edge.wave*Math.sin(TAU*t)*.12+f.lateral*.72,ax=edge.a.t+(edge.b.t-edge.a.t)*t+edge.wave*Math.sin(TAU*t)*.042+f.axial*.52;
   let height=Math.max(0,(edge.rise*.13+(edge.a.gap+edge.b.gap)*.010)*bell**2+f.relief*.09*scale+(edge.lattice||0)*.11*Math.sin(2*TAU*t)*bell);
   points.push({p:j===0?p:j===n?q:seatedSite({part:edge.a.part,t:limitT(parts,edge.a.part,ax),angle:ang},parts,height,support(j)),t,r:f.r});
  }
 }else{
  let normHint=unit(add(gradient(p,parts),gradient(q,parts)));if(norm(normHint)<EPS)normHint=gradient(p,parts);
  let tangent=unit(sub(q,p)),side=unit(cross(tangent,normHint));if(norm(side)<EPS)side=basis(tangent).s;
  for(let j=0;j<=n;j++){let t=j/n,f=ds[j],bell=Math.sin(Math.PI*t),height=Math.max(0,edge.rise*.10*bell+f.relief*.09*scale);
   let v=add(lerp(p,q,t),mul(side,f.lateral*.30*scale));points.push({p:j===0?p:j===n?q:projectedSeat(v,support(j),height,parts),t,r:f.r});
  }
 }
 // Moderate relaxation preserves the sculpture; exact capsule clearance is restored afterwards.
 for(let pass=0;pass<1;pass++){let src=points;points=src.map((v,i)=>i===0||i===src.length-1?v:{...v,p:add(mul(v.p,.66),mul(add(src[i-1].p,src[i+1].p),.17))})}
 for(let j=1;j<points.length-1;j++){let v=lift(points[j].p,support(j),parts);if(!v)return null;points[j].p=v}
 let path=[points[0]];
 for(let j=1;j<points.length;j++){let r=Math.max(path.at(-1).r,points[j].r),seg=routeSegment(path.at(-1),points[j],r,parts);if(!seg)return null;path.push(...seg.slice(1));if(path.length>600)return null}
 let length=0,max=0;for(let i=1;i<path.length;i++){let d=norm(sub(path[i].p,path[i-1].p));length+=d;max=Math.max(max,d)}
 if(length>(edge.wrap?17:11)*scale||max>1.0*scale)return null;return path;
}
function materialRings(edge,parts){
 let key=parts.zone+'|'+JSON.stringify(edge),old=cache.get(key);if(old)return old;
 let sampled=roughCurve(edge,parts),base=radius(null,parts),rings=[],sides=20;
 if(!sampled){let v={valid:false,rings:[],path:[],radii:[],radius:base};if(cache.size>450)cache.clear();cache.set(key,v);return v}
 let path=sampled.map(x=>x.p),radii=sampled.map(x=>x.r);
 for(let i=0;i<path.length;i++){
   let p=path[i],t=sampled[i].t,f=dimensions(edge,parts,t),strength=edge.shapeScale??1,d=unit(sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]));if(norm(d)<EPS)d=[0,1,0];
   let h0=nearest(p,parts),n=unit(sub(p,h0.point)),s=unit(cross(d,n));if(norm(s)<EPS)s=basis(d).s;n=unit(cross(s,d));
   let twist=(edge.twist*.55*Math.sin(Math.PI*t)+f.twist)*strength,ss=add(mul(s,Math.cos(twist)),mul(n,Math.sin(twist))),nn=add(mul(n,Math.cos(twist)),mul(s,-Math.sin(twist)));
   let w=base+(f.w-base)*strength,h=base*.98+(f.h-base*.98)*strength,maxR=Math.max(w,h);
   // Route-inserted points may have a larger envelope; never exceed the certified local radius.
   let cap=Math.min(1,radii[i]/maxR);w*=cap;h*=cap;
   rings.push(Array.from({length:sides},(_,j)=>{let a=j*TAU/sides,facet=1-f.facets*strength*.17*(.5+.5*Math.cos(a*(f.frequency%2?5:6)+t*TAU));return add(p,add(mul(ss,w*Math.cos(a)*facet),mul(nn,h*Math.sin(a)*facet)))}));
 }
 let v={valid:true,rings,path,radii,radius:Math.max(...radii),anchorRadius:base};if(cache.size>450)cache.clear();cache.set(key,v);return v;
}
function curve(edge,parts){let v=materialRings({...edge,width:edge.width||.04,thickness:edge.thickness||.02,taper:edge.taper||.6,twist:edge.twist||0},parts);return v.path}
function certify(edge,parts){let m=materialRings(edge,parts);if(!m.valid)return false;for(let i=0;i<m.path.length;i++){if(!safe(m.path[i],m.radii[i],parts))return false;for(let p of m.rings[i])if(norm(sub(p,m.path[i]))>m.radii[i]+1e-7)return false;if(i&&!certifiedChord(m.path[i-1],m.path[i],Math.max(m.radii[i-1],m.radii[i]),parts))return false;}return true}
return {TAU,add,sub,mul,dot,norm,unit,cross,lerp,clamp,basis,load,setData,body,territory,working,range,limitT,distance,gradient,outside,sitePoint,curve,materialRings,certify,clearPoint,exactDistance,capsuleClear,CLEAR};})();
