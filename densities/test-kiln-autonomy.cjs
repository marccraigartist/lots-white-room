const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
process.chdir(__dirname)
const papers=JSON.parse(fs.readFileSync('museum-autonomy.html','utf8').split('const papers=')[1].split('papers.forEach')[0].trim())
const sandbox=vm.createContext({console,self:{},postMessage:()=>{}})
sandbox.importScripts=(...paths)=>paths.forEach(p=>vm.runInContext(fs.readFileSync(p,'utf8'),sandbox,{filename:p}))
vm.runInContext(fs.readFileSync('kiln-autonomy.js','utf8'),sandbox)
let totals={},exact=0,pcount=0,min=1e9,max=0,minGlyph=47,noMark=0
const distinct=new Set()
let seeds=[]
for(let i=0;i<36;i++){
 const seed=require('crypto').createHash('sha256').update('LOTS47-autonomy-test-'+i).digest('hex').slice(0,24),index=i%12
 const input={seed,p:papers[index],index}
 sandbox.input=input
 let r=vm.runInContext('freeEncounter(input)',sandbox)
 assert.equal(r.encounters.length,12);assert.equal(new Set(r.deck).size,12);assert.equal(new Set(r.encounters.map(x=>x.rule)).size,12)
 assert(r.events.length<=192)
 let growth=r.events.filter(x=>x.node!==undefined&&x.from!==undefined).length
 min=Math.min(min,growth);max=Math.max(max,growth);minGlyph=Math.min(minGlyph,r.glyphs.length)
 r.events.forEach(x=>{totals[x.kind]=(totals[x.kind]||0)+1;assert(x.alternatives.length>=3);assert(x.alternatives[x.selected].kind===x.kind);assert.equal(x.alternatives[x.selected].privatePriority,Math.min(...x.alternatives.map(a=>a.privatePriority)));if(x.from!==undefined&&x.node!==undefined)assert(x.from<x.node);if(x.target!==undefined)assert(x.target<x.node)})
 pcount+=r.proposals.length;exact+=r.proposals.filter(q=>q.error===0).length
 noMark+=r.agents.filter(a=>!r.events.some(e=>e.lot===a.lot&&e.node!==undefined&&e.from!==undefined)).length
 distinct.add(JSON.stringify(r.events.map(e=>[e.lot,e.kind,e.node,e.target,e.genes])))
 seeds.push({seed,index,growth,events:r.events.length,retired:r.agents.filter(a=>!a.active).length,joins:r.events.filter(e=>e.target!==undefined&&e.kind==='Join').length})
 if(i===0){let again=vm.runInContext('freeEncounter(input)',sandbox);assert.equal(JSON.stringify(r),JSON.stringify(again));
 }
 if(index<10){sandbox.input={...input,p:{...input.p,fix:input.p.pool.length?input.p.pool.find(x=>x!==input.p.fix):'9'.repeat(input.p.fix.length)}};let altered=vm.runInContext('freeEncounter(input)',sandbox);assert.equal(JSON.stringify(r.events),JSON.stringify(altered.events));assert.equal(JSON.stringify(r.nodes),JSON.stringify(altered.nodes));assert.equal(JSON.stringify(r.agents),JSON.stringify(altered.agents));}
}
console.log(JSON.stringify({runs:36,distinct:distinct.size,totals,exact,pcount,min,max,minGlyph,noMark,seeds},null,2))

