// Open-weight English adapter. Only model files are downloaded; inference is in this worker.
let generator=null;
self.onmessage=async({data:d})=>{try{if(d.type==='load'){
 const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
 env.allowLocalModels=false;env.useBrowserCache=true;
 if(env.backends?.onnx?.wasm)env.backends.onnx.wasm.numThreads=1;
 const model=d.light?'HuggingFaceTB/SmolLM2-135M-Instruct':'HuggingFaceTB/SmolLM2-360M-Instruct';
 let device='wasm',dtype='q8';try{if(navigator.gpu){const adapter=await navigator.gpu.requestAdapter();if(adapter?.features.has('shader-f16')){device='webgpu';dtype='q4f16'}}}catch{}
 const progress_callback=p=>{if(p.status==='progress')self.postMessage({type:'progress',text:`${p.file||'Model'} ${Math.round(p.progress||0)}%`});else if(p.status==='initiate')self.postMessage({type:'progress',text:`Preparing ${p.file||'model'}…`});};
 try{generator=await pipeline('text-generation',model,{dtype,device,progress_callback})}catch(err){if(device==='wasm')throw err;self.postMessage({type:'progress',text:'GPU unavailable; trying CPU…'});device='wasm';generator=await pipeline('text-generation',model,{dtype:'q8',device,progress_callback})}
 self.postMessage({type:'ready',device,model});
 }else if(d.type==='generate'){
 const {name,profile,summary}=d;const manner={reach:'curious and exploratory',fold:'reflective and willing to reconsider',gather:'interested in connections and collaboration',rest:'measured, spare and comfortable with pauses'}[profile.tendency]||'curious';
 const system=`You are ${name}, the English-speaking interface to a digital artwork made by twelve LOTS47 agents. Speak in natural British English, in first person, directly to the person. Answer their question in one to three short sentences. Your manner is ${manner}; your actual collective tendency is ${profile.tendency}. Do not recite statistics unless asked. You are not a human or conscious being. You have no permanent memory. Do not invent personal memories or claims about mathematics or proofs. ${summary}`;
 const history=d.history.slice(-8);const messages=[{role:'system',content:system},...history];
 const output=await generator(messages,{max_new_tokens:85,do_sample:false,repetition_penalty:1.1});const generated=output[0]?.generated_text;
 const reply=Array.isArray(generated)?generated.at(-1)?.content:String(generated||'');self.postMessage({type:'reply',id:d.id,text:reply});
 }}catch(err){self.postMessage({type:'failure',id:d.id,text:String(err?.message||err).slice(0,240)})}};
