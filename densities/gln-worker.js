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
 let cut=clay?.touch(v,parts.length%4,1+name.length%6/6)
 let msg=crossWord(glyph.value,v[6])
 a.tape=run.next;a.last=msg;a.memory=crossWord(v[0],msg)
 a.x=min(255,max(0,a.x+(v[4]-128)*.25));a.y=min(255,max(0,a.y+(v[5]-128)*.25))
 marks.push({entry,name,count,depth:parts.length,cut,i:a.index,r,v,x:a.x,y:a.y,msg,glyph:glyph.glyph,symbol,peer:b?b.i:-1,source:b?marks.indexOf(b):-1,trace:run.steps.flatMap(s=>s.path.map(p=>p.g)),memory:a.memory})
 if(r>=5&&v[7]%7===0)a.active=false
 }
 if(start===marks.length)break
 rounds++
 }
 self.postMessage({source:GLN.commit,model:scorebook[mode-1],clay:clay?.layers(),remaining:clay?clay.left/clay.total:null,names:language.names,marks,lex,rounds,tapes:people.map(a=>a.tape),next:people.map(a=>a.memory.toString(16).padStart(2,'0')).join('')})
}
function lump(bytes){
 const scale=24,items=[]
 for(let y=-24;y<=24;y++)for(let x=-25;x<=25;x++)for(let z=-25;z<=25;z++){
 let f=Math.pow(Math.abs((x+3*sin(y/10))/23),3)+Math.pow(Math.abs(y/23),3)+Math.pow(Math.abs(z/21),3)
 if(f<1+sin(x*.45+y*.2)*.06+cos(z*.47+y*.25+bytes[0])*.09)items.push([x,y,z])
 }
 let live=items,total=live.length
 return {total,get left(){return live.length},touch(v,j,factor){
 let ax=v[1]%3,s=v[2]%2?1:-1,p=live[v[3]*139%live.length]
 for(let q of live)if(q[(ax+1)%3]===p[(ax+1)%3]&&q[(ax+2)%3]===p[(ax+2)%3]&&s*q[ax]>s*p[ax])p=q
 let before=live.length
 if(v[6]%4&&before>total*.16){
 let r=3+v[8]%7,k=v[10]%3
 let next=live.filter(q=>{if(q[0]-p[0]>15||q[0]-p[0]<-15||q[1]-p[1]>10||q[1]-p[1]<-10||q[2]-p[2]>10||q[2]-p[2]<-10)return true;
 let dx=(q[0]-p[0])*diagonal(0,j,factor),dy=(q[1]-p[1])*diagonal(1,j,factor),dz=(q[2]-p[2])*diagonal(2,j,factor)
 return (k===0?hypot(dx,dy,dz):k===1?Math.abs(dx)+Math.abs(dy)+Math.abs(dz):max(Math.abs(dx+dy*.4),Math.abs(dy*1.8),Math.abs(dz*.78)))>r
 })
 if(next.length>total*.13)live=next
 }
 return {j,factor,contact:p,removed:before-live.length,declined:v[6]%4===0}
 },layers(){
 let grid=arr(49,()=>new Uint8Array(51*51))
 for(let [x,y,z] of live)grid[y+24][(z+25)*51+x+25]=1
 return grid.map(g=>{
 let edges=[]
 for(let j=0;j<g.length;j++)if(g[j]){
 let x=j%51-25,z=Math.floor(j/51)-25
 if(!g[j-51])edges.push([x,z,x+1,z])
 if(!g[j+1])edges.push([x+1,z,x+1,z+1])
 if(!g[j+51])edges.push([x+1,z+1,x,z+1])
 if(!g[j-1])edges.push([x,z+1,x,z])
 }
 let rings=[]
 while(edges.length){
 let [a,b,x,y]=edges.pop(),points=[[a,b]]
 while(x!==a||y!==b){
 points.push([x,y]);let i=edges.findIndex(e=>e[0]===x&&e[1]===y)
 if(i<0)break
 ;[,,x,y]=edges.splice(i,1)[0]
 }
 rings.push(points)
 }
 return rings
 })
 }}
}
