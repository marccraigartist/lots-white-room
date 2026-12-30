importScripts('create.js')
self.onmessage=({data:{seed,mode,past}})=>{
 const bytes=s=>s.match(/../g).map(h=>parseInt(h,16)),ancestry=past?bytes(past):[]
 const people=bytes(seed).map((m,i)=>{
 let a=artist(ancestry.reduce((v,b,j)=>j%12===i?crossWord(v,b):v,m),i)
 a.tape=bootstrap(a);a.x=(i%4)*64+32;a.y=Math.floor(i/4)*84+43;a.active=true;a.last=0
 return a
 })
 let marks=[],lex=[],rounds=0
 for(let r=0;r<24;r++){
 let start=marks.length
 for(let a of people){
 if(!a.active)continue
 let near=marks.filter(b=>b.i!==a.index&&(mode!==13||hypot(a.x-b.x,a.y-b.y)<57))
 if(mode===8)near.sort((p,q)=>hypot(a.x-p.x,a.y-p.y)-hypot(a.x-q.x,a.y-q.y)).splice(6)
 let b=near.length?near[(a.memory+a.last)%near.length]:null
 let peer=b?(mode===3?b.symbol:b.msg):0
 let obs=[a.memory,peer,mode,a.goal,r,a.index,near.length&255,a.last]
 let generator=execute(a.tape,obs),best
 for(let j=0;j<2+generator.r[1]%4;j++){
 let input=obs.slice();input[7]^=generator.stream[j%generator.stream.length];input[0]^=j
 let run=execute(generator.next,input),v=run.r.concat(run.stream,run.next).slice(0,20)
 let verdict=execute(a.tape,[...v.slice(0,4),a.goal,peer,r,j])
 let score=verdict.r[generator.r[3]%8]^verdict.stream.at(-1)
 if(!best||score<best.score)best={v,run,score}
 }
 let {v,run}=best
 let glyph=readGlyph(v[0],v[1]),symbol=v[2]%47
 if(mode===3&&b)symbol=[symbol,b.symbol,(symbol+b.symbol)%47][v[6]%3]
 if(!lex[symbol])lex[symbol]=v.slice(4,14)
 let msg=crossWord(glyph.value,v[6])
 a.tape=run.next;a.last=msg;a.memory=crossWord(v[0],msg)
 a.x=min(255,max(0,a.x+(v[4]-128)*.25));a.y=min(255,max(0,a.y+(v[5]-128)*.25))
 marks.push({i:a.index,r,v,x:a.x,y:a.y,msg,glyph:glyph.glyph,symbol,peer:b?b.index:-1,source:b?marks.indexOf(b):-1,trace:run.steps.flatMap(s=>s.path.map(p=>p.g)),memory:a.memory})
 if(r>=5&&v[7]%7===0)a.active=false
 }
 if(start===marks.length)break
 rounds++
 }
 self.postMessage({marks,lex,rounds,tapes:people.map(a=>a.tape),next:people.map(a=>a.memory.toString(16).padStart(2,'0')).join('')})
}
