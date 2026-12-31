'use strict';
// Shared, camera-independent topology of the selected specimen.
function weaveGraph(view,run,age,architectural=false){
 const raw=view.geometry(run,age),{tubes,geo,N,inc}=architectural?Treehouse.clearTissue(view,run,age,raw):raw,G=new Map(),rings=[],edges=new Map();
 function id(g){if(!G.has(g)){G.set(g,rings.length);rings.push(g);}return G.get(g);}
 for(const t of tubes){id(t.a);id(t.b);}if(!architectural||!rings.length)for(const g of geo)if(g)id(g);
 if(!rings.length)throw Error('No visible tissue at this stage');
 const vertices=rings.flatMap(g=>g.world.map(p=>p.slice())),surface=new Uint32Array(tubes.length*N*6);
 function edge(a,b,kind){if(a===b)return;const key=a<b?a+':'+b:b+':'+a;if(!edges.has(key))edges.set(key,{a,b,kind});}
 let index=0;
 for(const t of tubes){let a=id(t.a)*N,b=id(t.b)*N;for(let j=0;j<N;j++){let k=(j+1)%N,p=a+j,q=b+j,r=b+k,z=a+k;
  surface.set([p,r,q,p,z,r],index);index+=6;edge(p,q,'axial');edge(q,r,'ring');edge(p,z,'ring');edge(p,r,'diagonal');}}
 for(let i=0;i<rings.length;i++)for(let j=0;j<N;j++)edge(i*N+j,i*N+(j+1)%N,'ring');
 return {tubes,N,inc,rings,vertices,edges,surface};
}
function weaveBounds(vertices){
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const p of vertices)for(let i=0;i<3;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i]);}
 return {min,max,size:max.map((v,i)=>v-min[i]),origin:[(min[0]+max[0])/2,min[1],(min[2]+max[2])/2]};
}
const designUses={
 trellis:{name:'Plant support / garden trellis',prompt:'Explore a freestanding sculptural framework for climbing plants, or isolate a lineage for a smaller plant support.',next:'Assess the chosen growing species, anchoring, outdoor durability, wind loads and safe openings with a landscape designer or engineer.'},
 lighting:{name:'Sculptural lighting shade',prompt:'Explore the shadow cast by layered triangular strands around an independent low-temperature light source.',next:'Prototype with a non-powered mock-up; a qualified lighting designer must assess heat, flammability, wiring, clearance and electrical compliance.'},
 sculpture:{name:'Sculptural screen / installation',prompt:'Explore porous, visually layered screens and freestanding botanical sculptures, using a single lineage or the merged organism.',next:'Assess scale, material, fabrication, stability, attachment, public safety and applicable regulations with a professional.'}
};
function makeDesignStudy(view,run,age,heightCm,use='trellis'){
 if(!Number.isFinite(heightCm)||heightCm<=0||heightCm>10000)throw Error('Enter a target height from 1 to 10,000 cm.');
 const g=weaveGraph(view,run,age),b=weaveBounds(g.vertices);if(b.size[1]<1e-6)throw Error('Grow the organism a little before scaling it.');
 const scale=heightCm/b.size[1],xyz=g.vertices.map(p=>p.map((x,i)=>(x-b.origin[i])*scale)),degree=new Uint32Array(xyz.length),parent=Int32Array.from(xyz,(_,i)=>i);
 const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i};
 let sum=0,shortest=Infinity,longest=0;const members=[];
 for(const e of g.edges.values()){let d=Math.hypot(...xyz[e.a].map((x,i)=>x-xyz[e.b][i]));if(!Number.isFinite(d))throw Error('Nonfinite member length');
  degree[e.a]++;degree[e.b]++;parent[find(e.a)]=find(e.b);sum+=d;shortest=Math.min(shortest,d);longest=Math.max(longest,d);members.push({from:e.a,to:e.b,kind:e.kind,length_cm:d});}
 const roots=new Set(Array.from(degree,(_,i)=>find(i))),useInfo=designUses[use]||designUses.trellis;
 return {schema:'LOTS47 vascular lattice concept study v1',seed:run.seed,round:g.inc,total_rounds:run.rounds,langlands:run.langlands,lot:view.isolate<0?null:view.isolate+1,use:useInfo.name,design_prompt:useInfo.prompt,review:useInfo.next,units:'centimetres; Y up; base centred; scale applies to centreline lattice',warning:'Concept geometry, not structural analysis, a bill of materials or a fabrication-ready design. Straight centre-to-centre lengths exclude curved strand bulges, joints, overlaps, waste and thickness.',
  metrics:{height_cm:heightCm,width_cm:b.size[0]*scale,depth_cm:b.size[2]*scale,nodes:xyz.length,members:members.length,triangles:g.surface.length/3,connected_components:roots.size,junctions:Array.from(degree).filter(d=>d>=3).length,total_centreline_m:sum/100,mean_member_cm:members.length?sum/members.length:0,shortest_member_cm:members.length?shortest:0,longest_member_cm:longest},vertices:xyz,members};
}
// Export the same world-space ring/graft geometry used by the live canvas.
function makeWeaveGLB(view,run,age,options={}){
 const lattice=options.layer==='lattice',treehouse=options.layer==='treehouse',target=options.heightCm;
 if(treehouse){view=Object.assign(Object.create(Object.getPrototypeOf(view)),view,{treehouse:true,houseInterior:false,houseLevel:-1});}
 const {tubes,N,inc,rings,vertices,edges,surface}=weaveGraph(view,run,age,treehouse);
 const add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]),mul=(a,k)=>a.map(x=>x*k),unit=a=>mul(a,1/(Math.hypot(...a)||1)),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,t)=>add(a,add(b,a,-1),t);
 function hsl(h,s,l){h=((h%360+360)%360)/60;let c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h%2-1)),m=l-c/2;let a=h<1?[c,x,0]:h<2?[x,c,0]:h<3?[0,c,x]:h<4?[0,x,c]:h<5?[x,0,c]:[c,0,x];return a.map(v=>{let u=v+m;return Math.round(255*(u<=.04045?u/12.92:((u+.055)/1.055)**2.4))});}
 function color(g,fiber){let h=g.n.hue,s=fiber?.34:.45,l=fiber?.54:.39;if(lattice){h=45;s=.045;l=.32;}else if(treehouse){h=g.n.form==='rhizome'||g.n.w<.4?32+6*Math.sin(g.n.id*.17):67+14*Math.sin(g.n.id*.046);s=.42;l=fiber?.47:.30;}else if(view.ink){h=40;s=.025;l=fiber?.64:.31;}return [...hsl(h,s,l),255];}
 const pos=new Float32Array(rings.length*N*3),norm=new Float32Array(pos.length),col=new Uint8Array(rings.length*N*4),V=[];
 for(let i=0;i<rings.length;i++){const g=rings[i];for(let j=0;j<N;j++){let p=g.world[j],normal=unit(add(p,g.center,-1)),n=i*N+j;pos.set(p,n*3);norm.set(normal,n*3);col.set(color(g,false),n*4);V[n]={p,normal,g};}}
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
 ],buffers:[{byteLength:0}],bufferViews:[],accessors:[],extras:{seed:run.seed,langlands:run.langlands,round:inc,isolateLot:view.isolate<0?null:view.isolate+1,tissueRings:rings.length,visibleStrips:tubes.length,allLineagesJoined:inc>=run.joinEnd+1.15&&view.isolate<0,layer:lattice?'lattice':treehouse?'treehouse':'natural',targetCentrelineHeightCm:target??null}};
 // The glTF BIN chunk holds aligned typed buffers with no external resources.
 let chunks=[],offset=0;
 function accessor(array,type,componentType,target,normalized=false,bounds=false){const byteOffset=offset,byteLength=array.byteLength;chunks.push({array,byteOffset});offset=(offset+byteLength+3)&~3;let bv=json.bufferViews.length;json.bufferViews.push({buffer:0,byteOffset,byteLength,target});let stride=type==='VEC3'?3:type==='VEC4'?4:1,a={bufferView:bv,componentType,count:array.length/stride,type};if(normalized)a.normalized=true;
  if(bounds){a.min=Array(stride).fill(Infinity);a.max=Array(stride).fill(-Infinity);for(let i=0;i<array.length;i++){let j=i%stride;a.min[j]=Math.min(a.min[j],array[i]);a.max[j]=Math.max(a.max[j],array[i]);}}
  let id=json.accessors.length;json.accessors.push(a);return id;
 }
 function mesh(name,p,n,c,i,mat){if(!i.length)return;let attributes={POSITION:accessor(p,'VEC3',5126,34962,false,true),NORMAL:accessor(n,'VEC3',5126,34962),COLOR_0:accessor(c,'VEC4',5121,34962,true)},indices=accessor(i,'SCALAR',5125,34963);let m=json.meshes.length;json.meshes.push({name,primitives:[{attributes,indices,material:mat,mode:4}]});let node=json.nodes.length;json.nodes.push({name,mesh:m});json.scenes[0].nodes.push(node);}
 if(!lattice)mesh(treehouse?'Grown timber tissue':'Living tissue',pos,norm,col,surface,0);mesh('Woven fibres',fp,fn,fc,fi,1);
 if(treehouse){
  const h=Treehouse.make(view,run,age), by=new Map();
  for(const f of h.faces){if(!by.has(f.kind))by.set(f.kind,[]);by.get(f.kind).push(f);}
  let mat=json.materials.length;json.materials.push({name:'Architectural concept materials',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.84}});
  const lin=v=>{let u=v/255;return Math.round(255*(u<=.04045?u/12.92:((u+.055)/1.055)**2.4));};
  for(const [kind,faces] of by){const p=new Float32Array(faces.length*9),n=new Float32Array(p.length),c=new Uint8Array(faces.length*12),ix=new Uint32Array(faces.length*3);
   faces.forEach((f,i)=>{let normal=unit(cross(add(f.p[1],f.p[0],-1),add(f.p[2],f.p[0],-1))),rgba=f.color.map(lin).concat(255);for(let j=0;j<3;j++){p.set(f.p[j],i*9+j*3);n.set(normal,i*9+j*3);c.set(rgba,i*12+j*4);ix[i*3+j]=i*3+j;}});mesh('Treehouse — '+kind,p,n,c,ix,mat);
  }
  json.scenes[0].name='The Impossible Treehouse';json.extras.architecture={conceptOnly:true,warning:'Artistic architectural interpretation; no structural, circulation, fall safety, collision or fabrication validation.',rooms:h.rooms.map(r=>({lot:r.owner+1,anchor:r.anchor,style:r.style,decisionRound:r.decisionRound,name:r.name,level:r.level,dimensions:[r.length,r.width],anchor:r.anchor})),grafts:h.links.map(e=>({from:e.from+1,to:e.to+1,graft:e.graft,completion:e.completion})),circulation:h.routes,entryRoutes:h.stairs.map(s=>({from:s.from,to:s.to,steps:s.steps,riser:s.riser,completion:s.completion})),triangles:h.faces.length};
 }
 if(target!==undefined){const b=weaveBounds(vertices);if(!Number.isFinite(target)||target<1||target>10000||b.size[1]<1e-6)throw Error('Invalid scaled lattice height');
  const q=target/100/b.size[1];for(const n of json.nodes){n.scale=[q,q,q];n.translation=b.origin.map(x=>-x*q);}}

 json.buffers[0].byteLength=offset;
 let enc=new TextEncoder().encode(JSON.stringify(json)),jsonLength=(enc.length+3)&~3,binOffset=12+8+jsonLength+8,total=binOffset+offset,buffer=new ArrayBuffer(total),dv=new DataView(buffer),bytes=new Uint8Array(buffer);
 dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,jsonLength,true);dv.setUint32(16,0x4E4F534A,true);bytes.fill(0x20,20,20+jsonLength);bytes.set(enc,20);dv.setUint32(20+jsonLength,offset,true);dv.setUint32(24+jsonLength,0x004E4942,true);
 for(let c of chunks)bytes.set(new Uint8Array(c.array.buffer,c.array.byteOffset,c.array.byteLength),binOffset+c.byteOffset);
 return {buffer,json};
}
