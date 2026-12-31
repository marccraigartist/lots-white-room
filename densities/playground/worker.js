importScripts('play-engine.js','model.js');
self.onmessage=({data})=>{
 try{
  let r=PlayEngine.simulate(data.seed,data.cycles,cycle=>postMessage({progress:cycle}));
  let graph=PlayModel.graph(r);let screening=PlayModel.chooseProjection(graph);postMessage({receipt:r,screening})
 }catch(e){postMessage({error:String(e.stack||e)})}
};
