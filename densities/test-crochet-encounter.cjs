/* Run with Node from the densities directory: node test-crochet-encounter.cjs */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path');
const sandbox={self:{postMessage(){}},console,performance};vm.createContext(sandbox);
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
vm.runInContext(read('create.js')+'\n'+read('crochet-encounter-core.js')+'\nself.engine=CrochetEncounter;',sandbox);
const E=sandbox.self.engine;
const seeds=Array.from({length:40},(_,i)=>crypto.createHash('sha256').update('uncommitted-thread-test-'+i).digest('hex').slice(0,24));
seeds.push('8708a5661b935e2ee5281d78');
let actions={},glyphs=new Set(),total=0,empty=0,unworked=0,largest=0,voluntary=0;
for(const seed of seeds){
 const r=E.run(seed);let s=E.empty(),withdrawn=new Set();
 assert.equal(r.events.filter(x=>x.mandatory).length,12);
 assert.equal(new Set(r.events.filter(x=>x.mandatory).map(x=>x.who)).size,12);
 for(const e of r.events){
  assert(!withdrawn.has(e.who),'withdrawn LOTS must never return');
  if(!e.return)withdrawn.add(e.who);
  if(!e.mandatory)voluntary++;
  assert.equal(JSON.stringify(E.summary(s)),JSON.stringify(e.before));
  assert.equal(JSON.stringify(E.sense(s)),JSON.stringify(e.observation));
  for(const edit of e.edits){
   if(edit.observation)assert.equal(JSON.stringify(edit.observation),JSON.stringify(E.sense(s)),'per-stitch feedback');
   E.apply(s,edit);
  }
  E.check(s);assert.equal(JSON.stringify(E.summary(s)),JSON.stringify(e.after));
  actions[e.action]=(actions[e.action]||0)+1;
 }
 assert.equal(s.count,r.final.count);assert.equal(E.pattern(s),r.pattern);
 assert.equal(JSON.stringify(E.summary(E.replay(r.events,r.events.length))),JSON.stringify(r.final));
 if(!r.final.count)empty++;
 if(!r.events.some(e=>e.edits.some(x=>x.op==='start')))unworked++;
 largest=Math.max(largest,r.final.count);total+=r.events.length;
 for(const g of Object.keys(r.glyphCount))glyphs.add(g);
}
const nullRun=E.run('8708a5661b935e2ee5281d78');
assert.equal(nullRun.final.count,0);assert(!nullRun.events.some(e=>e.edits.length));
assert.equal(JSON.stringify(nullRun),JSON.stringify(E.run(nullRun.seed)));
assert.equal(glyphs.size,47);
console.log(JSON.stringify({runs:seeds.length,total,voluntary,empty,unworked,largest,glyphs:glyphs.size,actions,checks:'passed'},null,2));

// The round control is a strict ceiling, not a production target.
// Verify live and replayed prefixes, a genuinely full 100-round result,
// a separate high-material result, and the still-untouched thread.
const limitCases=[
 ['05bb5343f3d36272ea2378d8',1],
 ['05bb5343f3d36272ea2378d8',10],
 ['05bb5343f3d36272ea2378d8',30,801],
 ['05bb5343f3d36272ea2378d8',60],
 ['7b3da11449458fb96b820f5c',100,4334,100],
 ['393dc8355b60c8f3722b8401',100,11408,12],
 ['8708a5661b935e2ee5281d78',100,0,0]
];
assert.throws(()=>E.settings(0));assert.throws(()=>E.settings(101));assert.throws(()=>E.settings(50.5));
let sizeResults=[];
for(const [seed,rounds,expectedLoops,expectedRounds] of limitCases){
 const r=E.run(seed,()=>{},{rounds}),s=E.empty(r.limits);
 assert.equal(r.limits.rounds,rounds);
 assert.equal(r.events.filter(e=>e.mandatory).length,12);
 const departed=new Set();
 for(const event of r.events){
  assert(!departed.has(event.who),'withdrawn LOTS returned');
  if(!event.return)departed.add(event.who);
  for(const edit of event.edits){
   if(edit.observation)assert.equal(JSON.stringify(edit.observation),JSON.stringify(E.sense(s)));
   E.apply(s,edit);
   assert(s.rings.length-1<=rounds,'round limit exceeded');
   assert(s.count<=r.limits.stitches,'material limit exceeded');
  }
  E.check(s);
  assert.equal(JSON.stringify(E.summary(s)),JSON.stringify(event.after));
 }
 assert.equal(JSON.stringify(E.summary(E.replay(r.events,r.events.length,r.limits))),JSON.stringify(r.final));
 assert.equal(E.pattern(s),r.pattern);
 if(expectedLoops!==undefined)assert.equal(r.final.count,expectedLoops);
 if(expectedRounds!==undefined)assert.equal(r.final.rounds,expectedRounds);
 if(!r.final.count&&seed==='8708a5661b935e2ee5281d78')assert(!r.events.some(e=>e.edits.length));
 sizeResults.push({roundLimit:rounds,actualRounds:r.final.rounds,loops:r.final.count,encounters:r.events.length});
}
console.log(JSON.stringify({roundControl:sizeResults,checks:'passed'},null,2));
