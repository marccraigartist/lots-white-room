const fs=require('fs'),vm=require('vm'),assert=require('assert'),crypto=require('crypto'),zlib=require('zlib');
global.self=global;global.importScripts=(...ff)=>ff.forEach(f=>vm.runInThisContext(fs.readFileSync(f,'utf8')));vm.runInThisContext(fs.readFileSync('jewellery-living-worker.js','utf8'));const T=vm.runInThisContext('Territory');
const counts={rooms:0,events:0,pairs:0,firstContributions:0,certifiedVersions:0,certifiedChords:0,rejected:0};
for(let z of ['neck','hand','arm','ear','head']){
 T.setData(JSON.parse(zlib.gunzipSync(fs.readFileSync('human-'+z+'.json.gz'))));
 for(let n=0;n<10;n++){
  const seed=crypto.createHash('sha256').update(n?'collective-'+z+n:'collective-'+z).digest('hex').slice(0,24),K=n===0?.55:n/10,x=livingJewelleryRun(seed,K,true,z),parts=T.body(K,11,z),seen=new Set(),pairs=new Map();
  assert.equal(x.events.length,144);assert.equal(x.sources.length,12);assert.equal(new Set(x.sources.map(s=>s.blob)).size,12);assert(x.sources.every(s=>s.contributions>=1));
  const first=x.events.filter(e=>e.round===1);assert.equal(first.length,12);assert.equal(first.at(-1).state.edges.length,12);
  for(const ev of x.events){
    if(ev.round){let k=[ev.lot,ev.peer].sort((a,b)=>a-b).join(':');pairs.set(k,(pairs.get(k)||0)+1)}
    assert.equal(ev.state.active,12);
    let edges=ev.state.edges;assert.equal(edges.reduce((s,e)=>s+e.units,0)+ev.state.metal,180);assert(ev.state.metal>=0);
    if(edges.length){let nodes=new Set([edges[0].a.node]);for(let j=0;j<edges.length;j++)for(let e of edges)if(nodes.has(e.a.node)||nodes.has(e.b.node)){nodes.add(e.a.node);nodes.add(e.b.node)}assert(edges.every(e=>nodes.has(e.a.node)&&nodes.has(e.b.node)))}
    for(const e of edges){let k=JSON.stringify(e);if(seen.has(k))continue;assert(T.certify(e,parts),'uncertified geometry '+z+' '+seed);seen.add(k);counts.certifiedVersions++;counts.certifiedChords+=T.materialRings(e,parts).path.length-1}
  }
  assert.equal(pairs.size,66);assert([...pairs.values()].every(v=>v===2));
  counts.rooms++;counts.events+=x.events.length;counts.pairs+=pairs.size;counts.firstContributions+=12;counts.rejected+=x.geometry.rejected;console.log(z,n,x.final.edges.length,JSON.stringify(counts));
 }
}
console.log(JSON.stringify(counts,null,2));
