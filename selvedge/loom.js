importScripts('../densities/create.js')
const send=self.postMessage.bind(self)
self.postMessage=batch=>send(batch.map(m=>{
 const path=curve(m.code,m.action,m.tool,m.pass-1)
 return {...m,samples:arr(48,i=>path(i/48))}
}))
