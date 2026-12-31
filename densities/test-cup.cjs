const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto')
process.chdir(__dirname)
const papers=JSON.parse(fs.readFileSync('broken-cup.html','utf8').split('const papers=')[1].split('papers.forEach')[0].trim())
let result;const worker=vm.createContext({self:{},console,postMessage:x=>{result=x}})
worker.importScripts=(...p)=>p.forEach(p=>vm.runInContext(fs.readFileSync(p,'utf8'),worker,{filename:p}))
vm.runInContext(fs.readFileSync('cup-kiln.js','utf8'),worker)
let ids={},dummy=()=>({children:[],classList:{toggle(){}},add(){},style:{}}),canvas={getContext:()=>null}
const document={getElementById:id=>ids[id]??=dummy(),querySelector:()=>canvas}
let browser=vm.createContext({document,Option:function(){},console})
let code=fs.readFileSync('broken-cup.html','utf8').split('<script>')[1].split('</script>')[0]
code=code.slice(0,code.indexOf('onhashchange=start;onresize='))
vm.runInContext(code,browser)
let roots={},shapes=new Set(),traces=new Set(),minGlyph=47,maxGlyph=0,maxPaths=0,minPaths=99,seeds=[],checkpointChecks=0
for(let n=0;n<36;n++){
 const index=n%12,p=papers[index],seed=crypto.createHash('sha256').update('paper-cup-'+n).digest('hex').slice(0,24)
 worker.input={seed,p};vm.runInContext('self.onmessage({data:input})',worker)
 assert(!result.error,result.error);assert.equal(result.encounters.length,12);assert.equal(new Set(result.deck).size,12);assert(result.encounters.every(e=>e.glyphs.length>0));assert.equal(new Set(result.encounters.flatMap(e=>e.glyphs)).size,result.glyphs.length)
 minGlyph=Math.min(minGlyph,result.glyphs.length);maxGlyph=Math.max(maxGlyph,result.glyphs.length)
 browser.input={p,result,seed};let g=vm.runInContext('(()=>{let d=designCup(input.p,input.result,input.seed);return {d,trace:fracture(input.p,input.result,input.seed,d.root),mesh:geometry(d)}})()',browser)
 // The timestamp field is rooted in the documented paper fault.
 const rootPoints=g.trace.paths.filter(path=>path[0].t===0)
 assert(rootPoints.length>=1&&rootPoints.length<=g.trace.primary)
 assert(rootPoints.every(path=>path[0].x===g.d.root.u*g.trace.W&&path[0].y===(1-g.d.root.v)*g.trace.H))
 for(const path of g.trace.paths){
  assert(path.every((q,i)=>Number.isFinite(q.t)&&q.t>=0&&(i===0||q.t>=path[i-1].t)))
  if(path[0].t>0)assert(g.trace.paths.some(parent=>parent!==path&&parent.some(q=>q.x===path[0].x&&q.y===path[0].y&&q.t===path[0].t)))
 }
 assert.equal(g.trace.duration,Math.max(1,...g.trace.paths.map(x=>x.at(-1).t)))
 // For one seed per paper, check all 12 true input checkpoints share the
 // original topology and that each LOT introduces a real geometric change.
 if(n<12){
  let prev=null
  for(let stage=0;stage<=12;stage++){
   browser.stage=stage
   const frame=vm.runInContext('(()=>{design=designCup(input.p,input.result,input.seed);return geometry(designCup(input.p,input.result,input.seed,stage))})()',browser)
   for(let k=0;k<frame.length;k++){
    assert.equal(frame[k].vertices.length,g.mesh[k].vertices.length);assert(frame[k].vertices.every(Number.isFinite))
    assert.equal(Buffer.from(frame[k].indices.buffer).compare(Buffer.from(g.mesh[k].indices.buffer)),0)
   }
   if(prev)assert(frame.some((m,i)=>Buffer.from(m.vertices.buffer).compare(Buffer.from(prev[i].vertices.buffer))!==0))
   if(stage===12)for(let k=0;k<frame.length;k++)assert.equal(Buffer.from(frame[k].vertices.buffer).compare(Buffer.from(g.mesh[k].vertices.buffer)),0)
   checkpointChecks++;prev=frame
  }
 }
 let r=JSON.stringify(g.d.root)
 if(roots[index])assert.equal(roots[index],r);else roots[index]=r
 assert.equal(g.d.root.v,p.y)
 assert(g.trace.paths.length>=2);assert(g.trace.paths.every(x=>x.length>1&&x.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)&&q.w>0&&q.y>=0&&q.y<=g.trace.H)))
 assert(g.mesh.length===5);assert(g.mesh.every(m=>m.vertices.every(Number.isFinite)&&m.indices.every(i=>i<m.vertices.length/8)))
 // Each attachment ring is an actual shared, consistently oriented mesh boundary.
 const mesh=g.mesh[0],edgeMap=new Map(),adj=new Map()
 for(let j=0;j<mesh.indices.length;j+=3){
  const tri=Array.from(mesh.indices.slice(j,j+3))
  for(let k=0;k<3;k++){
   const a=tri[k],b=tri[(k+1)%3],key=[Math.min(a,b),Math.max(a,b)].join(',')
   if(!edgeMap.has(key))edgeMap.set(key,[])
   edgeMap.get(key).push({a,b,tube:tri.some(i=>i>=mesh.bodyVertexCount)})
   if(!adj.has(a))adj.set(a,new Set())
   if(!adj.has(b))adj.set(b,new Set())
   adj.get(a).add(b);adj.get(b).add(a)
  }
 }
 assert.equal(mesh.welds.length,2)
 for(const ring of mesh.welds)for(let k=0;k<ring.length;k++){
  const a=ring[k],b=ring[(k+1)%ring.length],edges=edgeMap.get([Math.min(a,b),Math.max(a,b)].join(','))
  assert.equal(edges.length,2);assert.notEqual(edges[0].tube,edges[1].tube)
  assert.equal(edges[0].a,edges[1].b);assert.equal(edges[0].b,edges[1].a)
 }
 const visited=new Set(),stack=[adj.keys().next().value]
 while(stack.length){let i=stack.pop();if(visited.has(i))continue;visited.add(i);for(const j of adj.get(i))if(!visited.has(j))stack.push(j)}
 assert.equal(visited.size,adj.size)
 let trace=JSON.stringify(g.trace.paths),shape=JSON.stringify([g.d.h,g.d.R,g.d.foot,g.d.lip,g.d.belly,g.d.curve,g.d.wall])
 shapes.add(shape);traces.add(trace);maxPaths=Math.max(maxPaths,g.trace.paths.length);minPaths=Math.min(minPaths,g.trace.paths.length)
 seeds.push({index,seed,paths:g.trace.paths.length,height:g.d.h,radius:g.d.R,root:g.d.root})
 if(n===0){let again=vm.runInContext('(()=>{let d=designCup(input.p,input.result,input.seed);return fracture(input.p,input.result,input.seed,d.root)})()',browser);assert.equal(JSON.stringify(again.paths),trace)}
}
const schedule=vm.runInContext('({start:timeline(0),lots:Array.from({length:12},(_,i)=>timeline(CLAY_TIME+(i+.5)*LOT_TIME)),cup:timeline(FORM_END+.5),crackA:timeline(REST_END+.5),crackB:timeline(CRACK_END-.5),open:timeline(CRACK_END+.5),fillA:timeline(CRACK_END+1.5),fillB:timeline(FILL_END-.1),end:timeline(STORY_END)})',browser)
assert.equal(schedule.start.phase,'clay')
assert(schedule.lots.every((x,i)=>x.phase==='lot'&&x.i===i&&x.cast>i&&x.cast<i+1))
assert.equal(schedule.cup.phase,'cup');assert.equal(schedule.cup.cast,12)
assert(schedule.crackA.crack<schedule.crackB.crack&&schedule.crackB.fill===-1)
assert.equal(schedule.open.crack,1);assert.equal(schedule.open.fill,-1)
assert(schedule.fillA.fill<schedule.fillB.fill&&schedule.fillB.crack===1)
assert.equal(schedule.end.fill,1);assert.equal(schedule.end.cast,12)
console.log(JSON.stringify({runs:36,integratedHandleChecks:36,checkpointChecks,rootedArrivalChecks:36,storyTimelineChecks:1,distinctShapes:shapes.size,distinctTraces:traces.size,stableRoots:Object.keys(roots).length,minGlyph,maxGlyph,minPaths,maxPaths,seeds},null,2))
