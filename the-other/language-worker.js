// Open weights; messages and inference stay in this worker on the device.
let generator=null,modelKey='balanced';
const MODELS={light:'HuggingFaceTB/SmolLM2-360M-Instruct',balanced:'onnx-community/Qwen2.5-0.5B-Instruct',deep:'onnx-community/Qwen2.5-1.5B-Instruct',safe:'onnx-community/Qwen2.5-0.5B-Instruct'};
function compactHistory(history){
 const h=history.slice(modelKey==='deep'?-14:-10).map(x=>({role:x.role,content:String(x.content).slice(0,x.role==='user'?650:450)}));
 while(h.length&&h[0].role!=='user')h.shift();
 return h;
}
function extract(output){const x=output[0]?.generated_text;return String(Array.isArray(x)?x.at(-1)?.content||'':x||'').trim().replace(/^LIMINUS\s*:\s*/i,'')}
function quality(text,history){
 const t=text.trim();if(!t||t.length<4||t.length>880||!/[.!?]["'”’)]?$/.test(t))return false;
 if(/\bI(?:'m| am) (?:actually )?(?:alive|conscious|sentient|human|a living being|becoming (?:self-aware|more aware of myself))\b/i.test(t)||/\bI(?:'m| am) (?:learning new things every day|connected to everyone)\b/i.test(t)||/\b(?:user|assistant|system)\s*:/i.test(t))return false;
 const sentences=t.toLowerCase().split(/[.!?]+/).map(x=>x.replace(/[^a-z0-9' ]+/g,' ').trim()).filter(x=>x.length>8);
 if(new Set(sentences).size<sentences.length||sentences.length>6)return false;
 const words=t.toLowerCase().match(/[a-z0-9']+/g)||[];
 if(words.length>135)return false;
 // A known failure mode of small quantised models is a long title-case or all-caps
 // fragment with no grammatical ending. Check even if lexical loops vary.
 const caseWords=t.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g)||[];
 const titleWords=caseWords.filter(w=>/^[A-Z][a-z]+$/.test(w)).length;
 const caps=caseWords.filter(w=>/^[A-Z]{3,}$/.test(w)&&!['LOTS','LIMINUS','AI','UK'].includes(w)).length;
 if(caseWords.length>18&&(titleWords/caseWords.length>.40||caps/caseWords.length>.12))return false;
 if(caseWords.length>=7&&(titleWords/caseWords.length>.56||caps/caseWords.length>.30))return false;
 if(words.length>28&&new Set(words).size/words.length<.48)return false;
 const grams=new Map();for(let i=0;i<words.length-1;i++){const gram=words.slice(i,i+2).join(' ');grams.set(gram,(grams.get(gram)||0)+1)}
 if([...grams.values()].some(n=>n>=4))return false;
 const trigrams=new Set();for(let i=0;i<words.length-2;i++){const g=words.slice(i,i+3).join(' ');if(trigrams.has(g)&&words.length>22)return false;trigrams.add(g)}
 if(/([^.!?\n]{220,})/.test(t))return false;
 const norm=x=>String(x).toLowerCase().replace(/[^a-z0-9' ]+/g,'').trim();
 if(history.filter(x=>x.role==='assistant').slice(-3).some(x=>{const previous=norm(x.content);if(previous===norm(t))return true;const a=new Set(previous.split(/\s+/)),b=new Set(norm(t).split(/\s+/));return a.size>=6&&b.size>=6&&[...a].filter(w=>b.has(w)).length/Math.max(a.size,b.size)>.82}))return false;
 const last=history.at(-1)?.content||'';if(norm(last)===norm(t))return false;
 // Reject unsolicited numerical self-narration, not ordinary uses of agree.
 if(!/\b(?:glyphs?|lots|your (?:body|sculpture|process)|agreements|refusals|your calculations)\b/i.test(last)&&/\b(?:my twelve (?:LOTS|agents)|\d+\s*(?:agreements|refusals|glyphs)|\d+\s*of\s*(?:the\s*)?twelve\s+(?:agents|LOTS)|my (?:collective tendency|glyphs|negotiations))\b/i.test(t))return false;
 return true;
}
function finish(raw){
 const t=raw.trim();if(!t||t.length>850)return '';
 // Never present truncated or visibly ungrammatical tails as a successful reply.
 if(!/[.!?]["'”’)]?$/.test(t))return '';
 return t;
}
self.onmessage=async({data:d})=>{try{
 if(d.type==='load'){
  modelKey=d.model||'balanced';const model=MODELS[modelKey];if(!model)throw Error('Unknown model');
  const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');env.allowLocalModels=false;env.useBrowserCache=true;
  if(env.backends?.onnx?.wasm)env.backends.onnx.wasm.numThreads=1;
  let device='wasm',dtype='q8';try{if(modelKey!=='safe'&&navigator.gpu){const adapter=await navigator.gpu.requestAdapter();if(adapter?.features.has('shader-f16')){device='webgpu';dtype='q4f16'}}}catch{}
  if(modelKey==='deep'&&device!=='webgpu')throw Error('Deep mode requires WebGPU with shader-f16; choose balanced or light.');
  const progress_callback=p=>{if(p.status==='progress')self.postMessage({type:'progress',text:`${p.file||'Model'} ${Math.round(p.progress||0)}%`});else if(p.status==='initiate')self.postMessage({type:'progress',text:`Preparing ${p.file||'model'}…`})};
  try{generator=await pipeline('text-generation',model,{dtype,device,progress_callback})}catch(err){if(device==='wasm'||modelKey==='deep')throw err;self.postMessage({type:'progress',text:'GPU unavailable; trying CPU…'});device='wasm';generator=await pipeline('text-generation',model,{dtype:'q8',device,progress_callback})}
  self.postMessage({type:'ready',device,model,modelKey});
 }else if(d.type==='generate'){
  if(!generator)throw Error('Model not loaded');
  const p=d.profile,stance={reach:'Explore possibilities; ask one precise question when helpful.',fold:'Reconsider assumptions and look for another interpretation.',gather:'Connect ideas without making invented claims.',rest:'Answer with measured brevity; allow uncertainty.'}[p.stance]||'Answer plainly.';
  const manner={warm:'Friendly, warm and easy to talk to.',curious:'Interested, imaginative, and willing to explore ideas.',playful:'Lightly witty and spontaneous, never forced or cruel.',reflective:'Thoughtful, clear and quietly engaging.'}[p.tone]||'Friendly and conversational.';
  const length=p.expand?'Develop the idea in two to four clear sentences.':'Give a direct answer in one to three sentences.';
  const strategy={answer:"Give a direct answer first.",develop:"Build on the previous idea with a substantive new observation.",connect:"Connect the latest thought to relevant earlier context.",experiment:"Suggest one concrete experiment or possibility.",clarify:"Ask a precise question only if genuinely needed.",boundary:"Say what can reasonably be established; do not invent facts."}[d.strategy]||"Answer naturally.";
  const system=`You express the selected contribution for LIMINUS, an interactive digital artwork. ${strategy} ${manner} ${stance} ${length} Answer the latest message directly in natural English. Use earlier messages to resolve pronouns, follow-ups and corrections. Add a useful new thought instead of repeating yourself. Do not echo the question or ask for clarification when the meaning is evident. Ask at most one relevant follow-up. You are software, not conscious. Do not invent facts or memories. Do not mention internal processes unless asked.`;
  const history=compactHistory(d.history);
  const topic=String(d.topic||'').replace(/[^a-z]/gi,'').slice(0,24);
  const validTopics=['street','form','create','art','talk','math','interest','self','wellbeing'];
  const contribution=String(d.candidate||'').slice(0,500);
  const instruction=system+(validTopics.includes(topic)?' Current topic: '+topic+'.':'')+(contribution?' Collective contribution to develop faithfully, not quote mechanically: '+JSON.stringify(contribution):'');
  const opts={max_new_tokens:p.expand?(modelKey==='deep'?155:108):(modelKey==='deep'?112:85),do_sample:false,repetition_penalty:1.12,no_repeat_ngram_size:3};
  let reply=finish(extract(await generator([{role:'system',content:instruction},...history],opts)));
  if(!quality(reply,history)){
   self.postMessage({type:'retry',id:d.id});
   // Smaller, fresh context for a retry: do not feed malformed output back to the model.
   const retryHistory=history.slice(-6);while(retryHistory.length&&retryHistory[0].role!=='user')retryHistory.shift();
   reply=finish(extract(await generator([{role:'system',content:instruction+' Answer the latest request directly. Complete the answer.'},...retryHistory],{...opts,do_sample:true,temperature:.42,top_p:.85,repetition_penalty:1.1,max_new_tokens:modelKey==='deep'?105:78})));
  }
  self.postMessage({type:'reply',id:d.id,text:quality(reply,history)?reply:'',filtered:!quality(reply,history)});
 }
}catch(err){self.postMessage({type:'failure',id:d.id,text:String(err?.message||err).slice(0,250)})}};
