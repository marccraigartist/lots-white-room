/* Illustrative, dimensionless mesh: cylinders along generated 3D centrelines.
   It is intentionally not a structural CAD model or manufacturing specification. */
(function(G){
const add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,t)=>a.map(x=>x*t),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));
function glb(edges,colors,byOwner){
 const groups=Array.from({length:byOwner?12:1},()=>({p:[],n:[],idx:[]}));
 for(let e of edges){let group=groups[byOwner?e.owners[0]:0],a=e.a,b=e.b,d=unit(sub(b,a));if(Math.hypot(...sub(a,b))<1e-9)continue;
 let u=unit(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),v=cross(d,u),start=group.p.length/3,R=.006*(e.owners.length>1?1.25:1),N=8;
 for(let c of [a,b])for(let j=0;j<N;j++){let t=2*Math.PI*j/N,n=add(mul(u,Math.cos(t)),mul(v,Math.sin(t)));group.p.push(...add(c,mul(n,R)));group.n.push(...n)}
 for(let j=0;j<N;j++){let q=(j+1)%N,i=start+j,k=start+q;group.idx.push(i,k,k+N,i,k+N,i+N)}
 // Separate end-cap vertices supply correctly oriented normals.
 for(let [c,sign] of [[a,-1],[b,1]]){let h=group.p.length/3;group.p.push(...c);group.n.push(...mul(d,sign));
 for(let j=0;j<N;j++){let t=2*Math.PI*j/N;group.p.push(...add(c,mul(add(mul(u,Math.cos(t)),mul(v,Math.sin(t))),R)));group.n.push(...mul(d,sign))}
 for(let j=0;j<N;j++){let i=h+1+j,k=h+1+(j+1)%N;group.idx.push(h,...(sign>0?[i,k]:[k,i]))}
 }
 }
 let chunks=[],offset=0,bufferViews=[],accessors=[],materials=[],primitives=[];
 const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
 function typed(a,type,target,kind,extrema){let t=type===5126?new Float32Array(a):new Uint32Array(a),bytes=new Uint8Array(t.buffer),i=bufferViews.length;bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target});chunks.push(bytes);offset+=bytes.length;let ac={bufferView:i,componentType:type,count:kind==='VEC3'?a.length/3:a.length,type:kind};if(extrema){let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let j=0;j<a.length;j++){lo[j%3]=Math.min(lo[j%3],t[j]);hi[j%3]=Math.max(hi[j%3],t[j])}ac.min=lo;ac.max=hi}accessors.push(ac);return accessors.length-1}
 for(let i=0;i<groups.length;i++){let g=groups[i];if(!g.p.length)continue;let p=typed(g.p,5126,34962,'VEC3',true),n=typed(g.n,5126,34962,'VEC3',false),ix=typed(g.idx,5125,34963,'SCALAR',false),mat=materials.length;
 materials.push({name:byOwner?'LOT '+(i+1):'Concept charcoal',pbrMetallicRoughness:{baseColorFactor:[...hex(byOwner?colors[i]:'#343b37'),1],metallicFactor:.15,roughnessFactor:.48}});primitives.push({attributes:{POSITION:p,NORMAL:n},indices:ix,material:mat})}
 if(!primitives.length)throw Error('No committed edges to export');
 const obj={asset:{version:'2.0',generator:'Fourth Playground LOTS47 — concept only',extras:{conceptOnly:true,units:'arbitrary normalized display units, not engineering dimensions'}},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives}],buffers:[{byteLength:offset}],bufferViews,accessors,materials};
 const raw=new TextEncoder().encode(JSON.stringify(obj)),len=(raw.length+3)&~3,total=12+8+len+8+offset,out=new Uint8Array(total),dv=new DataView(out.buffer);
 dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,len,true);dv.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+len);out.set(raw,20);dv.setUint32(20+len,offset,true);dv.setUint32(24+len,0x004e4942,true);let at=28+len;for(let c of chunks){out.set(c,at);at+=c.length}return out;
}
G.PlayGLB={glb};
})(globalThis);
