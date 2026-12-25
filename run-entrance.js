// A displayed chapter must never lead to another day's recording.
export function runLabel(item,catalog){
 if(item.dress)return 'to watch the preview'
 const current=catalog.find(e=>e.kind==='multi-room')
 return current&&current.id===item.id?'for the latest run':'to watch this run'
}

export function bindRunEntrance(canvas,button,play){
 let held=null,moved=false
 button.onclick=play
 // Keep the etching's own pointer capture and keyboard rotation intact.
 canvas.addEventListener('pointerdown',e=>{
   if(button.hidden)return
   if(!e.isPrimary||e.button!==0){moved=true;return}
   moved=false
   held={x:e.clientX,y:e.clientY,id:e.pointerId}
 })
 function track(e){
   if(held&&held.id===e.pointerId&&Math.hypot(e.clientX-held.x,e.clientY-held.y)>7)moved=true
 }
 canvas.addEventListener('pointermove',track)
 canvas.addEventListener('pointerup',e=>{track(e);held=null})
 canvas.addEventListener('pointercancel',()=>{held=null;moved=true})
 canvas.addEventListener('click',e=>{
   if(!button.hidden&&(!moved||e.detail===0))play()
   moved=false
 })
 canvas.addEventListener('keydown',e=>{
   if(button.hidden||!['Enter',' '].includes(e.key))return
   e.preventDefault()
   if(!e.repeat)play()
 })
 return (enabled,caption,label)=>{
   button.hidden=!enabled
   if(!enabled){
     canvas.removeAttribute('role')
     canvas.removeAttribute('title')
     return
   }
   label.textContent=caption
   button.title='Witness the encounter · Play all five rounds'
   canvas.setAttribute('role','button')
   canvas.title='Tap to play all five rounds. Drag to turn the sculpture.'
   canvas.setAttribute('aria-label','Witness the encounter. Play all five rounds. '+canvas.getAttribute('aria-label'))
 }
}
