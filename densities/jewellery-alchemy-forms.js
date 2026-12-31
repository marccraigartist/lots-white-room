/* Twelve distinct artistic morphology families, linked one-to-one to the twelve pinned source IDs.
   Numeric coefficients are modulated by source fingerprints, lexical counts, the agent tape and the peer encounter.
   These are creative encodings, not computations of Langlands correspondences. */
const Alchemy=(()=>{
 const names=['Torque','Foliation','Ribbed pod','Hammered blade','Folded ribbon','Scalloped fan','Twisted prism','Shell','Crest','Filigree','Knot','Facet'];
 // [tangential width, depth, relief, lateral sweep, axial sweep, lobes, twist, radial facets]
 const profiles=[
 [1.25,.90,.55,.18,.11,1,.10,.05],
 [2.30,.42,.78,.43,.28,2,.38,.12],
 [.95,.96,.66,.28,.16,5,.16,.22],
 [2.65,.34,.75,.32,.23,1,.20,.22],
 [2.05,.48,.82,.42,.23,2,1.00,.07],
 [2.42,.50,.90,.44,.35,4,.25,.21],
 [1.30,1.20,.78,.46,.23,3,.82,.35],
 [2.45,.70,.95,.36,.26,3,.31,.26],
 [1.45,1.72,1.0,.32,.32,2,.21,.45],
 [.72,.86,.60,.62,.28,5,.60,.03],
 [1.12,1.03,.91,.73,.30,2,.71,.16],
 [1.78,1.25,.90,.34,.28,3,.47,.49]];
 const sat=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
 function signature(src){let key=src.codeKey,features=src.features;return {family:src.id-1,phase:(key[2]+key[11]/256)/256*Math.PI*2,signal:(key[8]^key[13])/255,lex:(features.reduce((s,x)=>s+x,0)%127)/126};}
 function encounter(a,b,v,K){let own=signature(a.src),peer=signature(b.src),S=i=>v[(i%v.length+v.length)%v.length]/255;
  return {own:own.family,peer:peer.family,blend:.20+.22*S(7)+.13*K,phase:(own.phase+peer.phase*.17+S(11)*1.7)%(Math.PI*2),gain:.80+.48*S(9)+.24*own.signal,lex:own.lex,accent:S(17),sweep:S(20)*2-1,energy:.60+.68*K+.30*S(15),revision:0}
 }
 function shape(m,t){let a=profiles[m.own%12],b=profiles[m.peer%12],f=m.blend,profile=a.map((x,i)=>mix(x,b[i],f)),bell=Math.sin(Math.PI*t),open=sat((t-.075)/.19)*sat((.925-t)/.19),fold=open*bell;
  let phase=m.phase,frequency=Math.round(profile[5]+m.lex*.5),wave=.5+.5*Math.sin(2*Math.PI*frequency*t+phase),lobed=.65+.35*wave;
  let width=mix(1,Math.max(.63,profile[0]*m.gain*(.76+.32*wave)),fold),depth=mix(.98,Math.max(.25,profile[1]*m.gain*(.80+.26*wave)),fold);
  let relief=profile[2]*(.28+.72*wave)*bell**1.6*m.energy, lateral=profile[3]*Math.sin(2*Math.PI*(frequency>3?2:frequency)*t+phase)*bell*m.energy, axial=profile[4]*Math.sin(2*Math.PI*t+phase*.67)*bell*lobed;
  let twist=profile[6]*(Math.PI*1.25)*bell*Math.sin(2*Math.PI*t+phase*.6),facets=profile[7]*fold;
  return {width,depth,relief,lateral,axial,twist,facets,frequency,fold};
 }
 return {names,signature,encounter,shape};
})();
