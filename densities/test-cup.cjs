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
let roots={},shapes=new Set(),traces=new Set(),minGlyph=47,maxGlyph=0,maxPaths=0,minPaths=99,seeds=[]
for(let n=0;n<36;n++){
 const index=n%12,p=papers[index],seed=crypto.createHash('sha256').update('paper-cup-'+n).digest('hex').slice(0,24)
 worker.input={seed,p};vm.runInContext('self.onmessage({data:input})',worker)
 assert(!result.error,result.error);assert.equal(result.encounters.length,12);assert.equal(new Set(result.deck).size,12)
 minGlyph=Math.min(minGlyph,result.glyphs.length);maxGlyph=Math.max(maxGlyph,result.glyphs.length)
 browser.input={p,result,seed};let g=vm.runInContext('(()=>{let d=designCup(input.p,input.result,input.seed);return {d,trace:fracture(input.p,input.result,input.seed,d.root),mesh:geometry(d)}})()',browser)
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
console.log(JSON.stringify({runs:36,integratedHandleChecks:36,distinctShapes:shapes.size,distinctTraces:traces.size,stableRoots:Object.keys(roots).length,minGlyph,maxGlyph,minPaths,maxPaths,seeds},null,2))
