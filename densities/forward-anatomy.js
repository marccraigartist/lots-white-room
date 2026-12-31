/* THE FORWARD BODY — 12 LOTS47 / 12 organ tissue grammars.
   Existing interpreter and pinned finite Langlands specializations reused verbatim.
   This is a creative developmental model, not an anatomical or physiological simulator. */
importScripts('shadow-fossil.js');
const ONAMES=['Brain','Heart','Lungs','Liver','Kidneys','Stomach','Small intestine','Large intestine','Pancreas','Spleen','Bladder','Skin'];
const FORMULAS=['D(a,t)⊗D(b,u) ↦ {D(a+b,t+u), D(|a−b|,t+u)}','(a,t) ↦ (a,−t)','(x₁,…,xₘ,xₘ₊₁,…,xₙ) ↦ (x₁,…,xₘ,xₙ,…,xₘ₊₁)','K(j) = ker N ∩ im Nʲ','Vᴵ ∩ ker N','det(1−2⁻ˢF | Vᴵ ∩ ker N)','∏ᵢ(1−aᵢX)','{aᵢbⱼ}ᵢⱼ','diag(s,…,s,1,…,1)','degree d repeated h(d) times','c ↦ 2ᶻ/c','c ↦ (c,1+c)'];
const BASE=[1.05,.80,1.12,1.18,.76,.85,1.18,1.15,.66,.67,.70];
function buildBody(seed,rounds=28){
 let state=hash(seed)||1;const rng=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return state>>>0};
 const deck=Array.from({length:12},(_,i)=>i);for(let i=11;i>0;i--){let j=rng()%(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
 let agents=deck.map((k,i)=>{
  let key=hash(seed+':'+i+':'+K[k][0]),a=artist(key&255,i);
  a.tape=bootstrap(a).map((x,j)=>crossWord(x,(key>>>(8*(j%4)))&255));a.mail=a.memory;a.k=k;
  a.sum=Array(24).fill(0);a.count=0;a.growth=0;a.outputs=[];return a;
 });
 let encounters=[],roundStats=[],edges=[];
 function receive(a,b,round,signal,mode){
   let field=kInput(a.k,[a.memory,b.mail,signal,(round*7)&255,a.tape[0],b.tape[0]]);
   let input=[a.memory,b.mail,...field.bytes,round&255,(a.growth+mode*53)&255,signal&255];
   let q=execute(a.tape,input),v=q.r.concat(q.stream,q.next).slice(0,24);
   a.tape=q.next.slice();a.mail=crossWord(v[1],v[8]);a.memory=crossWord(v[0],a.mail);
   return {input,output:v,field:field.raw,bytes:field.bytes,glyphs:q.steps.flatMap(s=>s.path.map(z=>language.names[z.g]))};
 }
 for(let r=1;r<=rounds;r++){
  for(let j=0;j<12;j++){
   let a=agents[(j+r-1)%12],compulsory=r===1;
   let probe=execute(a.tape,[a.memory,a.mail,a.tape[0],r,a.index,a.growth&255,a.k,a.goal]);
   if(!compulsory&&probe.r[2]<43){a.tape=probe.next.slice();continue}
   let b=agents[(a.index+1+(probe.r[0]+256*probe.r[1])%11)%12];
   let call=receive(a,b,r,probe.r[1],0),reply=receive(b,a,r,call.output[1],1),o=receive(a,b,r,reply.output[1],2);
   let growth=(o.output[0]^reply.output[2])>=54;
   if(growth){a.growth++;a.count++;o.output.forEach((v,i)=>a.sum[i]+=v);a.outputs.push(o.output);}
   encounters.push({round:r,organ:a.index,peer:b.index,compulsory,growth, ...o});
   if(a.index<11&&b.index<11)edges.push({from:a.index,to:b.index,affinity:(o.output[3]+o.output[9])/510});
  }
  roundStats.push(agents.map(a=>a.growth));
 }
 // Smooth tissue parameters derived from the actual executed decisions.
 let organs=agents.map((a,i)=>{
   let a0=a.outputs[0]||a.tape, a1=a.outputs.at(-1)||a.tape;
   let f=Array.from({length:24},(_,j)=>((a.sum[j]/Math.max(a.count,1))*.31+(a0[j%a0.length]??128)*.34+(a1[j%a1.length]??128)*.35)/255);
   return {id:i,name:ONAMES[i],input:{line:K[a.k][0],name:K[a.k][1],model:K[a.k][2],equation:FORMULAS[a.k],url:SOURCE+K[a.k][0]},f,decisions:a.growth,phase:f[0]*6.283,scale:i<11?BASE[i]*(.76+.44*f[1]):1,active:a.growth>0,outputHash:hash(JSON.stringify(a.outputs)).toString(16)};
 });
 // Functional anatomical zones and explicitly typed ports. The graph is a
 // host-defined constraint, not an inferred medical or physiological model.
 let active=organs.slice(0,11).filter(o=>o.active).map(o=>o.id);
 const q=(id,i,a,b)=>a+(b-a)*organs[id].f[i],M=(a,b)=>a.map((x,i)=>x*b[i]);
 const layout={width:q(2,4,.86,1.20),height:q(0,6,.91,1.15),depth:q(3,9,.85,1.22),
  limbLength:q(11,12,.83,1.37),shoulder:q(1,5,1.42,1.93),headTilt:q(0,15,-.18,.18),neck:q(0,18,.82,1.24),
  ribs:7+Math.floor(q(2,11,0,5)),digit:3+Math.floor(q(11,14,0,3)),bone:q(11,7,.77,1.35),asym:q(9,20,-.30,.30)};
 const W=p=>M(p,[layout.width,layout.height,layout.depth]);
 const C=[[layout.headTilt,4.12+(layout.neck-1)*.52,.06],[-.23,1.98,.49],[0,2.23,-.09],[-.69,.57,.25],[0,-.64,-.67],[.71,.13,.43],[.02,-1.18,.32],[.02,-1.18,.30],[.18,-.16,-.18],[1.30,.47,-.21],[.06,-2.53,.27]];
 organs.slice(0,11).forEach((o,i)=>{o.scale=.85+.28*o.f[1];o.center=C[i];o.position=W(C[i]);o.hybrid=Array.from({length:6},(_,j)=>{let calls=encounters.filter(e=>e.organ===i&&e.growth);return calls.length?calls.reduce((z,e)=>z+e.output[(j+14)%24],0)/calls.length/255:o.f[j]})});
 const port=(i,p)=>W(Vadd(C[i],p,organs[i].scale));
 const node=p=>W(p);
 const routes=[];
 function path(name,type,a,b,pts,base,phase=.30){
  if((a>=0&&!organs[a].active)||(b>=0&&!organs[b].active))return;
  let related=encounters.filter(e=>e.growth&&((e.organ===a&&e.peer===b)||(e.organ===b&&e.peer===a)));
  if(!related.length)related=encounters.filter(e=>e.growth&&(e.organ===a||e.organ===b));
  let e=related[(a+2*b+related.length*3+19)%Math.max(1,related.length)],f=e?.output||[127,127,127,127],r=base*(.76+.48*f[9%f.length]/255);
  routes.push({id:routes.length,name,type,a,b,points:pts,radius:r,phase:phase+.05*f[0]/255,source:e?{round:e.round,organ:e.organ,peer:e.peer,output:e.output.slice(0,12)}:null});
 }
 // Aortic and venous trunks are behind the visceral compartment. Each named
 // connection is a persistent tube to an anatomically meaningful port.
 const ha=port(1,[.15,.63,-.06]),hv=port(1,[-.28,.31,-.23]);
 const art=y=>node([-.24,y,-.77]),ven=y=>node([.24,y,-.80]);
 path('Aortic trunk','arterial',1,-1,[ha,node([-.10,2.78,.12]),art(2.54),art(1.45),art(.2),art(-1.2),art(-2.7)],.11,.27);
 path('Systemic venous trunk','venous',-1,1,[ven(-2.68),ven(-1.0),ven(.2),ven(1.48),ven(2.40),hv],.10,.28);
 const supply=[
 [0,[-.13,-.55,-.18],4.04],[3,[-.09,.0,-.31],.49],[5,[-.22,.04,-.25],.10],[6,[.03,.20,-.25],-1.1],[7,[-.63,.15,-.18],-1.03],[8,[.03,.04,-.28],-.18],[9,[-.17,.06,-.16],.45],[10,[.02,.26,-.17],-2.45]];
 for(let [i,p,y] of supply){
   let ar=i===0?[ha,node([-.27,2.94,-.16]),node([-.26,3.61,-.12]),port(i,p)]:[art(y),node([C[i][0]*.58,y,-.72]),port(i,p)];
   let vr=i===0?[port(i,[.16,-.52,-.15]),node([.27,3.51,-.15]),node([.25,2.87,-.15]),hv]:[port(i,[p[0]+.06,p[1]-.08,p[2]]),node([C[i][0]*.55,y-.13,-.67]),ven(y-.13)];
   path('Arterial supply to '+ONAMES[i],'arterial',1,i,ar,i===0?.061:.044,.32);
   path('Venous return from '+ONAMES[i],'venous',i,1,vr,i===0?.060:.038,.36);
 }
 for(let j of [-1,1]){
  let side=j===-1?'right':'left';
  path('Pulmonary artery · '+side,'arterial',1,2,[port(1,[.22,.49,.07]),node([j*.40,2.55,.13]),port(2,[j*.40,.12,.05])],.084,.31);
  path('Pulmonary vein · '+side,'venous',2,1,[port(2,[j*.40,-.10,.12]),node([j*.40,2.08,.38]),port(1,[-.10,.22,.17])],.067,.34);
  path('Renal artery · '+side,'arterial',1,4,[art(-.63),node([j*.43,-.55,-.67]),port(4,[j*.47,.04,.03])],.054,.34);
  path('Renal vein · '+side,'venous',4,1,[port(4,[j*.47,-.10,.02]),node([j*.46,-.78,-.77]),ven(-.82)],.048,.36);
  path('Ureter · '+side,'urinary',4,10,[port(4,[j*.48,-.22,.1]),node([j*.66,-1.13,-.46]),node([j*.48,-2.07,-.24]),port(10,[j*.23,.26,-.16])],.047,.46);
  path('Main bronchus · '+side,'airway',-1,2,[node([0,3.02,.03]),node([j*.23,2.79,.02]),port(2,[j*.40,.16,.0])],.106,.37);
 }
 path('Trachea (airway, separate from brain)','airway',-1,-1,[node([0,3.70,.37]),node([0,3.42,.18]),node([0,3.02,.03])],.12,.32);
 path('Oesophagus (separate from the airway and brain)','digestive',-1,5,[node([.24,3.65,.16]),node([.24,2.85,-.43]),node([.23,1.5,-.43]),node([.57,.89,.05]),port(5,[.0,.62,-.05])],.099,.33);
 path('Stomach → duodenum','digestive',5,6,[port(5,[-.35,-.36,.15]),node([.27,-.42,.48]),port(6,[.38,.70,.03])],.117,.42);
 path('Ileum → caecum','digestive',6,7,[port(6,[-.47,-.69,.05]),node([-.75,-1.91,.42]),port(7,[-.85,-.65,.02])],.107,.45);
 path('Colon → outlet','digestive',7,-1,[port(7,[.51,-.69,.04]),node([.46,-2.26,-.04]),node([.07,-2.87,-.16])],.105,.49);
 path('Bile duct','duct',3,6,[port(3,[.38,-.38,.03]),node([-.04,-.19,.3]),port(6,[.38,.70,.03])],.055,.45);
 path('Pancreatic duct','duct',8,6,[port(8,[.68,.0,.01]),node([.64,-.46,.27]),port(6,[.38,.70,.03])],.049,.46);
 path('Bladder → urinary outlet','urinary',10,-1,[port(10,[0,-.36,.02]),node([0,-3.02,.40])],.054,.50);
 // Make the typed functional graph explicitly checkable. Environmental ports
 // (-1) do not represent extra organs. Vascular branches use shared trunks.
 let parent=Array.from({length:11},(_,i)=>i),root=i=>{while(parent[i]!==i)i=parent[i];return i};
 let joins=[];for(let r of routes)if(r.a>=0&&r.b>=0&&root(r.a)!==root(r.b)){parent[root(r.b)]=root(r.a);joins.push({a:r.a,b:r.b,route:r.id,name:r.name})}
 let components=new Set(active.map(root)).size,skin=active.length===11&&components===1&&organs[11].active;
 return {seed,rounds,organs,encounters,roundStats,layout,routes,joins,components,skin,final:organs.slice(0,11).map(o=>o.position)};
}
self.onmessage=e=>{try{let {seed,rounds}=e.data;if(!/^[0-9a-f]{24}$/.test(seed))throw Error('Bad seed');self.postMessage({result:buildBody(seed,Math.max(12,Math.min(44,rounds||28)))})}catch(e){self.postMessage({error:String(e.stack||e)})}};
