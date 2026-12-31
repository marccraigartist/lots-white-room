/* Paper-to-clay and one compulsory encounter per LOT. Same canonical VM as
   the vase; this edition deliberately fixes the material rule to black inlay. */
importScripts('create.js','tree12.js')
self.onmessage=({data:{seed,p}})=>{
 try{
 const clay=p.sig.map(([len,code,degree,factor],i)=>{
  const a=artist(code,i),b=p.sig[(i+11)%12],c=p.sig[(i+1)%12]
  const h=Math.round(127*(1+Deal12.pulse(i,code,b[1],c[1])))
  return execute(bootstrap(a),[len&255,code,degree,Math.round(factor*97)&255,h,b[1],c[1],i]).r
 })
 const deck=Deal12.order(seed),agents=seed.match(/../g).map((s,i)=>{let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);return a})
 const prior=agents.map(a=>a.memory),glyphs=new Set()
 let encounters=agents.map((a,i)=>{
  const left=prior[(i+11)%12],right=prior[(i+1)%12],rule=deck[i]
  let w=Deal12.pulse(rule,a.memory,left,right),h=Math.round(127*(1+w))
  let r=execute(a.tape,[h,left,right,clay[i][0],clay[i][1],a.goal,a.memory,i])
  const used=new Set();r.steps.forEach(s=>s.path.forEach(o=>{let g=language.names[o.g];glyphs.add(g);used.add(g)}))
  return {lot:i+1,rule,w,glyphs:[...used].sort(),signal:r.r[5],memory:crossWord(a.memory,r.r[3]),values:r.r.concat(r.stream,r.next).slice(0,24)}
 })
 postMessage({clay,deck,encounters,glyphs:[...glyphs].sort()})
 }catch(e){postMessage({error:String(e.stack||e)})}
}
