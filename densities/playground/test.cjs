const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const dir=__dirname,ctx=vm.createContext({self:{},postMessage(){},importScripts(){vm.runInContext(fs.readFileSync(dir+'/../create.js','utf8'),ctx)}});
for(let f of ['play-engine.js','model.js'])vm.runInContext(fs.readFileSync(dir+'/'+f,'utf8'),ctx);
const js=s=>vm.runInContext(s,ctx),json=s=>JSON.parse(JSON.stringify(js(s)));
const testSeeds=['00112233445566778899aabb','000000000000000000000000','ffffffffffffffffffffffff','1234567890abcdefabcdef01','fedcba987654321001234567'];
let report=[];
for(let seed of testSeeds){
 let r=json('PlayEngine.simulate("'+seed+'",24)'),r2=json('PlayEngine.simulate("'+seed+'",24)');assert.equal(JSON.stringify(r),JSON.stringify(r2));
 assert.equal(r.roles.length,12);assert.equal(new Set(r.initial.map(x=>x.kid)).size,12);let compulsory=Array(12).fill(0);
 let live=new Map(),historical=Array.from({length:12},()=>new Set());
 for(let i of r.initial)historical[i.actor].add(i.point.join(','));
 let choices=0,geo=0,optional=0,withdrawals=0,roles=Array(12).fill(0),previous=null;
 for(let e of r.events){if(e.type==='encounter'){if(e.mandatory){compulsory[e.a]++;compulsory[e.b]++}else optional++;previous=e;continue}
  choices++;roles[e.actor]++;if(e.choice==='stop')withdrawals++;assert.equal(e.selected,e.candidates.reduce((n,c,i,a)=>c.score<a[n].score?i:n,0));
  assert(e.candidates.every(c=>Number.isInteger(c.roleSignal)&&c.roleSignal>=0&&c.roleSignal<256));if(!e.accepted)assert.equal(e.add.length+e.remove.length,0);if(e.choice==='join'&&e.accepted)assert(previous&&previous.a===e.actor&&previous.b===e.peer&&previous.acceptA&&previous.acceptB);
  for(let x of e.add){assert.equal(x.a.reduce((s,a,i)=>s+Math.abs(a-x.b[i]),0),1);assert([...x.a,...x.b].every(v=>Number.isInteger(v)&&Math.abs(v)<=256));const owners=live.get(x.key)||new Set();assert(!owners.has(e.actor));owners.add(e.actor);live.set(x.key,owners);historical[e.actor].add(x.a.join(','));historical[e.actor].add(x.b.join(','));geo++}
  for(let k of e.remove){assert(live.get(k)?.has(e.actor));live.get(k).delete(e.actor);if(!live.get(k).size)live.delete(k)}
 }
 assert(compulsory.every(n=>n===1));assert(roles.every(n=>n>0));ctx.r=r;const g=json('PlayModel.graph(r)'),a=json('PlayModel.chooseProjection(PlayModel.graph(r))');assert.equal(g.edges.length,live.size);assert(g.cycles>=0);assert(a.options.every(s=>Number.isInteger(s.crossingPairs)&&Number.isInteger(s.vertexCoincidencePairs)));
 for(let s of a.options)assert(a.options[a.best].vertexCoincidencePairs+a.options[a.best].crossingPairs+a.options[a.best].overlapPairs<=s.vertexCoincidencePairs+s.crossingPairs+s.overlapPairs);
 report.push({seed,cycles:r.cycles,glyphs:r.glyphs.length,choices,edgeAdditions:geo,edges:g.edges.length,vertices:g.vertices.length,components:g.components,loops:g.cycles,faces:g.faces.length,optional,withdrawals,projection:a.best,screen:a.options[a.best]});
}
const ix=(a,b,c,d)=>js('PlayModel.intersection('+[a,b,c,d].map(JSON.stringify).join(',')+')');
assert.equal(ix([0,0,0],[4,0,0],[2,-2,0],[2,2,0]),'point');assert.equal(ix([0,0,0],[4,0,0],[2,-2,1],[2,2,1]),null);assert.equal(ix([0,0,0],[4,0,0],[2,0,0],[6,0,0]),'overlap');assert.equal(ix([0,0,0],[4,0,0],[4,0,0],[6,0,0]),'point');assert.equal(ix([0,0,0],[4,0,0],[0,1,0],[4,1,0]),null);
console.log(JSON.stringify({runs:report.map(({screen,...r})=>({...r,screen:{...screen,flagged:screen.flagged.length}})),intersectionControls:5,scope:'Finite runtime replay and exact lattice/projection checks; not structural, ergonomic or playground compliance tests.'},null,2));
