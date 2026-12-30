importScripts('create.js','catalog.js','arithmetic.js')
self.onmessage=({data:{seed,mode,past}})=>{
 const bytes=s=>s.match(/../g).map(h=>parseInt(h,16)),ancestry=past?bytes(past):[]
 const groups=new Map()
 for(let name of GLN.names){let key=name.split('.')[0];groups.set(key,(groups.get(key)||0)+1)}
 const people=bytes(seed).map((m,i)=>{
 let a=artist(ancestry.reduce((v,b,j)=>j%12===i?crossWord(v,b):v,m),i)
 a.tape=bootstrap(a);a.x=(i%4)*64+32;a.y=Math.floor(i/4)*84+43;a.active=true;a.last=0
 return a
 })
 let clay=mode===4?lump(bytes(seed)):null;let marks=[],lex=[],rounds=0
 for(let r=0;r<24;r++){
 let start=marks.length
 for(let a of people){
 if(!a.active)continue
 let near=marks.filter(b=>b.i!==a.index&&(mode!==13||hypot(a.x-b.x,a.y-b.y)<57))
 if(mode===8)near.sort((p,q)=>hypot(a.x-p.x,a.y-p.y)-hypot(a.x-q.x,a.y-q.y)).splice(6)
 let b=near.length?near[(a.memory+a.last)%near.length]:null
 let peer=b?(mode===3?b.symbol:b.msg):0
 let obs=[a.memory,peer,mode,a.goal,r,a.index,clay?Math.floor(255*clay.left/clay.total):near.length&255,a.last]
 let scan=execute(a.tape,obs)
 let entry=(256*scan.r[0]+scan.r[1])%GLN.names.length
 let name=GLN.names[entry],parts=name.split('.'),count=groups.get(parts[0])
 obs[0]^=name.length&255;obs[2]^=count&255;obs[6]^=parts.length
 obs[7]^=name.charCodeAt(scan.r[2]%name.length)&255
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
 let cut=clay?.touch(v)
 let msg=crossWord(glyph.value,v[6])
 a.tape=run.next;a.last=msg;a.memory=crossWord(v[0],msg)
 a.x=min(255,max(0,a.x+(v[4]-128)*.25));a.y=min(255,max(0,a.y+(v[5]-128)*.25))
 marks.push({entry,name,count,depth:parts.length,cut,i:a.index,r,v,x:a.x,y:a.y,msg,glyph:glyph.glyph,symbol,peer:b?b.i:-1,source:b?marks.indexOf(b):-1,trace:run.steps.flatMap(s=>s.path.map(p=>p.g)),memory:a.memory})
 if(r>=5&&v[7]%7===0)a.active=false
 }
 if(start===marks.length)break
 rounds++
 }
 self.postMessage({source:GLN.commit,model:"Restriction, pz, block shear",clay:clay?.layers(),remaining:clay?clay.left/clay.total:null,names:language.names,marks,lex,rounds,tapes:people.map(a=>a.tape),next:people.map(a=>a.memory.toString(16).padStart(2,'0')).join('')})
}
function lump(){
 const N=112,M=N*N,mid=(N-1)/2,field=new Uint16Array(N*M),ids=[]
 for(let k=0;k<field.length;k++){
 let x=k%N-mid,y=Math.floor(k/N)%N-mid,z=Math.floor(k/M)-mid
 if((abs(x/46)**2.6+abs(y/45)**2.6+abs(z/43)**2.6)<1+.055*sin(x*.14+z*.1)*cos(y*.15)+.025*sin(z*.33-y*.19)){
 field[k]=65535;ids.push(k)
 }}
 let reach=0,span=0,focus=0,letAxis=0;let total=ids.length,left=total,step=0
 function touch(v){
 step++
 if(step<=12){reach=(reach+v[17])%28;span=(span+v[18])%8;focus=(focus+v[19])%10;letAxis=(letAxis+v[0])%3}
 let u=((v[1]*65536+v[2]*256+v[3])*7919)%ids.length
 while(field[ids[u]]!==65535)u=(u+1)%ids.length
 let index=ids[u],axis=v[0]%10<focus?letAxis:v[4]%3,sgn=v[5]%2?1:-1,a=(axis+1)%3,b=(axis+2)%3
 let stride=[1,N,M],delta=stride[axis]*sgn
 while(field[index+delta]===65535)index+=delta
 let P=[index%N,Math.floor(index/N)%N,Math.floor(index/M)]
 // Restrict to a singleton or signed pair, then take pz at imaginary part 0.
 let k=1+v[9]%9,t=v[10]%9-4,weights=v[7]%3?[k,-k]:[0],pz=weights.map(w=>t+w/2)
 // Lower unitriangular blk with m=1, j=2.
 let shear=[(v[11]-128)/168,(v[12]-128)/168]
 let R=6+v[8]%(10+span),depth=11+v[13]%(21+reach),kind=v[14]%4,declined=v[6]%4===0
 let trace={reach,span,focus,letAxis,contact:P,axis,sgn,weights,t,pz,shear,R,depth,kind,declined,removed:0}
 if(declined)return trace
 field[index]=step;let carved=[index],h=1+v[16]%4,ratio=.35+.65*v[15]/255
 let Q=P.slice()
 for(let i=-3;i<=depth;i++){
 Q[axis]=P[axis]-i*sgn
 if(Q[axis]<1||Q[axis]>=N-1)continue
 let r=R*Math.sqrt(max(0,1-((i-depth*.23)/(depth*.77))**2))
 for(let j=0;j<pz.length;j++){
 let cx=P[a]+i*shear[0]+pz[j]*(Math.max(0,i)*.1),cy=P[b]+i*shear[1]+(kind===3?R*.5*sin(i*h*.12):0)
 for(let A=max(1,Math.floor(cx-r));A<=min(N-2,cx+r);A++){
 let x=abs(A-cx),width=ratio*(kind===1?r-x:kind===2?r:Math.sqrt(max(0,r*r-x*x)))
 Q[a]=A
 for(let B=max(1,Math.ceil(cy-width));B<=min(N-2,cy+width);B++){
 Q[b]=B;let id=Q[0]+Q[1]*N+Q[2]*M
 if(field[id]===65535){field[id]=step;carved.push(id)}
 }
 }
 }
 }
 if(left-carved.length<total*.135){for(let id of carved)field[id]=65535;trace.limit=true}
 else{left-=carved.length;trace.removed=carved.length}
 return trace
 }
 return {total,get left(){return left},touch,layers:()=>({N,total,field})}
}
