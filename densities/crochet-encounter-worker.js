'use strict';
importScripts('create.js','crochet-encounter-core.js?v=1.1');
self.onmessage=({data})=>{
 try{
  const result=CrochetEncounter.run(data.seed,progress=>self.postMessage({progress}),{rounds:data.rounds??30});
  self.postMessage({result});
 }catch(error){self.postMessage({error:String(error?.stack||error)})}
};
