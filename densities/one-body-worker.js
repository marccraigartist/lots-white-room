importScripts('unified-portrait.js')
// Browser finish: separable Gaussian field, topology checked, vertex-shared
// tetrahedral isosurface. All geometry comes from the actual LOTS voxel cast.
function smoothMesh(field,sigma){
 const N=160,M=N*N;let lo=[N,N,N],hi=[0,0,0],count=0
 for(let id=0;id<field.length;id++)if(field[id]===2){let p=[id%N,Math.floor(id/N)%N,Math.floor(id/M)];for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k])}count++}
 if(!count)throw Error('Nothing was cast')
 const rad=Math.ceil(sigma*3),pad=rad+3
 for(let k=0;k<3;k++){lo[k]-=pad;hi[k]+=pad}
 const dims=hi.map((x,k)=>x-lo[k]+1),[X,Y,Z]=dims,XY=X*Y,V=XY*Z,axis=[1,X,XY]
 let a=new Float32Array(V),b=new Float32Array(V)
 for(let z=0;z<Z;z++)for(let y=0;y<Y;y++)for(let x=0;x<X;x++){
 let gx=x+lo[0],gy=y+lo[1],gz=z+lo[2];if(gx>=0&&gx<N&&gy>=0&&gy<N&&gz>=0&&gz<N&&field[gx+N*gy+M*gz]===2)a[x+y*X+z*XY]=1
 }
 const weights=[];let sum=0;for(let d=-rad;d<=rad;d++){let w=Math.exp(-d*d/(2*sigma*sigma));weights.push(w);sum+=w}for(let d=0;d<weights.length;d++)weights[d]/=sum
 for(let k=0;k<3;k++){
 let stride=axis[k],limit=dims[k];for(let id=0;id<V;id++){let coord=Math.floor(id/stride)%limit,s=0;for(let d=-rad;d<=rad;d++){if(coord+d>=0&&coord+d<limit)s+=a[id+d*stride]*weights[d+rad]}b[id]=s}
 let tmp=a;a=b;b=tmp
 }
 const iso=.500001,inside=new Uint8Array(V);let vcount=0,start=-1
 for(let i=0;i<V;i++)if(a[i]>iso){inside[i]=1;vcount++;if(start<0)start=i}
 if(!vcount)return null
 let q=new Int32Array(vcount),seen=new Uint8Array(V),n=1;q[0]=start;seen[start]=1
 for(let j=0;j<n;j++){let ix=q[j];for(let off of [1,-1,X,-X,XY,-XY]){let p=ix+off;if(inside[p]&&!seen[p]){seen[p]=1;q[n++]=p}}}
 if(n!==vcount)return null
 // Consistent split of each cube along its 0–7 diagonal.
 const tetra=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]]
 const off=[0,1,X,1+X,XY,1+XY,XY+X,XY+X+1],vertices=[],normals=[],tri=[],edges=new Map()
 const center=lo.map((v,k)=>(v+hi[k])/2),scale=2/Math.max(...dims.map(x=>x-2*pad))
 function coords(i){return [i%X,Math.floor(i/X)%Y,Math.floor(i/XY)]}
 function vertex(i,j){
 let min=Math.min(i,j),max=Math.max(i,j),key=min*V+max,old=edges.get(key);if(old!==undefined)return old
 let t=(iso-a[i])/(a[j]-a[i]),p=coords(i),r=coords(j),k=vertices.length/3
 for(let l=0;l<3;l++)vertices.push((p[l]+t*(r[l]-p[l])+lo[l]-center[l])*scale)
 let norm=axis.map(s=>-((a[i+s]-a[i-s])*(1-t)+(a[j+s]-a[j-s])*t)),len=Math.hypot(...norm)||1
 normals.push(...norm.map(x=>x/len));edges.set(key,k);return k
 }
 function face(i,j,k,h,l){
 let p=3*i,q=3*j,r=3*k,ux=vertices[q]-vertices[p],uy=vertices[q+1]-vertices[p+1],uz=vertices[q+2]-vertices[p+2],vx=vertices[r]-vertices[p],vy=vertices[r+1]-vertices[p+1],vz=vertices[r+2]-vertices[p+2]
 let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
 let a=coords(h),b=coords(l),d=nx*(b[0]-a[0])+ny*(b[1]-a[1])+nz*(b[2]-a[2])
 if(d<0)tri.push(i,k,j);else tri.push(i,j,k)
 }
 for(let z=1;z<Z-2;z++)for(let y=1;y<Y-2;y++)for(let x=1;x<X-2;x++){
 let c=x+y*X+z*XY,mask=0;for(let j=0;j<8;j++)mask|=inside[c+off[j]]<<j;if(mask===0||mask===255)continue
 for(let t of tetra){
 let l=[],h=[];for(let j of t)(inside[c+off[j]]?h:l).push(c+off[j]);if(!h.length||!l.length)continue
 if(h.length===1)face(vertex(h[0],l[0]),vertex(h[0],l[1]),vertex(h[0],l[2]),h[0],l[0])
 else if(l.length===1)face(vertex(h[0],l[0]),vertex(h[1],l[0]),vertex(h[2],l[0]),h[0],l[0])
 else{let p=vertex(h[0],l[0]),q=vertex(h[0],l[1]),r=vertex(h[1],l[0]),s=vertex(h[1],l[1]);face(p,q,r,h[0],l[0]);face(q,s,r,h[0],l[0])}
 }
 }
 // Independent edge incidence, oppositely oriented edges and vertex links.
 let vn=vertices.length/3,ec=new Map(),adj=Array.from({length:vn},()=>[]),links=Array.from({length:vn},()=>[])
 for(let i=0;i<tri.length;i+=3){let t=tri.slice(i,i+3);if(new Set(t).size!==3)return null
 for(let j=0;j<3;j++){let u=t[j],v=t[(j+1)%3],w=t[(j+2)%3],key=Math.min(u,v)*vn+Math.max(u,v);let e=ec.get(key)||[0,0];e[0]++;e[1]+=u<v?1:-1;ec.set(key,e);adj[u].push(v,w);links[u].push(v,w)}
 }
 for(let e of ec.values())if(e[0]!==2||e[1]!==0)return null
 let seenV=new Uint8Array(vn),todo=[0];seenV[0]=1;for(let j=0;j<todo.length;j++)for(let v of adj[todo[j]])if(!seenV[v]){seenV[v]=1;todo.push(v)}if(todo.length!==vn)return null
 for(let l of links){let m=new Map();for(let j=0;j<l.length;j+=2){let u=l[j],v=l[j+1];if(!m.has(u))m.set(u,[]);if(!m.has(v))m.set(v,[]);m.get(u).push(v);m.get(v).push(u)}for(let p of m.values())if(p.length!==2)return null
 let a0=m.keys().next().value,seen=new Set([a0]),queue=[a0];for(let i=0;i<queue.length;i++)for(let u of m.get(queue[i]))if(!seen.has(u)){seen.add(u);queue.push(u)}if(seen.size!==m.size)return null
 }
 const chi=vn-ec.size+tri.length/3
 return {vertices:new Float32Array(vertices),normals:new Float32Array(normals),indices:new Uint32Array(tri),sigma,volume:vcount,components:1,handles:(2-chi)/2,triangles:tri.length/3,rawVolume:count}
}
function finishCast(field){
 for(const sigma of [2.4,2,1.6,1.2,.8]){let m=smoothMesh(field,sigma);if(m)return m}
 throw Error('No connected, closed smooth finish passed. No sculpture is substituted.')
}
self.onmessage=e=>{
 try{
 let r=unifiedPortrait(e.data.seed,d=>{
 if(d.initial){self.postMessage({phase:'started',total:d.total});return}
 if(d.row?.compulsory){let n=0;for(let o of d.row.order){let a=d.row.moves[o.i];self.postMessage({phase:'connection',number:++n,actor:o.i,cut:a.moved})}}
 else if(d.row)self.postMessage({phase:'round',round:d.row.round,remaining:d.row.amount})
 })
 self.postMessage({phase:'finishing'})
 let m=finishCast(r.final)
 self.postMessage({phase:'finished',...m,rounds:r.rows.length,termination:r.rows.at(-1).end},[m.vertices.buffer,m.normals.buffer,m.indices.buffer])
 }catch(err){self.postMessage({phase:'error',message:err.message})}
}
