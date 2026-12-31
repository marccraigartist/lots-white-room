importScripts('actor-engine.js','model.js','actor-geometry.js','actor-decisions.js');
self.onmessage=({data})=>{
 try{
  let r=PlayEngine.simulate(data.seed,data.cycles,cycle=>postMessage({progress:cycle}));
  let graph=PlayModel.graph(r);let screening=PlayModel.chooseProjection(graph),fr=data.frame||FaithfulPlay.frame(graph,screening.best),s=FaithfulPlay.section(graph,fr.projection,r.seed,data.prior||[]);
  if(!s)throw Error('No committed edges');
  let local=FaithfulPlay.union([s],[graph]);postMessage({designing:true});let ledger=PlayDecisions.choose(local,fr,r);
  let decisionAudit=PlayDecisions.audit(local,fr,r,ledger);if(!decisionAudit.valid)throw Error('Native role decision replay failed');
  postMessage({receipt:r,screening,ledger,decisionAudit});
 }catch(e){postMessage({error:String(e.stack||e)})}
};
