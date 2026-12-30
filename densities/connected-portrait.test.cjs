const fs=require('fs'),vm=require('vm'),assert=require('assert'),crypto=require('crypto'),path=require('path')
const context=vm.createContext({console,self:{},importScripts:(p)=>vm.runInContext(fs.readFileSync(path.join(__dirname,p),'utf8'),context)})
vm.runInContext(fs.readFileSync(path.join(__dirname,'connected-portrait.js'),'utf8'),context)
const hash=a=>crypto.createHash('sha256').update(a).digest('hex')
function test(seed,subject=true){
 const out=vm.runInContext(`connectedPortrait("${seed}",()=>{},${subject})`,context)
 const {rows,initial,total,final,encounters}=out,first=rows[0]
 assert.equal(encounters.length,12);assert(first.compulsory);assert.equal(first.order.length,12);assert.equal(new Set(first.order.map(o=>o.i)).size,12)
 let field=initial.slice(),M=160*160,steps=[1,-1,160,-160,M,-M],removed=0,retired=new Set()
 for(const o of first.order){
  let a=first.moves[o.i],cut=new Set(a.cut),q=[],seen=new Set()
  assert(a.moved>0);assert.equal(cut.size,a.moved)
  assert(cut.has(a.certificate.opening));assert(cut.has(a.certificate.interior))
  assert(steps.every(d=>field[a.certificate.interior+d]===1))
  for(const id of cut){assert.equal(field[id],1);if(steps.some(d=>field[id+d]!==1)){q.push(id);seen.add(id)}}
  for(let k=0;k<q.length;k++)for(const d of steps){let j=q[k]+d;if(cut.has(j)&&!seen.has(j)){seen.add(j);q.push(j)}}
  assert.equal(seen.size,cut.size)
  for(const id of cut){field[id]=2;removed++}
  for(const r of a.reflection){let s=first.subjectStates[a.i][r.peer],bytes=[...s.tape,s.mem,s.mail,+s.retired];assert.deepEqual(Array.from(r.reading),Array.from({length:8},(_,k)=>subject?bytes[(r.start+k)%35]:0))}
 }
 assert.equal(first.amount,total-removed);assert.equal(first.changes.length,removed)
 for(const row of rows.slice(1)){
  for(const a of row.moves){if(retired.has(a.i))assert.equal(a.mode,3);if(a.mode===3)retired.add(a.i);if(!a.active)assert.equal(a.moved,0)}
  for(const id of row.changes){assert.equal(field[id],1);field[id]=2;removed++}
  assert.equal(row.amount,total-removed);assert.equal(row.moves.reduce((sum,a)=>sum+a.moved,0),row.changes.length)
 }
 assert.equal(hash(field),hash(final))
 return {out,summary:{seed,subject,total,compulsoryRemoved:first.changes.length,connections:first.moves.map(a=>a.moved),rounds:rows.length,removed,remaining:total-removed,termination:rows.at(-1).end,hash:hash(final)}}
}
const seed='000102030405060708090a0b',a=test(seed),b=test(seed)
assert.deepEqual(a.summary,b.summary)
console.log(JSON.stringify(a.summary,null,2))
fs.writeFileSync(path.join(__dirname,'result.json'),JSON.stringify({summary:a.summary,rows:a.out.rows.map(r=>({...r,changes:Array.from(r.changes)}))}))
