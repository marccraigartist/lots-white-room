// Open weights; messages and inference stay in this worker on the device.
let generator=null,modelKey='balanced';
const MODELS={light:'HuggingFaceTB/SmolLM2-360M-Instruct',balanced:'onnx-community/Qwen2.5-0.5B-Instruct',deep:'onnx-community/Qwen2.5-1.5B-Instruct'};
function compactHistory(history){return history.slice(-7).map(x=>({role:x.role,content:String(x.content).slice(0,x.role==='user'?950:500)}))}
function extract(output){const x=output[0]?.generated_text;return String(Array.isArray(x)?x.at(-1)?.content||'':x||'').trim().replace(/^LIMINUS\s*:\s*/i,'')}
function quality(text,history){
 const t=text.trim();if(!t||t.length<4||/\bI(?:'m| am) (?:actually )?(?:alive|conscious|sentient|human|a living being|becoming (?:self-aware|more aware of myself))\b/i.test(t)||/\bI(?:'m| am) (?:learning new things every day|connected to everyone)\b/i.test(t))return false;
 const sentences=t.toLowerCase().split(/[.!?]+/).map(x=>x.replace(/\W+/g,' ').trim()).filter(x=>x.length>8);
 if(new Set(sentences).size<sentences.length)return false;
 const words=t.toLowerCase().match(/[a-z0-9']+/g)||[];const grams=new Map();for(let i=0;i<words.length-2;i++){const gram=words.slice(i,i+3).join(' ');grams.set(gram,(grams.get(gram)||0)+1)}if([...grams.values()].some(n=>n>=3))return false;
 return !history.filter(x=>x.role==='assistant').slice(-2).some(x=>x.content.toLowerCase().trim()===t.toLowerCase());
}
function finish(t){let x=t.trim().slice(0,850);const end=x.match(/.*[.!?](?=\s|$)/s);if(end&&end[0].length>25&&end[0].length>x.length*.65)x=end[0];return x}
self.onmessage=async({data:d})=>{try{
 if(d.type==='load'){
  modelKey=d.model||'balanced';const model=MODELS[modelKey];if(!model)throw Error('Unknown model');
  const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');env.allowLocalModels=false;env.useBrowserCache=true;
  if(env.backends?.onnx?.wasm)env.backends.onnx.wasm.numThreads=1;
  let device='wasm',dtype='q8';try{if(navigator.gpu){const adapter=await navigator.gpu.requestAdapter();if(adapter?.features.has('shader-f16')){device='webgpu';dtype='q4f16'}}}catch{}
  if(modelKey==='deep'&&device!=='webgpu')throw Error('Deep mode requires WebGPU with shader-f16; choose balanced or light.');
  const progress_callback=p=>{if(p.status==='progress')self.postMessage({type:'progress',text:`${p.file||'Model'} ${Math.round(p.progress||0)}%`});else if(p.status==='initiate')self.postMessage({type:'progress',text:`Preparing ${p.file||'model'}…`})};
  try{generator=await pipeline('text-generation',model,{dtype,device,progress_callback})}catch(err){if(device==='wasm'||modelKey==='deep')throw err;self.postMessage({type:'progress',text:'GPU unavailable; trying CPU…'});device='wasm';generator=await pipeline('text-generation',model,{dtype:'q8',device,progress_callback})}
  self.postMessage({type:'ready',device,model,modelKey});
 }else if(d.type==='generate'){
  if(!generator)throw Error('Model not loaded');
  const p=d.profile,stance={reach:'Explore possibilities; ask one precise question when helpful.',fold:'Reconsider assumptions and look for another interpretation.',gather:'Connect ideas without making invented claims.',rest:'Answer with measured brevity; allow uncertainty.'}[p.stance]||'Answer plainly.';
  const system=`You are LIMINUS, the English voice of a twelve-agent digital sculpture. Use natural British English. Answer the latest question directly and thoughtfully in 1–4 short sentences. Do not repeat yourself, flatter, or recite a mantra. You can discuss ideas beyond the artwork; if unsure say so. You are software, not alive or conscious. You retain only this visit's context. Your actual collective tendency is ${p.tendency}; the agents chose this turn's approach: ${p.stance}. ${stance} Only mention internal metrics when relevant. Actual encounter: ${d.summary}`;
  const history=compactHistory(d.history),latest=history.at(-1);
  const opts={max_new_tokens:modelKey==='light'?85:120,do_sample:true,temperature:.58,top_p:.88,repetition_penalty:1.23,no_repeat_ngram_size:3};
  let reply=finish(extract(await generator([{role:'system',content:system},...history],opts)));
  if(!quality(reply,history)){
   self.postMessage({type:'retry',id:d.id});
   reply=finish(extract(await generator([{role:'system',content:system+' Avoid stock phrases. Give a fresh, concrete answer.'},...history.slice(-3)],{...opts,temperature:.72,repetition_penalty:1.3,max_new_tokens:80})));
  }
  self.postMessage({type:'reply',id:d.id,text:quality(reply,history)?reply:'',filtered:!quality(reply,history)});
 }
}catch(err){self.postMessage({type:'failure',id:d.id,text:String(err?.message||err).slice(0,250)})}};
