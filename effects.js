// Original sound effects. Start/resume on the visitor's gesture, including on iOS.
const files={blocked:"intercept","bytes":"inside-beep","outside":"port","transit":"relay","beyond":"void","arrival":"materialise","mark":"trace","link":"switch","room":"expand"}
const samples={blocked:.7,bytes:.66,mark:.82,link:.64,room:.92,arrival:.80,outside:.56,transit:.66,beyond:.78}
const last={},buffers={},loading={}
let ctx,master,ready=false,wanted=true,attempt=0,active
// The samples already have soft attacks. Release the previous tail on the
// audio clock so fast navigation and sound previews never pile up.
function release(seconds){
 if(!active)return
 const {source,gain}=active,now=ctx.currentTime
 active=null
 gain.gain.setValueAtTime(gain.gain.value,now)
 gain.gain.linearRampToValueAtTime(0,now+seconds)
 source.stop(now+seconds)
}
export function cue(k,pan=0,manual=false){
 if(k==='glyph')k='bytes'
 if(!wanted||document.hidden||!ready||!buffers[k]||ctx.state!=='running')return
 const delay={room:1200,arrival:970,outside:480,transit:620,beyond:850,bytes:285}[k]||210
 if(!manual&&performance.now()-(last[k]??-Infinity)<delay)return
 last[k]=performance.now()
 const source=ctx.createBufferSource(),gain=ctx.createGain()
 source.buffer=buffers[k];gain.gain.value=samples[k];source.connect(gain)
 if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;gain.connect(p).connect(master)}
 else gain.connect(master)
 release(.075)
 active={source,gain}
 source.onended=()=>{if(active?.source===source)active=null}
 source.start()
}
function load(k){
 return loading[k]??=fetch('assets/effects/'+(files[k]||k)+'.mp3?v=27').then(r=>{
   if(!r.ok)throw Error('Audio unavailable')
   return r.arrayBuffer()
 }).catch(()=>{delete loading[k];return null})
}
export function soundButton(b,notice){
 let connected=false
 const decoding={}
 function sync(){
   b.setAttribute('aria-pressed',String(wanted))
   b.querySelector('span').textContent=wanted?'Sound on':'Sound off'
   b.title=wanted?'Mute sound':'Enable sound'
 }
 function mute(){
   wanted=false;ready=false;attempt++
   release(.022)
   sync()
 }
 async function start(k,explicit=false){
  if(explicit)wanted=true
  if(!wanted)return
  const current=++attempt
  try{
   if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createDynamicsCompressor();master.threshold.value=-10;master.ratio.value=4}
   const awake=ctx.resume()
   const decode=async key=>{
     if(buffers[key])return
     return decoding[key]??=(async()=>{
       const bytes=await load(key)
       if(bytes)buffers[key]=await ctx.decodeAudioData(bytes.slice(0))
     })().finally(()=>{delete decoding[key]})
   }
   for(const key of Object.keys(samples))if(key!==k)decode(key).catch(()=>{})
   await Promise.all([awake,decode(k)])
   if(current!==attempt)return
   if(ctx.state!=='running'||!buffers[k])throw Error('Silent')
   if(!connected){master.connect(ctx.destination);connected=true}
   ready=true;sync();cue(k,0,explicit)
  }catch{
    if(current===attempt){mute();notice('Tap Sound to start the audio.')}
  }
 }
 // On a direct autoplay link browsers may require one tap. Never report
 // active sound there until the visitor has unlocked it.
 function direct(){if(!ready)mute()}
 b.onclick=()=>wanted?mute():start('arrival',true)
 sync()
 for(const k of Object.keys(samples))load(k)
 document.addEventListener('visibilitychange',()=>{if(ready){if(document.hidden)ctx.suspend().catch(()=>{});else ctx.resume().catch(()=>{})}})
 return {start,direct}
}
