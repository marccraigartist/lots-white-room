'use strict';
if(typeof importScripts==='function')importScripts('lots47-vm.js');
const growLattice=(()=>{
const dirs=[];for(let k=0;k<3;k++)for(let a of [-1,1])for(let b of [-1,1]){let d=[a,b];d.splice(k,0,0);dirs.push(d)}
const T=2*Math.PI,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),byte=x=>Math.round(cl(x,0,255)),by=x=>Math.floor(x)&255,add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>Math.hypot(...a),unit=a=>scale(a,1/(norm(a)||1)),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],up=unit([1,1,1]),key=p=>p.join(','),edgeKey=(a,b)=>a<b?a+':'+b:b+':'+a,glyphs=q=>[...new Set(q.steps.flatMap(s=>s.path.map(p=>p.g)))].map(g=>language.names[g]),hex=t=>t.map(x=>x.toString(16).padStart(2,'0')).join('');
const source='https://github.com/constantterm/gln/blob/2e2c0bfdd88ec0fd0bc137d3b503558aeb2d7474/Challenge.lean';
const channels=[['dualP',335],['parameterDim',337],['shift',339],['sup',341],['RI.realWeilTensorDecomposition',388],['detSign',402],['restrictRealParameterToComplex',825],['pz',830],['antiholomorphicExponents',832],['eulerFactorPolynomial',4081],['ten',4083],['qs',4085]].map(([name,line],i)=>({lot:i+1,name,line,url:source+'#L'+line}));
function math(i,m,p,r,pressure){let k=1+m%9,l=1+p%7,z=(m-128)/32,s=(p-128)/40,n=1+(r+pressure)%5,v,desc;
 switch(i){
 case 0:v=-z;desc='−z = '+v.toFixed(3);break;
 case 1:v=k+l;desc='dimensions '+k+' + '+l;break;
 case 2:v=z+s;desc='z+s = '+v.toFixed(3);break;
 case 3:{let a=Array.from({length:n},(_,j)=>z+(n-1)/2-j);v=a.reduce((sum,x)=>sum+x*x,0)/n;desc='shifted exponents ['+a.map(x=>x.toFixed(2)).join(', ')+']';break}
 case 4:v=(k+l)*(k+l)+Math.abs(k-l);desc='weights '+(k+l)+', '+Math.abs(k-l);break;
 case 5:v=(k+l+2)%2;desc='determinant sign '+(v?'-1':'+1');break;
 case 6:v=(m&1)?2*k:0;desc=(m&1)?'weights ±'+k:'weight 0';break;
 case 7:v=z+k/2;desc='z+k/2 = '+v.toFixed(3);break;
 case 8:v=z-k/2;desc='z−k/2 = '+v.toFixed(3);break;
 case 9:{let a=.15+.7*m/255,b=.15+.7*p/255;v=(1-a*.7)*(1-b*.7);desc='Euler product = '+v.toFixed(4);break}
 case 10:{let a=m/255*T,b=p/255*T;v=Math.cos(a+b);desc='Re(exp(i(a+b))) = '+v.toFixed(3);break}
 case 11:v=Math.pow(2+(m%7),Math.max(-3,Math.min(3,-s)));desc='q^(−s) = '+v.toFixed(3);break;
 }
 let out=i===5?v*255:by(Math.round((v+32)*53+Math.abs(v)*13));
 return {name:channels[i].name,value:v,byte:out,detail:desc};
}
return (seed,opt={})=>{
 if(!/^[0-9a-f]{32}$/i.test(seed))throw Error('Expected 128-bit seed');
 const bytes=seed.match(/../g).map(x=>parseInt(x,16)),on=opt.langlands!==false,limit={rounds:64,nodes:580,faces:680,tips:65,extent:29,...opt.limits};
 const agents=bytes.slice(0,12).map((m,i)=>{const a=artist(m,i);return {...a,tape:bootstrap(a),mail:m,visits:0,rest:0,retired:false}});
 const nodes=[],edges=[],faces=[],tips=[],history=[],events=[],occupied=new Map(),edgeMap=new Map(),faceSet=new Set();let resource=130,serial=0,law,traits,first;
 const event=(r,type,data={})=>events.push({r,type,...data});
 function node(p,r,owner,kind){const k=key(p);if(occupied.has(k))return occupied.get(k);if(nodes.length>=limit.nodes||p.some(x=>Math.abs(x)>limit.extent))return null;
  const n={id:nodes.length,p,born:r,owner,kind};nodes.push(n);occupied.set(k,n.id);return n.id;
 }
 function edge(a,b,r,kind,owner,w){let k=edgeKey(a,b);if(edgeMap.has(k))return edgeMap.get(k);const e={id:edges.length,a,b,born:r,kind,owner,w};edges.push(e);edgeMap.set(k,e.id);return e.id}
 function face(a,b,c,r,t,v){let k=[a,b,c].sort((a,b)=>a-b).join(':');if(faceSet.has(k)||faces.length>=limit.faces)return false;faceSet.add(k);const face={id:faces.length,a,b,c,born:r,owner:t.owner,family:t.family??t.id,fold:(v[3]-128)/128,ruffle:v[4]/255,pigment:v[5],veins:2+v[6]%4,hole:(v[7]&31)===11};faces.push(face);edge(a,b,r,'rib',t.owner,.05);edge(b,c,r,'rib',t.owner,.05);edge(c,a,r,'rib',t.owner,.05);return true}
 function native(a,tape,ob){const input=ob.slice(),m=math(a.index,input[0],input[1],input[4],input[3]);input[6]=on?m.byte:0;const q=execute(tape,input);return {q,v:q.r.concat(q.stream,q.next),math:{...m,byte:input[6],enabled:on},glyphs:glyphs(q)}}
 function encounter(r){let old=agents.map(a=>({...a,tape:a.tape.slice()}));return agents.map(a=>{
  if(r>1&&(a.retired||a.rest>0)){if(a.rest)a.rest--;return {lot:a.index+1,action:a.retired?'retired':'rest'}}
  const b=old[(a.index+1+a.memory%11)%12],s=synth(a,b,b.mail,by(nodes.length^faces.length),by(r)),o=native(a,s.program,[a.memory,b.mail,by(nodes.length),by(faces.length),by(r),a.index,0,byte(resource)]);
  a.visits++;a.tape=o.q.next.slice();a.mail=o.q.stream.at(-1);a.memory=crossWord(a.memory,o.v[2]);let action='encounter';
  if(r>1){if((o.v[7]&63)===0)a.retired=true;else if((o.v[7]&15)===1)a.rest=1;if((o.v[0]&15)===7){let own=tips.filter(t=>!t.stop&&t.owner===a.index);if(own.length){own[o.v[1]%own.length].tape=a.tape.slice();action='rewrote growing tissue'}}}
  return {lot:a.index+1,peer:b.index+1,action,math:o.math,glyphs:o.glyphs,program:hex(s.program),output:o.v.slice(0,8)}
 })}
 function bud(x){if(tips.filter(t=>!t.stop).length>=limit.tips)return null;let t={step:0,age:0,stop:false,...x,id:serial++};if(t.kind==='sheet')t.family=t.family??t.id;tips.push(t);return t}
 function pressure(p){return dirs.reduce((s,d)=>s+Number(occupied.has(key(add(p,d)))),0)}
 function common(a,b){let p=nodes[a].p,q=nodes[b].p;return dirs.map(d=>add(p,d)).filter(c=>dot(sub(c,q),sub(c,q))===2)}
 function openFace(a,b,t,r,v,prior,away){if(faces.length>=limit.faces)return null;let p=nodes[a].p,q=nodes[b].p,mid=scale(add(p,q),.5),opts=common(a,b).filter(c=>!occupied.has(key(c))&&c.every(x=>Math.abs(x)<=limit.extent));if(!opts.length)return null;
  let desired=away||t.dir||up;let prev=prior==null?null:unit(sub(mid,nodes[prior].p));let best=opts.map((c,i)=>{let d=unit(sub(c,mid));return {c,score:dot(d,desired)*.95+(prev?dot(d,prev)*.95:0)-pressure(c)*.055+Math.cos((i+v[1]/48)*1.77)*(.23+traits.curl*.55)}}).sort((a,b)=>b.score-a.score)[0];
  const id=node(best.c,r,t.owner,'lamina');if(id===null)return null;if(!face(a,b,id,r,t,v))return null;resource-=.19;return id;
 }
 function startSheet(a,b,t,r,v,away){const max=3+Math.floor(traits.breadth*9)+v[8]%5;const sh={kind:'sheet',a,b,prior:null,dir:away,owner:(t.owner+v[6])%12,tape:t.tape.slice(),depth:t.depth,at:r+1,max,used:{n:0},family:serial};if(bud(sh))event(r,'lamina bud',{a,b,owner:sh.owner+1,max})}
 node([0,0,0],0,0,'seed');
 for(let r=1;r<=limit.rounds;r++){
  const batch=(r===1||r%4===0)?encounter(r):[],startN=nodes.length,startF=faces.length;
  if(r===1){law=Array.from({length:32},(_,j)=>agents[j%12].tape[j%agents[j%12].tape.length]);const o=native(agents[bytes[15]%12],law,bytes.slice(4,12)),v=o.v;first=hex(law);
   traits={height:v[0]/255,branch:v[1]/255,breadth:v[2]/255,curl:v[3]/255,asym:v[4]/255,hue:v[5]/255*360,flower:v[6]/255,thickness:v[7]/255,spread:v[8]/255,root:v[9]/255};
   if((v[0]&63)!==0){let d=dirs.filter(d=>dot(unit(d),up)>.5)[v[1]%3];bud({kind:'axis',node:0,dir:unit(d),owner:v[2]%12,tape:law.slice(),depth:0,at:1,root:false,phase:v[3],max:10+Math.floor(traits.height*21)});
    if(v[9]>115)bud({kind:'axis',node:0,dir:scale(up,-1),owner:v[8]%12,tape:law.slice(),depth:0,root:true,at:2,phase:v[10],max:4+v[11]%5});
   }else event(r,'dormancy');
  }
  resource=Math.min(160,resource+1.7+Math.min(7,faces.length*.036));
  for(const t of tips.slice()){
   if(t.stop||t.at>r)continue;t.age++;
   const a=agents[t.owner],p=t.kind==='axis'?nodes[t.node].p:nodes[t.b].p,pr=pressure(p),o=native(a,t.tape,[a.memory,a.mail,by(t.step),pr,by(r),by(t.depth*31+faces.length),0,byte(resource)]),v=o.v,mode=v[0]&31;
   if((v[7]&15)===3)t.tape=o.q.next.slice();
   if(resource<1||t.age>limit.rounds||nodes.length>=limit.nodes){t.stop=true;continue}
   if(t.kind==='sheet'){
    if(t.used.n>=t.max||(mode===0&&t.step>2)){t.stop=true;continue}
    if(mode===1)continue;
    const c=openFace(t.a,t.b,t,r,v,t.prior,t.dir);if(c===null){t.stop=true;continue}
    t.used.n++;t.step++;
    let a0=t.a,b0=t.b,ch=(v[2]&1);let next=ch?[a0,c,b0]:[c,b0,a0],other=ch?[c,b0,a0]:[a0,c,b0];
    if(t.used.n<t.max&&v[3]<92+traits.breadth*113&&t.step%2===1)bud({...t,id:undefined,a:other[0],b:other[1],prior:other[2],at:r+1,step:t.step,age:0,stop:false});
    t.a=next[0];t.b=next[1];t.prior=next[2];
    continue;
   }
   if((mode===0&&t.step>5)||t.step>=t.max||pr>=11){t.stop=true;event(r,'meristem rests',{node:t.node,owner:t.owner+1});continue}
   if(mode===1||mode===2)continue;
   const origin=t.node,base=nodes[origin].p,side=unit(cross(t.dir,up)),radial=unit(add(scale(side,Math.cos(v[3]/255*T)),scale(unit(cross(t.dir,side)),Math.sin(v[3]/255*T))));
   let target=unit(add(scale(t.dir,1.9),scale(t.root?scale(up,-1):up,.5+traits.height*.85)));
   const options=dirs.map((d,i)=>({p:add(base,d),d:unit(d),i})).filter(q=>!occupied.has(key(q.p))&&q.p.every(x=>Math.abs(x)<=limit.extent));
   if(!options.length){t.stop=true;continue}
   const choice=options.map(q=>({...q,score:dot(q.d,target)*1.65-pressure(q.p)*.10+dot(q.d,radial)*(.15+traits.curl*.63)+Math.cos(q.i*1.78+v[1]/255*T)*.26})).sort((a,b)=>b.score-a.score)[0];
   let id=node(choice.p,r,t.owner,t.root?'root':'axis');if(id===null){t.stop=true;continue}
   edge(origin,id,r,t.root?'root':'axis',t.owner,(.13+traits.thickness*.15)/(1+t.depth*.45));resource-=.62;t.step++;t.node=id;t.dir=unit(add(scale(t.dir,.5),choice.d));
   if(!t.root&&t.step>=2){
    let sideways=unit(add(scale(radial,1.3),scale(up,(v[4]/255-.47)*1.25)));if(norm(sideways)<.1)sideways=unit(cross(choice.d,[1,-1,0]));
    const bloom=t.step>=t.max-3;
    if(v[2]<63+traits.breadth*125||bloom){startSheet(origin,id,t,r,v,sideways);if(bloom&&v[6]<130+traits.flower*100){startSheet(origin,id,t,r,v,scale(sideways,-1));if(v[7]>110)startSheet(origin,id,t,r,v,unit(cross(choice.d,sideways)))}}
    if(t.depth<2&&t.step>=3&&t.step%4===0&&v[5]<30+traits.branch*115&&resource>9){let direction=unit(add(scale(sideways,.9+traits.spread),scale(t.dir,.6)));
     bud({kind:'axis',node:id,dir:direction,owner:(t.owner+v[6]+1)%12,tape:(v[7]&1?o.q.next:t.tape).slice(),depth:t.depth+1,at:r+1+v[8]%3,root:false,phase:v[9],max:Math.max(5,Math.floor(t.max*(.42+v[10]/255*.21)))});}
   }
  }
  const active=tips.filter(t=>!t.stop).length;history.push({round:r,nodes:nodes.length,faces:faces.length,edges:edges.length,active,resource:Math.round(resource),batch,newNodes:nodes.length-startN,newFaces:faces.length-startF});
  if(!active||nodes.length>=limit.nodes)break;
 }
 return {seed,langlands:on,channels,traits,law:first,nodes,edges,faces,history,events,limit,summary:{rounds:history.length,nodes:nodes.length,edges:edges.length,faces:faces.length,active:history.at(-1).active,encounters:agents.map(a=>a.visits),terminal:!history.at(-1).active?'dormant / completed':'computational boundary'}};
}
})();
if(typeof self!=='undefined'&&typeof importScripts==='function')self.onmessage=e=>{try{self.postMessage({ok:true,run:growLattice(e.data.seed,e.data)})}catch(err){self.postMessage({ok:false,error:String(err)})}};
