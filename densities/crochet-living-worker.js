'use strict';
importScripts('crochet-confluence-native.js','crochet-living-room.js','crochet-confluence-core.js','crochet-living-core.js');
self.onmessage=({data})=>{
 try{const result=LivingConfluence.run(data.seed,data.rooms,data.rounds,p=>self.postMessage({progress:p}));self.postMessage({result})}
 catch(error){self.postMessage({error:String(error?.stack||error)})}
};
