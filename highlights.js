// Curate the selected five stages in memory. Every evidence pointer belongs to
// that projection. Never read a previous episode to fill a gap in this one.
import {isCreation,isOut,asName} from './stage-data.js?v=35'
const byArt=m=>m.actor.startsWith('Artwork ')
const qty=(n,noun,plural=noun+'s')=>n+' '+(n===1?noun:plural)
const word=n=>['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'][n]||String(n)
const countRooms=n=>word(n)+(n===1?' room':' rooms')
const sign=m=>m.glyphs.length===1?m.glyphs[0]:'a message of '+m.glyphs.length+' signs'
const name=m=>byArt(m)?'An artwork in Room '+m.from:'One LOTS in Room '+m.from
const activeWork=(s,id)=>s.frame.rooms.some(r=>r.id===id&&r.active!==false&&r.works>0)?id:null
const roomList=ids=>ids.length===1?'Room '+ids[0]:ids.length===2?'Rooms '+ids.join(' and '):qty(ids.length,'room')
function pick(s,fields){
  return {no:s.no,from:null,to:[],message:null,send:null,change:null,work:null,
    evidenceRoom:null,sound:null,detail:'',...fields}
}

// Group only by explicit delivery references or the unambiguous link supplied
// by timeline(). Do not match on coincidentally identical signs.
function copies(send,next){
  if(!send||!next||!isOut(send))return []
  return next.arrivals.filter(a=>a.sourceOrder===send.order&&a.from===send.from&&a.actor===send.actor&&
    a.barrier===send.barrier+1&&send.doors.some(d=>d.status==='delivered'&&d.to===a.to&&d.delivery===a.delivery))
}
function targets(arrivals){return [...new Set(arrivals.map(m=>m.to))]}
function sending(s,m,next){
  const to=targets(copies(m,next)),pending=m.doors.filter(d=>d.status==='pending').length
  const blocked=m.doors.filter(d=>d.status==='blocked').length
  const last=!next&&m===s.sends.at(-1)
  const local=!isOut(m),art=byArt(m)
  let title=local?'Inside one room.':m.glyphs.length===1?'A sign leaves the room.':'A message leaves the room.'
  let text=name(m)+' sent '+sign(m)+'.'
  if(!next&&pending){
    title='Still waiting.'
    if(last)text=name(m)+' sent the last '+(m.glyphs.length===1?'sign, '+m.glyphs[0]:'message')+'.'
    text+=' '+word(pending)+(pending===1?' copy was':' copies were')+' still at the doors when the recording ended.'
  }else if(local){
    title=last?'The last message.':art?'When art speaks.':'Inside one room.'
    text+=m.signal==='ALL'?' It was addressed to everyone there.':m.signal===m.actor?' It was addressed to the sender itself.':' It stayed in the same room.'
  }else if(to.length){
    if(s.no===1)text+=' Where did it go?'
    else text+=' It reached '+roomList(to)+' in round '+(s.no+1)+'.'
  }else if(blocked){
    title='A door stays shut.'
    text+=' A door blocked the way to Room '+m.doors.find(d=>d.status==='blocked').to+'.'
  }else{
    title='At the doors.'
    text+=' The recording shows no copy arriving in another room.'
  }
  const detail=asName(m.actor)+' · Message '+m.order+' of '+s.sends.length+'. '+
    (art?'A controller sent this message on behalf of an artwork.':'The names of the signs identify them. Their meaning is open to interpretation.')
  return pick(s,{title,text,detail,type:art?'art':'send',from:m.from,to,message:m,send:m,
    evidenceRoom:m.from,work:art?activeWork(s,m.from):null,sound:local?'bytes':blocked&&blocked===m.doors.length?'blocked':'outside'})
}
function arriving(s,arrivals,send=null){
  const to=targets(arrivals)
  const throughArt=arrivals.find(a=>send?.doors.some(d=>d.delivery===a.delivery&&d.status==='delivered'&&d.kind==='MESH_GATE'))
  const m=throughArt||arrivals[0],art=byArt(m)
  const title=art?'When art speaks.':!send?'A message arrives.':to.length===1?'One room receives it.':to.length<11?countRooms(to.length)+' receive it.':'A sign spreads.'
  const subject=m.glyphs.length===1?m.glyphs[0]:'A message'
  let text=subject+' from Room '+m.from+' reached '+roomList(to)+'. Nobody had to reply.'
  if(art){
    text=subject+' came from an artwork in Room '+m.from+'. '+countRooms(to.length)+' received it.'
    if(throughArt)text+=' The door to Room '+throughArt.to+' checked it against a sculpture.'
  }
  const detail=asName(m.actor)+' · '+(send?'Sent in round '+(s.no-1)+', received in round '+s.no+'.':'This copy arrived from Room '+m.from+'.')+' '+
    (art?'An artwork controller sent the message.':'The copy was addressed to everyone in the receiving room.')
  return pick(s,{title,text,detail,type:art?'art':'arrival',message:m,send,
    from:m.from,to,work:art?activeWork(s,m.from):null,evidenceRoom:m.to,sound:'transit'})
}
function birth(s){
  const change=[...s.edits].reverse().find(c=>isCreation(c)&&s.added.some(r=>r.id===c.to))
  if(!change)return
  const {from,to,op}=change
  const where=op==='NEST'||op==='EMBED'?'inside':op==='DIVIDE'?'beside':'from'
  const title=where==='inside'?'A room within a room.':where==='beside'?'A new branch.':'A new room.'
  const text='Room '+to+' opened '+where+' Room '+from+'. The world grew from '+s.prev.rooms.length+' rooms to '+s.frame.rooms.length+' in one round.'
  const detail=asName(change.actor)+' opened this room. '+countRooms(s.added.length)+' opened in this round.'
  return pick(s,{title,text,detail,type:'birth',change,from,to:[to],evidenceRoom:to,sound:'room'})
}
function artwork(s){
  const r=s.frame.rooms.find(r=>r.active!==false&&s.prev.rooms.some(v=>v.id===r.id&&v.works<r.works))
  if(!r)return
  const old=s.prev.rooms.find(v=>v.id===r.id).works
  return pick(s,{type:'work',from:r.id,work:r.id,evidenceRoom:r.id,sound:'mark',title:'A new shape.',
    text:'Room '+r.id+' began this round with '+qty(old,'sculpture')+'. By the end it held '+r.works+'.',
    detail:'The drawing shows the recorded geometry in this room at the end of the round.'})
}
const verbs={ANCHOR:'used a sculpture to set a rule on a door',CLOSE:'closed a door',UNSEAL:'opened a door again',
  LINK:'made a new link',RULE:'changed a door’s rule',CARRY:'carried a sculpture across',MOVE:'moved to another room',
  LEGISLATE:'set a rule for opening rooms',REPEAL:'removed a rule for opening rooms'}
function alteration(s){
  const c=s.edits.find(c=>verbs[c.op])||s.edits[0]
  if(!c)return
  const to=c.to&&s.frame.rooms.some(r=>r.id===c.to)?[c.to]:[]
  const text=verbs[c.op]?asName(c.actor)+' '+verbs[c.op]+'.':'The recording shows a change to the architecture.'
  return pick(s,{type:'change',title:'A change in Room '+c.from+'.',text,
    detail:to.length?'Rooms '+c.from+' and '+c.to+' are involved in this change.':'The change was recorded in Room '+c.from+'.',
    from:c.from,to,change:c,evidenceRoom:c.from,sound:'link'})
}
function silence(s){
  return pick(s,{type:'quiet',title:'A quiet round.',
    text:'Nobody sent a sign in this round. The LOTS had to turn up. They could stay silent.',
    detail:'Silence alone tells us nothing about why a LOTS made a choice.'})
}

export function highlights(show){
  const stages=show.stages
  if(!['dress','daily'].includes(show.mode)||stages.length!==6||!show.data.complete)throw Error('A complete five-round recording is required')
  const opening=stages[1].sends.filter(m=>copies(m,stages[2]).length)
  const lead=opening.find(m=>m.glyphs.length===1)||opening[0]
  return stages.slice(1).map(s=>{
    const prev=stages[s.no-1],next=stages[s.no+1]
    if(lead&&s.no===1)return sending(s,lead,next)
    if(lead&&s.no===2)return arriving(s,copies(lead,s),lead)
    if(!next){
      const pending=[...s.sends].reverse().find(m=>isOut(m)&&m.doors.some(d=>d.status==='pending'))
      if(pending)return sending(s,pending,next)
    }
    if(s.no===3&&s.added.length){
      const event=birth(s)
      if(event)return event
    }
    const incoming=s.arrivals.find(byArt)
    if(incoming){
      const send=prev.sends.find(m=>m.order===incoming.sourceOrder&&copies(m,s).includes(incoming))
      return arriving(s,send?copies(send,s):[incoming],send)
    }
    const voice=s.sends.find(byArt)
    if(voice)return sending(s,voice,next)
    const event=birth(s)||artwork(s)
    if(event)return event
    if(s.arrivals.length){
      const crossing=prev.sends.find(m=>copies(m,s).length>1)||prev.sends.find(m=>copies(m,s).length)
      return arriving(s,crossing?copies(crossing,s):[s.arrivals[0]],crossing)
    }
    const m=next?(s.sends.find(m=>m.doors.some(d=>d.status==='blocked'))||s.sends[0]):s.sends.at(-1)
    if(m)return sending(s,m,next)
    return alteration(s)||silence(s)
  })
}
