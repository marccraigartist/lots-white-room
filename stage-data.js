import {openRecord, research, today, json, released, independent} from './score.js?v=35'
export const pad=n=>String(n).padStart(2,'0')
const check=(flag,reason)=>{if(!flag)throw Error(reason)}
const token=x=>x.actor+'|'+x.from+'|'+JSON.stringify(x.glyphs)
export const creations=['DIVIDE','NEST','EMBED','CONSTITUTE']
export const isCreation=c=>creations.includes(c.op)
export const isArrival=m=>m?.type==='arrival'
export const isOut=m=>m?.type==='out'
export const inScope=(m,id)=>!id||(isArrival(m)?m.to:m.from)===id
export const kind=m=>isArrival(m)?'Arrival':isOut(m)?'Outward':'Inside'
export const asName=x=>x==='ALL'?'Everyone':x?.replace('LOTS-','LOTS ')
export const describe=m=>isArrival(m)?'Room '+m.from+' → Room '+m.to:isOut(m)?asName(m.actor)+' → Doorways':asName(m.actor)+' → '+asName(m.signal)
export function timeline(d,mode,canon){
 const historical=mode==='foam11',partial=mode==='prefix',dress=mode==='dress'
 const first=d.frames[0].barrier
 const frames=(historical||first!==0)?d.frames:[d.frames[0],...d.frames.slice(2)]
 check(frames.length===(partial?2:6),'Unexpected stages')
 check(d.frames.every((f,i)=>f.barrier===i+first),'Missing step')
 if(!historical){
   check(!partial||d.frames.length===3,'Incomplete fragment')
   if(!partial)check(d.complete===true&&d.compulsory_encounters===720&&d.quota_goal===720&&d.verification?.status==='PASS'&&d.ledger_head===d.verification.head,'Missing proof')
   check(d.frames[0].rooms.reduce((s,r)=>s+r.residents,0)===144,'Population')
   if(first===0)check(d.frames[0].rooms.length===12&&d.frames[0].rooms.every(r=>r.residents===12), 'Wrong opening')
 }
 const all=d.messages||[...d.internal,...d.outward]
 const msgs=all.map(m=>({...m,type:m.signal==='OUTSIDE_K'?'out':'local',doors:m.doors?.map(x=>({...x}))||[]}))
 msgs.sort((a,b)=>a.barrier-b.barrier||a.order-b.order)
 const route=new Map()
 const incoming=(d.deliveries||[]).map((m,k)=>({...m,type:'arrival',delivery:k}))
 if(partial){
   for(const m of msgs)for(const door of m.doors)if(door.status==='delivered'){
     check(Number.isInteger(door.deliveryOrder),'Missing copy sequence')
     incoming.push({type:'arrival',barrier:m.barrier+1,actor:m.actor,from:m.from,to:door.to,glyphs:m.glyphs,delivery:door.deliveryOrder-1})
   }
   incoming.sort((a,b)=>a.delivery-b.delivery)
   check(incoming.every((m,i)=>m.delivery===i),'Arrival order')
 }
 for(const m of msgs){
   if(!isOut(m))continue
   const k=token(m)+'|'+m.barrier
   route.set(k,route.has(k)?null:m)
 }
 for(const m of incoming){
   const send=route.get(token(m)+'|'+(m.barrier-1))
   if(historical&&send)send.doors.push({status:'delivered',to:m.to,delivery:m.delivery})
   if(send)m.sourceOrder=send.order
 }
 for(const m of msgs){
   for(const door of m.doors)if(door.status==='delivered'){
     const c=incoming[partial?door.deliveryOrder-1:door.delivery]
     check(c&&c.barrier===m.barrier+1&&token(m)===token(c)&&c.to===door.to,'Delivery mismatch')
     c.sourceOrder=m.order
   }
 }
 const changes=d.changes.map(c=>({op:c.op||c.action,actor:c.actor,barrier:c.barrier,from:c.from||c.room,to:c.to||c.target||null}))
 const stages=frames.map((frame,no)=>{
   const at=m=>m.barrier===frame.barrier
   const sends=msgs.filter(at),arrivals=incoming.filter(at),edits=changes.filter(at)
   const prev=frames[no-1]||frame
   const added=frame.rooms.filter(r=>!prev.rooms.some(p=>p.id===r.id))
   const oldRooms=new Set(prev.rooms.map(r=>r.id))
   check(new Set(frame.rooms.map(r=>r.id)).size===frame.rooms.length,'Duplicate rooms')
   check(frame.rooms.reduce((s,r)=>s+r.residents,0)===(historical?60:144),'Roster count')
   check(sends.every((m,j)=>m.order===j+1&&oldRooms.has(m.from)),'Missing message or room')
   check(arrivals.every(m=>oldRooms.has(m.to)),'Unknown destination')
   check(frame.rooms.every(r=>r.pieces?.length===r.works&&/^\d\d$/.test(r.id)),'Unknown work')
   const stream=[...arrivals,...sends]
   for(const m of stream)check(m.glyphs.length&&m.glyphs.every(k=>Object.hasOwn(canon,k)), 'Unknown glyph')
   return {no,frame,prev,added,edits,sends,arrivals,stream,art:frame.rooms.reduce((n,r)=>n+r.works,0)}
 })
 check(stages.reduce((s,t)=>s+t.sends.length,0)===msgs.length,'Sends outside rounds')
 const tail=incoming.filter(m=>m.barrier>frames.at(-1).barrier)
 check(!tail.length||partial,'Unsettled arrival')
 if(partial)check(msgs.length===83&&tail.length===20&&stages[1].added.length===11,'Evidence counts')
 if(historical)check(msgs.length===106&&incoming.length===28,'Rehearsal mismatch')
 return {mode,historical,partial,dress,stages,tail,allRooms:frames.at(-1).rooms,changes,first,data:d,
    title:historical?'FOAM 11 · Six-room rehearsal':partial?'12-room rehearsal · Interrupted':dress?'The White Rooms · Preview':independent(d)?'Universe '+d.universe+' · Independent run':'Chapter '+d.chapter+' of 8',
    unit:historical?'Stage':'Round'}
}
export async function pinned(path,sha){
 const r=await fetch(path,{cache:'no-cache'})
 check(r.ok,'Unavailable study')
 const a=await r.arrayBuffer()
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('')
 check(digest===sha,'Study changed')
 return JSON.parse(new TextDecoder().decode(a))
}
export const completeDress={"sha256": "d1b966b4f16d0f49a99814baa6f53962965cd53cc8f021c59ef59aaab7009527", "head": "7c75ab8ac5a2d137d18ff3a4336249802b5ccc37e5c62bb5dd35fff61bb20db8"}
export async function readShow(query,canon){
 const edition=query.get('edition')||'12',date=query.get('date')
 if(date!==null){
   const list=await json('assets/exhibitions.json')
   const e=list.daily.find(v=>v.kind==='multi-room'&&v.release_utc===date&&released(v))
   check(e&&!e.research,'No released chapter')
   return timeline((await openRecord(e,canon)).data,'daily',canon)
 }
 if(edition==='foam11')return timeline((await openRecord(research,canon)).data,'foam11',canon)
 if(edition==='12'&&completeDress){
   const d=await pinned('assets/dress-12.json',completeDress.sha256)
   check(d.dress===true&&d.id==='dress-12'&&d.ledger_head===completeDress.head,'Wrong rehearsal')
   return timeline(d,'dress',canon)
 }
 check(edition==='interrupted'||edition==='12','Unknown study')
 const d=await pinned('assets/round-one.json','73897ef3aa5c728f8e81400d93b393763212dc2a7043e544c45ea90b94fc1d33')
 return timeline(d,'prefix',canon)
}
