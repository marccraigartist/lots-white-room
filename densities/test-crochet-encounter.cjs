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
