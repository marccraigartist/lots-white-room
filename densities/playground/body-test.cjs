const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const dir=__dirname,release=fs.existsSync(path.join(dir,'play-engine.js'))?dir:path.join(dir,'../release');
const root=fs.existsSync(path.join(dir,'../create.js'))?path.join(dir,'../create.js'):path.join(dir,'../../create.js');
const ctx=vm.createContext({self:{},TextEncoder,postMessage(){},importScripts(){vm.runInContext(fs.readFileSync(root,'utf8'),ctx)}});
for(let f of ['play-engine.js','model.js'])vm.runInContext(fs.readFileSync(path.join(release,f),'utf8'),ctx);
for(let f of ['body.js','body-export.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),ctx);
const cases=[];
for(let seed of ['00112233445566778899aabb','0123456789abcdef01234567','fedcba9876543210abcdef12','123456789012345678901234','aaaaaaaaaaaaaaaaaaaaaaaa']) {
 ctx.seed=seed;
 let records=vm.runInContext(`(()=>{let seed=${JSON.stringify(seed)},r=PlayEngine.simulate(seed,24),result=[];
 for(let cycle of [0,1,12,24]){let g=PlayModel.graph(r,cycle),original=JSON.stringify(g),edge=new Set(g.edges.flatMap(e=>[PlayModel.key(e.a)+'|'+PlayModel.key(e.b),PlayModel.key(e.b)+'|'+PlayModel.key(e.a)])),v=new Set(g.vertices.map(PlayModel.key));
 for(let p=0;p<6;p++){let b=PlayBody.build(g,p,seed),same=JSON.stringify(g)===original,det=JSON.stringify(b)===JSON.stringify(PlayBody.build(g,p,seed)),anchors=b.stations.every(s=>v.has(s.id)),paths=b.links.every(l=>l.sourcePath.length===l.sourceLength+1&&PlayModel.key(l.sourcePath[0])===b.stations[l.a].id&&PlayModel.key(l.sourcePath.at(-1))===b.stations[l.b].id&&l.sourcePath.slice(1).every((q,i)=>edge.has(PlayModel.key(l.sourcePath[i])+'|'+PlayModel.key(q)))),tree=b.links.length===Math.max(0,b.stations.length-1),finite=b.mesh.faces.every(f=>f.p.flat().every(Number.isFinite))&&b.mesh.lines.every(l=>[...l.a,...l.b,l.r].every(Number.isFinite));
 let glb=null;if(b.stations.length&&p===0&&cycle===24)glb=PlayBodyGLB.glb(b.mesh);result.push({cycle,p,stations:b.stations.length,links:b.links.length,same,det,anchors,paths,tree,finite,glb});}
 }return result})()`,ctx);
 for(let row of records){for(let k of ['same','det','anchors','paths','tree','finite'])assert(row[k],seed+' '+row.cycle+' '+row.p+' '+k);
 if(row.glb){let buf=Buffer.from(row.glb);assert.equal(buf.readUInt32LE(0),0x46546c67);assert.equal(buf.readUInt32LE(8),buf.length);let n=buf.readUInt32LE(12),json=JSON.parse(buf.subarray(20,20+n).toString());assert(json.meshes[0].primitives.length);assert.equal(json.buffers[0].byteLength,buf.length-28-n);
 for(let p of json.meshes[0].primitives){let a=json.accessors[p.attributes.POSITION],norm=json.accessors[p.attributes.NORMAL],ix=json.accessors[p.indices];assert.equal(a.count,norm.count);assert(ix.count%3===0);assert(a.min.every(Number.isFinite)&&a.max.every(Number.isFinite));}row.glbBytes=buf.length;
 }delete row.glb;
 }
 cases.push({seed,records});
}
const report={scope:'Five 24-cycle native runs; six projections at four growth stages. Exact source anchors, path adjacency, path length, unchanged source, repeatability, tree edge count, finite coordinates, GLB containers. No engineering or safety validation.',cases:cases.length,configurations:cases.reduce((a,c)=>a+c.records.length,0),passed:true,results:cases.map(c=>({seed:c.seed,final:c.records.filter(r=>r.cycle===24)}))};
fs.writeFileSync(path.join(dir,'body-test-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({cases:report.cases,configurations:report.configurations,passed:true}));
