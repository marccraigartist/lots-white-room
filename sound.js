'use strict';
// Audio comes from the generated and level-adjusted arrival recording.
window.RoomSound=(()=>{
 const player=document.getElementById('arrival-audio');let enabled=false,context=null,buffer=null,loading=null,last=-Infinity,activeSource=null,birthBuffer=null,birthLoading=null,birthSource=null;
 player.volume=1;const AudioCtx=window.AudioContext||window.webkitAudioContext;
 function sync(message){for(const b of document.querySelectorAll('[data-sound-toggle]')){b.setAttribute('aria-pressed',String(enabled));b.textContent=enabled?'Sound on':message||'Enable sound';b.title=enabled?'Mute glyph arrivals':'Enable and test glyph-arrival sound'}for(const b of document.querySelectorAll('[data-sound-test]'))b.hidden=!enabled;}
 function prepareContext(){
  if(!AudioCtx)return Promise.resolve(null);
  try{
   if(!context)context=new AudioCtx();
   const resume=context.resume().catch(()=>{});
   if(!loading)loading=fetch('assets/effects/bytes.mp3').then(r=>{if(!r.ok)throw Error('Audio missing');return r.arrayBuffer()}).then(a=>context.decodeAudioData(a)).then(b=>(buffer=b)).catch(()=>null);
   if(document.getElementById('foam-network')&&!birthLoading)birthLoading=fetch('assets/effects/room.mp3').then(r=>{if(!r.ok)throw Error('Room cue missing');return r.arrayBuffer()}).then(a=>context.decodeAudioData(a)).then(b=>(birthBuffer=b)).catch(()=>null);
   return Promise.all([resume,loading]).then(()=>buffer);
  }catch(e){return Promise.resolve(null)}
 }
 function bufferCue(){
  if(!buffer||context?.state!=='running')return false;
  try{if(activeSource){try{activeSource.stop()}catch{}}const source=context.createBufferSource();source.buffer=buffer;source.connect(context.destination);source.start();activeSource=source;return true}catch(e){return false}
 }
 function directCue(){
  try{player.currentTime=0;return Promise.resolve(player.play()).then(()=>true,()=>false)}catch(e){return Promise.resolve(false)}
 }
 // Both resume and play are invoked inside the actual tap handler, before awaiting.
 async function enable(){
  const ready=prepareContext(),played=directCue();const ok=await played||await ready&&bufferCue();
  enabled=!!ok;last=performance.now();sync(ok?'':'Tap to enable');return enabled;
 }
 function disable(){enabled=false;player.pause();for(const source of [activeSource,birthSource])if(source){try{source.stop()}catch{}}sync()}
 function cue(force=false){
  if(!enabled||(!force&&(performance.now()-last<550||document.hidden)))return;
  last=performance.now();if(bufferCue())return;
  directCue().then(ok=>{if(!ok){enabled=false;sync('Tap to enable')}});
 }
 function birth(){
  if(!enabled||document.hidden)return;
  if(!birthBuffer||context?.state!=='running'){cue(true);return}
  try{if(birthSource){try{birthSource.stop()}catch{}}birthSource=context.createBufferSource();birthSource.buffer=birthBuffer;birthSource.connect(context.destination);birthSource.start()}catch{cue(true)}
 }
 for(const b of document.querySelectorAll('[data-sound-toggle]'))b.onclick=()=>enabled?disable():enable();
 for(const b of document.querySelectorAll('[data-sound-test]'))b.onclick=()=>{if(enabled)cue(true);else enable()};
 sync();
 return {enable,disable,cue,birth,isEnabled:()=>enabled};
})();
