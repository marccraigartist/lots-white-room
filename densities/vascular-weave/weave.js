'use strict';
if(typeof importScripts==='function')importScripts('lots47-vm.js');
const growWeave=(()=>{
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
const N=12,U=[0,1,0],mix=(a,b,k)=>add(scale(a,1-k),scale(b,k)),ease=x=>{x=cl(x,0,1);return x*x*(3-2*x)},orth=(d,angle)=>{let a=unit(cross(d,Math.abs(d[1])>.92?[1,0,0]:U)),b=unit(cross(d,a));return unit(add(scale(a,Math.cos(angle)),scale(b,Math.sin(angle))))};
const world=p=>[dot(p,unit([1,-1,0])),dot(p,unit([1,1,1])),dot(p,unit([1,1,-2]))];
return (seed,opt={})=>{
 if(!/^[0-9a-f]{32}$/i.test(seed))throw Error('Expected 128-bit seed');
 const bytes=seed.match(/../g).map(x=>parseInt(x,16)),on=opt.langlands!==false,rounds=cl(Math.floor(opt.rounds||72),36,100),soloRounds=Math.round(rounds*.43),joinRounds=12,joinEnd=soloRounds+joinRounds;
 const rings=[],links=[],history=[],grafts=[],agents=[],tips=[],used=Array.from({length:12},()=>new Set()),owned=Array.from({length:12},()=>[]),localCount=Array(12).fill(0),coordinates=[];
 const dsu=Array.from({length:12},(_,i)=>i),find=i=>{while(dsu[i]!==i)i=dsu[i];return i},union=(a,b)=>{let x=find(a),y=find(b);if(x!==y)dsu[y]=x;},componentCount=()=>new Set(dsu.map((_,i)=>find(i))).size;
 const hash=(a,b)=>((a*193+b*47+((a^b)*11))&255),native=(a,r)=>{let peer=agents[(a.index+1+a.memory%11)%12],syn=synth(a,peer,peer.mail,by(rings.length^links.length),by(r)),ob=[a.memory,peer.mail,by(localCount[a.index]),by(tips.filter(t=>t.owner===a.index).length),by(r),by(grafts.length+componentCount()*17),0,by(rings[a.last]?.id||0)],m=math(a.index,ob[0],ob[1],ob[4],ob[3]);ob[6]=on?m.byte:0;let q=execute(syn.program,ob),v=q.r.concat(q.stream,q.next);a.visits++;a.tape=q.next.slice();a.mail=q.stream.at(-1);a.memory=crossWord(a.memory,v[2]);return{v,peer:peer.index+1,glyphs:glyphs(q),math:{...m,byte:ob[6],enabled:on},law:hex(syn.program)}};
 function ring(o){let a={id:rings.length,...o};rings.push(a);owned[a.owner].push(a.id);return a}
 function link(a,b,born,kind='growth',owner=rings[b].owner){let e={id:links.length,a,b,born,kind,owner};links.push(e);return e}
 function addTip(a,id,d,depth,root,r,phase){let t={id:tips.length,owner:a.index,node:id,d:unit(d),depth,root,born:r,step:0,phase,sleep:r,closed:false,energy:.9,turn:0};tips.push(t);return t}
 const ringSeedAngles=bytes.slice(0,12).map((n,i)=>(i+((n-128)/128)*.17)*T/12);
 // Each founder has a distinct reference lattice namespace. Poses converge in confluence.
 for(let i=0;i<12;i++){
  let a=artist(bytes[i],i),angle=ringSeedAngles[i],col=i%4,row=Math.floor(i/4),start=[(col-1.5)*7,(1-row)*9,(row-1)*1.4],end=[Math.cos(angle)*(1.15+.85*bytes[i]/255),(.5-bytes[(i+3)%16]/255)*.45,Math.sin(angle)*(1.15+.85*bytes[i]/255)];
  let n=ring({owner:i,space:i,q:[0,0,0],p:[0,0,0],d:U,u:[1,0,0],v:[0,0,1],w:.16,h:.13,born:0,parent:-1,phase:angle,form:'seed',density:.9,hue:88,age:0});
  used[i].add('0,0,0');agents.push({...a,tape:bootstrap(a),mail:bytes[i],visits:0,root:n.id,last:n.id,start,end,angle,traits:null});
 }
 function pose(i,r){let a=agents[i],f=ease((r-soloRounds)/joinRounds);return mix(a.start,a.end,f)}
 function wp(n,r){return n.space>=0?add(n.p,pose(n.space,r)):n.p.slice()}
 function coord(n){return n.space>=0?n.q:null}
 function grow(a,t,r,v,k,forcedHost=null){
  let p=rings[forcedHost??t.node],tr=a.traits,root=t.root,d=t.d,phase=t.phase+t.step*(.20+tr.twist*.52),side=orth(d,phase),nudge=(v[(k+6)%v.length]-128)/128;
  let grav=root?[0,-1,0]:U,target=unit(add(add(scale(d,1.30),scale(grav,root?.07+tr.root*.12:.01+tr.height*.24)),scale(side,(.17+tr.curl*.95)*(nudge*.55+.53))));
  if(!root&&tr.height<.29&&t.depth===0)target=unit([target[0],target[1]*.72,target[2]]);
  let q=p.q,space=p.space,chosen=null;
  if(space>=0){const opts=dirs.map((n,j)=>({q:add(q,n),d:unit(world(n)),j})).filter(c=>!used[space].has(key(c.q)));
   if(!opts.length)return null;chosen=opts.map(c=>({...c,score:dot(c.d,target)*2.35+Math.sin(c.j*2.19+v[(k+3)%v.length]/41)*.18-.08*dirs.reduce((s,w)=>s+Number(used[space].has(key(add(c.q,w)))),0)})).sort((a,b)=>b.score-a.score)[0];q=chosen.q;used[space].add(key(q));target=unit(mix(target,chosen.d,.18+tr.lattice*.24));}
  const segment=(.24+tr.internode*.40+v[(k+4)%v.length]/255*.25)*(root?.8:1)*Math.pow(.94,t.depth),pt=add(p.p,scale(target,segment));
  const u0=unit(add(p.u,scale(target,-dot(p.u,target)))),u=norm(u0)<.1?orth(target,phase):unit(add(scale(u0,.89),scale(orth(target,phase),.11))),vv=unit(cross(target,u));
  // All growth uses the same closed triangular ring and shared vertices; geometry swells or flattens.
  const pulse=.5+.5*Math.sin(t.step*(.35+tr.flare*.24)+tr.phase),wave=.5+.5*Math.sin(t.step*.28+t.phase),nativeShape=(v[(k+8)%v.length]^hash(t.step,a.index))/255;
  const activeFlare=!root&&t.step>1&&((wave*(.45+tr.flare*.8)+nativeShape*.21)>(t.depth===0?.64:.32));
  let wantW=(root?.042+tr.root*.07:.067)+tr.body*(root?.11:.24);let wantH=wantW*(root?.82:.69+tr.roundness*.40);
  if(activeFlare){let m=(.38+tr.flare*1.65)*pulse*(.52+nativeShape*.66);wantW+=m;wantH+=m*(.25+tr.roundness*.67);}
  if(!root&&t.depth===0&&tr.habit>.65){wantW+=(.36+tr.flare*.60)*pulse;wantH+=wantW*(.16+tr.roundness*.30);} if(root&&tr.root>.65){wantW+=.17*pulse;wantH+=.12*pulse;}
  const slender=Math.pow(.83,t.depth);wantW*=slender;wantH*=slender;
  const width=cl(p.w*.41+wantW*.59,.03,1.65),thick=cl(p.h*.42+wantH*.58,.025,1.14),form=root?'rhizome':activeFlare?(wantH/wantW<.52?'folded frond':'swollen tissue'):'shoot';
  let n=ring({owner:a.index,space,q,p:pt,d:target,u,v:vv,w:width,h:thick,born:r,parent:p.id,phase:phase,form,density:cl(.66+tr.density*.28+(nativeShape-.5)*.18,.44,.99),hue:root?22+tr.hue*.16:tr.hue+(nativeShape-.5)*23,age:0});
  link(p.id,n.id,r,forcedHost!==null?'shared growth':'growth',a.index);t.node=n.id;t.d=target;t.step++;t.phase+=.11+tr.twist*.16;t.turn=nudge;a.last=n.id;localCount[a.index]++;return n.id;
 }
 function startFrom(a,r,v,forced){let candidates=(forced?owned.flat():owned[a.index]).map(id=>rings[id]).filter(x=>x.born<r&&x.form!=='seed'&&(x.space>=0?dirs.some(d=>!used[x.space].has(key(add(x.q,d)))):true));
  if(!candidates.length)return addTip(a,a.root,unit([Math.cos(a.angle),.82,Math.sin(a.angle)]),0,false,r,v[2]/255*T);
  let p=candidates[(v[2]*257+v[8]+r*17)%candidates.length],root=p.form==='rhizome',dir=unit(add(scale(p.d,.38),scale(orth(p.d,(v[4]/255*T+p.phase)),.94)));if(root)dir=unit(add(dir,[0,-.13,0]));let depth=1+(v[5]%3===0?1:0);return addTip(a,p.id,dir,depth,root,r,p.phase+v[3]/255*T)}
 let order=null;
 for(let r=1;r<=rounds;r++){
  const stage=r<=soloRounds?'independent':r<=joinEnd?'binding':'confluence',batch=[],before=rings.length;
  let outputs=agents.map(a=>native(a,r));
  for(let i=0;i<12;i++){
   const a=agents[i],o=outputs[i],v=o.v;
   if(r===1){
    let m=j=>(v[j%v.length]^bytes[(i+j+1)%16]^hash(i,j))/255;
    const tr={height:m(0),curl:m(1),branch:m(2),internode:m(3),roundness:m(4),flare:m(5),density:m(6),lattice:m(7),twist:m(8),habit:m(9),body:m(10),root:m(11),hue:48+m(12)*100,phase:m(13)*T};
    a.traits=tr;let az=a.angle+tr.phase,vertical=.25+tr.height*.74;
    addTip(a,a.root,unit([Math.cos(az)*(1-vertical),vertical,Math.sin(az)*(1-vertical)]),0,false,1,tr.phase);
    if(tr.root>.22)addTip(a,a.root,unit([Math.cos(az+.9)*.33,-1,Math.sin(az+.9)*.33]),0,true,2,tr.phase+1);
   }
   let tr=a.traits,own=tips.filter(t=>t.owner===i&&!t.closed&&t.sleep<=r);
   for(let t of own){let max=t.root?5+Math.floor(tr.root*10):8+Math.floor(tr.height*15)+Math.floor(tr.body*6)-t.depth*2;if(t.step>max&&t.depth!==0)t.closed=true;else if(t.root&&t.step>max)t.closed=true;}
   own=own.filter(t=>!t.closed);
   // Every LOT grows on every round. A finite number of locally blocked tips is not a veto.
   let count=1+(v[0]%5===0?1:0)+(stage==='confluence'&&v[5]%4===0?1:0),produced=[],shared=0,attempts=0;
   for(let k=0;k<count;k++){
    let pool=own.filter(t=>!t.closed);let t=pool.length?pool[(v[(k+1)%v.length]+r+k)%pool.length]:startFrom(a,r,v,false);
    if(stage==='confluence'&&(v[(k+11)%v.length]&7)===2){t=startFrom(a,r,v,true);if(rings[t.node].owner!==i)shared++;}
    let id=grow(a,t,r,v,k);while(id===null&&attempts++<20){t.closed=true;t=startFrom(a,r,v,stage==='confluence');id=grow(a,t,r,v,k+attempts)}
    if(id===null){let candidates=rings.filter(n=>n.space>=0&&(stage==='confluence'||n.owner===i)&&dirs.some(d=>!used[n.space].has(key(add(n.q,d)))));if(!candidates.length)throw Error('frontier exhausted');let p=candidates[(v[2]+r)%candidates.length];t=addTip(a,p.id,orth(p.d,tr.phase+r*.6),1,false,r,tr.phase);id=grow(a,t,r,v,k);if(id===null)throw Error('compulsory growth failed');}
    produced.push(id);
    if(t.step>2&&r>3&&tips.filter(x=>x.owner===i&&!x.closed).length<6&&((v[(k+7)%v.length]+i+r)%100)<(17+tr.branch*51)){
     let p=rings[id],dir=unit(add(scale(p.d,.45),scale(orth(p.d,t.phase+tr.phase+v[6]/255*T),.92)));if(t.root)dir=unit(add(dir,[0,-.3,0]));addTip(a,id,dir,t.depth+1,t.root,r+1,t.phase+1.7);
    }
    if((t.step%5===0)&&t.depth>0&&v[9]%6===0)t.sleep=r+2;
   }
   batch.push({lot:i+1,peer:o.peer,action:'grow',rings:produced,shared,math:o.math,glyphs:o.glyphs,law:o.law,output:v.slice(0,8)});
  }
  if(r===soloRounds+1){
   // Native ordering, constrained to a single spanning cycle: no LOT can abstain from contact.
   order=agents.map((a,i)=>({i,n:outputs[i].v[1]*257+outputs[i].v[7]})).sort((a,b)=>a.n-b.n||a.i-b.i).map(x=>x.i)
  }
  if(stage==='binding'){
   let slot=r-soloRounds-1,ai=order[slot],bi=order[(slot+1)%12],a=agents[ai],b=agents[bi],v=outputs[ai].v;
   // Choose the nearest existing tissue in the final close-packed arrangement, with a native bias.
   const A=owned[ai].filter(id=>rings[id].space===ai&&rings[id].born<=soloRounds),B=owned[bi].filter(id=>rings[id].space===bi&&rings[id].born<=soloRounds);let best=null;
   for(let id of A)for(let jd of B){let p=wp(rings[id],joinEnd),q=wp(rings[jd],joinEnd),distance=norm(sub(p,q)),penalty=(rings[id].form==='seed'||rings[jd].form==='seed')?.19:0;let score=distance+penalty+.07*Math.cos((id+jd+v[4])*1.71);if(!best||score<best.score)best={id,jd,score,distance};}
   let p=rings[best.id],q=rings[best.jd];let connection={id:grafts.length,a:p.id,b:q.id,owner:ai,other:bi,born:r,kind:'binding',phase:v[5]/255*T,thick:.105+v[6]/255*.085,fold:(v[7]-128)/128,segments:Math.max(4,Math.min(30,Math.ceil(best.distance/.26)+2))};
   grafts.push(connection);union(ai,bi);batch[ai].binding={id:connection.id,to:bi+1,a:p.id,b:q.id};batch[ai].action='grow and bind';
  }
  history.push({round:r,stage,batch,rings:rings.length,links:links.length,grafts:grafts.length,components:componentCount(),newRings:rings.length-before});
 }
 if(componentCount()!==1||grafts.length!==12)throw Error('compulsory confluence incomplete');
 return {seed,langlands:on,rounds,soloRounds,joinEnd,N,channels,agents:agents.map(a=>({lot:a.index+1,root:a.root,start:a.start,end:a.end,traits:a.traits,visits:a.visits})),rings,links,grafts,history,summary:{rounds,rings:rings.length,triangles:(links.length+grafts.reduce((s,g)=>s+g.segments,0))*N*2,grafts:grafts.length,components:componentCount(),encounters:agents.map(a=>a.visits),sharedGrowth:history.reduce((sum,h)=>sum+h.batch.reduce((s,b)=>s+b.shared,0),0)}};
};
})();
if(typeof self!=='undefined'&&typeof importScripts==='function')self.onmessage=e=>{try{self.postMessage({ok:true,run:growWeave(e.data.seed,e.data)})}catch(err){self.postMessage({ok:false,error:String(err)})}};
