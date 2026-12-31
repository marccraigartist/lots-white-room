const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');const dir=__dirname;
const c=vm.createContext({self:{},TextEncoder,postMessage(){},importScripts(){vm.runInContext(fs.readFileSync(path.join(dir,'../create.js'),'utf8'),c)}});
for(let f of ['play-engine.js','model.js','faithful.js','faithful-export.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c);
const seeds=['00112233445566778899aabb','0123456789abcdef01234567','fedcba9876543210abcdef12','123456789012345678901234','aaaaaaaaaaaaaaaaaaaaaaaa','bbbbbbbbbbbbbbbbbbbbbbbb'];
const F=c.FaithfulPlay,M=c.PlayModel,records=[],sections=[],graphs=[],parts=[];let frame,edgeInstances=0,vertexInstances=0,earlierStable=true;const shapes=new Set();
for(let seed of seeds){let r=c.PlayEngine.simulate(seed,24),g=M.graph(r),tests=[];
 const original=JSON.stringify(g);for(let cycle of [1,12,24]){let graph=M.graph(r,cycle);if(!graph.edges.length){tests.push({cycle,empty:true});continue}for(let p=0;p<6;p++){
  let fr=F.frame(graph,p),section=F.section(graph,p,seed),u=F.union([section],[graph]),b=F.body(u,fr),a=F.audit(u,b,fr);
  assert(a.valid,seed+' '+cycle+' '+p+' '+JSON.stringify(a));assert.equal(a.covered,graph.edges.length);assert.equal(a.vertices,graph.vertices.length);assert.equal(u.components,graph.components);
  assert(b.core.lines.every(l=>[...l.a,...l.b,l.r].every(Number.isFinite)));assert(b.skin.faces.every(f=>f.p.flat().every(Number.isFinite)));assert(b.skin.lines.every(l=>[...l.a,...l.b,l.r].every(Number.isFinite)));
  if(cycle===24)shapes.add(F.H(JSON.stringify(u.edges.map(e=>[M.project(e.a,p),M.project(e.b,p)]))));
  tests.push({cycle,p,edges:a.covered,vertices:a.vertices,coreRuns:b.core.lines.length,sourceComponents:u.components,audit:a.valid});edgeInstances+=a.covered;vertexInstances+=a.vertices;
 }}
 assert.equal(JSON.stringify(g),original);
 if(!frame)frame=F.frame(g,M.chooseProjection(g).best);
 let before=parts.map(x=>F.H(JSON.stringify(x))),s=F.section(g,frame.projection,seed,sections),u=F.union([s],[g]),part=F.body(u,frame),a=F.audit(u,part,frame);assert(a.valid);
 if(sections.length){let old=sections.at(-1);assert.deepEqual(Array.from(old.exit4),Array.from(s.entry4));assert.deepEqual(Array.from(F.project(old.exit4,frame)),Array.from(F.project(s.entry4,frame)));for(let n of s.offset4)assert(Number.isInteger(n))}
 sections.push(s);graphs.push(g);parts.push(part);assert.deepEqual(parts.slice(0,-1).map(x=>F.H(JSON.stringify(x))),before);let combined=F.combine(parts);assert.equal(combined.covered,sections.reduce((n,q)=>n+q.sourceEdges,0));let joined=F.union(sections,graphs);
 const globalEdges=new Set(joined.edges.map(q=>q.id));for(let i=0;i<sections.length;i++)for(let e of graphs[i].edges){let a=e.a.map((v,j)=>v+sections[i].offset4[j]),b=e.b.map((v,j)=>v+sections[i].offset4[j]);assert(globalEdges.has(M.edgeKey(a,b)))}
 records.push({seed,tests,seam:s.seam,coverage:a,roles:part.roles});
}
let joined=F.union(sections,graphs),body=F.combine(parts),glb=Buffer.from(c.FaithfulGLB.glb(parts[0],frame,true)),n=glb.readUInt32LE(12),json=JSON.parse(glb.subarray(20,20+n).toString());
assert.equal(glb.readUInt32LE(0),0x46546c67);assert.equal(glb.readUInt32LE(8),glb.length);assert.equal(json.buffers[0].byteLength,glb.length-28-n);assert.deepEqual(json.nodes.map(n=>n.name),['Exact shadow core','Authored play skin','Optional authored supports']);
for(let m of json.meshes)for(let p of m.primitives){let a=json.accessors[p.attributes.POSITION],b=json.accessors[p.attributes.NORMAL];assert.equal(a.count,b.count);assert(a.min.every(Number.isFinite)&&a.max.every(Number.isFinite))}
const report={passed:true,scope:'Six native seeds, six projections, three growth snapshots. Exact edge/vertex coverage, collinear unit chains, centreline endpoints, unmodified source, preserved disconnected components, finite skin, five exact 4D seams and stable earlier bodies, indexed GLB. No real-world safety assessment.',configurations:records.reduce((n,r)=>n+r.tests.length,0),edgeInstances,vertexInstances,distinctFinalShadowHashes:shapes.size,sections:sections.length,exactSeams:sections.length-1,joinedUniqueEdges:joined.edges.length,joinedSourceEdges:joined.sourceEdges,joinedComponents:joined.components,covered:body.covered,earlierStable,glb:{bytes:glb.length,nodes:json.nodes.map(n=>n.name)},records};
fs.writeFileSync(path.join(dir,'faithful-test-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,records:undefined}))
