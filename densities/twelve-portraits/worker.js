'use strict';
if(typeof importScripts==='function')importScripts('../wild-lattice/lots47-vm.js');
const runRoom=(()=>{
const N=46, NN=N*N, V=N*NN, C=(N-1)/2, S=C-3, src='https://github.com/constantterm/gln/blob/2e2c0bfdd88ec0fd0bc137d3b503558aeb2d7474/Challenge.lean';
const channels=[['dualP',335,'structural'],['parameterDim',337,'indirect'],['shift',339,'structural'],['sup',341,'structural'],['RI.realWeilTensorDecomposition',388,'structural'],['detSign',402,'indirect'],['restrictRealParameterToComplex',825,'structural'],['pz',830,'structural'],['antiholomorphicExponents',832,'indirect'],['eulerFactorPolynomial',4081,'indirect'],['ten',4083,'indirect'],['qs',4085,'indirect']].map(([name,line,group])=>({name,line,group,url:src+'#L'+line}));
function kMath(i,m,p,r,pressure){let k=1+m%9,l=1+p%7,z=(m-128)/32,s=(p-128)/40,n=1+(r+pressure)%5,v,desc;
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
 case 10:{let a=m/255*2*Math.PI,b=p/255*2*Math.PI;v=Math.cos(a+b);desc='Re(exp(i(a+b))) = '+v.toFixed(3);break}
 case 11:v=Math.pow(2+(m%7),Math.max(-3,Math.min(3,-s)));desc='q^(−s) = '+v.toFixed(3);break;
 }
 return {name:channels[i].name,value:v,byte:i===5?v*255:Math.round((v+32)*53+Math.abs(v)*13)&255,detail:desc};
}
const clip=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,vec=(x,y,z)=>[x,y,z],unit=a=>{let d=Math.hypot(...a)||1;return a.map(x=>x/d)},dot=(a,b)=>a.reduce((t,x,i)=>t+x*b[i],0),plus=(a,b)=>a.map((x,i)=>x+b[i]),minus=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),cross3=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
function point(i){return [(i%N-C)/S,(Math.floor(i/N)%N-C)/S,(Math.floor(i/NN)-C)/S]}
function at(p){let [x,y,z]=p.map(v=>clip(Math.round(v*S+C),0,N-1));return x+y*N+z*NN}
function lump(seed){let f=new Float32Array(V),p=seed/255*6.283;
 for(let i=0;i<V;i++){let [x,y,z]=point(i),a=x+.055*Math.sin(4*z+p),b=y+.07*Math.sin(4*x+p/2),q=z+.035*Math.sin(5*y+p);
 let r=Math.pow(Math.pow(Math.abs(a/.82),2.7)+Math.pow(Math.abs(b/.72),2.7)+Math.pow(Math.abs(q/.96),2.7),1/2.7);
 f[i]=(1-r)*.72+.025*Math.sin(9*x+3*y+p)*Math.sin(7*z-3*x)+.012*Math.sin(21*x+15*y)*Math.sin(16*z-9*y);
 }return f}
function stats(f){let count=0,mom=[0,0,0],edge=[];for(let z=1;z<N-1;z++)for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){let i=x+y*N+z*NN;if(f[i]<=0)continue;count++;mom[0]+=x;mom[1]+=y;mom[2]+=z;if(f[i-1]<=0||f[i+1]<=0||f[i-N]<=0||f[i+N]<=0||f[i-NN]<=0||f[i+NN]<=0)edge.push(i)}return {count,edge,center:mom.map(x=>x/(count||1)),sample:Math.floor(255*count/V)}}
function connected(f,count){let start=f.findIndex(v=>v>0);if(start<0)return false;let seen=new Uint8Array(V),q=new Int32Array(count),n=1;q[0]=start;seen[start]=1;for(let j=0;j<n;j++){let i=q[j];for(let off of [1,-1,N,-N,NN,-NN]){let p=i+off;if(f[p]>0&&!seen[p]){if(n>=count)return false;seen[p]=1;q[n++]=p}}}return n===count}
function pack(q){return q.r.concat(q.stream,q.next)}
function trace(q){return [...new Set(q.steps.flatMap(s=>s.path.map(p=>p.g)))].map(i=>language.names[i])}
function fieldRead(f,v){return Array.from({length:8},(_,j)=>clip(Math.round(128+f[at([0,1,2].map(k=>(v[(3*j+k)%v.length]-128)/99))]*95),0,255))}
function live(a,tape,input,round,on){let m=kMath(a.i,input[0],input[1],round,input[4]);let ob=input.slice();ob[6]=on?m.byte:0;let q=execute(tape,ob);return {q,v:pack(q),math:{...m,byte:ob[6]},glyphs:trace(q)}}
function stroke(f,stat,v,round,mandatory){
 let index=stat.edge[((v[0]<<16)|(v[1]<<8)|v[2])%stat.edge.length],p=point(index);
 let g=unit([f[index+1]-f[index-1],f[index+N]-f[index-N],f[index+NN]-f[index-NN]]);
 if(Math.hypot(...g)<.1)g=unit(mul(p,-1));
 let tangent=unit(cross3(g,Math.abs(g[2])>.85?[1,0,0]:[0,0,1])),b=unit(cross3(g,tangent)),angle=v[3]/255*6.283,side=plus(mul(tangent,Math.cos(angle)),mul(b,Math.sin(angle)));
 // A sculpting tool is a curved continuous sweep, not a template for a portrait.
 let depth= .34 + v[4]/255*1.36,rad=.15+v[5]/255*.37,turn=(v[6]-128)/128*.94,taper=(v[7]-128)/128*.50,stretch=.65+v[8]/255*1.2;
 let dir=unit(plus(mul(g,.68+v[9]/255*.48),mul(side,(v[10]-128)/128*.85)));
 let start=minus(p,mul(g,rad*.85)),end=plus(p,mul(dir,depth)),bend=mul(side,turn);
 return {start,end,bend,rad,taper,stretch,roll:v[11]/255*6.283,rough:.018+v[12]/255*.032,phase:v[13]/255*6.283}
}
function alter(tool,v){return {...tool,start:plus(tool.start,[(v[0]-128)/760,(v[1]-128)/760,(v[2]-128)/760]),end:plus(tool.end,[(v[3]-128)/510,(v[4]-128)/510,(v[5]-128)/510]),bend:mul(tool.bend,.45+v[8]/255),rad:tool.rad*(.72+v[9]/255*.6),phase:v[10]/255*6.283}}
function carve(f,tool){
 let {start,end,bend,rad,taper,stretch,roll,rough,phase}=tool,axis=unit(minus(end,start)),u=unit(cross3(axis,Math.abs(axis[2])>.9?[1,0,0]:[0,0,1])),w=cross3(axis,u),e=plus(mul(u,Math.cos(roll)),mul(w,Math.sin(roll))),h=cross3(axis,e),centers=[];
 for(let j=0;j<=12;j++){let t=j/12,q=plus(plus(mul(start,1-t),mul(end,t)),mul(bend,4*t*(1-t)));centers.push({q,r:rad*(1+t*taper)*(.86+.14*Math.sin(Math.PI*t))})}
 let pad=rad*(1+Math.abs(taper))*Math.max(stretch,1)+.10,lo=[0,1,2].map(k=>clip(Math.floor((Math.min(...centers.map(c=>c.q[k]))-pad)*S+C),1,N-2)),hi=[0,1,2].map(k=>clip(Math.ceil((Math.max(...centers.map(c=>c.q[k]))+pad)*S+C),1,N-2)),out=f.slice(),changed=0; 
 for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){let i=x+y*N+z*NN;if(f[i]<-.045)continue;let px=(x-C)/S,py=(y-C)/S,pz=(z-C)/S,best=9;
 for(let c of centers){let dx=px-c.q[0],dy=py-c.q[1],dz=pz-c.q[2],aa=dx*axis[0]+dy*axis[1]+dz*axis[2],bb=dx*e[0]+dy*e[1]+dz*e[2],cc=dx*h[0]+dy*h[1]+dz*h[2];let d=Math.sqrt(aa*aa+bb*bb/(stretch*stretch)+cc*cc)-c.r;if(d<best)best=d}
 best+=rough*(Math.sin(px*27+py*9+phase)*Math.sin(pz*19+py*7)+.35*Math.sin(pz*47+px*34));
 // Smooth MIN is always <= the original field: subtraction only.
 let k=.045,d=Math.max(k-Math.abs(f[i]-best),0)/k;out[i]= Math.min(f[i],best)-d*d*k*.25;if(f[i]>0&&out[i]<=0)changed++;
 }
 return {f:out,changed}
}
function mesh(f){
 const tetra=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]],off=[0,1,N,1+N,NN,1+NN,N+NN,1+N+NN],P=[],G=[],I=[],E=new Map();
 function vertex(a,b){let key=Math.min(a,b)*V+Math.max(a,b);if(E.has(key))return E.get(key);let t=f[a]/(f[a]-f[b]),p=point(a),q=point(b),id=P.length/3;P.push(...p.map((x,k)=>mix(x,q[k],t)));let g=[1,N,NN].map(k=>-mix(f[a+k]-f[a-k],f[b+k]-f[b-k],t));G.push(...unit(g));E.set(key,id);return id}
 function face(a,b,c,h,l){let pa=P.slice(3*a,3*a+3),pb=P.slice(3*b,3*b+3),pc=P.slice(3*c,3*c+3);let dir=minus(point(l),point(h)),d=dot(cross3(minus(pb,pa),minus(pc,pa)),dir);I.push(a,...(d<0?[c,b]:[b,c]))}
 for(let z=1;z<N-2;z++)for(let y=1;y<N-2;y++)for(let x=1;x<N-2;x++){let i=x+y*N+z*NN,mask=0;for(let k=0;k<8;k++)if(f[i+off[k]]>0)mask|=1<<k;if(!mask||mask===255)continue;
 for(let t of tetra){let h=[],l=[];for(let k of t)(f[i+off[k]]>0?h:l).push(i+off[k]);if(!h.length||!l.length)continue;
 if(h.length===1)face(...l.map(x=>vertex(h[0],x)),h[0],l[0]);else if(l.length===1)face(...h.map(x=>vertex(x,l[0])),h[0],l[0]);else{let a=vertex(h[0],l[0]),b=vertex(h[0],l[1]),c=vertex(h[1],l[0]),d=vertex(h[1],l[1]);face(a,b,c,h[0],l[0]);face(b,d,c,h[0],l[0])}}}
 return {p:new Float32Array(P),n:new Float32Array(G),i:new Uint32Array(I)}
}
function meshCheck(m){let n=m.p.length/3,edges=new Map(),next=Array.from({length:n},()=>[]);for(let s=0;s<m.i.length;s+=3){let t=[m.i[s],m.i[s+1],m.i[s+2]];for(let j=0;j<3;j++){let u=t[j],v=t[(j+1)%3],k=Math.min(u,v)*n+Math.max(u,v),p=edges.get(k)||[0,0];p[0]++;p[1]+=u<v?1:-1;edges.set(k,p);next[u].push(v);next[v].push(u)}}if(!n||[...edges.values()].some(p=>p[0]!==2||p[1]!==0))return false;let seen=new Set([0]),q=[0];for(let j=0;j<q.length;j++)for(let a of next[q[j]])if(!seen.has(a)){seen.add(a);q.push(a)}return q.length===n}
function runRoom(seed,opt={},send=()=>{}){
 if(!/^[0-9a-f]{24}$/i.test(seed))throw Error('12 seed bytes required');
 let bytes=seed.match(/../g).map(x=>parseInt(x,16)),seedByte=bytes.reduce((x,y)=>x^y,0),initial=lump(bytes[0]),st=stats(initial),base=artist(seedByte,0),tape=bootstrap(base),agents=Array.from({length:12},(_,i)=>({i,tape:tape.slice(),mem:base.memory,mail:0,f:initial.slice(),stat:st,tool:null,retired:false,visits:0,strokes:0,total:0,last:'Waiting'}));
 const on=opt.langlands!==false,social=opt.social!==false,cap=clip(Math.round(opt.rounds||15),2,32),history=[],initialCount=st.count;
 const publish=(r,changes)=>{let updates=changes.map(a=>{let m=a.dirty?mesh(a.f):null;if(m&&!meshCheck(m))throw Error('Surface verification failed for LOT '+(a.i+1));return {id:a.i,mesh:m,remaining:a.stat.count,removed:initialCount-a.stat.count,strokes:a.strokes,visits:a.visits,last:a.last,retired:a.retired,view:a.view,math:a.math,glyphs:a.glyphs,peer:a.peer}});send({phase:'frame',round:r,cap,updates,initialCount,channels,history:history.at(-1)},updates.flatMap(x=>x.mesh?[x.mesh.p.buffer,x.mesh.n.buffer,x.mesh.i.buffer]:[]))};
 // The first view is a single shared lump mesh replicated by the renderer.
 const initialMesh=mesh(initial);if(!meshCheck(initialMesh))throw Error('Invalid starting block');send({phase:'initial',mesh:initialMesh,initialCount,channels,cap},[initialMesh.p.buffer,initialMesh.n.buffer,initialMesh.i.buffer]);
 for(let round=1;round<=cap;round++){
  let snapshot=agents.map(a=>({f:a.f,stat:a.stat,tape:a.tape.slice(),mem:a.mem,mail:a.mail,tool:a.tool,retired:a.retired})),changed=[],events=[];
  for(let a of agents){if(a.retired)continue;let own=snapshot[a.i],room=social?snapshot.reduce((acc,b,j)=>((acc*31)^b.stat.count^b.stat.edge.length^(b.retired?j:0))&255,0):0,ob=[a.mem,a.mail,own.stat.sample,round&255,own.stat.edge.length&255,bytes[1]^room,0,bytes[2]],pre=live(a,a.tape,ob,round,on),pv=pre.v;let peer=(a.i+1+pv[0]%11)%12,observed=snapshot[peer],reading=fieldRead(social?observed.f:initial,pv),ownReading=fieldRead(own.f,pv);
   // Peer and self are actual sculpted fields, not aesthetic labels; observers also read internal tape.
   let input=ownReading.map((x,j)=>x^reading[j]^(social?observed.tape[(pv[1]+j)%32]:0)^own.tape[(pv[2]+j)%32]);input[0]^=a.mem;input[4]^=round;let q=live(a,pre.q.next,input,round,on),v=q.v;
   a.dirty=false;a.visits++;a.peer=social?peer:null;a.math=q.math;a.glyphs=q.glyphs;
   // Optional action is evaluated by the same native program; no forced cut after round one.
   const actions=round===1?['carve']:['carve','copy','adapt','observe','rest','retire'],choices=actions.map((mode,j)=>{let x=q.q.r.slice();x[0]^=j;x[1]^=reading[j%8];let o=live(a,q.q.next,x,round,on);return {mode,o,score:o.q.r[v[5]%8]}}).sort((a,b)=>b.score-a.score);
   let choice=choices[0],mode=choice.mode,used=null,removed=0;
   if(mode==='retire'){a.retired=true;a.last='Retired'}
   else if(mode==='rest'||mode==='observe')a.last=mode==='rest'?'Rested':'Observed LOT '+(peer+1);
   else {
    let qv=choice.o.v;
    for(let attempt=0;attempt<(round===1?10:5);attempt++){
     let t=mode==='copy'&&social&&observed.tool?observed.tool:mode==='adapt'&&social&&observed.tool?alter(observed.tool,qv):stroke(own.f,own.stat,qv,round,round===1),r=carve(own.f,t);
     if(r.changed>Math.max(12,initialCount*.003)&&r.changed<own.stat.count*.75){let st2=stats(r.f);if(st2.count>initialCount*.10&&connected(r.f,st2.count)){let m=mesh(r.f);if(meshCheck(m)){a.f=r.f;a.stat=st2;a.tool=t;a.dirty=true;if(r.changed>(a.major||0)){a.major=r.changed;let p=t.start;a.view=[Math.atan2(p[1],p[0])+.23,clip(Math.atan2(p[2],Math.hypot(p[0],p[1])),-1.1,1.1)]}removed=r.changed;used=mode==='copy'&&observed.tool&&social?'Copied':mode==='adapt'&&observed.tool&&social?'Adapted':'Carved';a.strokes++;a.total+=removed;break}}}
     let z=qv.slice(0,8);z[0]^=attempt+1;z[7]^=r.changed&255;qv=live(a,choice.o.q.next,z,round,on).v;
     if(mode==='copy'||mode==='adapt')break; // an unavailable copied mark is a refused proposal, never a forced replacement
    }
    if(round===1&&!removed)throw Error('Compulsory contact failed on LOT '+(a.i+1));
    a.last=used?(used+(used==='Carved'?'':' LOT '+(peer+1))):'Refused cut';
   }
   let feedback=[removed&255,(removed>>8)&255,a.stat.sample,round,a.strokes,a.retired?1:0,0,reading[0]],result=live(a,choice.o.q.next,feedback,round,on);
   a.tape=result.q.next.slice();a.mem=result.q.r[0];a.mail=result.q.r[1];
   events.push({lot:a.i+1,mode:a.last,peer:a.peer===null?null:a.peer+1,removed,math:a.math,glyphs:a.glyphs,remaining:a.stat.count});
   changed.push(a);
  }
  history.push({round,events});publish(round,changed);
  if(agents.every(a=>a.retired))break;
 }
 const summary=agents.map(a=>({lot:a.i+1,visits:a.visits,strokes:a.strokes,removed:initialCount-a.stat.count,remaining:a.stat.count,retired:a.retired,connected:connected(a.f,a.stat.count)}));send({phase:'done',summary,history,seed,social,langlands:on});return {summary,history,fields:agents.map(a=>a.f)}
}
return runRoom;})();
if(typeof self!=='undefined')self.onmessage=e=>{try{runRoom(e.data.seed,e.data,(m,t)=>self.postMessage(m,t||[]))}catch(err){self.postMessage({phase:'error',error:String(err.stack||err)})}}
