const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const ctx=vm.createContext({self:{},console});for(const f of ['lots47-vm.js','ecosystem.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
function run(seed,rounds){return vm.runInContext('runEcosystem('+JSON.stringify(seed)+',{rounds:'+rounds+'})',ctx).summary}
for(let i=24;i<2024;i++){
 const seed=crypto.createHash('sha256').update('unwritten-biosphere:'+i).digest('hex').slice(0,24);
 const early=run(seed,6); if(early.cellAdditions||early.totalBirths)continue;
 const s=run(seed,64);
 if(!s.cellAdditions&&!s.totalBirths){console.log(JSON.stringify({i,seed,summary:s}));fs.writeFileSync('zero-witness.json',JSON.stringify({i,seed,summary:s},null,2));break}
 if(i%100===0)console.log(i);
}
