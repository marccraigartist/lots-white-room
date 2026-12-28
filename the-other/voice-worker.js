// Optional Kokoro neural text to speech. The text and audio remain on this device.
let tts=null;
self.onmessage=async({data:d})=>{try{
 if(d.type==='load'){
  const {KokoroTTS}=await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm');
  tts=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm',progress_callback:p=>{if(p.status==='progress')self.postMessage({type:'progress',text:`${p.file||'Voice'} ${Math.round(p.progress||0)}%`})}});
  self.postMessage({type:'ready'});
 }else if(d.type==='speak'){
  if(!tts)throw Error('Voice not ready');
  const audio=await tts.generate(String(d.text).slice(0,900),{voice:d.voice,speed:d.speed});
  self.postMessage({type:'audio',id:d.id,blob:audio.toBlob()});
 }
}catch(e){self.postMessage({type:'failure',id:d.id,text:String(e?.message||e).slice(0,240)})}};
