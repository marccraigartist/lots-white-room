'use strict';
importScripts('crochet-confluence-native.js','crochet-organic-geometry.js','crochet-organic-inputs.js','crochet-organic-room.js','crochet-confluence-core.js','crochet-organic-core.js');
self.onmessage=({data})=>{
 try{const result=LivingConfluence.run(data.seed,data.rooms,data.rounds,data.cycles,data.mask,p=>self.postMessage({progress:p}));self.postMessage({result})}
 catch(error){self.postMessage({error:String(error?.stack||error)})}
};
