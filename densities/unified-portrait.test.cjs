const fs=require('fs'),vm=require('vm'),assert=require('assert'),crypto=require('crypto'),path=require('path')
const ctx=vm.createContext({console,self:{},importScripts:p=>vm.runInContext(fs.readFileSync(path.join(__dirname,p),'utf8'),ctx)})
vm.runInContext(fs.readFileSync(path.join(__dirname,'unified-portrait.js'),'utf8'),ctx)
const seed='000102030405060708090a0b'
const r=vm.runInContext(`unifiedPortrait("${seed}")`,ctx)
const m=r.rows[0],steps=[],N=160,M=N*N,deltas=[1,-1,N,-N,M,-M],f=r.initial.slice()
function checkConnected(field,expected){
 const start=field.indexOf(2);if(expected===0){assert(start===-1);return}
 let q=[start],seen=new Uint8Array(field.length);seen[start]=1
 for(let k=0;k<q.length;k++)for(let d of deltas){let id=q[k]+d;if(!seen[id]&&field[id]===2){seen[id]=1;q.push(id)}}
 assert.equal(q.length,expected)
}
let count=0
for(const o of m.order){
 const a=m.moves[o.i],cut=a.cut;assert(cut.length);assert.equal(a.certificate.reachable,cut.length)
 for(const id of cut){assert.equal(f[id],1);f[id]=2;count++}
 checkConnected(f,count);steps.push({actor:o.i,changes:cut})
 console.log('Connection',o.i+1,cut.length,'total',count)
}
for(const row of r.rows.slice(1)){
 for(const id of row.changes){assert.equal(f[id],1);f[id]=2;count++}
 checkConnected(f,count);steps.push({round:row.round,changes:Array.from(row.changes)})
}
const hash=a=>crypto.createHash('sha256').update(a).digest('hex');assert.equal(hash(f),hash(r.final))
const summary={seed,connections:m.order.length,total:r.total,removed:count,remaining:r.total-count,rounds:r.rows.length,end:r.rows.at(-1).end,components:1,hash:hash(r.final)}
console.log(JSON.stringify(summary,null,2))
fs.writeFileSync(path.join(__dirname,'result.json'),JSON.stringify({summary,steps}))
fs.writeFileSync(path.join(__dirname,'field.bin'),Buffer.from(r.final))
