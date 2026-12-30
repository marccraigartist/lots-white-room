const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('assert');const ctx=vm.createContext({console});vm.runInContext(fs.readFileSync(__dirname+'/lots47-vm.js','utf8')+'\n'+fs.readFileSync(__dirname+'/garden.js','utf8')+'\nthis.growGarden=growGarden',ctx);
const results=[];for(let i=0;i<(Number(process.argv[2])||12);i++){const seed=crypto.createHash('sha256').update('garden-audit-'+i).digest('hex').slice(0,32),langlands=!!(i%2),r=ctx.growGarden(seed,{langlands});
assert.equal(r.glyphs.length,47);assert.equal(r.nodes[0].parent,-1);assert.equal(r.history[0].batch.length,12);assert(r.summary.encounters.every(x=>x>=1));assert(r.nodes.length<=r.abi.axes&&r.sheets.length<=r.abi.sheets);
for(let n of r.nodes){assert(n.p.every(Number.isFinite));assert(n.parent<n.id);if(n.parent>=0){let p=r.nodes[n.parent];assert(n.born>=p.born);assert(Math.hypot(...n.p.map((x,j)=>x-p.p[j]))>.1);}}
for(let s of r.sheets){assert(s.length>0&&s.width>0);assert(s.parent>=0&&s.parent<r.nodes.length);assert.deepEqual(s.base,r.nodes[s.parent].p);assert(s.born>=r.nodes[s.parent].born);}
if(i<2)assert.equal(JSON.stringify(r),JSON.stringify(ctx.growGarden(seed,{langlands})));
results.push({seed,langlands,...r.summary});console.log(seed,langlands?'ON':'OFF',JSON.stringify(r.summary));}
fs.writeFileSync(__dirname+'/audit.json',JSON.stringify({results},null,2));
