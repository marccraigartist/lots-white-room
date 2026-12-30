const fs=require('fs'),vm=require('vm'),assert=require('assert'),crypto=require('crypto'),path=require('path')
const context=vm.createContext({console,self:{},importScripts:(p)=>vm.runInContext(fs.readFileSync(path.join(__dirname,p),'utf8'),context)})
vm.runInContext(fs.readFileSync(path.join(__dirname,'self-portrait.js'),'utf8'),context)
const hash=a=>crypto.createHash('sha256').update(a).digest('hex')
function run(seed,subject=true){
 const out=vm.runInContext(`selfPortrait("${seed}",()=>{},${subject})`,context)
 let {rows,initial,encounters,total,final}=out
 assert.equal(encounters.length,12);assert.equal(initial.reduce((a,b)=>a+(b===1),0),total)
 assert.equal(rows[0].moves.filter(m=>m.mode===2).length,0)
 let seen=new Set(),retired=new Set(),messages=0,encounterCount=12
 for(const row of rows){
  assert.equal(row.moves.length,12)
  for(const a of row.moves){
   assert.equal(a.reflection.length,a.retiredBefore?0:4)
   for(const r of a.reflection){
    const s=row.subjectState[r.peer],bytes=[...s.tape,s.mem,s.mail,+s.retired]
    assert.deepEqual(Array.from(r.reading),Array.from({length:8},(_,k)=>subject?bytes[(r.start+k)%35]:0))
   }
   if(retired.has(a.i))assert.equal(a.mode,3)
   if(a.mode===3)retired.add(a.i)
   if(!a.active){assert.equal(a.moved,0);assert.equal(a.sent.length,0)}
   if(a.mode===2)encounterCount++
   messages+=a.sent.length
  }
  for(const id of row.changes){assert.equal(initial[id],1);assert(!seen.has(id));seen.add(id);assert.equal(final[id],2)}
  assert.equal(total-seen.size,row.amount)
  assert.equal(row.moves.reduce((sum,a)=>sum+a.moved,0),row.changes.length)
 }
 for(let i=0;i<final.length;i++)assert.equal(final[i],seen.has(i)?2:initial[i])
 const last=rows.at(-1),summary={seed,subject,total,rounds:rows.length,remaining:last.amount,removed:seen.size,termination:last.end,messages,encounters:encounterCount,retired:retired.size,hash:hash(final)}
 return {summary,out}
}
const seed='000102030405060708090a0b',a=run(seed),b=run(seed),c=run(seed,false)
assert.deepEqual(a.summary,b.summary);assert.notEqual(a.summary.hash,c.summary.hash)
console.log(JSON.stringify([a.summary,c.summary],null,2))
fs.writeFileSync(path.join(__dirname,'first-run.json'),JSON.stringify({summary:a.summary,encounters:a.out.encounters,history:a.out.rows.map(r=>({...r,changes:Array.from(r.changes)}))}))
