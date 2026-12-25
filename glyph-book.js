import {glyphNotes} from './glyph-notes.js?v=28'
const key='lots.glyph-pins.v1'
const list=Object.keys(glyphNotes)
const valid=t=>Object.hasOwn(glyphNotes,t)
const pins=new Set()
try {
 const saved=JSON.parse(localStorage.getItem(key)||'[]')
 if(Array.isArray(saved))for(const t of saved)if(valid(t))pins.add(t)
}catch{}
function remember(){
 try{localStorage.setItem(key,JSON.stringify([...pins]))}catch{}
}
function tag(t,cls,copy){
 const a=document.createElement(t);a.className=cls
 if(copy!=null)a.textContent=copy
 return a
}
function action(text,fn,cls){
 const b=tag('button',cls,text);b.type='button';b.onclick=fn;return b
}
function number(t){return String(list.indexOf(t)+1).padStart(2,'0')}
function pinLabel(){
 document.querySelectorAll('[data-glyph-book]').forEach(b=>{
   b.classList.toggle('hasPins',pins.size>0)
   b.title=pins.size?'Glyphs · '+pins.size+' pinned':'The 47 glyphs'
 })
}
pinLabel()
export function pinNote(t,update=()=>{}){
 const note=tag('div','gl-note'),pin=action('',toggle,'gl-pin')
 const sync=()=>{
  const on=pins.has(t)
  pin.textContent=on?'Unpin':'Pin glyph'
  pin.setAttribute('aria-pressed',String(on))
  pin.title=on?'Remove '+t+' from pinned glyphs':'Pin '+t+' in the glyph guide'
 }
 function toggle(){
   if(pins.has(t))pins.delete(t);else pins.add(t)
   sync();remember();pinLabel();update()
 }
 sync()
 note.append(tag('span','gl-meaning',glyphNotes[t]),pin)
 return note
}
// A pinned sign is a local bookmark. The LOTS never see these choices.
export function glyphBook(image,{initial,inspect}={}){
 const box=tag('div','gl-book')
 const intro=tag('p','gl-intro','Tap a sign to see its idea. Pin a favourite to keep it at the top of this guide. The signs give clues, but a whole message is open to interpretation.')
 const card=tag('div','gl-card'),row=tag('div','gl-pins'),buttons=tag('div','gl-grid')
 const chip=tag('div','gl-body'),icon=tag('div','gl-icon')
 chip.setAttribute('aria-live','polite')
 const name=tag('strong','gl-name')
 const count=tag('span','gl-count')
 const marks=tag('div','gl-strip'),all=tag('div','gl-count','All 47 glyphs')
 card.append(icon,chip);row.append(tag('div','gl-count','Pinned'),marks)
 let current
 function button(t,short=false){
  const b=action(null,()=>show(t),short?'gl-small':'gl-tile')
  b.setAttribute('aria-label',t)
  const g=image(t);g.alt=''
  b.append(g)
  if(!short)b.append(tag('span','',t))
  b.title=t
  b.dataset.sign=t
  return b
 }
 function style(){
   box.querySelectorAll('[data-sign]').forEach(b=>{
     const t=b.dataset.sign
     b.setAttribute('aria-pressed',String(t===current))
     b.classList.toggle('gl-saved',pins.has(t))
   })
 }
 function refresh(){
  row.hidden=!pins.size
  marks.replaceChildren(...[...pins].map(t=>button(t,true)))
  style()
 }
 function show(t){
   current=t
   const g=image(t);g.alt=''
   count.textContent=number(t)+' / 47'
   icon.replaceChildren(g,count)
   name.textContent=t
   const note=pinNote(t,refresh)
   if(inspect)note.append(action('Find in messages',()=>inspect(t),'gl-find'))
   chip.replaceChildren(name,note);style()
 }
 box.append(intro,card,row,all,buttons)
 buttons.append(...list.map(t=>button(t)))
 refresh()
 show(valid(initial)?initial:([ ...pins ][0]||list[0]))
 return box
}
export function explainSequence(root,image){
 const buttons=[...root.querySelectorAll('button[data-sequence]')]
 const detail=tag('div','gl-inline')
 detail.setAttribute('aria-live','polite')
 function show(t){
   const g=image(t);g.alt=''
   const body=tag('div','gl-body')
   body.append(tag('strong','gl-name',t),pinNote(t))
   detail.replaceChildren(g,body)
   for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.sequence===t))
 }
 for(const b of buttons)b.onclick=()=>show(b.dataset.sequence)
 if(buttons.length){show(buttons[0].dataset.sequence);root.after(detail)}
}
