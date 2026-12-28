// Optional Kokoro neural text to speech. The text and audio remain on this device.
let tts=null,voiceDevice='wasm';
function spokenText(text){
 return String(text).slice(0,900).replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/[*_#`]+/g,'').replace(/\bLOTS47\b/g,'LOTS forty-seven').replace(/\s*\n+\s*/g,' ').replace(/\.{2,}/g,'…').trim();
}
self.onmessage=async({data:d})=>{try{
 if(d.type==='load'){
  const {KokoroTTS}=await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm');
  const model='onnx-community/Kokoro-82M-v1.0-ONNX';
  const progress_callback=p=>{if(p.status==='progress')self.postMessage({type:'progress',text:`${p.file||'Voice'} ${Math.round(p.progress||0)}%`})};
  // Kokoro's reference browser implementation recommends fp32 for WebGPU.
  // Prefer the GPU when available; q8/WASM remains the smaller CPU fallback.
  let gpu=false;try{gpu=!!(navigator.gpu&&await navigator.gpu.requestAdapter())}catch{}
  if(gpu){try{voiceDevice='webgpu';self.postMessage({type:'progress',text:'Preparing accelerated voice'});tts=await KokoroTTS.from_pretrained(model,{dtype:'fp32',device:'webgpu',progress_callback})}catch{tts=null;self.postMessage({type:'progress',text:'GPU unavailable; preparing CPU voice'})}}
  if(!tts){voiceDevice='wasm';tts=await KokoroTTS.from_pretrained(model,{dtype:'q8',device:'wasm',progress_callback})}
  self.postMessage({type:'ready',device:voiceDevice});
 }else if(d.type==='speak'){
  if(!tts)throw Error('Voice not ready');
  self.postMessage({type:'synthesis',id:d.id});const audio=await tts.generate(spokenText(d.text),{voice:d.voice,speed:Math.min(1.12,Math.max(.87,Number(d.speed)||1))});
  self.postMessage({type:'audio',id:d.id,blob:audio.toBlob()});
 }
}catch(e){self.postMessage({type:'failure',id:d.id,text:String(e?.message||e).slice(0,240)})}};
