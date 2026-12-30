'use strict';
importScripts('create.js','crochet-encounter-core.js');
self.onmessage=({data})=>{
 try{
  const result=CrochetEncounter.run(data.seed,progress=>self.postMessage({progress}));
  self.postMessage({result});
 }catch(error){self.postMessage({error:String(error?.stack||error)})}
};
