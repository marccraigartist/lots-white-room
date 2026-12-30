const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const cx=vm.createContext({self:{},console});vm.runInContext(fs.readFileSync(__dirname+'/create.js','utf8'),cx);vm.runInContext(fs.readFileSync(__dirname+'/emergent-worker.js','utf8')+'\nthis.E=E',cx);const E=cx.E;
const report=[];
for(const seed of ['first encounter','second encounter','third encounter']){
 let S=E.create(seed), before=JSON.stringify(S), baseline=E.stats(E.probe(S)); assert.equal(JSON.stringify(S),before,'probes must not learn');let rounds=[];
 let panel=null;
 for(let i=1;i<=12;i++){let old=S.agents.map(a=>a.tape.join(',')),r=E.round(S,i===7?'threshold':'',144);
 assert.equal(S.round,i);assert.equal(r.events.length,144);assert.equal(r.probes.length,96);assert.ok(r.events.every(e=>!E.held(e.target)));assert.ok(r.probes.every(e=>E.held(e.target)));
 for(let a of S.agents){assert.equal(a.sent,i*12);assert.equal(a.tape.length,32)}
 assert.ok(S.agents.some((a,j)=>a.tape.join(',')!==old[j]));
 for(const e of [...r.events,...r.probes]){assert.ok(e.options.includes(e.target)&&e.options.includes(e.guess)&&e.options.includes(e.echo));assert.ok(e.msg.every(g=>g>=0&&g<47));assert.ok(e.reply.every(g=>g>=0&&g<47));}
 let newPanel=JSON.stringify(r.probes.map(e=>[e.s,e.l,e.target,e.options]));
 if(panel)assert.equal(panel,newPanel);panel=newPanel;
 rounds.push({round:i,K:r.K,training:r.training,test:r.test})
 }
 assert.ok(rounds.at(-1).test.success>baseline.success+.25);
 report.push({seed,baseline,rounds,learned:E.lexicon(S).filter(x=>x.evidence.length).length})
}
let a=E.create('control'),b=E.create('control'),c=E.create('control');let ar=E.round(a,'',24),br=E.round(b,'',24),cr=E.round(c,'stone',24);assert.equal(JSON.stringify(ar),JSON.stringify(br));assert.notEqual(JSON.stringify(ar),JSON.stringify(cr));
fs.writeFileSync(__dirname+'/emergent-results.json',JSON.stringify({protocol:'12-agent LOTS47 contrastive naming experiment v1',report},null,2));
for(let r of report){console.log(r.seed,'baseline',r.baseline.success,'last trained',r.rounds.at(-1).training.success,'held out',r.rounds.at(-1).test.success,'random',r.rounds.at(-1).test.random,'permuted',r.rounds.at(-1).test.shuffled,'learned',r.learned);}
console.log('All assertions passed.')
