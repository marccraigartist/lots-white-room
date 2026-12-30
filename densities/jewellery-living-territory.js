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
function working(p){return p.zone==="neck"?[0,1]:p.map((_,i)=>i)}
function range(parts,part){let p=parts[part],lo=p.minT??.08;return[parts.zone==='head'?Math.max(.65,lo):parts.zone==='neck'&&part===0?Math.max(.34,lo):lo,parts.zone==='neck'&&part===1?Math.min(.81,p.maxT??.91):p.maxT??.91]}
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
const CLEAR=.024,cache=new Map();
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
function bvh(d){
 if(d.bvh)return d.bvh;let m=d.mesh,P=m.positions,I=m.indices,tri=[];
 for(let i=0;i<I.length;i+=3){let a=Array.from(P.subarray(I[i]*3,I[i]*3+3)),b=Array.from(P.subarray(I[i+1]*3,I[i+1]*3+3)),c=Array.from(P.subarray(I[i+2]*3,I[i+2]*3+3)),lo=a.map((v,k)=>Math.min(v,b[k],c[k])),hi=a.map((v,k)=>Math.max(v,b[k],c[k]));if(norm(cross(sub(b,a),sub(c,a)))>1e-10)tri.push({a,b,c,lo,hi,mid:mul(add(lo,hi),.5)})}
 function build(t){let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let e of t)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],e.lo[k]);hi[k]=Math.max(hi[k],e.hi[k])}if(t.length<=10)return{lo,hi,t};let w=sub(hi,lo),k=w.indexOf(Math.max(...w));t.sort((a,b)=>a.mid[k]-b.mid[k]);let n=t.length>>1;return{lo,hi,l:build(t.slice(0,n)),r:build(t.slice(n))}}
 return d.bvh=build(tri);
}
function boxDistance2(p,n){let d=0;for(let k=0;k<3;k++){let x=p[k]<n.lo[k]?n.lo[k]-p[k]:p[k]>n.hi[k]?p[k]-n.hi[k]:0;d+=x*x}return d}
function clearPoint(p,r,parts){let r2=r*r;function visit(n){if(boxDistance2(p,n)>=r2)return true;if(n.t){for(let t of n.t)if(boxDistance2(p,t)<r2&&triDistance2(p,t.a,t.b,t.c)<r2)return false;return true}return visit(n.l)&&visit(n.r)}return visit(bvh(parts.data))}
function radius(edge){return Math.hypot(edge.width*.5,edge.thickness*.5)*1.12}
function safe(p,r,parts){return rawDistance(p,parts)>.016&&clearPoint(p,r+CLEAR,parts)}
function lift(p,r,parts){let q=outside(p,parts,Math.max(.065,r+.040));for(let i=0;i<15&&!safe(q,r,parts);i++){let n=gradient(q,parts);q=outside(add(q,mul(n,.028+Math.max(0,r+CLEAR-rawDistance(q,parts)))),parts,r+.040)}return safe(q,r,parts)?q:null}
function sitePoint(s,parts){
 let g=parts[s.part],t=limitT(parts,s.part,s.t),a=interp(g,g.points,t,s.angle),n=unit(interp(g,g.normals,t,s.angle)),gap=Math.max(.13,s.gap||0);
 if(parts.zone==='ear'&&n[0]<.05)n=unit(add(n,[.55,0,0]));
 let q=outside(add(a,mul(n,gap+.020)),parts,gap);
 return lift(q,.065,parts)||q;
}
function certifiedChord(a,b,r,parts,depth=0){
 let len=norm(sub(a,b)),mid=lerp(a,b,.5);
 // All points of the linear chord are at most len/2 from its midpoint.
 // A tube lies within radius r of the chord, so this sphere encloses the complete corresponding tube patch.
 if(clearPoint(mid,r+CLEAR+len*.5,parts))return true;
 if(depth>=10||!safe(mid,r,parts))return false;
 return certifiedChord(a,mid,r,parts,depth+1)&&certifiedChord(mid,b,r,parts,depth+1);
}
function routeSegment(a,b,r,parts,depth=0){
 if(certifiedChord(a,b,r,parts))return [a,b];
 if(depth>=5)return null;
 let mid=lerp(a,b,.5),q=lift(mid,r,parts);
 if(!q||norm(sub(q,a))<.0001||norm(sub(q,b))<.0001)return null;
 if(norm(sub(q,mid))>1.5)return null;
 let left=routeSegment(a,q,r,parts,depth+1);if(!left)return null;
 let right=routeSegment(q,b,r,parts,depth+1);return right?left.concat(right.slice(1)):null;
}
function roughCurve(edge,parts){
 let p=sitePoint(edge.a,parts),q=sitePoint(edge.b,parts),n=edge.wrap?56:32,points=[],r=radius(edge);
 if(!safe(p,r,parts)||!safe(q,r,parts))return null;
 if(edge.a.part===edge.b.part){
  let d=((edge.b.angle-edge.a.angle+Math.PI)%TAU+TAU)%TAU-Math.PI;
  if(edge.wrap)d+=edge.wrap*TAU;
  for(let j=0;j<=n;j++){let t=j/n,ang=edge.a.angle+t*d+edge.wave*Math.sin(TAU*t)*.19,ax=edge.a.t+(edge.b.t-edge.a.t)*t+edge.wave*Math.sin(TAU*t)*.10;
   let bell=Math.sin(Math.PI*t),gap=edge.a.gap+(edge.b.gap-edge.a.gap)*t+edge.rise*bell**2+(edge.lattice||0)*Math.sin(2*TAU*t)*bell;
   points.push(j===0?p:j===n?q:sitePoint({part:edge.a.part,t:limitT(parts,edge.a.part,ax),angle:ang,gap:Math.max(.13,r+.05,gap)},parts));}
 }else{
  let normal=unit(add(gradient(p,parts),gradient(q,parts)));if(norm(normal)<EPS)normal=gradient(p,parts);
  for(let j=0;j<=n;j++){let t=j/n,bell=Math.sin(Math.PI*t);let v=add(lerp(p,q,t),mul(normal,edge.rise*bell+(edge.lattice||0)*Math.sin(2*TAU*t)*bell));points.push(j===0?p:j===n?q:outside(v,parts,Math.max(.11,r+.05)));}
 }
 // Smooth the centreline without moving attachment endpoints; recheck every segment after the relaxation.
 for(let pass=0;pass<2;pass++){let src=points;points=src.map((v,i)=>i===0||i===src.length-1?v:add(mul(v,.55),mul(add(src[i-1],src[i+1]),.225)))}
 for(let j=1;j<points.length-1;j++){let v=lift(points[j],r,parts);if(!v)return null;points[j]=v}
 let path=[p];
 for(let j=1;j<points.length;j++){let seg=routeSegment(path.at(-1),points[j],r,parts);if(!seg)return null;path.push(...seg.slice(1));if(path.length>400)return null}
 // Eliminate pathological spikes and overly distant jumps from unstable guide samples.
 let length=0,max=0;for(let i=1;i<path.length;i++){let n=norm(sub(path[i],path[i-1]));length+=n;max=Math.max(max,n)}
 if(length> (edge.wrap?14:8)*territory(parts.zone).scale || max>1.1*territory(parts.zone).scale)return null;
 return path;
}
function materialRings(edge,parts){
 let key=parts.zone+'|'+JSON.stringify(edge),old=cache.get(key);if(old)return old;
 let path=roughCurve(edge,parts),r=radius(edge),rings=[],sides=12;
 if(!path){let v={valid:false,rings:[],path:[],radius:r};if(cache.size>400)cache.clear();cache.set(key,v);return v}
 for(let i=0;i<path.length;i++){
   let p=path[i],t=i/(path.length-1),d=unit(sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]));if(norm(d)<EPS)d=[0,1,0];
   let n=gradient(p,parts),s=unit(cross(d,n));if(norm(s)<EPS)s=basis(d).s;n=unit(cross(s,d));
   let twist=edge.twist*Math.sin(Math.PI*t)+(edge.flute||0)*Math.sin(2*TAU*t)*.25,ss=add(mul(s,Math.cos(twist)),mul(n,Math.sin(twist))),nn=add(mul(n,Math.cos(twist)),mul(s,-Math.sin(twist)));
   let taper=edge.taper+(1-edge.taper)*Math.sin(Math.PI*t),w=edge.width*.5*taper*(1+.10*Math.sin(TAU*t*2+(edge.flute||0))),h=edge.thickness*.5*(1+.07*Math.sin(3*TAU*t));
   rings.push(Array.from({length:sides},(_,j)=>{let a=j*TAU/sides;return add(p,add(mul(ss,w*Math.cos(a)),mul(nn,h*Math.sin(a))))}));
 }
 let v={valid:true,rings,path,radius:r};if(cache.size>400)cache.clear();cache.set(key,v);return v;
}
function curve(edge,parts){let v=materialRings({...edge,width:edge.width||.04,thickness:edge.thickness||.02,taper:edge.taper||.6,twist:edge.twist||0},parts);return v.path}
function certify(edge,parts){let m=materialRings(edge,parts);if(!m.valid)return false;for(let i=0;i<m.path.length;i++){if(!safe(m.path[i],m.radius,parts))return false;for(let p of m.rings[i])if(norm(sub(p,m.path[i]))>m.radius+1e-7)return false;if(i&&!certifiedChord(m.path[i-1],m.path[i],m.radius,parts))return false;}return true}
return {TAU,add,sub,mul,dot,norm,unit,cross,lerp,clamp,basis,load,setData,body,territory,working,range,limitT,distance,gradient,outside,sitePoint,curve,materialRings,certify,clearPoint,CLEAR};})();