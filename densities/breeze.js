importScripts('create.js','tree12.js','canopy.js')
let people,deck,state,glyphs
self.onmessage=({data:{seed,wind,dir,id}})=>{
 if(seed){
 deck=Deal12.order(seed);glyphs=new Set()
 people=seed.match(/../g).map((s,i)=>{let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);a.mail=a.memory;return a})
 state=null
 }
 function propose(n){
 let mail=people.map(a=>a.mail)
 return people.map((a,i)=>{
 let l=mail[(i+11)%12],r=mail[(i+1)%12],w=Deal12.pulse(deck[i],a.memory,l,r)
 let run=execute(a.tape,[a.memory,l,r,Math.round(127*(w+1)),Math.round(wind*12),Math.round(127+127*cos(i*T/12-dir)),n,a.mail])
 for(let s of run.steps)for(let o of s.path)glyphs.add(language.names[o.g])
 let v=run.r.map(x=>x/255)
 a.tape=run.next;a.mail=run.stream.at(-1);a.memory=crossWord(a.memory,run.r[3])
 return [.51+.25*v[0]+.07*w,.18+.33*v[1],v[2],.36*(v[3]-.5)+.16*w,.035+.093*v[4],v[5]]
 })
 }
 function budget(s){
 let f=.65/Math.sqrt(s.reduce((a,x)=>a+x[0]**2,0)/12)
 return s.map(([r,...v])=>[r*f,...v])
 }
 if(!state)state=budget(propose(0))
 let score=p=>trial(cloth(p,wind,dir),wind,dir).count
 let start=score(state),best=start,rounds=[]
 for(let n=1;n<=4;n++){
 let proposals=propose(n),win=-1,next=state
 for(let i=0;i<12;i++){
 let alt=budget(state.map((x,j)=>i===j?proposals[i]:x)),s=score(alt)
 if(s>best){next=alt;best=s;win=i}
 }
 state=next;rounds.push(win)
 }
 postMessage({id,state,deck,rounds,start,best,glyphs:glyphs.size})
}
