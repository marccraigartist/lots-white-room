const fs=require('fs'),vm=require('vm'),zlib=require('zlib'),crypto=require('crypto'),assert=require('assert');
global.self=global;global.importScripts=(...f)=>f.forEach(x=>vm.runInThisContext(fs.readFileSync(x,'utf8'),{filename:x}));vm.runInThisContext(fs.readFileSync('jewellery-alchemy-worker.js','utf8'));const T=vm.runInThisContext('Territory');
const byZone=process.argv[2]?[process.argv[2]]:['neck','ear','head','hand','arm'];
let rooms=0,events=0,versions=0,chords=0,anchors=[],rings=[],rejects=0;
for(let z of byZone){T.setData(JSON.parse(zlib.gunzipSync(fs.readFileSync('human-'+z+'.json.gz'))));for(let i=0;i<3;i++){
 const seed=i===0?'76813480d0897e502c614991':crypto.createHash('sha256').update('alchemy-fitting-'+z+i).digest('hex').slice(0,24),K=i===0?.55:i===1?.26:.86,now=Date.now();
 const x=livingJewelleryRun(seed,K,true,z),parts=T.body(K,11,z),seen=new Set(),pairs=new Map();assert.equal(x.events.length,144);assert.equal(x.sources.length,12);assert.equal(new Set(x.sources.map(s=>s.blob)).size,12);assert(x.sources.every(s=>s.contributions>=1));assert.equal(new Set(x.sources.map(s=>s.morphology)).size,12);assert.equal(new Set(x.final.edges.map(e=>e.morph.own)).size,12);
 for(let ev of x.events){if(ev.round){let k=[ev.lot,ev.peer].sort((a,b)=>a-b).join(':');pairs.set(k,(pairs.get(k)||0)+1)}
  const edges=ev.state.edges;assert.equal(edges.reduce((s,e)=>s+e.units,0)+ev.state.metal,180);assert.equal(ev.state.active,12);
  if(edges.length){const nodes=new Set([edges[0].a.node]);for(let j=0;j<edges.length;j++)for(let e of edges)if(nodes.has(e.a.node)||nodes.has(e.b.node)){nodes.add(e.a.node);nodes.add(e.b.node)}assert(edges.every(e=>nodes.has(e.a.node)&&nodes.has(e.b.node)))}
  for(let e of edges){let key=JSON.stringify(e);if(seen.has(key))continue;seen.add(key);assert(T.certify(e,parts),'uncertified strand '+z+' '+seed);let m=T.materialRings(e,parts);chords+=m.path.length-1;versions++;}
 }
 assert.equal(pairs.size,66);assert([...pairs.values()].every(v=>v===2));rooms++;events+=144;rejects+=x.geometry.rejected;
 const roomAnchors=[],roomRings=[];for(let e of x.final.edges){let m=T.materialRings(e,parts);for(let j=0;j<m.path.length;j++){let gap=Math.min(...m.rings[j].map(v=>T.exactDistance(v,parts)));assert(gap>=T.CLEAR-1e-6);roomRings.push(gap);if(j===0||j===m.path.length-1)roomAnchors.push(gap)}}
 anchors.push(...roomAnchors);rings.push(...roomRings);roomAnchors.sort((a,b)=>a-b);roomRings.sort((a,b)=>a-b);
 console.log(JSON.stringify({zone:z,seed,events:144,edges:x.final.edges.length,anchorMedian:roomAnchors[Math.floor(roomAnchors.length/2)],ringMedian:roomRings[Math.floor(roomRings.length/2)],rejected:x.geometry.rejected,ms:Date.now()-now}));
 }}
anchors.sort((a,b)=>a-b);rings.sort((a,b)=>a-b);console.log(JSON.stringify({rooms,events,versions,chords,rejects,anchorCount:anchors.length,anchorMedian:anchors[Math.floor(anchors.length/2)],anchorMin:anchors[0],anchorMax:anchors.at(-1),ringCount:rings.length,ringMedian:rings[Math.floor(rings.length/2)]}));
