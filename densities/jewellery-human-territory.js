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
function range(parts,part){let p=parts[part],lo=p.minT??.08;return[parts.zone==='head'?Math.max(.70,lo):lo,p.maxT??.91]}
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
function sitePoint(s,parts){
 let g=parts[s.part],t=limitT(parts,s.part,s.t),a=interp(g,g.points,t,s.angle),n=unit(interp(g,g.normals,t,s.angle)),gap=s.gap||0;
 return outside(add(a,mul(n,gap+.019)),parts,gap);
}
function curve(edge,parts){
 let p=sitePoint(edge.a,parts),q=sitePoint(edge.b,parts),n=32,points=[];
 if(edge.a.part===edge.b.part){
  let d=((edge.b.angle-edge.a.angle+Math.PI)%TAU+TAU)%TAU-Math.PI;
  if(edge.wrap!==0)d+=edge.wrap*TAU;
  for(let j=0;j<=n;j++){let t=j/n,ang=edge.a.angle+t*d+edge.wave*Math.sin(TAU*t)*.17,ax=edge.a.t+(edge.b.t-edge.a.t)*t+edge.wave*Math.sin(TAU*t)*.09;
   let gap=edge.a.gap+(edge.b.gap-edge.a.gap)*t+edge.rise*Math.pow(Math.sin(Math.PI*t),2)+(edge.lattice||0)*Math.sin(2*TAU*t)*Math.sin(Math.PI*t);
   points.push(sitePoint({part:edge.a.part,t:limitT(parts,edge.a.part,ax),angle:ang,gap:Math.max(.035,gap)},parts));}
 }else{
  let mid=lerp(p,q,.5),normal=gradient(mid,parts);
  for(let j=0;j<=n;j++){let t=j/n,s=Math.sin(Math.PI*t),gap=edge.a.gap+(edge.b.gap-edge.a.gap)*t;let v=add(lerp(p,q,t),mul(normal,edge.rise*s+(edge.lattice||0)*Math.sin(2*TAU*t)*s));points.push(outside(v,parts,Math.max(.035,gap+.25*edge.rise*s)));}
 }
 return points;
}
function materialRings(edge,parts){
 let path=curve(edge,parts),rings=[],sides=8;
 for(let i=0;i<path.length;i++){
   let p=path[i],t=i/(path.length-1),d=unit(sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]));if(norm(d)<EPS)d=[0,1,0];
   let n=gradient(p,parts),s=unit(cross(d,n));if(norm(s)<EPS)s=basis(d).s;n=unit(cross(s,d));
   let twist=edge.twist*Math.sin(Math.PI*t),ss=add(mul(s,Math.cos(twist)),mul(n,Math.sin(twist))),nn=add(mul(n,Math.cos(twist)),mul(s,-Math.sin(twist)));
   let taper=edge.taper+(1-edge.taper)*Math.sin(Math.PI*t),w=edge.width*.5*taper,h=edge.thickness*.5;
   rings.push(Array.from({length:sides},(_,j)=>{let a=j*TAU/sides;return outside(add(p,add(mul(ss,w*Math.cos(a)),mul(nn,h*Math.sin(a)))),parts,.018)}));
 }
 return {rings,path};
}
return {TAU,add,sub,mul,dot,norm,unit,cross,lerp,clamp,basis,load,setData,body,territory,working,range,limitT,distance,gradient,outside,sitePoint,curve,materialRings};})();