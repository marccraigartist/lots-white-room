const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto')
process.chdir(__dirname)
const file='broken-cup-fault.html',raw=fs.readFileSync(file,'utf8')
const papers=JSON.parse(raw.split('const papers=')[1].split('papers.forEach')[0].trim())
const seed='784ea51be0636d198e813b0b',p=papers[10]
let result;const worker=vm.createContext({self:{},postMessage:x=>result=x});worker.importScripts=(...ps)=>ps.forEach(p=>vm.runInContext(fs.readFileSync(p,'utf8'),worker))
vm.runInContext(fs.readFileSync('cup-kiln.js','utf8'),worker);worker.input={p,seed};vm.runInContext('self.onmessage({data:input})',worker)
assert(!result.error)
let ids={},dummy=()=>({children:[],classList:{toggle(){}},add(){},style:{},setAttribute(){},textContent:''}),canvas={clientWidth:800,clientHeight:600,width:800,height:600,setPointerCapture(){throw Error('capture unavailable')},hasPointerCapture(){return false}}
let img
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),putImageData:v=>img=v,clearRect(){}}
canvas.getContext=k=>k==='2d'?ctx:null
const document={getElementById:id=>ids[id]??=dummy(),querySelector:()=>canvas}
let now=1000; const location={hash:''}
let browser=vm.createContext({document,Option:function(){},console,devicePixelRatio:1,performance:{now:()=>now},location,crypto:crypto.webcrypto,requestAnimationFrame(){}})
let code=raw.split('<script>')[1].split('</script>')[0];code=code.slice(0,code.indexOf('onhashchange=start;onresize='))
vm.runInContext(code,browser);browser.input={p,result,seed}
const run=s=>vm.runInContext(s,browser)
let trace=run('p=input.p;seed=input.seed;index=10;data=input.result;design=designCup(p,data,seed);design.trace=fracture(p,data,seed,design.root);finalMesh=geometry(design);parts=finalMesh.slice();castFrames[12]=finalMesh;fit();design.trace')
const mask=new Uint8ClampedArray(trace.W*trace.H*4);mask.fill(255);for(let k=0;k<mask.length;k+=4)mask[k]=0
for(let path of trace.paths)for(let j=1;j<path.length;j++){
 const a=path[j-1],b=path[j],N=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y))
 for(let i=0;i<=N;i++){let t=i/N,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,r=(a.w+(b.w-a.w)*t)*.5
  for(let Y=Math.max(0,Math.floor(y-r));Y<=Math.min(trace.H-1,Math.ceil(y+r));Y++)for(let X=Math.floor(x-r);X<=Math.ceil(x+r);X++)if(Math.hypot(X-x,Y-y)<=r){let k=(Y*trace.W+(X+trace.W*3)%trace.W)*4;mask[k]=255;mask[k+1]=Math.min(mask[k+1],Math.round(254*(a.t+(b.t-a.t)*t)/trace.duration))}
 }
}
browser.mask=mask;browser.mw=trace.W;browser.mh=trace.H
run('maskPixels=mask;maskW=mw;maskH=mh;mode=2;crackProgress=fillProgress=1;renderSoft()')
const digest=a=>crypto.createHash('sha256').update(a).digest('hex')
const initial=digest(img.data), originalMesh=run('finalMesh.map(m=>m.vertices)'), meshHashes=Array.from(originalMesh,m=>digest(Buffer.from(m.buffer)))
const camera=()=>Array.from(run('rotationMatrix()'))
const initialCam=camera(),event=(id,x,y)=>({pointerId:id,clientX:x,clientY:y,preventDefault(){}})
const isRotation=R=>{
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){let dot=0;for(let k=0;k<3;k++)dot+=R[i*3+k]*R[j*3+k];assert(Math.abs(dot-(i===j?1:0))<1e-9)}
 assert(Math.abs(R[0]*(R[4]*R[8]-R[5]*R[7])-R[3]*(R[1]*R[8]-R[2]*R[7])+R[6]*(R[1]*R[5]-R[2]*R[4])-1)<1e-9)
}
canvas.onpointerdown(event(1,200,200));canvas.onpointermove(event(1,410,200));canvas.onpointerup(event(1,410,200))
run('renderSoft()');assert.notEqual(digest(img.data),initial);assert.notDeepEqual(camera(),initialCam);isRotation(camera())
run('fit()');assert.deepEqual(camera(),initialCam)
canvas.onpointerdown(event(2,200,200));canvas.onpointermove(event(2,200,200+Math.PI/0.010));canvas.onpointerup(event(2,200,514))
const upside=camera();isRotation(upside);assert(Math.abs(upside[4]+initialCam[4])<1e-9)
run('renderSoft()');assert.notEqual(digest(img.data),initial)
run('fit()');canvas.onpointerdown(event(3,100,200));canvas.onpointerdown(event(4,200,200))
canvas.onpointermove(event(4,330,240));canvas.onpointerup(event(4,330,240));canvas.onpointerup(event(3,100,200));assert(run('zoom')>2);assert(run('dx')>0);assert(run('dy')<0);isRotation(camera())
run('fit()');assert.deepEqual(camera(),initialCam);assert.equal(run('zoom'),1)
ids.spin.onclick();assert.equal(run('spin'),true);now+=100;run('tick(1100)');assert.notDeepEqual(camera(),initialCam);assert.equal(img.width,420);now+=100;ids.spin.onclick();assert.equal(run('spin'),false);now+=300;run('tick(1500)');assert.equal(img.width,900);isRotation(camera())
run('inspectInside();renderSoft()');assert.notDeepEqual(camera(),initialCam);assert(img.data.some((x,i)=>i%4===3&&x>0&&img.data[i-1]<30))
assert.deepEqual(Array.from(run('finalMesh.map(m=>m.vertices)'),m=>digest(Buffer.from(m.buffer))),meshHashes)
let sequence=[];for(let i=0;i<12;i++){ids.fresh.onclick();const n=+location.hash.split('-')[0];sequence.push(n);run('index=nextPaper(index)')}
assert.equal(new Set(sequence).size,12);assert.deepEqual(sequence,[11,0,1,2,3,4,5,6,7,8,9,10])
ids.same.onclick();assert.equal(+location.hash.split('-')[0],10)
let traces=run('papers.map(p=>JSON.stringify(fracture(p,null,"test",rootFor(p)).paths))');assert.equal(new Set(traces).size,12)
for(let i=0;i<1000;i++)run('turnView(5,-3,2,.16)');isRotation(camera())
console.log(JSON.stringify({rotation:'360° unrestricted; both render transforms share one unit quaternion',mouseDrag:true,pointerCaptureFallback:true,verticalHalfTurn:true,pinchPanTwist:true,autoRotate:true,adaptiveSoftwareRendering:true,insideBlackInlay:true,meshUnchanged:true,uniqueConsecutivePaperTraces:12,samePaperRecast:true,orthogonalityAfter1000Turns:true}))
