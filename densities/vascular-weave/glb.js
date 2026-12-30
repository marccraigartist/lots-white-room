'use strict';
// Export the same world-space ring/graft geometry used by the live canvas.
// No rendering snapshots, external libraries or server-side conversions.
function makeWeaveGLB(view,run,age){
 const {tubes,geo,N,inc}=view.geometry(run,age),G=new Map(),rings=[],edges=new Map();
 const add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]),mul=(a,k)=>a.map(x=>x*k),unit=a=>mul(a,1/(Math.hypot(...a)||1)),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,t)=>add(a,add(b,a,-1),t);
 function id(g){if(!G.has(g)){G.set(g,rings.length);rings.push(g);}return G.get(g);}
 for(let t of tubes){id(t.a);id(t.b);}
 for(let g of geo)if(g)id(g);
 if(!rings.length)throw Error('No visible tissue at this stage');
 function hsl(h,s,l){h=((h%360+360)%360)/60;let c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h%2-1)),m=l-c/2;let a=h<1?[c,x,0]:h<2?[x,c,0]:h<3?[0,c,x]:h<4?[0,x,c]:h<5?[x,0,c]:[c,0,x];return a.map(v=>{let u=v+m;return Math.round(255*(u<=.04045?u/12.92:((u+.055)/1.055)**2.4))});}
 function color(g,fiber){let h=g.n.hue,s=fiber?.34:.45,l=fiber?.54:.39;if(view.ink){h=40;s=.025;l=fiber?.64:.31;}return [...hsl(h,s,l),255];}
 const pos=new Float32Array(rings.length*N*3),norm=new Float32Array(pos.length),col=new Uint8Array(rings.length*N*4),surface=new Uint32Array(tubes.length*N*6),V=[];
 for(let i=0;i<rings.length;i++){const g=rings[i];for(let j=0;j<N;j++){let p=g.world[j],normal=unit(add(p,g.center,-1)),n=i*N+j;pos.set(p,n*3);norm.set(normal,n*3);col.set(color(g,false),n*4);V[n]={p,normal,g};}}
 let index=0;
 function edge(a,b,kind){if(a===b)return;let k=a<b?a+':'+b:b+':'+a;if(!edges.has(k))edges.set(k,{a,b,kind});}
 for(const t of tubes){let a=id(t.a)*N,b=id(t.b)*N;for(let j=0;j<N;j++){let k=(j+1)%N,p=a+j,q=b+j,r=b+k,z=a+k;
  surface.set([p,r,q,p,z,r],index);index+=6;edge(p,q,'axial');edge(q,r,'ring');edge(p,z,'ring');edge(p,r,'diagonal');}}
 // Seed rings and isolated tissue remain exportable even before their first growth step.
 for(let i=0;i<rings.length;i++)for(let j=0;j<N;j++)edge(i*N+j,i*N+(j+1)%N,'ring');
 // Raised cylindrical strands, not camera-facing lines. They are separate from the membrane
 // so Blender users can select, edit or hide either layer. Keep five-sided cross sections
 // for a compact mobile export; smooth normals give the strands a rounded appearance.
 const sides=5,along=3,count=edges.size,fp=new Float32Array(count*along*sides*3),fn=new Float32Array(fp.length),fc=new Uint8Array(count*along*sides*4),fi=new Uint32Array(count*(along-1)*sides*6);
 let ei=0,ii=0;
 for(let e of edges.values()){
  let a=V[e.a],b=V[e.b],d=add(b.p,a.p,-1),len=Math.hypot(...d),dir=unit(d);
  let radA=(a.g.wr+a.g.hr)*.5,radB=(b.g.wr+b.g.hr)*.5,fac=e.kind==='axial'?1:e.kind==='ring'?.81:.72,
      ra=Math.max(.002,Math.min(.065,(.009+radA*.036)*fac)),rb=Math.max(.002,Math.min(.065,(.009+radB*.036)*fac)),
      out=unit(add(a.normal,b.normal)),bulge=Math.min(.04,len*.10,(ra+rb)*.5);
  if(Math.hypot(...out)<.01)out=unit(cross(dir,[0,0,1]));if(Math.hypot(...out)<.01)out=[1,0,0];
  let c0=color(a.g,true),c1=color(b.g,true);
  for(let j=0;j<along;j++){let t=j/(along-1),r=ra+(rb-ra)*t,radial=unit(mix(a.normal,b.normal,t)),p=add(add(mix(a.p,b.p,t),radial,r*.2),out,Math.sin(Math.PI*t)*bulge),tangent=unit(add(d,out,Math.PI*Math.cos(Math.PI*t)*bulge)),u=unit(cross(tangent,Math.abs(tangent[1])>.9?[1,0,0]:[0,1,0])),v=unit(cross(tangent,u));
   if(len<1e-8){u=[1,0,0];v=[0,0,1];}
   for(let k=0;k<sides;k++){let ang=k*2*Math.PI/sides,n=add(mul(u,Math.cos(ang)),v,Math.sin(ang)),ix=(ei*along+j)*sides+k;fp.set(add(p,n,r),ix*3);fn.set(n,ix*3);fc.set(c0.map((v,i)=>Math.round(v+(c1[i]-v)*t)),ix*4);}
  }
  let base=ei*along*sides;for(let j=0;j<along-1;j++)for(let k=0;k<sides;k++){let p=base+j*sides+k,q=base+(j+1)*sides+k,r=base+(j+1)*sides+(k+1)%sides,z=base+j*sides+(k+1)%sides;fi.set([p,r,q,p,z,r],ii);ii+=6;}ei++;
 }
 const json={asset:{version:'2.0',generator:'WHITE ROOM — LOTS47 Vascular Weave'},scene:0,scenes:[{name:'Vascular Weave',nodes:[]}],nodes:[],meshes:[],materials:[
  {name:'Living membrane',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.88}},
  {name:'Raised woven fibres',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.72}}
 ],buffers:[{byteLength:0}],bufferViews:[],accessors:[],extras:{seed:run.seed,langlands:run.langlands,round:inc,isolateLot:view.isolate<0?null:view.isolate+1,tissueRings:rings.length,visibleStrips:tubes.length,allLineagesJoined:inc>=run.joinEnd+1.15&&view.isolate<0}};
 // The glTF BIN chunk holds aligned typed buffers with no external resources.
 let chunks=[],offset=0;
 function accessor(array,type,componentType,target,normalized=false,bounds=false){const byteOffset=offset,byteLength=array.byteLength;chunks.push({array,byteOffset});offset=(offset+byteLength+3)&~3;let bv=json.bufferViews.length;json.bufferViews.push({buffer:0,byteOffset,byteLength,target});let stride=type==='VEC3'?3:type==='VEC4'?4:1,a={bufferView:bv,componentType,count:array.length/stride,type};if(normalized)a.normalized=true;
  if(bounds){a.min=Array(stride).fill(Infinity);a.max=Array(stride).fill(-Infinity);for(let i=0;i<array.length;i++){let j=i%stride;a.min[j]=Math.min(a.min[j],array[i]);a.max[j]=Math.max(a.max[j],array[i]);}}
  let id=json.accessors.length;json.accessors.push(a);return id;
 }
 function mesh(name,p,n,c,i,mat){if(!i.length)return;let attributes={POSITION:accessor(p,'VEC3',5126,34962,false,true),NORMAL:accessor(n,'VEC3',5126,34962),COLOR_0:accessor(c,'VEC4',5121,34962,true)},indices=accessor(i,'SCALAR',5125,34963);let m=json.meshes.length;json.meshes.push({name,primitives:[{attributes,indices,material:mat,mode:4}]});let node=json.nodes.length;json.nodes.push({name,mesh:m});json.scenes[0].nodes.push(node);}
 mesh('Living tissue',pos,norm,col,surface,0);mesh('Woven fibres',fp,fn,fc,fi,1);
 json.buffers[0].byteLength=offset;
 let enc=new TextEncoder().encode(JSON.stringify(json)),jsonLength=(enc.length+3)&~3,binOffset=12+8+jsonLength+8,total=binOffset+offset,buffer=new ArrayBuffer(total),dv=new DataView(buffer),bytes=new Uint8Array(buffer);
 dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,jsonLength,true);dv.setUint32(16,0x4E4F534A,true);bytes.fill(0x20,20,20+jsonLength);bytes.set(enc,20);dv.setUint32(20+jsonLength,offset,true);dv.setUint32(24+jsonLength,0x004E4942,true);
 for(let c of chunks)bytes.set(new Uint8Array(c.array.buffer,c.array.byteOffset,c.array.byteLength),binOffset+c.byteOffset);
 return {buffer,json};
}
