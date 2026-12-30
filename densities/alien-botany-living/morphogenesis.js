'use strict';
if(typeof importScripts==='function')importScripts('lots47-vm.js');
const growMorphology=(()=>{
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
const roles=['Division','Expansion','Branching','Thickening','Differentiation','Fusion','Folding','Unfolding','Coiling','Transport','Dormancy','Recycling'];
const U=[0,1,0],basisX=unit([1,-1,0]),basisY=unit([1,1,1]),basisZ=unit(cross(basisX,basisY));
const world=q=>[dot(q,basisX),dot(q,basisY),dot(q,basisZ)],smooth=x=>{x=cl(x,0,1);return x*x*(3-2*x)},mix=(a,b,k)=>add(scale(a,1-k),scale(b,k));
const perpendicular=(d,angle)=>{const a=unit(cross(d,Math.abs(d[1])>.92?[1,0,0]:U)),b=unit(cross(d,a));return unit(add(scale(a,Math.cos(angle)),scale(b,Math.sin(angle))))};
return (seed,opt={})=>{
 if(!/^[0-9a-f]{32}$/i.test(seed))throw Error('Expected a 128-bit seed');
 const bytes=seed.match(/../g).map(x=>parseInt(x,16)),on=opt.langlands!==false,rounds=Math.max(12,Math.min(100,Math.floor(opt.rounds||72))),limit={rounds,segments:520,sheets:240,tips:46};
 const agents=bytes.slice(0,12).map((m,i)=>{const a=artist(m,i);return {...a,tape:bootstrap(a),mail:m,visits:0}});
 const nodes=[],sheets=[],grafts=[],tips=[],history=[],frames=[],events=[],used=new Map(),links=new Set(),adj=[],eligible=[],lineage=[];
 let stock=27,water=1,traits,first,serial=0,recycled=0,rootTips=0;
 const emit=(r,type,data={})=>events.push({r,type,...data});
 function native(a,r){const b=agents[(a.index+1+a.memory%11)%12],syn=synth(a,b,b.mail,by(nodes.length^sheets.length^grafts.length),by(r)),ob=[a.memory,b.mail,by(nodes.length),by(tips.filter(t=>!t.dead&&t.sleep<=r).length),by(r),by(sheets.length),0,byte(stock*3)],m=math(a.index,ob[0],ob[1],ob[4],ob[3]);ob[6]=on?m.byte:0;
  const q=execute(syn.program,ob),v=q.r.concat(q.stream,q.next);a.visits++;a.tape=q.next.slice();a.mail=q.stream.at(-1);a.memory=crossWord(a.memory,v[2]);return {v,q,b,syn,math:{...m,byte:ob[6],enabled:on}};
 }
 function connect(a,b){let k=edgeKey(a,b);if(links.has(k))return false;if(dot(sub(nodes[a].q,nodes[b].q),sub(nodes[a].q,nodes[b].q))!==2)throw Error('non-nearest lattice link');links.add(k);adj[a].add(b);adj[b].add(a);return true}
 function refresh(){for(let n of nodes){if(n.parent>=0)n.p=add(nodes[n.parent].p,scale(n.d,n.len));}}
 function bud(id,d,root,depth,r,v){if(tips.filter(t=>!t.dead).length>=limit.tips)return null;const t={id:serial++,node:id,d:unit(d),root,depth,born:r,step:0,sleep:r,dead:false,energy:.7,phase:v/255*T,twist:0,signal:v};tips.push(t);if(root)rootTips++;return t}
 function insert(t,r,v,k){let p=nodes[t.node],root=t.root,d=t.d,rot=perpendicular(d,t.phase+t.twist*t.step+(v[(k+3)%v.length]-128)*.008);
  const g=root?[0,-1,0]:U,upBias=root?.14:(t.depth===0?.05+traits.habit*.25:.01+traits.upright*.09);
  const angle=(.11+traits.chaos*.30)*(t.depth===0?.55:1);
  let steer=unit(add(add(scale(d,1.2),scale(g,upBias)),scale(rot,angle)));if(!root&&traits.habit<.28&&t.depth===0)steer=unit([steer[0],steer[1]*.66,steer[2]]);
  // Continuous biological direction is embedded in the lattice, whose connectivity remains fixed.
  const options=dirs.map((a,i)=>({q:add(p.q,a),d:unit(world(a)),i})).filter(c=>!used.has(key(c.q)));
  if(!options.length){t.sleep=r+2;t.dead=t.depth>0;return null}
  let best=options.map(c=>({...c,score:dot(c.d,steer)*2.4-.11*dirs.reduce((s,a)=>s+Number(used.has(key(add(c.q,a)))),0)+Math.sin(c.i*2.1+v[(k+8)%v.length]/50)*.13})).sort((a,b)=>b.score-a.score)[0];
  let nd=unit(mix(steer,best.d,.18+traits.lattice*.19)),max=(.43+traits.internode*.41+v[(k+4)%v.length]/255*.20)*(root?.67:1)*Math.pow(.92,t.depth),len=max*(.23+.15*v[(k+6)%v.length]/255);
  let id=nodes.length,n={id,q:best.q,p:add(p.p,scale(nd,len)),parent:p.id,d:nd,len,max,born:r,root,axis:t.id,depth:t.depth,radius:.027,kind:root?'root':'stem',phase:t.phase+v[(k+7)%v.length]/255*T,age:0,carbon:t.energy};
  nodes.push(n);adj.push(new Set());used.set(key(n.q),id);connect(p.id,id);t.node=id;t.d=nd;t.step++;t.phase+=.20+traits.spiral*.78;t.energy=Math.max(.16,t.energy-.085);if(!root)eligible.push(id);return id
 }
 function organ(n,r,v,radial=false,j=0,count=1){
  if(sheets.length>=limit.sheets||n.root)return null;
  const phase=n.phase+r*.21+v[10]/255*T+(radial?j*T/count:0),side=perpendicular(n.d,phase),theta=radial?.97+v[9]/255*.48:.64+traits.spread*.63+v[4]/255*.38;
  const d=unit(add(scale(n.d,Math.cos(theta)),scale(side,Math.sin(theta)))),u0=unit(cross(d,Math.abs(d[1])>.94?[1,0,0]:U)),u=unit(add(scale(u0,.82),scale(unit(cross(d,side)),.18+v[7]/255*.5)));let normal=unit(cross(d,u));
  let length=(radial?1.25+traits.flower*2.4:2.15+traits.leafLen*4.0)*(.55+(v[11]^((n.id*37+r)&255))/255*.84)*Math.pow(.94,n.depth);
  let width=length*(radial?.12+traits.breadth*.34:.055+traits.breadth*.32+(v[12]^((n.id*19)&255))/255*.045);
  const s={id:sheets.length,parent:n.id,born:r,d,u,normal,len:length,width,open:.055,rows:1,maxRows:10+v[8]%8,maturity:0,curl:radial?.3:.5,fold:.8+(v[5]/255)*.7,phase,radial,
   lobes:2+v[13]%8,ruffle:radial?.025+traits.fringe*.05:(traits.dissection>.72?.16+traits.dissection*.31:traits.fringe*(.02+v[14]/255*.10)),dissection:radial?0:traits.dissection,asym:(v[15]/255-.5)*.25,point:radial?.65+v[16]/255*.50:.54+v[16]/255*.88,veins:5+v[17]%9,twist:(v[18]-128)/128*.64,pigment:v[19],hue:radial?traits.bloomHue+(v[19]-128)*.085:traits.hue+(v[19]-128)*.115,health:1,dead:null,age:0};
  sheets.push(s);n.lastOrgan=r;return s;
 }
 function snapshot(r){return {r,nodes:nodes.map(n=>[n.len,n.radius,...n.d]),sheets:sheets.map(s=>[s.open,s.rows,s.curl,s.fold,s.health])}}
 nodes.push({id:0,q:[0,0,0],p:[0,0,0],parent:-1,d:U,len:0,max:0,born:0,root:false,axis:-1,depth:0,radius:.14,kind:'seed',phase:0});used.set('0,0,0',0);adj.push(new Set());frames.push(snapshot(0));
 for(let r=1;r<=rounds;r++){
  const batch=[],before=nodes.length,beforeS=sheets.length;
  for(let i=0;i<12;i++){
   const a=agents[i],o=native(a,r),v=o.v,ids=[],active=()=>tips.filter(t=>!t.dead&&t.sleep<=r);
   if(r===1&&i===0){
    first=hex(o.syn.program);traits={upright:(v[0]+bytes[12])/510,chaos:(v[1]+bytes[13])/510,branch:v[2]/255,internode:(v[3]+bytes[3])/510,lattice:(v[4]+bytes[4])/510,spiral:(v[5]+bytes[5])/510,spread:(v[6]+bytes[6])/510,leafLen:(v[7]+bytes[7])/510,breadth:((v[8]^bytes[8]))/255,fringe:(v[9]+bytes[9])/510,flower:(v[10]+bytes[10])/510,hue:76+bytes[14]*.20,bloomHue:(292+((bytes[15]^v[11])/255)*123)%360,root:v[12]/255,branchAngle:.5+v[13]/255*.9,habit:(v[14]^bytes[0])/255,dissection:(v[15]^bytes[5])/255};
    const az=bytes[13]/255*T,vertical=.18+traits.habit*.82;bud(0,unit([Math.cos(az)*(1-vertical),vertical,Math.sin(az)*(1-vertical)]),false,0,1,v[5]);
   }
   let detail='',action=roles[i];
   if(i===0){ // Division: new axial lattice sections and new lamina rows.
    let list=active().sort((x,y)=>{const score=t=>t.energy*2.2+(t.depth===0?.32:0)-t.step*.018+Math.sin(t.id*1.7+v[3]/255*T)*.55;return score(y)-score(x)});
    const rate=2+Math.floor((v[0]+v[7])/510*5)+Math.min(4,Math.floor(list.length/5));
    for(let k=0;k<Math.min(rate,list.length);k++){let t=list[k];if(nodes.length>=limit.segments||stock<.28)break;if(t.energy<.13)continue;let id=insert(t,r,v,k);if(id!==null){ids.push(id);stock-=.36}}
    let rows=0;for(const s of sheets){if(s.dead!==null||s.rows>=s.maxRows||stock<.09)continue;if((s.id+r+v[6])%5===0)continue;s.rows++;rows++;stock-=.035}
    detail=ids.length+' new lattice growth sections; '+rows+' lamina rows';
   }else if(i===1){ // Expansion: turgor-like irreversible elongation of living tissue.
    let n=0;for(const c of nodes){if(c.id===0||c.len>=c.max-.001)continue;let rate=(.084+v[0]/255*.15)*water*(.74+c.carbon*.45);c.len=Math.min(c.max,c.len+rate*(c.max-c.len+.04));n++}
    refresh();detail=n+' growing sections expanded';
   }else if(i===2){ // Branching: activate new local meristems.
    let n=0;if(r===1){if(bud(0,unit([.23,-1,-.13]),true,0,2,v[3]))n++}
    const list=nodes.filter(c=>c.id>0&&!c.branch&&r-c.born>1&&r-c.born<21&&c.depth<3&&(!c.root||c.depth<1)&&adj[c.id].size<4);
    const cand=list.sort((a,b)=>{let f=c=>(c.root?-.15:0)+(c.depth===0?.25:0)+Math.sin(c.id*2.71+v[2]/30)*.48-(r-c.born)*.016;return f(b)-f(a)});
    const want=(r>3&&stock>2)?(v[0]<100+traits.branch*80+(1-traits.habit)*42?1:0)+(v[3]>208&&traits.branch>.36?1:0):0;
    for(const c of cand.slice(0,want)){let side=perpendicular(c.d,c.phase+v[6]/255*T),theta=(traits.branchAngle+.28)*( .84+v[4]/255*.30 ),dir=unit(add(scale(c.d,Math.cos(theta)),scale(side,Math.sin(theta))));if(c.root)dir=unit(add(dir,[0,-.30,0]));if(bud(c.id,dir,c.root,c.depth+1,r+1,v[7])){c.branch=true;n++;stock-=.12;}}
    detail=n+' new meristems'; 
   }else if(i===3){ // Thickening: radial deposition follows transported load and age.
    const load=new Float32Array(nodes.length).fill(1);for(const s of sheets)if(s.health>.08)load[s.parent]+=.50+s.open*s.rows*.12;
    for(let j=nodes.length-1;j>0;j--)load[nodes[j].parent]+=load[j];
    for(let c of nodes){let target=(c.root?.017:.025)+(.012+v[0]/255*.013)*Math.pow(load[c.id],.46)*(c.depth===0?1.08:1);if(c.id===0)target*=.78;c.radius+=Math.max(0,target-c.radius)*(.13+v[2]/255*.20)}
    detail=nodes.length+' radial thickness balances';
   }else if(i===4){ // Differentiation: organ identity, continuous shape, reproductive tissue.
    let candidates=eligible.map(id=>nodes[id]).filter(n=>!n.root&&r-n.born>0&&r-n.born<9&&!n.lastOrgan&&n.depth<=3);
    candidates.sort((x,y)=>(Math.sin(y.id*2.399+v[1]/80)-Math.sin(x.id*2.399+v[1]/80)));
    const want=Math.min(candidates.length,1+Math.floor(v[0]/255*(2+traits.leafLen*2.1)));
    for(const n of candidates.slice(0,want)){if(sheets.length>=limit.sheets||stock<.3)break;if(n.depth===0&&n.born<4&&r>8)continue;const radial=r>rounds*.48&&n.depth>0&&traits.flower>.39&&v[(n.id%6)+2]<12+traits.flower*55&&n.born>rounds*.35;
     let count=radial?4+v[5]%5:1;for(let j=0;j<count;j++){let s=organ(n,r,v,radial,j,count);if(s){ids.push(s.id);stock-=.08;}}
    }
    detail=ids.length+' newly differentiated membranes';
   }else if(i===5){ // Fusion: contact is necessary, never fabricated.
    let available=[];for(let a of nodes){if(a.id===0||adj[a.id].size>5)continue;for(let q of dirs){let b=used.get(key(add(a.q,q)));if(b===undefined||b<=a.id||links.has(edgeKey(a.id,b)))continue;let c=nodes[b],d=norm(sub(a.p,c.p));if(a.axis!==c.axis&&a.root===c.root&&d<(a.root?.47:.30)+v[4]/255*.23)available.push([a.id,b,d]);}}
    available.sort((a,b)=>a[2]-b[2]);const n=Math.min(available.length,v[0]<145?1:0);for(let j=0;j<n;j++){let [a,b]=available[j];if(connect(a,b)){grafts.push({a,b,born:r,radius:.028+v[5]/255*.025});ids.push(grafts.length-1)}}
    detail=ids.length+' physical neighbour fusions; '+available.length+' contacts';
   }else if(i===6){ // Folding: differential expansion across the lamina.
    let n=0;for(let s of sheets){if(s.dead!==null||s.open>.98)continue;let target=(v[(s.id%8)+1]/255-.43)*(.7+traits.fringe*.82);s.curl+= (target-s.curl)*(.105+v[0]/255*.08);s.fold+=(.11+traits.fringe*.65-s.fold)*.10;n++}
    detail=n+' developing membranes folded';
   }else if(i===7){ // Unfolding: maturation releases curvature and allows surface expansion.
    let n=0;for(let s of sheets){if(s.dead!==null||s.open>=.995)continue;const progress=s.rows/s.maxRows;s.open=Math.min(1,s.open+(.035+v[0]/255*.10)*progress*water);if(s.open>.88)s.fold*=.95;n++}
    detail=n+' membranes opened';
   }else if(i===8){ // Coiling: asymmetric growth reorients future meristems and soft young tissue.
    for(let t of active()){const a=(v[(t.id%6)+1]-128)/128*(.09+traits.chaos*.25);t.twist=cl(t.twist*.78+a,-.55,.55);t.phase+=t.twist;const normal=perpendicular(t.d,t.phase);t.d=unit(add(t.d,scale(normal,t.twist*.25)))}
    let n=0;for(let c of nodes){if(c.id===0||r-c.born>7)continue;let normal=perpendicular(c.d,c.phase+r*.09);c.d=unit(add(c.d,scale(normal,(v[0]/255-.48)*.021)));n++}
    refresh();detail=active().length+' tips steered; '+n+' young sections bent';
   }else if(i===9){ // Transport: photosynthetic source, root uptake, competitive allocation.
    const leafArea=sheets.reduce((s,l)=>s+(l.dead===null?l.open*l.len*l.width*l.health:0),0),roots=nodes.filter(n=>n.root).length;
    water=cl(.70+Math.sqrt(roots)*.05+(v[3]-128)/600,.55,1.23);stock=cl(stock+1.1+Math.min(7,leafArea*.062)+Math.min(2.5,Math.sqrt(roots)*.22),0,90);
    for(let t of tips){if(t.dead)continue;let light=t.root?.84:cl(.93-nodes[t.node].depth*.04+(nodes[t.node].p[1]>1?.12:0),.3,1.1);t.energy=cl(t.energy+.11+light*.10+Math.min(stock/60,.18)-(v[(t.id%7)+1]/255)*.07,.05,1);nodes[t.node].carbon=t.energy}
    detail='carbon stock '+stock.toFixed(1)+'; water index '+water.toFixed(2);
   }else if(i===10){ // Dormancy: independently pause and possibly release tips.
    let n=0,w=0;for(let t of tips){if(t.dead)continue;if(t.sleep>r){if((v[(t.id%7)+1]&15)===3&&t.energy>.4){t.sleep=r+1;w++}continue}let age=r-t.born,maxAge=(t.root?9+traits.root*7:10+traits.upright*15+traits.habit*20)-t.depth*2;if(age>maxAge&&t.step>3&&(v[(t.id%7)+1]<100)){t.dead=true;n++;}else if((v[(t.id%7)+1]+t.id+r)%17===0&&t.depth>0){t.sleep=r+2+v[4]%4;n++;}}
    detail=n+' tips paused/terminated; '+w+' released';
   }else { // Recycling: older membranes lose health, with resources returned to growth.
    let n=0;for(let s of sheets){if(s.dead!==null)continue;let age=r-s.born,threshold=(s.radial?13:30+traits.upright*24)+(s.id%7);if(age>threshold&&v[(s.id%7)+1]<110){s.health=Math.max(0,s.health-(.025+v[0]/255*.07));stock=Math.min(90,stock+.065);n++;if(s.health<.06){s.dead=r;recycled++;}}}
    detail=n+' senescing laminae; '+recycled+' recycled';
   }
   batch.push({lot:i+1,role:roles[i],peer:o.b.index+1,action,detail,ids,math:o.math,glyphs:glyphs(o.q),output:v.slice(0,8)});
  }
  frames.push(snapshot(r));history.push({round:r,nodes:nodes.length,sheets:sheets.length,grafts:grafts.length,active:tips.filter(t=>!t.dead&&t.sleep<=r).length,stock:Math.round(stock),batch,newNodes:nodes.length-before,newSheets:sheets.length-beforeS,recycled});
 }
 return {seed,langlands:on,channels:channels.map((c,i)=>({...c,role:roles[i]})),traits,law:first,nodes,sheets,grafts,frames,history,events,limit,summary:{rounds,nodes:nodes.length,sheets:sheets.length,grafts:grafts.length,active:history.at(-1).active,recycled,encounters:agents.map(a=>a.visits)}};
}
})();
if(typeof self!=='undefined'&&typeof importScripts==='function')self.onmessage=e=>{try{self.postMessage({ok:true,run:growMorphology(e.data.seed,e.data)})}catch(err){self.postMessage({ok:false,error:String(err)})}};
