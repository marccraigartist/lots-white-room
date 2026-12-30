'use strict';
importScripts('crochet-confluence-native.js','crochet-confluence-room.js','crochet-confluence-core.js');
self.onmessage=({data})=>{
 try{let result=CrochetConfluence.run(data.seed,data.rooms,data.rounds,p=>self.postMessage({progress:p}));self.postMessage({result})}
 catch(error){self.postMessage({error:String(error?.stack||error)})}
};
