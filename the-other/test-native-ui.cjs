const fs=require('fs'),vm=require('vm'),assert=require('assert'),crypto=require('crypto').webcrypto;
const html=fs.readFileSync(require('path').join(__dirname,'index.html'),'utf8'),ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
class E{constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.value='';this.textContent='';this.style={};this.handlers={};this.attrs={};this.classList={toggle(){}};this.hidden=false}append(...a){this.children.push(...a)}replaceChildren(...a){this.children=a}get firstElementChild(){return this.children[0]}getContext(){return {}}querySelectorAll(){return []}addEventListener(n,cb){this.handlers[n]=cb}setAttribute(k,v){this.attrs[k]=v}click(){this.onclick?.();this.handlers.click?.({target:this})}focus(){}get scrollHeight(){return this.children.length}getBoundingClientRect(){return{width:700,height:700}}}
const e={};for(const id of ids)e[id]=new E();e.menuPanel.hidden=true;e.veil.hidden=true;e.cameraPreview.hidden=true;
const document={getElementById:id=>e[id],createElement:tag=>new E(tag),querySelectorAll:s=>s==='.glyph-tile'?e.glyphGrid.children:[]};
const events=[],workers=[],mics=[],utterances=[];let timerId=0,confirmCount=0;const timers=new Map;
class Worker{constructor(path){this.path=path;this.sent=[];workers.push(this)}postMessage(x){this.sent.push(x)}terminate(){this.dead=true}emit(x){this.onmessage?.({data:x})}}
class SpeechRecognition{constructor(){mics.push(this)}start(){events.push('mic start');this.onstart?.()}abort(){this.aborted=true}stop(){this.onend?.()}hear(text){const result=[{transcript:text}];result.isFinal=true;this.onresult({resultIndex:0,results:[result]});this.onend()}}
class AudioContext{constructor(){this.state='running'}resume(){return Promise.resolve()}close(){return Promise.resolve()}}
const voiceList=[{name:'Daniel',lang:'en-GB',localService:true,default:true},{name:'Emma (Enhanced)',lang:'en-GB',localService:true},{name:'Samantha (Premium)',lang:'en-US',localService:true}];
const synth={getVoices:()=>voiceList.slice(),speak(u){utterances.push(u);events.push('speech start');u.onstart?.()},cancel(){events.push('cancel')},addEventListener(){}};
const c=vm.createContext({document,crypto,console,matchMedia:()=>({matches:false}),requestAnimationFrame:()=>{},setTimeout:(f,ms)=>{timers.set(++timerId,{f,ms});return timerId},clearTimeout:id=>timers.delete(id),confirm:(message)=>{confirmCount++;return !message.startsWith('Enable wider conversation')},devicePixelRatio:1,window:null,Blob,URL,Worker,SpeechRecognition,AudioContext,speechSynthesis:synth,SpeechSynthesisUtterance:class{constructor(t){this.text=t}},navigator:{}});c.window=c;c.addEventListener=()=>{};
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'r1-runtime.js'),'utf8')+'\n'+fs.readFileSync(require('path').join(__dirname,'collective.js'),'utf8')+'\n'+html.match(/<script>\s*([\s\S]*?)<\/script>/)[1],c);


e.modeLots.click();assert.equal(e.modeLots.attrs['aria-pressed'],'true');assert.equal(e.homeGlyphs.children.length,47);
e.message.value='MARK([1,0,1])';e.form.handlers.submit({preventDefault(){}});assert.equal(workers.length,0);assert.equal(confirmCount,0);assert(c.LOTSBeing.getState().last.native.verified===12);assert(e.log.children.at(-1).children[1].textContent.includes('MARK([1,0,1]) → [1,0,1]'));
e.modeHybrid.click();e.message.value='2+2';e.form.handlers.submit({preventDefault(){}});assert(e.log.children.at(-1).children[1].textContent.includes('4'));assert(e.log.children.at(-1).children.length===3);
e.message.value='MARK one zero one.';e.form.handlers.submit({preventDefault(){}});assert(c.LOTSBeing.getState().last.native.verified===12);
e.context.click();assert(!c.LOTSBeing.getState().nativeSession);e.modeEnglish.click();e.message.value='Can we talk about my day?';e.form.handlers.submit({preventDefault(){}});assert(e.log.children.at(-1).children[1].textContent.includes('Tell me about your day'));
console.log('PASS: homepage controls, 47 glyph tiles, native no-download, hybrid actual trace, voice-style input, context clearing, social fix.');
// A clear unsupported question is not a speech failure; expose optional local AI
// only as a user-initiated download. Hybrid English traces are collapsible.
e.modeHybrid.click();e.message.value='What is the capital of Chile?';e.form.handlers.submit({preventDefault(){}});assert.equal(e.widerAI.hidden,false);assert.equal(workers.length,0);assert(!/misheard/.test(e.log.children.at(-1).children[1].textContent));assert.equal(e.log.children.at(-1).children[2].tag,'details');
e.widerAI.click();assert.equal(workers.length,1);assert.equal(workers[0].sent[0].type,'load');workers[0].emit({type:'ready',device:'webgpu'});assert.equal(e.widerAI.hidden,true);
e.message.value='Tell me how you function';e.form.handlers.submit({preventDefault(){}});assert.equal(workers[0].sent.length,1);assert(/twelve LOTS47/.test(e.log.children.at(-1).children[1].textContent));console.log('PASS: explicit optional local-model control; grounded self-knowledge bypasses model; compact Hybrid trace.');
