const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const ctx=vm.createContext({console});vm.runInContext(fs.readFileSync(__dirname+'/lots47-vm.js','utf8')+'\n'+fs.readFileSync(__dirname+'/life.js','utf8')+'\nthis.runLife=runLife',ctx);
const count=+process.argv[2]||8,results=[];let example=null;
for(let i=0;i<count;i++){
 let seed=crypto.createHash('sha256').update('a-life-audit-'+i).digest('hex').slice(0,24),langlands=!!(i%2),r=ctx.runLife(seed,{langlands});
 assert.equal(r.glyphs.length,47);assert.equal(r.frames[0].live,2);assert.equal(r.frames[1].encounters.length,12);assert(r.summary.encounters.every(n=>n>=1));assert.equal(r.summary.finalLive,0);assert.equal(r.frames.at(-1).cells.length,0);assert(r.summary.extinction!==null);assert(r.summary.peak<=r.abi.cap);assert(r.summary.deaths===r.summary.divisions+2);
 for(const f of r.frames){assert(f.live<=r.abi.cap);assert(f.nutrient>=0&&f.nutrient<=1);assert(f.remaining>=0);for(const c of f.cells){for(const n of [c.x,c.y,c.mass,c.energy,c.phase,c.shape])assert(Number.isFinite(n));assert(c.mass>0&&c.energy>=0&&c.energy<=1&&c.phase>=0&&c.phase<=1);}}
 for(const e of r.events.filter(e=>e.type==='division')){assert(Math.abs(e.childMasses[0]+e.childMasses[1]-e.mass)<1e-9);for(let j=0;j<2;j++){let b=Buffer.from(e.parentLaw,'hex');for(let edit of e.edits[j]){assert.equal(b[edit.index],edit.from);b[edit.index]=edit.to;}assert.equal(b.toString('hex'),e.daughterLaws[j]);}}
 if(i<2){let repeat=ctx.runLife(seed,{langlands});assert.equal(JSON.stringify(r),JSON.stringify(repeat));}
 results.push({seed,langlands,...r.summary});console.log(seed,langlands?'ON':'OFF',JSON.stringify(r.summary));
}
fs.writeFileSync(__dirname+'/audit.json',JSON.stringify({tests:count,results},null,2));
