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
 const bytes=seed.match(/../g).map(x=>parseInt(x,16)),on=opt.langlands!==false,rounds=Math.max(1,Math.min(100,Math.floor(opt.rounds||72))),limit={rounds,nodes:1+12*rounds,extent:rounds*12+1};
 const agents=bytes.slice(0,12).map((m,i)=>{const a=artist(m,i);return {...a,tape:bootstrap(a),mail:m,visits:0,tip:0,last:0,dir:unit(dirs[(i+bytes[14])%12]),life:[],sheet:null,polar:unit(add(scale(unit(dirs[(i+bytes[14])%12]),1.4),scale(up,i%5===0?-.75:.70)))}});
 const nodes=[],edges=[],faces=[],history=[],events=[],occupied=new Map(),edgeMap=new Map(),faceSet=new Set(),adj=[],tips=new Set();let totalFusions=0;
 const hue=(bytes[12]/255*360),traits={hue};
 const valid=(p)=>!occupied.has(key(p));
 function node(p,r,owner,kind,parent){if(!valid(p))throw Error('occupied site');let n={id:nodes.length,p,born:r,owner,kind,parent};nodes.push(n);occupied.set(key(p),n.id);adj.push(new Set());tips.add(n.id);if(parent>=0)tips.delete(parent);return n.id}
 function edge(a,b,r,kind,owner,w){let k=edgeKey(a,b);if(edgeMap.has(k))return edgeMap.get(k);if(dot(sub(nodes[a].p,nodes[b].p),sub(nodes[a].p,nodes[b].p))!==2)throw Error('nonlattice edge');const e={id:edges.length,a,b,born:r,kind,owner,w};edges.push(e);edgeMap.set(k,e.id);adj[a].add(b);adj[b].add(a);return e.id}
 function face(a,b,c,r,owner,v,family){let k=[a,b,c].sort((a,b)=>a-b).join(':');if(faceSet.has(k))return false;faceSet.add(k);faces.push({id:faces.length,a,b,c,born:r,owner,family,fold:(v[3]-128)/128,ruffle:.24+.76*v[4]/255,pigment:v[5],veins:2+v[6]%5,hole:(v[7]&15)===11});edge(a,b,r,'rib',owner,.045);edge(b,c,r,'rib',owner,.045);edge(c,a,r,'rib',owner,.045);return true}
 function vacant(id){let p=nodes[id].p;return dirs.map((d,i)=>({p:add(p,d),d:unit(d),i})).filter(q=>valid(q.p))}
 function common(a,b){let p=nodes[a].p,q=nodes[b].p;return dirs.map((d,i)=>({p:add(p,d),d:unit(d),i})).filter(c=>valid(c.p)&&dot(sub(c.p,q),sub(c.p,q))===2)}
 function neighbours(p){return dirs.map(d=>occupied.get(key(add(p,d)))).filter(x=>x!==undefined)}
 function native(a,tape,ob){const input=ob.slice(),m=math(a.index,input[0],input[1],input[4],input[3]);input[6]=on?m.byte:0;const q=execute(tape,input);return {q,v:q.r.concat(q.stream,q.next),math:{...m,byte:input[6],enabled:on},glyphs:glyphs(q)}}
 const pick=(v,indices)=>indices.map(i=>v[i%v.length]).reduce((n,x)=>((n*257+x)>>>0),0);
 const morphs=['shoot','blade','tendril','branch','bloom','root','graft','sheath'];

 node([0,0,0],0,-1,'seed',-1);
 for(let r=1;r<=rounds;r++){
 const batch=[],startN=nodes.length,startF=faces.length,startE=edges.length;
 const order=Array.from({length:12},(_,j)=>(j+bytes[15]+r*5)%12);
 for(let k=0;k<12;k++){
  const a=agents[order[k]],peer=agents[(a.index+1+a.memory%11)%12],tip=nodes[a.tip],pr=12-vacant(a.tip).length;
  const syn=synth(a,peer,peer.mail,by(nodes.length^faces.length),by(r)),o=native(a,syn.program,[a.memory,peer.mail,by(nodes.length),pr,by(r),by(a.tip+faces.length),0,by(adj[a.tip].size*17+edges.length)]),v=o.v;
  // Every LOT executes and adds exactly one new lattice site, never a no-op.
  a.visits++;a.tape=o.q.next.slice();a.mail=o.q.stream.at(-1);a.memory=crossWord(a.memory,v[2]);
  const mode=(v[0]+v[9]+(v[3]>>>3))%8,kind=morphs[mode],birth=r,foreign=(mode===6||(v[13]&15)===3)&&r>2,tail=a.life.slice(-24);
  let host=a.tip;
  if(foreign){const pool=neighbours(tip.p).filter(id=>nodes[id].owner!==a.index&&vacant(id).length&&id!==0);if(pool.length)host=pool[pick(v,[1,8,16])%pool.length]}
  else if(mode===3||mode===4||(v[11]&7)===5){const pool=tail.filter(id=>vacant(id).length>2);if(pool.length)host=pool[pick(v,[2,8,17])%pool.length]}
  if(!vacant(host).length){const open=nodes.filter(n=>vacant(n.id).length);host=open[pick(v,[2,3,19])%open.length].id}
  let base=nodes[host].p,dir=a.dir;
  if(host!==a.tip&&nodes[host].parent>=0)dir=unit(sub(base,nodes[nodes[host].parent].p));
  const rad=unit(cross(dir,Math.abs(dot(dir,up))>.94?[1,0,-1]:up)),side=unit(cross(dir,rad)),angle=(v[4]/255)*T,turn=unit(add(scale(rad,Math.cos(angle)),scale(side,Math.sin(angle))));
  let desired;
  if(mode===0)desired=unit(add(scale(dir,1.2),scale(up,1.1)));
  else if(mode===1)desired=unit(add(scale(dir,.45),scale(turn,1.5)));
  else if(mode===2)desired=unit(add(add(scale(dir,.95),scale(turn,1.35)),scale(up,.12)));
  else if(mode===3)desired=unit(add(scale(turn,1.1),scale(dir,.25+v[6]/255)));
  else if(mode===4)desired=unit(add(scale(turn,1.4),scale(up,.52)));
  else if(mode===5)desired=unit(add(scale(dir,.5),scale(up,-1.25)));
  else if(mode===6)desired=unit(add(scale(turn,.8),scale(dir,.5)));
  else desired=unit(add(scale(turn,.9),scale(dir,.35)));
  const outward=norm(base)>1?unit(base):a.polar;const bias=unit(add(scale(a.polar,.8),scale(outward,.7)));const aim=unit(add(add(desired,scale(bias,mode===2?.40:.72)),scale(unit(dirs[(v[8]+a.index)%12]),.23+v[12]/255*.58)));
  let candidates=[],leafy=[1,4,7].includes(mode),graft=mode===6;
  if(leafy||graft){
   let mates=[...adj[host]];
   if(a.sheet&&a.sheet.includes(host)){let mate=a.sheet.find(x=>x!==host);if(adj[host].has(mate))mates=[mate,...mates.filter(x=>x!==mate)]}
   for(const b of mates)for(const c of common(host,b)){let mid=scale(add(base,nodes[b].p),.5);candidates.push({...c,b,score:dot(unit(sub(c.p,mid)),aim)*2.1-neighbours(c.p).length*(graft?-.06:.075)+(a.sheet?.includes(b)?.28:0)+Math.cos(c.i*2.19+v[1]/255*T)*.42});}
  }
  if(!candidates.length){leafy=false;for(const c of vacant(host))candidates.push({...c,b:null,score:dot(c.d,aim)*2.2+dot(c.d,dir)*.48-neighbours(c.p).length*.16+Math.cos(c.i*2.39+v[1]/255*T)*(.38+v[14]/255*.8)})}
  if(!candidates.length)throw Error('finite occupied lattice unexpectedly has no frontier');
  candidates.sort((a,b)=>b.score-a.score);let choice=candidates[0];
  const id=node(choice.p,birth,a.index,kind,host);
  const axial=choice.b===null||mode===6;
  edge(host,id,birth,axial?(mode===5?'root':'axis'):'rib',a.index,axial?(.046+v[6]/255*.105):.045);
  let addedFaces=0,joined=0;
  if(choice.b!==null){if(face(host,choice.b,id,birth,a.index,v,a.index*10000+Math.floor(r/(2+v[10]%5))))addedFaces++;a.sheet=(v[5]&1)?[id,host]:[id,choice.b]}
  // Adjacent contacts may weld into vascular bridges or new lamina; no non-lattice connection.
  const near=neighbours(choice.p).filter(n=>n!==host&&n!==choice.b);
  if(graft||mode===7||(v[7]&15)===4){
   const ordered=near.sort((x,y)=>Number(nodes[x].owner===a.index)-Number(nodes[y].owner===a.index)||x-y);
   for(const other of ordered.slice(0,1+v[15]%2)){
    if(!edgeMap.has(edgeKey(id,other))){edge(id,other,birth,'graft',a.index,.064+v[9]/255*.07);joined++;if(nodes[other].owner!==a.index)totalFusions++;}
    if((mode===7||graft)&&dot(sub(nodes[host].p,nodes[other].p),sub(nodes[host].p,nodes[other].p))===2&&face(host,other,id,birth,a.index,v,a.index*10000+r))addedFaces++;
   }
  }
  // Bloom tissue can open a little folded fan using neighbouring sites already shared by other LOTS.
  if((mode===4||mode===7||(mode===1&&v[11]>90))&&near.length>0){for(const other of near.slice(0,3)){if(dot(sub(nodes[host].p,nodes[other].p),sub(nodes[host].p,nodes[other].p))===2&&face(host,other,id,birth,a.index,v,a.index*10000+r))addedFaces++;}}
  a.last=host;a.tip=id;a.life.push(id);a.dir=unit(add(scale(dir,mode===2?.28:.44),unit(sub(choice.p,base))));
  batch.push({lot:a.index+1,peer:peer.index+1,action:kind,node:id,parent:host,foreign:nodes[host].owner!==a.index&&host!==0,triangles:addedFaces,joins:joined,math:o.math,glyphs:o.glyphs,program:hex(syn.program),output:v.slice(0,8)});
 }
 if(nodes.length-startN!==12||batch.length!==12)throw Error('compulsory contributions violated');
 history.push({round:r,nodes:nodes.length,faces:faces.length,edges:edges.length,active:12,resource:0,batch,newNodes:nodes.length-startN,newFaces:faces.length-startF,newEdges:edges.length-startE});
 }
 return {seed,langlands:on,channels,traits,law:hex(agents.flatMap(a=>a.tape.slice(0,2))),nodes,edges,faces,history,events,limit,summary:{rounds,nodes:nodes.length,edges:edges.length,faces:faces.length,active:12,encounters:agents.map(a=>a.visits),fusions:totalFusions,terminal:'compulsory observation boundary'}};
}
})();
if(typeof self!=='undefined'&&typeof importScripts==='function')self.onmessage=e=>{try{self.postMessage({ok:true,run:growLattice(e.data.seed,e.data)})}catch(err){self.postMessage({ok:false,error:String(err)})}};
