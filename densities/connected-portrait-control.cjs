const fs=require('fs'),vm=require('vm'),path=require('path'),crypto=require('crypto')
const dir=__dirname
const context=vm.createContext({console,self:{},importScripts:p=>vm.runInContext(fs.readFileSync(path.join(dir,p),'utf8'),context)})
let source=fs.readFileSync(path.join(dir,'connected-portrait.js'),'utf8')
let key='round,subject?1:0,12'
if(!source.includes(key))throw Error('Cannot isolate the subject input flag')
source=source.replace(key,'round,1,12') // Keep commission flag identical for both; mask only reads.
vm.runInContext(source,context)
const seed='000102030405060708090a0b'
function compare(real){
 const r=vm.runInContext(`connectedPortrait("${seed}",()=>{},${real})`,context)
 let steps=[]
 for(const o of r.rows[0].order){let a=r.rows[0].moves[o.i];steps.push({name:'Connection '+(steps.length+1),actor:o.i,changes:a.cut})}
 for(const row of r.rows.slice(1))steps.push({name:'Voluntary '+(row.round-1),changes:Array.from(row.changes)})
 return {seed,real,total:r.total,remaining:r.rows.at(-1).amount,end:r.rows.at(-1).end,steps,hash:crypto.createHash('sha256').update(r.final).digest('hex'),initial:r.initial.reduce((n,v)=>n+(v===1),0)}
}
for(const real of [true,false]){
 try{const r=compare(real);fs.writeFileSync(path.join(__dirname,real?'real.json':'masked.json'),JSON.stringify(r));console.log(JSON.stringify({...r,steps:r.steps.map(s=>({...s,changes:s.changes.length}))},null,2))}
 catch(e){console.error('Failed',real,e.message);process.exitCode=1}
}
