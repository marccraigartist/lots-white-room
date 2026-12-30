"use strict";
// A disposable room. The authoritative state never leaves this worker.
// It is never written to browser storage or transmitted over the network.
importScripts('language-evolution-worker.js');
let room=null, K='';
self.onmessage=({data})=>{
 try {
  if(data.type==='enter'){
   if(room)throw Error('Room already entered');
   K=String(data.K||'').slice(0,300);
   room=EV.create(data.seed,4);
   self.postMessage({type:'ready',names:E.names,baseline:room.baseline,agents:room.agents.length});
  }else if(data.type==='next'){
   if(!room||room.round>=24)throw Error('No next round');
   if(data.round!==room.round+1)throw Error('Out-of-order round request');
   // The visitor's optional K changes the room, not the meaning of its signs.
   // The same private agents and all past encounters are inherited.
   const r=EV.round(room,K,144);
   const rules=room.phase===1?null:EV.rules(room);
   const agreement=rules?.orders.reduce((acc,x)=>{acc[x.order]=(acc[x.order]||0)+1;return acc},{})||{};
   const top=Object.entries(agreement).sort((a,b)=>b[1]-a[1])[0];
   // Fixed sampling, not selected for success: first encounter of each round.
   // The final independent test example is its first probe, also unselected.
   self.postMessage({type:'round',round:r.round,phase:r.phase,phaseRound:r.phaseRound,
     event:r.events[0],probe:r.phaseRound===4?r.probes[0]:null,
     training:r.training,test:r.test,baseline:room.phaseBaselines[r.phase],
     total:room.total,orderAgreement:top?{order:top[0],count:top[1]}:null});
  }else if(data.type==='close'){room=null;K='';self.close()}
  else throw Error('Unknown action');
 }catch(e){room=null;K='';self.postMessage({type:'error',error:String(e.message||e)});}
};
