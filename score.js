// The exhibition has its own clock. Snapshots are never interpolated into new decisions.
// Within one snapshot we read messages in array order, using the whole settled geometry.
export const today=()=>new Date().toISOString().slice(0,10)
export const released=(item,now=new Date())=>!!item&&/^\d{4}-\d{2}-\d{2}$/.test(item.release_utc)&&item.release_utc<=now.toISOString().slice(0,10)&&(!item.release_at_utc||(/^\d{4}-\d{2}-\d{2}T18:00:00Z$/.test(item.release_at_utc)&&item.release_at_utc.slice(0,10)===item.release_utc&&Date.parse(item.release_at_utc)<=now.getTime()))
export const independent=d=>d?.scope==='INDEPENDENT_OPENING_NOT_SEASON_CHAPTER'&&d.native_opening_mode===1&&Number.isInteger(d.universe)&&d.universe>=2
export const research={kind:'multi-room',research:true,file:'assets/foam11-exhibition.json',sha256:'dc569a050906f60bf5be7c380b1433a7fe70db6bec3d5059597e9ca2b782c622'}
export async function json(file){
 const r=await fetch(file,{cache:'no-cache'});if(!r.ok)throw Error('File unavailable');return r.json()
}
async function readOutward(){
 const response=await fetch('assets/foam11-outward.json',{cache:'no-cache'})
 if(!response.ok)throw Error('Missing outward record')
 const bytes=await response.arrayBuffer()
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
 if(digest!=='a871b94b1ae65f956e2b7829d038db56d435f459718061cbe0115fe538c254de')throw Error('Outward record mismatch')
 return JSON.parse(new TextDecoder().decode(bytes))
}
// These supplemental records come from the historical ledger. Reconcile
// them with both existing public projections before exposing any events.
async function addInterior(data){
 const [outward,r]=await Promise.all([readOutward(),fetch('assets/foam11-inside.json',{cache:'no-cache'})])
 if(!r.ok)throw Error('Missing interior record')
 const bytes=await r.arrayBuffer()
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
 if(hash!=='7f46a9fe1de6aadffc851fc3990a4513579664ff6d5c169b5ea174b963de0c62')throw Error('Interior record mismatch')
 const more=JSON.parse(new TextDecoder().decode(bytes))
 if(outward.length!==more.outward.length||outward.some((a,i)=>Object.keys(a).some(k=>JSON.stringify(a[k])!==JSON.stringify(more.outward[i][k]))))throw Error('Outward events changed')
 for(const f of data.frames)for(const room of f.rooms){
   room.pieces=more.pieces.find(p=>p.barrier===f.barrier&&p.room===room.id)?.pieces
   if(room.pieces?.length!==room.works)throw Error('Interior artwork count mismatch')
 }
 data.outward=more.outward;data.internal=more.internal;data.rosters=more.rosters
}
function checkLocal(data,canon){
 if(!data.internal)return
 const all=[...data.internal,...data.outward]
 if(all.length!==data.nativeMessages+(data.artworkMessages||0))throw Error('Transmission count mismatch')
 const seen=new Set()
 for(const m of all){
  const members=data.rosters.find(r=>r.barrier===m.barrier&&r.room===m.from)?.artists
  const key=m.barrier+'/'+m.order
  if(!Number.isInteger(m.order)||seen.has(key)||!members||!m.glyphs?.length||m.glyphs.some(k=>!canon[k]))throw Error('Invalid transmission')
  if(!members.includes(m.actor)&&!/^Artwork [0-9]+$/.test(m.actor))throw Error('Sender outside roster')
  if(!['ALL','OUTSIDE_K'].includes(m.signal)&&!members.includes(m.signal))throw Error('Address outside roster')
  seen.add(key)
 }
}
export async function openRecord(item,canon){
 if(!item||(!item.research&&(!released(item)||!item.ledger_head||!/^assets\/recordings\/[a-z0-9-]+\.json$/.test(item.file))))throw Error('Unavailable edition')
 const r=await fetch(item.file,{cache:'no-cache'});if(!r.ok)throw Error('Unavailable recording')
 const bytes=await r.arrayBuffer(),hash=await crypto.subtle.digest('SHA-256',bytes)
 if(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')!==item.sha256)throw Error('Checksum mismatch')
 const data=JSON.parse(new TextDecoder().decode(bytes))
 if(!item.research&&(data.id!==item.id||data.ledger_head!==item.ledger_head||data.complete!==true))throw Error('Recording mismatch')
 if(item.independent){
   if(!independent(data)||data.chapter!==undefined||data.date!==item.recorded_utc||data.universe!==item.universe||data.verification?.status!=='PASS'||data.verification.head!==data.ledger_head||data.compulsory_encounters!==720||data.quota_goal!==720||data.nativeBodies!==144||data.frames?.length!==7||item.kind!=='multi-room')throw Error('Independent recording mismatch')
   // Display-only metadata after verifying immutable projection bytes.
   data.release_utc=item.release_utc
 }else if(!item.research&&(independent(data)||data.release_utc!==item.release_utc))throw Error('Recording mismatch')
 const multi=item.kind==='multi-room'
 if(multi && !item.research && !(data.verification||data.report?.verification))throw Error('Missing verification')
 const frames=multi?data.frames:data.batches
 if(!frames?.length || (multi?!frames.every((f,i)=>Number.isFinite(f.barrier)&&(!i||f.barrier>frames[i-1].barrier)&&f.rooms?.length&&f.rooms.every(r=>r.mesh?.paths&&r.mesh.dots)&&Array.isArray(f.edges)):!frames.every(f=>f.scene&&f.actors&&f.art&&f.messages)))throw Error('Missing frames')
 // The historical frame file stays byte-identical. A separate projection
 // records settled sends, including those with no eventual delivery.
 if(item.research)await addInterior(data)
 if(multi)checkLocal(data,canon)
 if(multi&&data.outward&&(!Array.isArray(data.outward)||data.outward.some(m=>m.signal!=='OUTSIDE_K'||!m.actor||!frames.some(f=>f.barrier===m.barrier&&f.rooms.some(r=>r.id===m.from))||!m.glyphs?.length||m.glyphs.some(t=>!canon[t]))))throw Error('Invalid outward transmission')
 const score=arrange(data,multi)
 if(score.messages.some(m=>!Array.isArray(m.glyphs)||m.glyphs.some(t=>!canon[t])))throw Error('Unrecognised glyph')
 return {data,multi,frames,item,...score}
}
export function arrange(data,multi){
 const frames=multi?data.frames:data.batches,events=[],messages=[],works=[],symbols=[],people=new Set(),seen=new Set()
 const add=e=>{e.index=events.length;e.begin=events.at(-1)?.end||0;e.end=e.begin+e.hold;e.count=messages.length;e.symbols=symbols.length;events.push(e)}
 const at=(list,f)=>list.filter(m=>m.barrier===f.barrier)
 for(const [i,f] of frames.entries()){
  const prior=frames[i-1],ms=multi?at(data.deliveries,f):f.messages
  const newRooms=multi&&i?f.rooms.filter(r=>!prior.rooms.some(p=>p.id===r.id)):[]
  const changes=multi?at(data.changes,f):[],births=multi?at(data.births,f):[]
  const arts=multi?[]:f.art
  const base={f,i,changes,births,newRooms,arts,ms}
  if(!multi)for(const a of f.actors)people.add(a.actor)
  const current=multi?f.rooms.filter(r=>r.works).map(r=>[r.id,r.mesh]):Object.entries(f.scene)
  for(const [id,obj] of current){
    let w=works.find(w=>w.id===id)
    if(!w){w={id,num:works.length+1,by:arts.find(a=>a.new?.includes(id))?.actor,editions:[]};works.push(w)}
    if(!w.editions.length||JSON.stringify(w.editions.at(-1).obj)!==JSON.stringify(obj))w.editions.push({obj,i,step:events.length})
  }
  if(!seen.has(f.chapter)&&!multi)seen.add(f.chapter)
  let hold=!i?2.7:newRooms.length?3.8:arts.length?3.3:multi||f.actors.length>1?2.35:1.25
  add({...base,hold,kind:'stage'})
  for(const m of ms){symbols.push(...m.glyphs);messages.push(m);add({...base,kind:'message',m,hold:m.signal==='OUTSIDE_K'?3.7:1.12+Math.min(m.glyphs.length*.055,.86)})}
  // Relays arrive at the start of the next barrier. A new outward send
  // comes after those deliveries. Never fold a second copy into Imprint.
  if(multi){
    const ordered=at([...(data.outward||[]),...(data.internal||[])],f).sort((a,b)=>a.order-b.order)
    for(const msg of ordered){
      if(msg.signal==='OUTSIDE_K')add({...base,kind:'outward',out:msg,hold:3.15+Math.min(msg.glyphs.length*.04,.68)})
      else{
        const roster=data.rosters.find(o=>o.barrier===f.barrier&&o.room===msg.from)
        const interior=f.rooms.find(o=>o.id===msg.from)
        add({...base,kind:'local',local:msg,roster:roster.artists,interior,hold:1.85+Math.min(1.4,.09*msg.glyphs.length)})
      }
    }
  }
 }
 if(!multi)for(const ch of data.report?.chapters||[]){
  if(!seen.has(ch.chapter)&&ch.chapter>frames.at(-1).chapter)add({kind:'quiet',ch,f:frames.at(-1),i:frames.length-1,hold:3.4})
 }
 add({kind:'end',f:frames.at(-1),i:frames.length-1,hold:3.6})
 const outside=events.filter(e=>e.out||e.m?.signal==='OUTSIDE_K')
 for(const [i,e] of outside.entries()){
   e.outNumber=i+1
   if(e.out){
     const match=m=>m&&m.barrier===e.out.barrier+1&&m.from===e.out.from&&m.actor===e.out.actor&&m.glyphs.join()===e.out.glyphs.join()
     // Without a unique match the recording can only support aggregate counts.
     if(outside.filter(a=>a.out.barrier===e.out.barrier&&a.out.from===e.out.from&&a.out.actor===e.out.actor&&a.out.glyphs.join()===e.out.glyphs.join()).length===1)
       e.copies=events.filter(a=>match(a.m)).map(a=>a.index)
   }
 }
 const internal=events.filter(e=>e.local)
 internal.forEach((e,j)=>e.localNumber=j+1)
 return {events,outside,internal,messages,works,symbols,people:[...people].sort(),duration:events.at(-1).end}
}

// Fifteen highlights, with a four-second view of each. Indices always refer
// to the complete, unedited timeline. The time here is exhibition time.
export function minuteCut(r){
 if(!r.item.research)throw Error('Rehearsal only')
 const pick=new Set(r.events.filter(e=>e.kind==='stage'||e.kind==='end'))
 const add=e=>{if(!e)throw Error('Missing scene');pick.add(e)}
 add(r.outside[0]);add(r.outside[11])
 add(r.events[r.outside[0].copies[0]])
 add(r.events[r.outside[11].copies.at(-1)])
 for(const [barrier,order] of [[2,3],[3,17],[4,6],[5,6]])add(r.internal.find(e=>e.local.barrier===barrier&&e.local.order===order))
 const steps=[...pick].sort((a,b)=>a.index-b.index)
 if(steps.length!==15)throw Error('Highlight count')
 return steps
}
