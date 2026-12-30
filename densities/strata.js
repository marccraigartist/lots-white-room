importScripts('create.js')
function strata(seed,on){
 const team=seed.match(/../g).map((s,i)=>{let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);a.mail=a.memory;return a})
 const sum=k=>team.reduce((v,a)=>v+a.tape[k],0)&255
 let [curl,wave,twist,fin,habit,quiet]=arr(6,sum),parts=[],history=[],angle=0,pos=[0,0,0],stress=0,death=0
 function talk(r,signal){
 let old=team.map(a=>a.mail)
 return team.map((a,i)=>{
 let peer=(i+1+a.memory%11)%12
 let input=[a.memory,old[peer],signal&255,stress&255,r,i,parts.length&255,quiet]
 let q=execute(a.tape,input),v=q.r.concat(q.stream,q.next).slice(0,14)
 a.tape=q.next;a.mail=v[8];a.memory=crossWord(a.memory,v[1])
 return {i,peer,input,v,g:q.steps.flatMap(s=>s.path.map(x=>language.names[x.g])),action:'rest'}
 })
 }
 for(let r=1;r<=24;r++){
 let batch=talk(r,parts.at(-1)?.scar||0),events=batch.filter(o=>o.v[0]>32+quiet*.86)
 let shock=batch.reduce((n,o)=>n+o.v[2],0)&255
 stress=Math.floor(stress*.65+shock*.35)
 for(let o of events.slice(5))o.action='deferred'
 for(let o of events.slice(0,5)){
 let v=o.v,prev=parts.at(-1),scar=shock>175&&v[4]<145
 let turn=(curl-113)/490+sin(parts.length*.13)*wave/1800+(v[5]-128)/2500
 angle+=turn/(1+parts.length*.013)
 let len=.26+parts.length*.005,tip=[pos[0]+len*cos(angle),pos[1]+len*sin(angle),pos[2]+len*((twist-128)/280+.24*cos(r*.6))]
 let width=(prev?.width||.28)*.78+(.15+v[3]/108+fin/170)*.22
 let p={i:o.i,id:parts.length,r,pos,tip,angle,width,scar:+scar,depth:1+(v[6]+stress)%7,sign:v[7]%4?1:-1,fr:v[9]%2?1:-1,spin:(prev?.spin||0)+(habit-128)/960+(v[10]-128)/1700,detail:2+v[11]%6}
 parts.push(p);pos=tip;o.action='grow '+p.id+(scar?' · scar':'')
 }
 history.push({batch,r,phase:'Life',stress,count:parts.length})
 if(!events.length||stress>146+r*(-1)&&batch.filter(o=>o.v[3]>110).length>=7)break
 }
 death=history.length+1
 if(!parts.length)return {history,parts,death,on,habit}
 let kept=[],factor=1,found=0
 for(let j=0;j<17;j++){
 let r=death+j,batch=talk(r,j<9?j:kept.length+Math.round(factor*16)),phase=['Death','Burial','Compression','Mineralisation','Mineralisation','Fracture','Erosion','Erosion','Stone'][j]||'Search'
 for(let p of parts){
 let o=batch[(p.i+j)%12],v=o.v
 if(j===0){p.layer=1+(v[4]+p.id)%8;p.crack=(v[5]-128)/160}
 if(j===5){p.split=v[0]<95;p.offset=p.split?p.crack:0}
 if(j===8){
 p.keep=on?p.depth>=3&&p.sign===1:v[3]>115
 if(p.keep){kept.push(p);if(on)factor*=1-p.fr/4}
 }
 if(j>8&&p.keep&&!p.found&&p.layer<=j-8){
 let gate=on?Math.max(15,Math.min(235,132+35*Math.log(factor))):132
 if(v[0]<gate&&v[1]<110){p.found=r;found++;o.action='uncover'}
 }
 }
 history.push({batch,r,phase,count:parts.length,found})
 }
 return {history,parts,death,on,habit,factor,found,kept:kept.length}
}
self.onmessage=e=>self.postMessage(strata(e.data.seed,e.data.on))
