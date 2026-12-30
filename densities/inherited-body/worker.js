'use strict';
if(typeof importScripts==='function')importScripts('../wild-lattice/lots47-vm.js');
const runInheritance=(()=>{
const N=70, NN=N*N, V=N*NN, C=(N-1)/2, S=15, src='https://github.com/constantterm/gln/blob/2e2c0bfdd88ec0fd0bc137d3b503558aeb2d7474/Challenge.lean';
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
const STAGES=['Head','Torso','Arms','Legs','Hands','Feet'];
const safe=p=>p.map(x=>clip(x,-1.98,1.98)),byte=x=>Math.round(x)&255;
const pack=q=>q.r.concat(q.stream,q.next),trace=q=>[...new Set(q.steps.flatMap(s=>s.path.map(p=>p.g)))].map(i=>language.names[i]);
function native(a,tape,obs,stage,on){let m=kMath(a.i,obs[0],obs[1],stage,obs[4]),input=obs.slice();input[6]=on?m.byte:0;let q=execute(tape,input);return {q,v:pack(q),math:{...m,byte:input[6]},glyphs:trace(q)}}
function count(f){let n=0;for(const x of f)if(x>0)n++;return n}
function connected(f,n){if(n<=0)return false;let start=f.findIndex(x=>x>0),q=new Int32Array(n),seen=new Uint8Array(V),end=1;q[0]=start;seen[start]=1;for(let i=0;i<end;i++){let p=q[i];for(let off of [-1,1,-N,N,-NN,NN]){let k=p+off;if(f[k]>0&&!seen[k]){if(end>=n)return false;seen[k]=1;q[end++]=k}}}return end===n}
function sample(f,p){let [x,y,z]=p.map(x=>clip(Math.round(x*S+C),0,N-1));return f[x+y*N+z*NN]}
function observations(body,bytes,stage){
 let v=[];for(let j=0;j<8;j++){let p=[0,1,2].map(k=>(bytes[(3*j+k)%bytes.length]-128)/65);let y=sample(body.f,p);v.push(clip(Math.round(128+y*100),0,255))}
 let history=body.lineage.reduce((h,x)=>((h*31)^x.lot^x.added^x.math.byte)&255,0);
 v[0]^=body.volume&255;v[1]^=(body.volume>>>8)&255;v[2]^=stage;v[3]^=history;
 let ports=Object.values(body.ports).flat(3).filter(Number.isFinite);for(let j=0;j<ports.length;j++)v[j%8]^=byte(ports[j]*101);return v
}
function boxRange(points,pad){let lo=[0,1,2].map(k=>clip(Math.floor((Math.min(...points.map(p=>p[k]))-pad)*S+C),2,N-3));let hi=[0,1,2].map(k=>clip(Math.ceil((Math.max(...points.map(p=>p[k]))+pad)*S+C),2,N-3));return [lo,hi]}
function blend(f,i,d,k=.075){if(d<f[i]-k)return;let h=Math.max(k-Math.abs(d-f[i]),0)/k;f[i]=Math.max(f[i],d)+h*h*k*.25}
function blob(f,c,r,angle,rough,phase){
 let [lo,hi]=boxRange([c],Math.max(...r)+.12),cs=Math.cos(angle),sn=Math.sin(angle),rr=Math.min(...r);
 for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){
 let X=(x-C)/S-c[0],Y=(y-C)/S-c[1],Z=(z-C)/S-c[2],a=cs*X+sn*Y,b=-sn*X+cs*Y;
 let p=Math.sqrt((a/r[0])**2+(b/r[1])**2+(Z/r[2])**2);
 let d=(1-p)*rr+rough*(Math.sin(a*19+b*8+phase)*Math.sin(Z*14-b*7)+.25*Math.sin(Z*39+a*35));
 if(d>-.09)blend(f,x+y*N+z*NN,d)
 }
}
function curve(points,steps=15){let out=[];for(let i=0;i<=steps;i++){let t=i/steps,seg=Math.min(points.length-2,Math.floor(t*(points.length-1))),u=t*(points.length-1)-seg,p0=points[Math.max(0,seg-1)],p1=points[seg],p2=points[seg+1],p3=points[Math.min(points.length-1,seg+2)];out.push(p1.map((_,k)=>.5*((2*p1[k])+(-p0[k]+p2[k])*u+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*u*u+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*u*u*u)))}return out}
function tube(f,points,r0,r1,bend,phase,rough=.018){
 let path=curve(points,Math.max(9,points.length*4)),segs=[];for(let j=0;j<path.length-1;j++){let a=path[j],b=path[j+1],d=minus(b,a),inv=1/(dot(d,d)||1),t=j/(path.length-1);segs.push({a,d,inv,t})}
 let pad=Math.max(r0,r1)*1.45+.13,[lo,hi]=boxRange(path,pad);
 for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){
 let px=(x-C)/S,py=(y-C)/S,pz=(z-C)/S,best=-2;
 for(let s of segs){let dx=px-s.a[0],dy=py-s.a[1],dz=pz-s.a[2],t=clip((dx*s.d[0]+dy*s.d[1]+dz*s.d[2])*s.inv,0,1),h=s.t+t/segs.length,r=mix(r0,r1,h)*(1+bend*.23*Math.sin(h*Math.PI*2+phase)+.08*Math.sin(h*17+phase)),a=dx-t*s.d[0],b=dy-t*s.d[1],c=dz-t*s.d[2];let v=r-Math.sqrt(a*a+b*b+c*c);if(v>best)best=v}
 let d=best+rough*(Math.sin(px*26+py*7+phase)*Math.sin(pz*21-py*12)+.28*Math.sin(pz*43+px*28));if(d>-.09)blend(f,x+y*N+z*NN,d,.057)
 }
}
function cutDimple(f,c,r,rough,phase){
 let [lo,hi]=boxRange([c],Math.max(...r)+.05);for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){let i=x+y*N+z*NN,p=[(x-C)/S-c[0],(y-C)/S-c[1],(z-C)/S-c[2]],d=(Math.sqrt(p.reduce((a,q,j)=>a+(q/r[j])**2,0))-1)*Math.min(...r)+rough*Math.sin(p[0]*24+p[2]*17+phase);let k=.035,m=Math.max(k-Math.abs(f[i]-d),0)/k;f[i]=Math.min(f[i],d)-m*m*k*.25}
}
function makePart(body,stage,v){
 let f=body.f.slice(),ports=JSON.parse(JSON.stringify(body.ports)),i=0,B=()=>v[i++%v.length]/255,R=(a,b)=>mix(a,b,B()),D=(r)=>R(-r,r),phase=R(0,Math.PI*2),rough=R(.012,.031),shapes=0;
 const bl=(p,r)=>{blob(f,p,r,R(-1,1),rough,phase);shapes++},tu=(p,r0,r1)=>{tube(f,p.map(safe),r0,r1,R(-.8,1),phase,rough*.78);shapes++};
 if(stage===0){
  let center=[D(.15),D(.10),R(1.28,1.52)],r=[R(.25,.51),R(.24,.48),R(.30,.50)];bl(center,r);
  // Optional asymmetric cranial lobes and irregular sculpted recesses, not preset faces.
  let lobes=1+Math.floor(B()*5);for(let j=0;j<lobes;j++){
   let ang=R(0,Math.PI*2),p=plus(center,[Math.cos(ang)*r[0]*R(.38,.87),Math.sin(ang)*r[1]*R(.38,.87),D(r[2]*.68)]);
   let a=R(.13,.27);bl(p,[a*R(.75,1.5),a*R(.7,1.3),a*R(.85,1.7)]);
  }
  let neck=plus(center,[D(.10),D(.10),-r[2]*.68]);tu([center,neck,plus(neck,[D(.06),D(.06),-.15])],R(.13,.22),R(.12,.22));ports.neck=neck;ports.head=center;
  let recesses=Math.floor(B()*3.6);for(let j=0;j<recesses;j++){let a=R(-1.0,1.0),p=plus(center,[a*r[0]*.65,-r[1]*R(.77,1.05),D(r[2]*.55)]);cutDimple(f,p,[R(.10,.20),R(.08,.20),R(.085,.19)],.012,phase)}
 }else if(stage===1){
  let neck=ports.neck,shoulder=plus(neck,[D(.21),D(.22),-R(.18,.36)]),waist=[D(.32),D(.24),R(-.08,.24)],hip=[D(.31),D(.21),-R(.35,.57)],r0=R(.19,.33),r1=R(.22,.39),r2=R(.18,.40);
  tu([neck,shoulder,waist,hip],r0,r2);bl(shoulder,[R(.31,.53),R(.20,.39),R(.25,.48)]);bl(waist,[r1,R(.18,.37),R(.25,.48)]);bl(hip,[R(.26,.44),R(.19,.34),R(.20,.36)]);
  let ridges=Math.floor(B()*3.2);for(let j=0;j<ridges;j++){let t=R(.28,.78),p=plus(mul(shoulder,1-t),mul(hip,t));p[0]+=D(r1*.65);p[1]+=R(-.22,.22);bl(p,[R(.15,.30),R(.17,.32),R(.15,.28)])}
  ports.shoulder=shoulder;ports.hip=hip;ports.waist=waist;
 }else if(stage===2){
  let shoulder=ports.shoulder,waist=ports.waist,n=2+(B()>.66?1:0)+(B()>.91?1:0),wrists=[];for(let j=0;j<n;j++){let side=j%2?-1:1,t=j<2?0:R(.22,.68),root=plus(shoulder,mul(minus(waist,shoulder),t));let elbow=safe(plus(root,[side*R(.47,.91),D(.55),R(-.65,.28)]));let p=safe([clip(elbow[0]+side*R(.18,.67),-1.48,1.48),clip(elbow[1]+D(.70),-1.37,1.37),clip(elbow[2]+R(-.72,.48),-1.12,1.64)]);let r=R(.12,.25),w=R(.095,.16);tu([root,elbow,p],r,w);if(B()>.5)bl(elbow,[r*R(.85,1.5),r*R(.8,1.35),r*R(.9,1.45)]);wrists.push({p,dir:unit(minus(p,elbow)),r:w})}ports.wrists=wrists;
 }else if(stage===3){
  let hip=ports.hip,n=2+(B()>.76?1:0),ankles=[];for(let j=0;j<n;j++){let side=j===2?0:j%2?-1:1,p=plus(hip,[side*R(.10,.27),D(.12),D(.045)]),knee=safe([p[0]+side*R(.22,.62)+D(.12),p[1]+D(.55),-R(.88,1.15)]),a=[clip(knee[0]+side*R(-.17,.49),-1.32,1.32),clip(knee[1]+D(.48),-1.12,1.12),-R(1.43,1.78)],r=R(.18,.30),r2=R(.105,.16);tu([p,knee,a],r,r2);if(B()>.4)bl(knee,[r*R(.8,1.25),r*R(.85,1.3),r*R(.8,1.4)]);ankles.push({p:a,dir:unit(minus(a,knee)),r:r2})}ports.ankles=ankles;
 }else if(stage===4){
  for(let w of ports.wrists){let dir=unit(plus(mul(w.dir,.65),[D(.47),D(.47),D(.47)])),p=safe(plus(w.p,mul(dir,R(.14,.23)))),r=R(.12,.20);tu([w.p,p],Math.max(w.r,.115),r*.83);bl(p,[r*R(.75,1.35),r*R(.78,1.35),r*R(.75,1.25)]);
   let lateral=unit(cross3(dir,Math.abs(dir[2])>.88?[0,1,0]:[0,0,1])),other=unit(cross3(dir,lateral)),n=2+Math.floor(B()*4);
   for(let j=0;j<n;j++){let spread=(j-(n-1)/2)/(n-1),start=plus(p,mul(lateral,spread*r*1.35)),tip=safe(plus(plus(p,mul(dir,R(.22,.46))),plus(mul(lateral,spread*R(.31,.61)),mul(other,D(.17))))),knuckle=plus(mul(start,.55),mul(tip,.45));knuckle=plus(knuckle,mul(other,D(.105)));tu([start,knuckle,tip],R(.085,.125),R(.069,.095))}
  }
 }else{
  for(let a of ports.ankles){let dir=unit([D(.7),R(-1,-.20),R(-.14,.21)]),p=safe(plus(a.p,mul(dir,R(.16,.31)))),r=R(.15,.23);tu([a.p,plus(a.p,[0,0,-.10]),p],Math.max(a.r,.13),r*.8);bl(p,[r*R(.9,1.45),r*R(1.0,1.65),r*R(.6,.97)]);
   let lat=unit(cross3(dir,[0,0,1])),n=2+Math.floor(B()*4);for(let j=0;j<n;j++){let u=(j-(n-1)/2)/(n-1),root=plus(p,mul(lat,u*r)),tip=safe(plus(plus(root,mul(dir,R(.16,.30))),mul(lat,u*R(.13,.25))));tip[2]=clip(tip[2]+D(.075),-1.98,1.95);tu([root,tip],R(.087,.126),R(.07,.10))}
  }
 }
 return {f,ports,shapes}
}
function runRoom(seed,opt={},send=()=>{}){
 if(!/^[0-9a-f]{24}$/i.test(seed))throw Error('12 seed bytes required');
 let bytes=seed.match(/../g).map(x=>parseInt(x,16)),s=bytes.reduce((a,b)=>(a*31+b)&255,0),base=artist(s,0),tape=bootstrap(base),agents=Array.from({length:12},(_,i)=>({i,tape:tape.slice(),mem:base.memory,mail:0,visits:0})),bodies=Array.from({length:12},(_,i)=>({id:i,f:new Float32Array(V).fill(-1),ports:{},lineage:[],volume:0})),on=opt.langlands!==false;
 send({phase:'initial',channels,stages:STAGES,cap:6,initialCount:0});let history=[];
 for(let stage=0;stage<6;stage++){
  let changes=[],events=[];
  for(let j=0;j<12;j++){
   let body=bodies[j],a=agents[(j+stage)%12],before=body.volume;
   let obs=observations(body,bytes,stage);obs[0]^=a.mem;obs[1]^=a.mail;
   let first=native(a,a.tape,obs,stage,on),candidates=[];
   for(let k=0;k<4;k++){let x=first.q.r.slice();x[0]^=k;x[2]^=stage;x[3]^=body.lineage.length;let q=native(a,first.q.next,x,stage,on);let ev=native(a,q.q.next,[...q.q.r.slice(0,6),0,body.volume&255],stage,on);candidates.push({q,ev,score:ev.q.r[first.v[0]%8],k})}
   candidates.sort((a,b)=>b.score-a.score||a.k-b.k);let accepted;
   for(let c of candidates){
    let p=makePart(body,stage,c.q.v),n=count(p.f);if(n<=before+10||!connected(p.f,n))continue;
    // Additions retain the inherited positive samples (head is the only initial sculpting stage).
    if(stage>0){let lost=false;for(let z=0;z<V;z++)if(body.f[z]>0&&p.f[z]<=0){lost=true;break}if(lost)continue;}
    let m=mesh(p.f);if(!meshCheck(m))continue;accepted={p,n,m,c};break
   }
   if(!accepted)throw Error('LOT '+(a.i+1)+' could not attach '+STAGES[stage]+' to creature '+(j+1)+' within the four native proposals.');
   let {p,n,m,c}=accepted,added=n-before,previous=body.lineage.at(-1)?.lot??null;body.f=p.f;body.ports=p.ports;body.volume=n;
   let record={stage:STAGES[stage],lot:a.i+1,previous,math:c.q.math,glyphs:c.q.glyphs,added,volume:n,toolCount:p.shapes,nativeProposal:c.k};
   body.lineage.push(record);a.visits++;let feedback=native(a,c.ev.q.next,[added&255,added>>8&255,n&255,n>>8&255,stage,p.shapes,0,obs[0]],stage,on);a.tape=feedback.q.next.slice();a.mem=feedback.q.r[0];a.mail=feedback.q.r[1];
   changes.push({id:j,mesh:m,remaining:n,removed:0,strokes:body.lineage.length,visits:body.lineage.length,last:STAGES[stage]+' · LOT '+(a.i+1),math:c.q.math,glyphs:c.q.glyphs,lineage:body.lineage.slice(),ports:body.ports,currentLot:a.i+1});events.push({creature:j+1,...record});
  }
  history.push({round:stage+1,stage:STAGES[stage],events});send({phase:'frame',round:stage+1,cap:6,updates:changes,channels,history:history.at(-1)},changes.flatMap(x=>[x.mesh.p.buffer,x.mesh.n.buffer,x.mesh.i.buffer]));
 }
 let summary=bodies.map(b=>({creature:b.id+1,volume:b.volume,connected:connected(b.f,b.volume),lineage:b.lineage,participants:b.lineage.map(x=>x.lot),arms:b.ports.wrists.length,legs:b.ports.ankles.length}));send({phase:'done',seed,summary,history,visits:agents.map(a=>a.visits),encounters:agents.reduce((n,a)=>n+a.visits,0),langlands:on});return {summary,history,visits:agents.map(a=>a.visits),fields:bodies.map(b=>b.f)}
}
return runRoom;})();
if(typeof self!=='undefined')self.onmessage=e=>{try{runInheritance(e.data.seed,e.data,(m,t)=>self.postMessage(m,t||[]))}catch(err){self.postMessage({phase:'error',error:String(err.stack||err)})}}
