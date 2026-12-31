const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('assert/strict');
let calls=0;
const canvasContext={setTransform(){},clearRect(){},beginPath(){},closePath(){},fill(){},stroke(){calls++},setLineDash(){},moveTo(x,y){assert(Number.isFinite(x)&&Number.isFinite(y))},lineTo(x,y){assert(Number.isFinite(x)&&Number.isFinite(y))},arc(x,y,r){assert([x,y,r].every(Number.isFinite))}};
let elements=new Map(),make=id=>({id,style:{},classList:{toggle(){},remove(){}},value:'',textContent:'',innerHTML:'',disabled:false,hidden:false,clientWidth:390,clientHeight:600,width:0,height:0,getContext:()=>canvasContext,setPointerCapture(){},showModal(){this.open=true},close(){this.open=false},options:[{value:'12'},{value:'24'},{value:'48'},{value:'100'}],add(o){this.options.push(o)}});
const $=id=>{if(!elements.has(id))elements.set(id,make(id));return elements.get(id)};
const location={hash:'#00112233445566778899aabb-24-1',href:'http://localhost/index.html'},history={replaceState(a,b,c){location.hash=c}},document={getElementById:$,body:make('body'),createElement:()=>make('a')};
const ctx=vm.createContext({self:{},document,location,history,crypto:crypto.webcrypto,TextEncoder,devicePixelRatio:1,window:{addEventListener(){}},requestAnimationFrame(){},postMessage(){},importScripts(){vm.runInContext(fs.readFileSync(__dirname+'/../create.js','utf8'),ctx)}});
const workerCtx=vm.createContext({self:{},postMessage(){},importScripts(){vm.runInContext(fs.readFileSync(__dirname+'/../create.js','utf8'),workerCtx)}});for(let f of ['play-engine.js','model.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),workerCtx);
class Worker{terminate(){}postMessage({seed,cycles}){workerCtx.fakeSeed=seed;workerCtx.fakeCycles=cycles;let result=vm.runInContext('(()=>{let r=PlayEngine.simulate(fakeSeed,fakeCycles);return {receipt:r,screening:PlayModel.chooseProjection(PlayModel.graph(r))}})()',workerCtx);this.onmessage({data:result})}}
ctx.Worker=Worker;
for(let f of ['model.js','body-export.js','landscape.js','story-render.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),ctx);
let html=fs.readFileSync(__dirname+'/index.html','utf8');vm.runInContext(html.split('<script>').at(-1).split('</script>')[0],ctx);
assert.equal($('extend').disabled,false);
for(let x of [50,300,590,750,1000]){$('time').oninput({target:{value:x}});vm.runInContext('draw()',ctx);console.log(x,$('phase').textContent)}
$('park').onclick();vm.runInContext('draw()',ctx);
$('extend').onclick();assert($('size').textContent.startsWith('2 sections'));$('time').oninput({target:{value:1000}});vm.runInContext('draw()',ctx);
$('shadow').onclick();$('time').oninput({target:{value:500}});vm.runInContext('draw()',ctx);assert.equal($('timeOut').textContent,'180°');$('method').onclick();assert($('dialog').open);assert($('report').innerHTML.includes('Exact shared vertex'));assert($('report').innerHTML.includes('12 inputs in the latest section'));
assert(vm.runInContext('joinedGraph.vertices.length > graphs[0].largest',ctx));console.log('PASS simulated interface events and render-coordinate checks; not a real browser:',calls,'stroke calls');
