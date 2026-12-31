/* Complete body mesh export: dimensionless illustration, not structural CAD. */
(function(G){
'use strict';
const minus=(a,b)=>a.map((v,i)=>v-b[i]),plus=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));
function glb(mesh){
 const groups=new Map(),get=c=>{if(!groups.has(c))groups.set(c,{p:[],n:[],idx:[]});return groups.get(c)};
 function triangle(g,a,b,c){
  let n=unit(cross(minus(b,a),minus(c,a))),start=g.p.length/3;
  for(let p of [a,b,c]){g.p.push(...p);g.n.push(...n)}g.idx.push(start,start+1,start+2)
 }
 for(let f of mesh.faces){let g=get(f.c);for(let j=1;j+1<f.p.length;j++)triangle(g,f.p[0],f.p[j],f.p[j+1])}
 for(let line of mesh.lines){let g=get(line.c),{a,b,r}=line,d=unit(minus(b,a)),u=unit(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),v=cross(d,u),N=8,A=[],B=[];
  for(let j=0;j<N;j++){let t=2*Math.PI*j/N,q=mul(plus(mul(u,Math.cos(t)),mul(v,Math.sin(t))),r);A.push(plus(a,q));B.push(plus(b,q))}
  for(let j=0;j<N;j++){let k=(j+1)%N;triangle(g,A[j],A[k],B[k]);triangle(g,A[j],B[k],B[j]);triangle(g,a,A[k],A[j]);triangle(g,b,B[j],B[k])}
 }
 let chunks=[],offset=0,bufferViews=[],accessors=[],materials=[],primitives=[];
 function typed(a,type,target,kind,range){let t=type===5126?new Float32Array(a):new Uint32Array(a),bytes=new Uint8Array(t.buffer),i=bufferViews.length;bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target});chunks.push(bytes);offset+=bytes.length;let ac={bufferView:i,componentType:type,count:kind==='VEC3'?a.length/3:a.length,type:kind};if(range){ac.min=[Infinity,Infinity,Infinity];ac.max=[-Infinity,-Infinity,-Infinity];for(let j=0;j<t.length;j++){ac.min[j%3]=Math.min(ac.min[j%3],t[j]);ac.max[j%3]=Math.max(ac.max[j%3],t[j])}}accessors.push(ac);return accessors.length-1}
 for(let [col,g] of groups){if(!g.idx.length)continue;let p=typed(g.p,5126,34962,'VEC3',true),n=typed(g.n,5126,34962,'VEC3',false),ix=typed(g.idx,5125,34963,'SCALAR',false),mat=materials.length;
  const srgb=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
  materials.push({name:col,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...[1,3,5].map(i=>srgb(parseInt(col.slice(i,i+2),16)/255)),1],metallicFactor:.02,roughnessFactor:.85}});primitives.push({attributes:{POSITION:p,NORMAL:n},indices:ix,material:mat})
 }
 if(!primitives.length)throw Error('Grow the playground before exporting.');
 const obj={asset:{version:'2.0',generator:'Fourth Playground — play architecture body',extras:{conceptOnly:true,units:'arbitrary display units, not engineering dimensions'}},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives}],buffers:[{byteLength:offset}],bufferViews,accessors,materials};
 const raw=new TextEncoder().encode(JSON.stringify(obj)),len=(raw.length+3)&~3,total=28+len+offset,out=new Uint8Array(total),dv=new DataView(out.buffer);
 dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,len,true);dv.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+len);out.set(raw,20);dv.setUint32(20+len,offset,true);dv.setUint32(24+len,0x004e4942,true);let at=28+len;for(let c of chunks){out.set(c,at);at+=c.length}return out;
}
G.PlayBodyGLB={glb};
})(globalThis);
