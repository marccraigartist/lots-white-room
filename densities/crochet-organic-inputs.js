/* Seven-channel K encoding. Twelve independent numerical analogues of
   documented local definitions in constantterm/gln; private White Room
   reports contributed opaque SHA-256 prefixes only. No private report text. */
'use strict';
const ShadowInputs=(()=>{
 const labels=['Langlands','Topology','Biology','Tension','Shadow','Memory','White Rooms'];
 const commit='2e2c0bfdd88ec0fd0bc137d3b503558aeb2d7474',source='https://github.com/constantterm/gln/blob/'+commit+'/Challenge.lean';
 const rules=[
  [782,'Half sum','ρ'],[794,'Real character','chR'],[796,'Complex character','chC'],[798,'Rotation','IsRot'],
  [830,'Holomorphic exponent','pz'],[832,'Conjugate exponent','antiholomorphicExponents'],
  [4050,'Isobaric rank','RealIsobaricSum.rank'],[4055,'Satake shift','HasIsobaricSatakeParameters'],
  [4058,'Infinitesimal shift','HasIsobaricInfinitesimalCharacter'],[4081,'Euler polynomial','eulerFactorPolynomial'],
  [4083,'Tensor products','ten'],[4085,'Local power','qs']
 ];
 const topics=['Information theory','Combinatorics','Dynamical systems','Distributed computing','Complexity science','Graph theory','Artificial life','Reversible computation','Quantum contextuality','Mathematical biology','Topology','Number theory'];
 const fingerprints=['baf5da7910f8e125','315cbcbc1b0bf699','f09aba8f324d3d25','e84d487b184994f4','146b3f63382d0037','b744647dd16b73ff','bdac99c14ced92e6','1b5bd7ed15e5465b','6d46204858d2fdec','fd3d0934c411166e','a68453d51ffae8d3','2df730ddbd3002eb'];
 const bytes=fingerprints.map(h=>h.match(/../g).map(x=>parseInt(x,16)));
 const byte=x=>(Math.round(x)||0)&255, mix=(v,x)=>((Math.imul(v^byte(x),16777619)>>>0)>>>24);
 // Same real-valued analogues as the existing White Room Deal12 code, adapted
 // to fresh stitch observations, not used as form templates or proof calls.
 function pulse(id,A,B,D){
  A=byte(A);B=byte(B);D=byte(D);
  let x=(A-127.5)/128,y=(B-127.5)/128,z=(D-127.5)/128,u=y,k=D%7-3,t=x*Math.PI,n=3+B%9,v;
  switch(id){
   case 0:v=((n-1)/2-A%n)*.52;break;
   case 1:v=Math.sign(x)**(D%2)*Math.abs(x)**u;break;
   case 2:v=(.5+B/255)**(2*z)*Math.cos(k*t);break;
   case 3:v=z*Math.cos(t)+y*Math.sin(t);break;
   case 4:v=u+k/2;break;
   case 5:v=u-k/2;break;
   case 6:v=(1+A%5+1+B%5+1+D%5-9)/2;break;
   case 7:v=z*2**(-x);break;
   case 8:v=z+x;break;
   case 9:v=2*((1-z*x)*(1-y*x)-1);break;
   case 10:v=[x,y].flatMap(a=>[z,x].map(b=>a*b)).reduce((s,w,i)=>s+(i%2?-w:w),0);break;
   case 11:v=2**(-2*y)-1;break;
  }
  return byte(127.5+127.5*Math.tanh(v));
 }
 function vector(room,d){
  const L=pulse(room,d.loops+d.rim+Math.round(83*d.directionDispersion),d.rounds+d.partial+Math.round(127*d.bendEnergy),d.degree+d.lastMessage+d.delta+Math.round(71*d.asymmetry));
  const T=byte(d.cycles*17+d.degree*31+d.bindings*13+d.rim*3+d.components+d.geometryDensity*83);
  const B=byte(127+Math.max(-127,Math.min(128,d.delta*2))+d.increases*3-d.decreases*5+d.rim+d.stepLength*91+d.bendEnergy*67);
  const P=byte(d.tension+d.edgeLength*48+d.bindingLength*80+d.materialStrain*121);
  const S=byte(d.voidArea*217+d.projectionOverlap*101+d.shadowAspect*21+d.asymmetry*73+d.directionDispersion*53);
  const M=byte(d.memory^d.lastMessage^d.previousK^d.turns^d.cycle^Math.round(d.bendEnergy*127));
  let R=bytes[room][(d.cycle+d.rounds+d.degree+d.who)%8];
  R=mix(R,d.loops);R=mix(R,d.rim);R=mix(R,d.bindings);R=mix(R,d.lastMessage);R=mix(R,d.memory);R=mix(R,d.peerResponse*61);
  return [L,T,B,P,S,M,R];
 }
 function encode(base,k,mask){return base.map((x,i)=>i<7&&((mask>>i)&1)?x^k[i]:x)}
 return {labels,source,commit,rules,topics,fingerprints,vector,encode};
})();
