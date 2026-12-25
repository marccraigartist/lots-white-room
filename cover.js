import {bodyScore} from './body.js?v=23'
import {etching,reduce} from './etching.js?v=24'

const $=id=>document.getElementById(id)
const fmt=v=>v.toLocaleString('en-GB')
const span=4900, hold=4600, returnTime=1600
const mix=(a,b,f)=>a+(b-a)*f
function morph(a,b,f){
  return {progress:mix(a.progress,b.progress,f),
    values:a.values.map((v,i)=>mix(v,b.values[i],f)),
    field:a.field.map((v,i)=>mix(v,b.field[i],f))}
}

// The cover follows the recording on its own clock. No change of round
// in the cover can advance the visitor's position in the exhibition.
export function makeCover(canvas,icon){
  const art=etching(canvas), step=$('grow'), full=$('whole'), pause=$('freeze'), count=$('bodyCount')
  let work,active=false,loop=false,clock=0,end=0,frameId,last=null,shown,final,start,mode=''
  function controls(){
    const atEnd=clock>=end
    const key=[art.motion,atEnd,loop,work.total].join('/')
    if(key===mode)return
    mode=key
    pause.innerHTML=icon(art.motion?'pause':'play')
    pause.setAttribute('aria-label',art.motion?'Pause drawing':'Animate drawing')
    step.hidden=!work.total||(art.motion&&!atEnd)
    step.textContent=!art.motion?'Next round':loop?'Replay now':'Watch it grow'
    full.hidden=atEnd||!work.total
  }
  function render(ms=0){
    const complete=clock>=end
    const sample=complete?final:work.sample(clock/end)
    if(clock>end+hold){
      // Between screenings only the surface relaxes. Never count sends backwards.
      const f=Math.min(1,(clock-end-hold)/returnTime)
      shown=morph(final,start,f*f*(3-2*f))
    }else if(!ms||complete||!shown)shown=sample
    else{
      // Let fast clusters of glyphs fold into one another without flickering.
      const fraction=(clock%span)/span
      const settle=fraction===0?1:Math.max(0,(fraction-.90)*10)
      shown=morph(shown,sample,1-Math.exp(-ms/157)*(1-settle*settle))
    }
    art.shape(shown)
    const caption=complete?fmt(work.glyphs)+' glyphs · '+work.rounds+' rounds':'Round '+sample.round+' / '+work.rounds+' · '+fmt(sample.glyphs)+(sample.glyphs===1?' glyph':' glyphs')
    if(count.textContent!==caption)count.textContent=caption
    controls()
  }
  function sync(){
    cancelAnimationFrame(frameId);last=null
    if(!work)return
    if(active&&loop&&art.motion&&!document.hidden)frameId=requestAnimationFrame(tick)
    controls()
  }
  function tick(now){
    if(!loop||!active||!art.motion||document.hidden)return
    if(last===null)last=now
    const dt=now-last
    if(dt>=32){
      last=now
      clock+=Math.min(dt,180)
      if(clock>=end+hold+returnTime)clock=0
      render(clock?dt:0)
    }
    frameId=requestAnimationFrame(tick)
  }
  pause.onclick=()=>{
    if(!work)return
    art.motion=!art.motion
    if(art.motion&&clock>=end&&loop){clock=0;render()}
    if(art.motion&&clock<end)loop=true
    sync()
  }
  step.onclick=()=>{
    if(art.motion){clock=0;loop=true}
    else{clock=clock>=end?span:Math.min(end,(Math.ceil(clock/span)+1)*span);loop=true}
    render();sync()
  }
  full.onclick=()=>{loop=false;clock=end;render();sync()}
  document.addEventListener('visibilitychange',sync)
  reduce.addEventListener?.('change',e=>{if(e.matches){art.motion=false;sync()}})
  return {
    set(record,canon){
      work=bodyScore(record,canon)
      mode='';end=span*work.rounds
      start=work.sample(0);final=work.sample(1)
      loop=!!work.total
      clock=loop&&art.motion?0:end
      canvas.setAttribute('aria-label','The Body of a Conversation. '+fmt(work.glyphs)+' glyphs from '+fmt(work.total)+' messages over '+work.rounds+' rounds. Drag to turn the drawing.')
      $('bodyControls').hidden=false
      render();sync()
      return work
    },
    set active(on){active=on;art.active=on;sync()}
  }
}
