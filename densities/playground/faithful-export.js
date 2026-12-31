/* Efficient indexed GLB: exact centreline core, authored skin and optional supports
   are distinct named scene nodes. Float32 rendering of dimensionless concept coordinates. */
(function(G){
'use strict';
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));
function glb(body,frame,withSupports){
 const layers=[['Exact shadow core',body.core],['Authored play skin',body.skin]];if(withSupports)layers.push(['Optional authored supports',body.supports]);
 let chunks=[],offset=0,bufferViews=[],accessors=[],materials=[],meshes=[],nodes=[],materialIndex=new Map();
 function accessor(a,type,target,kind,range){let t=type===5126?new Float32Array(a):new Uint32Array(a),bytes=new Uint8Array(t.buffer),i=bufferViews.length;bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target});chunks.push(bytes);offset+=bytes.length;let o={bufferView:i,componentType:type,count:kind==='VEC3'?a.length/3:a.length,type:kind};if(range){o.min=[Infinity,Infinity,Infinity];o.max=[-Infinity,-Infinity,-Infinity];for(let j=0;j<t.length;j++){o.min[j%3]=Math.min(o.min[j%3],t[j]);o.max[j%3]=Math.max(o.max[j%3],t[j])}}accessors.push(o);return accessors.length-1}
 function mat(col){if(materialIndex.has(col))return materialIndex.get(col);let i=materials.length,srgb=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;materials.push({name:col,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...[1,3,5].map(j=>srgb(parseInt(col.slice(j,j+2),16)/255)),1],metallicFactor:.04,roughnessFactor:.74}});materialIndex.set(col,i);return i}
 for(let [name,mesh] of layers){const groups=new Map(),get=c=>{if(!groups.has(c))groups.set(c,{p:[],n:[],i:[]});return groups.get(c)};
 for(let f of mesh.faces){let g=get(f.c),a=f.p[0],normal=unit(cross(sub(f.p[1],a),sub(f.p[2],a))),s=g.p.length/3;for(let q of f.p){g.p.push(...q);g.n.push(...normal)}for(let j=1;j<f.p.length-1;j++)g.i.push(s,s+j,s+j+1)}
 for(let l of mesh.lines){let g=get(l.c),d=unit(sub(l.b,l.a)),u=unit(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),v=cross(d,u),N=8,s=g.p.length/3;
  for(let center of [l.a,l.b])for(let j=0;j<N;j++){let t=2*Math.PI*j/N,n=add(mul(u,Math.cos(t)),mul(v,Math.sin(t)));g.p.push(...add(center,mul(n,l.r)));g.n.push(...n)}
  for(let j=0;j<N;j++){let k=(j+1)%N;g.i.push(s+j,s+k,s+N+k,s+j,s+N+k,s+N+j)}
  for(let cap=0;cap<2;cap++){let center=cap?l.b:l.a,n=mul(d,cap?1:-1),base=g.p.length/3;g.p.push(...center);g.n.push(...n);for(let j=0;j<N;j++){let t=2*Math.PI*j/N,q=add(center,mul(add(mul(u,Math.cos(t)),mul(v,Math.sin(t))),l.r));g.p.push(...q);g.n.push(...n)}for(let j=0;j<N;j++){let k=(j+1)%N;g.i.push(base,base+1+(cap?j:k),base+1+(cap?k:j))}}
 }
 const primitives=[];for(let [c,g] of groups){if(!g.i.length)continue;primitives.push({attributes:{POSITION:accessor(g.p,5126,34962,'VEC3',true),NORMAL:accessor(g.n,5126,34962,'VEC3',false)},indices:accessor(g.i,5125,34963,'SCALAR',false),material:mat(c)})}
 if(primitives.length){nodes.push({name,mesh:meshes.length});meshes.push({name,primitives})}}
 if(!nodes.length)throw Error('No geometry to export');
 let json={asset:{version:'2.0',generator:'Fourth Playground IV',extras:{conceptOnly:true,frame,geometry:'Native integer source evidence in companion JSON. GLB uses Float32 approximation; authored skin/supports are separate named nodes.',units:'dimensionless'}},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,buffers:[{byteLength:offset}],bufferViews,accessors,materials},raw=new TextEncoder().encode(JSON.stringify(json)),n=(raw.length+3)&~3,total=28+n+offset,out=new Uint8Array(total),dv=new DataView(out.buffer);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,n,true);dv.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+n);out.set(raw,20);dv.setUint32(20+n,offset,true);dv.setUint32(24+n,0x004e4942,true);let at=28+n;for(let c of chunks){out.set(c,at);at+=c.length}return out;
}
G.FaithfulGLB={glb};
})(globalThis);
