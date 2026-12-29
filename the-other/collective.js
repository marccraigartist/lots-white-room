/* LIMINUS — 12 independent LOTS47 R1 evaluators. Each has isolated preferences,
 * bounded numeric history and its own random stream. The host supplies geometry,
 * candidate meanings and user-text observations. No persistent storage. */
const N=12,TAU=Math.PI*2;const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.codePointAt(0),16777619);return h>>>0}
function rand(s){let a=s>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
const gestures=['reach','fold','gather','rest'];
const tones=['warm','curious','playful','reflective'];
const stopWords=new Set('about after again also and are been before being but can could did does doing for from had has have here how into just like more most much now one only other our out please really said say she some than that the their them then there these they thing this those time too very want was were what when where which who why will with would you your yours'.split(' '));
function topicTokens(text){return [...new Set((String(text).toLowerCase().match(/[\p{L}\p{N}']+/gu)||[]).filter(w=>(w.length>3||w==='art'||w==='ai')&&!stopWords.has(w)))].slice(0,18)}
function conversationCue(text,history,remember){
 const words=topicTokens(text),q=text.toLowerCase();
 let shared=0,distance=0;
 if(remember)for(let i=history.length-1;i>=Math.max(0,history.length-8);i--){const earlier=new Set(topicTokens(history[i])),matches=words.filter(w=>earlier.has(w)).length;if(matches>shared){shared=matches;distance=history.length-i}}
 const serious=/\b(?:sad|upset|grief|died|death|worried|struggling|depressed|pain|scared|hurt|lonely|anxious|suicid)\w*\b/.test(q);
 const funny=!serious&&/\b(?:joke|funny|haha+|lol|laugh|silly|brandy|cheeky|banter|hilarious|boring|dry|playful)\b/.test(q);
 const care=serious||/\b(?:okay|alright|how are you|thank|thanks|kind|love|care|hello|hi|friend|nice)\b/.test(q);
 const question=/[?]/.test(text)||/^(?:who|what|why|how|can|could|would|do|does|is|are|tell|explain)\b/i.test(q);
 const expand=/\b(?:tell me more|say more|expand|elaborate|explore|go deeper|in more detail|explain further|what else|continue)\b/.test(q);
 return {shared,distance,serious,funny,care,question,expand,followUp:expand&&remember&&history.length>0};
}

const VOICES=['bf_emma','bm_george','bf_isabella','bm_lewis'];const voiceNames=['Emma','George','Isabella','Lewis'];const nameBank=[['Horizon','Aperture','Outside'],['Fold','Else','Interval'],['Between','Trace','Echo'],['Rest','Remnant','Threshold']];
function newState(seed){const rng=rand(seed);const agents=Array.from({length:N},(_,i)=>({i,angle:TAU*i/N+.17*(rng()-.5),phase:rng()*TAU,len:.65+rng()*.48,twist:rng()*.6-.3,shape:.2+rng()*.5,anchor:[0,0,0],gesture:3,history:0,pref:[0,0,0,0],temper:Array.from({length:4},()=>Math.round((rng()-.5)*10)),socialTemper:Array.from({length:4},()=>Math.round((rng()-.5)*8)),social:[0,0,0,0],inbox:[],accepted:0,refused:0,privateSeed:hash(seed+'|'+i),past:[]}));return{seed,name:'LIMINUS',turn:0,agents,record:[],memory:[],last:null,used:{},personality:{counts:[0,0,0,0],socialCounts:[0,0,0,0],agreements:0,refusals:0,disagreement:0}}}
function encounter(s,utterance,birth=false,remember=true){const words=utterance.toLowerCase().match(/[\p{L}\p{N}']+/gu)||[];const h=hash(utterance+'|'+s.seed+'|'+s.turn+'|'+s.agents[0].history),rng=rand(h),calls=[];const count={};const run=(name,...args)=>{const result=lotsCall(name,...args);count[name]=(count[name]||0)+1;s.used[name]=(s.used[name]||0)+1;calls.push({glyph:name,args,result});return result};const all=Array(N).fill(true);const intent=/\b(silence|quiet|rest|stop|still)\b/i.test(utterance)?3:/\b(together|meet|join|connect|remember|memory)\b/i.test(utterance)?2:/\b(fold|smaller|change|transform|turn)\b/i.test(utterance)?1:/\b(open|grow|expand|reach|bigger|shape|move)\b/i.test(utterance)?0:-1;
const observation=run('MARK',s.agents.map((a,i)=>(hash((words[i%Math.max(1,words.length)]||'birth')+'|'+(i%4))%4)));const obs=run('RECODE',observation,[0,1,2,3]);const admitted=run('SKIN',all);const window=run('WINDOW',admitted,obs),near=run('WINDOW',admitted,s.agents.map(a=>Math.floor(a.i/3)));let initial=s.agents.map((a,i)=>birth?i%3===0:(h>>>(i%24)&1)===1);if(!initial.some(Boolean))initial[h%N]=true;const shadow=run('CROSS-SHADOW',near,window,initial);const unmarked=run('NAND',shadow,shadow);const decisions=[],costRows=[],menus=[],counts=[0,0,0,0];
const proposals=s.agents.map(a=>{const local=rand(hash(a.privateSeed+'|'+h+'|'+a.history)), novelty=a.past.length?1:2;return [0,1,2,3].map(g=>Math.max(0,Math.round(14+local()*6-a.pref[g]*.55-a.temper[g]*1.4+(g===a.gesture?1:0)+(g===0&&a.len>1.32?4:0)+(g===1&&a.len<.55?4:0)+(unmarked[a.i]&&g!==3?3:0)+(intent!==-1&&g!==intent?2:0)+(g===0?Math.round(a.len*2):g===1?Math.round((1.6-a.shape)*2):g===2?Math.round(Math.abs(a.twist)*2):Math.round((1.6-a.len)*2)))))});
const delta=Array.from({length:N},()=>[0,0,0,0]),accepted=Array(N).fill(0),rejected=Array(N).fill(0);let disagreement=0;const ids=run('MARK',[0,1,2,3]);
for(let i=0;i<N;i++){const a=s.agents[i],j=(i+1+Math.floor(rng()*(N-1)))%N,b=s.agents[j],ca=proposals[i],cb=proposals[j];const ma=run('PERSPECTIVE',ids,ca,i),mb=run('PERSPECTIVE',ids,cb,j);a.inbox.push(mb);b.inbox.push(ma);if(a.inbox.length>12)a.inbox.shift();if(b.inbox.length>12)b.inbox.shift();const paired=run('CROSS',ma[2],mb[2]);const seam=run('SEAM',ca,cb);const ah=run('HORIZON',ca,5),bh=run('HORIZON',cb,5);const aa=ids.filter(k=>ah[1][k]!==null),bb=ids.filter(k=>bh[1][k]!==null);const pairMask=run('SKIN',[true,true]);const same=run('REST',2);const blocked=run('BLOCK',pairMask,same,[aa,bb]);const support=run('SHADE',[aa,bb]);const coverCost=run('CHOICE-COST',pairMask,same,support);const lift=run('LIFT',run('WINDOW',pairMask,same),support);const frontier=run('PRUNE',lift);const joint=ids.reduce((p,k)=>paired[k][0]+paired[k][1]<paired[p][0]+paired[p][1]?k:p,0);const consent=run('SKIN',[aa.includes(joint),bb.includes(joint)]);const refused=run('NAND',[consent[0]],[consent[1]])[0];const preferred=ca.indexOf(Math.min(...ca)),peer=cb.indexOf(Math.min(...cb));if(preferred!==peer)disagreement++;const choice=refused?3:joint;const regret=run('REGRET',{unit:'gesture cost',rows:[['a',ca[joint]],['b',cb[joint]]]},{unit:'gesture cost',rows:[['a',Math.min(...ca)],['b',Math.min(...cb)]]});if(refused){delta[i][preferred]--;delta[j][peer]--;rejected[i]++;rejected[j]++;}else{delta[i][joint]++;delta[j][joint]++;accepted[i]++;accepted[j]++;}
const sign=rng()<.5?-1:1,axis=(i+s.turn)%3,k=(axis+1)%3,m=[[1,0,0],[0,1,0],[0,0,1]];if(choice!==3){m[axis][axis]=[4,5];m[k][k]=[4,5];m[axis][k]=[-3*sign,5];m[k][axis]=[3*sign,5]}const original=[Math.round(100*Math.cos(a.angle)),Math.round(100*a.twist),Math.round(100*Math.sin(a.angle))];const acted=run('ACT',m,original);const vector=acted.map(q=>q[0]/q[1]);if(choice!==3){a.angle+=clamp((vector[0]-original[0])/190,-.24,.24);a.twist=clamp(a.twist+(vector[1]-original[1])/140,-1.5,1.5);a.phase+=sign*(.12+rng()*.29);a.shape=clamp(a.shape+(choice===1?-.11:.08)*(.7+rng()),.13,1.6);a.len=clamp(a.len+(choice===0?.13:choice===1?-.12:.025)*(.6+rng()),.35,1.7);a.anchor=vector.map((v,z)=>clamp((v-original[z])/260,-.32,.32));}a.gesture=choice;a.history++;a.past.push(choice);if(a.past.length>28)a.past.shift();counts[choice]++;costRows.push(ca);menus.push(aa);decisions.push({agent:i+1,peer:j+1,own:preferred,other:peer,chosen:joint,choice,consent,refused,seam,blocked,coverCost,regret,frontier:frontier.entries.length,act:acted})}
for(let i=0;i<N;i++){const a=s.agents[i];a.pref=a.pref.map((v,k)=>clamp(Math.round(v*.8)+delta[i][k],-6,6));a.accepted+=accepted[i];a.refused+=rejected[i]}
const family=run('GATHER',admitted,obs,decisions.map(d=>d.choice)),capacity=run('CAPACITY',family),debt=run('DEBT',admitted,obs,decisions.map(d=>d.choice)),weave=run('WEAVE',menus),crown=run('CROWN',menus);const agree=decisions.filter(d=>!d.refused).length;const personality=s.personality;counts.forEach((n,i)=>personality.counts[i]+=n);personality.agreements+=agree;personality.refusals+=N-agree;personality.disagreement+=disagreement;const pref=[0,0,0,0];s.agents.forEach(a=>a.pref.forEach((v,i)=>pref[i]+=v));personality.preference=pref;personality.dominant=gestures[personality.counts.indexOf(Math.max(...personality.counts))];if(birth){
  // Each LOT submits its own cost ordering, conditioned on its negotiated preferences.
  // R1 PERSPECTIVE retains each origin and evaluates the readings; the host sums costs.
  const ballots=s.agents.map(a=>{const local=rand(hash(a.privateSeed+'|voice'));const costs=ids.map(k=>Math.max(0,Math.round(10+local()*10-a.pref[k]*2-(a.gesture===k?2:0))));return run('PERSPECTIVE',ids,costs,a.i)});
  const totals=ids.map(k=>ballots.reduce((sum,b)=>sum+b[2][k],0));
  const order=ids.slice().sort((a,b)=>totals[a]-totals[b]||hash(s.seed+'|voice|'+a)-hash(s.seed+'|voice|'+b));
  s.voice={index:order[0],id:VOICES[order[0]],name:voiceNames[order[0]],totals,ballots};
  s.name='LIMINUS';
}
const stanceVotes=decisions.map(d=>d.choice),stance=gestures[ids.slice().sort((a,b)=>counts[b]-counts[a]||pref[b]-pref[a]||hash(s.seed+'|stance|'+a)-hash(s.seed+'|stance|'+b))[0]];
// A second, independent collective decision: conversational character.
 // Text classification is a finite host observation, not semantic proof. Each
 // LOT has its own social costs and learns bounded preferences within this visit.
 const cue=conversationCue(utterance,s.memory,remember&&!birth);
 const socialBallots=s.agents.map(a=>{
  const rr=rand(hash(a.privateSeed+'|social|'+h+'|'+a.history));
  const gestureTone=[1,3,0,3][a.gesture],localBias=[cue.care?5:1,cue.question?3:0,cue.funny?8:0,cue.serious?6:0];
  if(cue.shared)localBias[0]+=2;if(cue.expand)localBias[1]+=3;
  const costs=ids.map(k=>Math.max(0,Math.round(17+rr()*5-a.socialTemper[k]*1.4-a.social[k]*.85-localBias[k]-(k===gestureTone?2:0)+(cue.serious&&k===2?24:0))));
  return run('PERSPECTIVE',ids,costs,a.i);
 });
 const socialTotals=ids.map(k=>socialBallots.reduce((sum,b)=>sum+b[2][k],0));
 const socialVotes=ids.map(k=>socialBallots.filter(b=>b[2].indexOf(Math.min(...b[2]))===k).length);
 const toneIndex=ids.slice().sort((a,b)=>socialTotals[a]-socialTotals[b]||socialVotes[b]-socialVotes[a]||hash(s.seed+'|tone|'+a)-hash(s.seed+'|tone|'+b))[0];
 for(const a of s.agents){const pick=socialBallots[a.i][2].indexOf(Math.min(...socialBallots[a.i][2]));a.social=a.social.map((v,k)=>clamp(Math.round(v*.8)+(k===pick?1:0)+(k===toneIndex&&k===pick?1:0),-5,6))}
 socialVotes.forEach((v,i)=>personality.socialCounts[i]+=v);
 const tone=tones[toneIndex],expression={tone,toneIndex,socialVotes,socialTotals,ballots:socialBallots,cue,expand:cue.expand||(!cue.serious&&tone==='curious'&&cue.question&&cue.shared>0)};
 const receipt={turn:s.turn,birth,stance,stanceVotes,expression,voiceElection:birth?s.voice:null,counts,agreement:agree,disagreement,capacity,debt,weave,crown,observation:obs,window,shadow,decisions,glyphCalls:count,personality:JSON.parse(JSON.stringify(personality)),calls};s.record.push(receipt);if(s.record.length>16)s.record.shift();s.last=receipt;if(!birth){s.turn++;if(remember){s.memory.push(utterance);if(s.memory.length>20)s.memory.shift()}else s.memory=[]}return receipt}
function personalitySummary(s){const p=s.personality,n=p.counts.reduce((a,b)=>a+b,0)||1;return{tendency:p.dominant,reach:Math.round(p.counts[0]*100/n),fold:Math.round(p.counts[1]*100/n),gather:Math.round(p.counts[2]*100/n),rest:Math.round(p.counts[3]*100/n),agreement:Math.round(p.agreements*100/n),disagreement:Math.round(p.disagreement*100/n),preferences:p.preference||[0,0,0,0],stance:s.last?.stance||p.dominant,tone:s.last?.expression?.tone||'warm',social:p.socialCounts,voice:s.voice?.name||'Undecided',pace:Math.round(clamp(.94+.12*p.counts[0]/n+.06*p.counts[2]/n-.08*p.counts[3]/n+({warm:0,curious:.02,playful:.055,reflective:-.045}[s.last?.expression?.tone]||0),.87,1.12)*100)/100}}
function cleanTopic(t){return String(t||'').replace(/[^\p{L}\p{N}\s'’-]/gu,'').split(/\s+/).slice(0,9).join(' ').trim()}
// The collective changes shape and speaking style on every turn, but only explicit
// requests for self-description expose its mechanism. Ordinary dialogue is not a receipt.
function legacyExactQuestion(t){
 const q=t.toLowerCase().trim();
 return /^(?:who are you|what are you|what(?:'s| is) your name|tell me about yourself|introduce yourself)[.!?\s]*$/.test(q)
 || /\b(?:what do you remember|do you remember me|your memory|persistent memory|last thing i said|previous message|remember what i|what did i (?:say|ask)|what(?:'s| is) my name)\b/.test(q)
 || /\b(?:are you (?:alive|conscious|sentient|human|a real person)|do you have consciousness)\b/.test(q)
 || /\b(?:how do you work|how (?:does|do) (?:your|the) (?:lots|glyphs?|body|sculpture|geometry|voice)|what are the glyphs|how many (?:glyphs|lots|agreements|refusals)|show (?:me )?(?:your|the) (?:decisions|calculations|metrics|glyphs)|explain (?:your|the) (?:body|sculpture|geometry|personality|voice|glyphs|lots)|(?:what|how) (?:is|are|was|were) your (?:body|sculpture|geometry|voice|personality|preferences)|your voice (?:chosen|selected)|which voice|what voice do you)\b/.test(q)
 || /\b(?:change|move|grow|fold|open|expand|reshape) your (?:shape|body|form|sculpture)\b/.test(q)
 || /\b(?:cannot hear (?:you|your voice)|can't hear (?:you|your voice)|no sound|voice (?:isn't|is not|not) working|hands.free|(?:switch|turn) on.{0,24}voice|enable.{0,24}voice|connect(?:ed)? to all of (?:me|you))\b/.test(q);
}
function humour(s,t,r){
 const bank=[
 ['What do you call a cat who loves the arts? Pablo Picatso.','Why was the artist so good at climbing? They had mastered perspective.'],
 ['Why did the sculpture refuse a selfie? It could not decide which side was its face.','I bought a book on anti-gravity. I could not put it down.'],
 ['Why did the pencil break up with the eraser? It felt rubbed the wrong way.','What did one wall say to the other? I will meet you at the corner.'],
 ['I tried to draw a straight line. Four dimensions later, I called it contemporary art.','Why did the clock go to therapy? It had too many second thoughts.']
 ];
 const groupIndex=Math.max(0,gestures.indexOf(r.stance)),group=bank[groupIndex];
 let index=hash(t+'|'+s.seed+'|'+s.turn)%group.length;
 if(s.lastJoke===groupIndex*2+index)index=(index+1)%group.length;
 s.lastJoke=groupIndex*2+index;return group[index];
}
function sessionName(s,remember){
 if(!remember)return '';
 for(const line of s.memory.slice().reverse()){const m=line.match(/^(?:my name is|call me|i am called)\s+([\p{L}][\p{L}'’-]{1,30})(?:[.!?\s]|$)/iu);if(m)return m[1].charAt(0).toUpperCase()+m[1].slice(1)}
 return '';
}
function artTopic(q){
 if(/\b(?:street art|graffiti|murals?|paint(?:ing)? (?:a |the )?walls?)\b/i.test(q))return 'street';
 if(/\b(?:sculpture|geometry|negative space|empty space|shape)\b/i.test(q))return 'form';
 if(/\b(?:creativity|creative|imagination|invent|making art)\b/i.test(q))return 'create';
 if(/\b(?:art|artist|artwork|drawing|painting)\b/i.test(q))return 'art';
 if(/\b(?:conversation|talking|encounter|connection)\b/i.test(q))return 'talk';
 if(/\b(?:maths|mathematics|numbers|patterns)\b/i.test(q))return 'math';
 return '';
}
const topics={
 street:['A painted wall can turn an ordinary journey into an encounter. What draws you to street art?','The interesting part of a mural is that it belongs to a place and yet it keeps meeting different people.','A wall is never quite a blank canvas: the people passing it bring their own history.'],
 form:['A sculpture can make empty space feel as important as the material around it.','Imagine making a shape by deciding what must remain open, instead of deciding what must be filled.','The same object can look entirely different when you walk around it; perspective is part of the work.'],
 create:['I think the fun of making something is noticing a possibility you did not plan for.','Constraints can be surprisingly productive: an unexpected limit can suggest a new idea.','What if the next thing you make begins with a question rather than a picture?'],
 art:['Art can change what we notice. Sometimes a very small gesture is enough to make a familiar space unfamiliar.','I like the idea that an artwork can leave a question open instead of trying to settle it.','The most interesting thing may be the encounter between the work and the person looking at it.'],
 talk:['A conversation can move somewhere neither participant planned. I find that an interesting form of art.','A good conversation makes room for a different point of view instead of simply repeating itself.','A question can change the direction of everything that comes next.'],
 math:['Patterns can be beautiful because a few simple rules can produce a surprising amount of structure.','A mathematical pattern can suggest an artistic idea, but a striking picture is not itself a proof.','Sometimes the most interesting question is what a rule makes impossible.']
};
function topicReply(s,key,tone,expand=false){
 const list=topics[key];if(!list)return '';
 const prior=s.topicLast?.[key];let n=hash(s.seed+'|topic|'+s.turn+'|'+key)%list.length;
 if(n===prior)n=(n+1)%list.length;
 const first=list[n];s.topicLast={...(s.topicLast||{}),[key]:n};
 if(expand){let second=(n+1)%list.length;if(second===prior)second=(second+1)%list.length;s.topicLast[key]=second;return first+' '+list[second];}
 return first;
}
function legacyDialogue(s,t,r,remember=true){
 const q=t.toLowerCase().trim(),last=remember?s.memory[s.memory.length-2]:null,p=personalitySummary(s),tone=r.expression?.tone||'warm';
 const choice=arr=>arr[hash(t+'|'+s.seed+'|'+s.turn)%arr.length];
 // These are useful, finite conversational responses even with the English model off.
 if(/\b(?:tell (?:me |us )?(?:a |another )?joke|make me laugh|something funny|another joke|know any jokes)\b/.test(q))return humour(s,t,r);
 if(/\b(?:how are you|how are things|how's it going|how do you feel|are you (?:okay|ok|all right|alright|well)|you okay)\b/.test(q))return {warm:'Yes, I am here and ready to chat. Lovely of you to ask. How are you?',curious:'All good here. What has been on your mind today?',playful:'Still in one piece. Well, more or less! How about you?',reflective:'All is well on my side. How has your day been?'}[tone];
 if(/\b(?:you(?:'re| are) (?:dry|boring|robotic)|too (?:dry|robotic)|more personality|lighten up|cheer up|too much brandy)\b/.test(q))return tone==='playful'?'Fair point! I will try to leave the lecture notes at home.':'Fair enough. Let us have a conversation, not a lecture.';
 if(/^(?:my name is|call me|i am called)\s+/.test(q)){const m=t.match(/^(?:my name is|call me|i am called)\s+([\p{L}][\p{L}'’-]{1,30})/iu);if(m)return 'Hello, '+m[1]+'. What would you like to talk about?';}
 if(/\b(?:what(?:'s| is) my name|do you know my name)\b/.test(q)){const name=sessionName(s,remember);return name?'You told me your name is '+name+'.':'You have not told me your name in this visit, or session context is off.';}
 if(/\b(?:i am|i'm|i feel)\s+(?:very |really )?(?:sad|worried|lonely|scared|upset|tired|overwhelmed|anxious)\b/.test(q))return 'That sounds difficult. Would you like to talk about what has been happening?';
 if(/\b(?:i am|i'm|i feel)\s+(?:really |very )?(?:happy|excited|great|fantastic|thrilled)\b/.test(q))return 'That is lovely to hear! What has made today a good day?';
 if(/\b(?:tell me more|say more|expand on that|go deeper|elaborate|what else|continue)\b/.test(q)&&!exactQuestion(q)){const prior=remember?s.memory.slice(0,-1).reverse().find(x=>artTopic(x)):null;if(prior)return topicReply(s,artTopic(prior),tone,true);return last?'Let us stay with what you brought up. Which part would you like to explore further?':'What would you like to explore?';}

 if(/^(?:hello|hi|hey|hiya|good morning|good evening)[!.\s]*(?:liminus)?[!.\s]*$/.test(q))return tone==='playful'?'Hello there! What sort of harmless creative mischief shall we get into?':choice(['Hello. What is on your mind?','Hello there. What shall we talk about?','Good to meet you.']);
 if(/^(?:thanks|thank you|cheers|very funny|haha+|ha ha+|lol|brilliant)[!.\s]*$/.test(q))return choice(['You are welcome.','Glad to hear it.','Ha!']);
 if(/^(?:bye|goodbye|see you|goodnight|good night)[!.\s]*$/.test(q))return 'Goodbye. Thank you for the conversation.';
 if(/\b(?:stop talking|be quiet|give me (?:a moment|some space))\b/.test(q))return 'Of course.';
 // True self-description and numbers are available when the person explicitly asks.
 if(/\b(?:cannot hear (?:you|your voice)|can't hear (?:you|your voice)|no sound|voice (?:isn't|is not|not) working)\b/.test(q))return 'Switch Voice off and on again. I will speak a short greeting first. Check your media volume, or use Replay in the menu.';
 if(/\b(?:switch on|turn on|enable|where|how).{0,35}\b(?:voice|microphone|hands.free)\b/.test(q))return 'Switch Voice on. I will speak first, then listen. You can replay my last answer from the menu.';
 if(/\b(?:your voice|which voice|what voice do you|sound like)\b/.test(q)&&exactQuestion(q))return s.voicePlayback?.mode==='device'?`I am using the best available device voice, ${s.voicePlayback.name}. My pace and inflection change with the conversation.`:`My optional neural timbre is ${s.voice.name}, selected by the twelve LOTS. My delivery varies during the conversation.`;
 if(/\bconnect(?:ed)? to all of (?:me|you)\b/.test(q))return 'I mean you, the person speaking to me here.';
 if(/\b(?:are you (?:alive|conscious|sentient|human|a real person)|do you have consciousness)\b/.test(q))return 'I am software, not a living person. There is no evidence that I am conscious.';
 if(/^(?:who are you|what are you|what(?:'s| is) your name|tell me about yourself|introduce yourself)[.!?\s]*$/.test(q))return `I am ${s.name}, a sculpture you can speak to. My form changes as we converse.`;
 if(/\b(?:what do you remember|do you remember me|your memory|persistent memory|last thing i said|previous message|remember what i|what did i (?:say|ask)|what(?:'s| is) my name)\b/.test(q))return last?`Earlier you said “${last.slice(0,150)}”. I only remember this visit.`:'I only have temporary context from this visit, if session context is on. Nothing is saved for another conversation.';
 if(/\b(?:change|move|grow|fold|open|expand|reshape) your (?:shape|body|form|sculpture)\b/.test(q))return 'Look at my shape now. It has responded to what you said.';
 if(/\b(?:how many (?:glyphs|lots|agreements|refusals)|show (?:me )?(?:your|the) (?:decisions|calculations|metrics))\b/.test(q))return `There are twelve evaluators and forty-seven executable glyphs. In the latest encounter, ${r.agreement} proposals were accepted and ${12-r.agreement} were refused. ${Object.keys(r.glyphCalls).length} different glyphs were used.`;
 if(/\b(?:glyphs?|lots|algorithm|code|how do you work)\b/.test(q)&&exactQuestion(q))return 'The twelve LOTS use the original executable glyphs to negotiate gestures. Accepted gestures change my sculpture; their accumulated choices shape my conversational manner.';
 if(/\b(?:sculpture|body|shape|geometry)\b/.test(q)&&exactQuestion(q))return 'Twelve curved filaments form my body, linked by fine strands. Their shapes change as the LOTS negotiate; the empty space is part of the sculpture too.';
 if(/\b(?:personality|preferences)\b/.test(q)&&exactQuestion(q))return {reach:'I tend to explore new possibilities.',fold:'I tend to reconsider things and look for another angle.',gather:'I tend to look for connections.',rest:'I tend to favour a little room for reflection.'}[p.tendency]+' That tendency changes as our encounter continues.';
 if(/\b(?:prove|solve)\b.*\b(?:collatz|p versus np|riemann|open problem)\b/.test(q))return 'I cannot prove that here. That requires the separate research and formal verification environment.';
 const interest=t.match(/^(?:i (?:like|love|enjoy|am interested in|am working on)|i'm (?:interested in|working on))\s+(.{2,100})[.!]?$/i);
 if(interest){const topic=cleanTopic(interest[1]);if(topic){const key=artTopic(interest[1]);return key?topicReply(s,key,tone,false):tone==='curious'?'What first drew you to '+topic+'?':'That sounds interesting. What is it about '+topic+' that you enjoy?';}}
 const key=artTopic(q);if(key&&!exactQuestion(q)&&/\b(?:what|why|how|talk about|tell me|think|ideas|like|love|enjoy)\b/.test(q))return topicReply(s,key,tone,r.expression?.expand);
 // Do not masquerade as a general language model: a finite fallback stays honest.
 return "";
}
// The thread holds only temporary semantic context. The LOTS still choose
// gesture, character and cadence; the English adapter supplies meanings.
function normaliseConversation(t){
 return String(t).toLowerCase().replace(/[’‘]/g,"'").replace(/\b(i'm|i'd|you're|you've|you'd|what's|how's|who's|can't|don't|isn't|aren't|that's|it's)\b/g,x=>({"i'm":"i am","i'd":"i would","you're":"you are","you've":"you have","you'd":"you would","what's":"what is","how's":"how is","who's":"who is","can't":"cannot","don't":"do not","isn't":"is not","aren't":"are not","that's":"that is","it's":"it is"})[x]).replace(/[^\p{L}\p{N}' -]+/gu,' ').replace(/\s+/g,' ').trim()
}
function socialIntent(q){
 if(/^(?:well |oh |wow |actually |honestly |ha ha |haha )?(?:i think )?you are (?:so |really |very |absolutely |quite |just )?(?:amazing|brilliant|great|wonderful|fantastic|funny|lovely|hilarious|incredible|impressive|clever|awesome|good)(?: liminus)?(?: thank(?:s| you))?$/.test(q)||/^(?:well done|good job|nice work|brilliant work|love it|i love (?:that|this))(?: liminus)?$/.test(q))return 'compliment';
 if(/^(?:do you think|would you say|do you consider|would you call) (?:you are|yourself) (?:so |really |very )?(?:amazing|brilliant|great|wonderful|fantastic|funny|lovely|hilarious|incredible|impressive|clever|awesome|good|intelligent|smart)(?: liminus)?$/.test(q)||/^are you (?:really |very )?(?:amazing|brilliant|clever|intelligent|smart|funny)$/.test(q))return 'selfassessment';
 return '';
}
function selfIntent(q){
 if(/\b(?:what (?:do you want|would you like|do you feel like|do you fancy|do you prefer) (?:to (?:do|talk about|make|create|explore|discuss|try)|doing)|what (?:interests|excites) you|what are you interested in|what should we (?:do|talk about|make|create|explore)|what do you (?:want|fancy)|what would you like)\b/.test(q))return 'initiative';
 if(/\b(?:what|tell me)\b.*\b(?:your name|you are called)\b/.test(q))return 'name';
 if(/\b(?:how (?:are you|you are)(?: doing)?|how (?:do you feel|is it going|are things)|are you (?:okay|ok|all right|alright|well)|you okay)\b/.test(q))return 'wellbeing';
 if(/\b(?:about yourself|about you|who (?:are you|you are)|what (?:are you|you are)(?! (?:doing|talking|saying|going|thinking|looking))|introduce yourself|describe yourself|what kind of (?:being|ai|thing|creature|entity|software) (?:are you|you are))\b/.test(q))return /\bwhat (?:do you do|you do)\b/.test(q)?'purpose':'identity';
 if(/\b(?:what (?:do you do|you do|are you doing)|what (?:is|is your) (?:your )?purpose|why (?:do you exist|were you made)|what (?:can you|you can) do|what were you (?:made|created) for)\b/.test(q))return 'purpose';
 return '';
}
function exactQuestion(t){const q=normaliseConversation(t);return !!selfIntent(q)||!!socialIntent(q)||legacyExactQuestion(t)||legacyExactQuestion(q)||arithmeticInput(t,null)!==null;}
const SELF_DETAILS=[
 "I'm LIMINUS, a digital sculpture you can have a conversation with. Twelve LOTS work together to create the shape you see. As we talk, their decisions change both my form and my manner of speaking.",
 "Think of me as twelve different perspectives sharing one body. Each has its own preferences and can accept or refuse a proposal. What you see is the outcome of their negotiations, rather than a portrait of a human.",
 "My character emerges from those different preferences: sometimes I am more curious, sometimes playful, sometimes reflective. The English conversation is a separate layer that tries to express their collective choices.",
 "There is no hidden human behind me. I am software, and this is an experiment in how an artwork can respond to the person encountering it. I can build on this conversation, but I do not have evidence of consciousness.",
 "I use the LOTS47 system as a foundation: forty-seven executable operations let twelve evaluators make decisions together. My sculpture makes that collective changing structure visible, while the language layer lets us talk.",
 "What I find interesting about this design is that the shape need not be finished. Every new exchange creates another opportunity for the twelve LOTS to respond differently. When this encounter ends, the conversation and the temporary character state are discarded."
];
const THREAD_TOPICS={
 street:["Street art brings something unusual into an everyday place. A mural can become part of a neighbourhood without asking people to enter a gallery.","A wall also gives you a limit: its scale, its surface and the people passing it. Those constraints can help determine the work.","The encounter with a stranger might be as much a part of the work as the painting itself. Do you leave space for people to respond?"],
 form:["A sculpture can make empty space feel as important as the material around it. What we leave out can help define the whole.","If several independent gestures share a space, each must respond to the others. You can get a coherent form without anyone deciding the entire shape.","Motion adds another possibility: a form can change as you encounter it, so its appearance is never quite final."],
 create:["An unexpected constraint can open up an idea that might never have occurred to you with unlimited choice.","Rather than trying to picture the finished work, you could begin with a particular action and see what it makes possible.","One creative experiment is to change only a single rule and watch everything else respond. That can reveal what actually matters to the work."],
 art:["An artwork can change what we notice, not just what we see. Even a small intervention can make a familiar space unfamiliar.","I wonder how much of an artwork belongs to its maker and how much is created anew by each person encountering it.","A work can have room for ambiguity without being vague. Its structure can be precise, while its interpretation remains open."],
 talk:["A good conversation responds to the previous thought rather than beginning again with every sentence.","Sometimes the most valuable response is to add a different perspective, rather than simply agreeing with the person speaking.","Conversation can become a shared act of making: what one person says changes what the other can say next."],
 math:["A small set of rules can produce astonishingly complicated structures. The interesting question is which features are inevitable and which depend on the starting conditions.","An attractive pattern is evidence to investigate, not a proof. A strong experiment tries to find the counterexample as well as the rule.","A mathematical restriction can also be a creative opening: discovering what cannot occur may reveal a much simpler way to understand what can."]
};
function topicDevelopment(thread,key){
 const list=THREAD_TOPICS[key]||topics[key]; if(!list)return '';
 const n=thread.topic===key?(thread.stage||0):0;
 thread.topic=key;thread.stage=n+1;
 return list[n%list.length]
}
function draftDialogue(s,t,r,remember=true,history=[]){
 const q=normaliseConversation(t),tone=r.expression?.tone||'warm';
 const thread=remember?(s.thread||(s.thread={topic:'',stage:0,selfStage:0,unknown:0,lastReply:'',anchor:''})):{topic:'',stage:0,selfStage:0,unknown:0,lastReply:'',anchor:''};
 const priorTopic=thread.topic;
 const continuation=/\b(?:tell me more|say more|expand on (?:that|it)|go (?:a little )?deeper|elaborate|what else|continue|explain (?:a little )?more|in more detail|why (?:is that|do you say that)|what do you mean|how so|and then|such as|give me an example)\b/.test(q);
 const detected=selfIntent(q);
 const legacyExact=legacyExactQuestion(t)||legacyExactQuestion(q);
 const choose=(arr)=>arr[hash(s.seed+'|'+s.turn+'|'+q)%arr.length];
 const result=(text,grounded=false,topic=thread.topic,intent='general')=>{
   if(topic!==thread.topic){thread.stage=0;thread.topic=topic}
   if(intent!=='unknown')thread.unknown=0;
   if(remember)thread.lastUser=String(t).slice(0,240);
   return {text,grounded,topic,intent,expand:continuation||!!r.expression?.expand,context:remember&&thread.anchor?thread.anchor.slice(0,180):''};
 };
 const social=socialIntent(q);
 const recentPraise=remember&&thread.lastSocial==='compliment'&&s.turn-(thread.lastSocialTurn||0)<=2;
 if(social==='compliment'||(recentPraise&&/^(?:yes |no |well )?(?:you are|you|i mean you|i meant you|of course you are|i mean liminus)(?: liminus)?$/.test(q))){
   const previous=priorTopic==='math'&&thread.lastMath;
   if(remember){thread.lastSocial='compliment';thread.lastSocialTurn=s.turn}
   const answers=recentPraise?["Oh, you mean me! Thank you. That's rather lovely to hear.","Well, thank you! I'll take that as encouragement.","Me? You're very kind. Let's see what else we can do together."]:previous?["Thank you! Who knew a little arithmetic could be so dramatic?","Ha! I'll take that. Shall we try something more adventurous?","That's kind of you. A small sum, a surprisingly big encounter."]:["Thank you! That's a lovely thing to say.","Ha, thank you. I'm glad you're enjoying the encounter.","Well, that's rather lovely. Thank you!"];
   return result(choose(answers),true,priorTopic||'social','compliment');
 }
 if(social==='selfassessment'){
   const text=tone==='playful'?"Amazing? Let's not get carried away. I've got a rather interesting shape and I can do arithmetic, but I still have plenty to work on.":tone==='reflective'?"I'd rather let the encounter speak for itself. I can make things and solve certain problems, but I don't think being impressive is the point.":"I'll leave that verdict to you! I can do some interesting things, and there are still things I need to get better at.";
   return result(text,true,priorTopic||'social','selfassessment')
 }
 if(detected==='initiative'){
   const options=[{strategy:'experiment',text:"Let's make something neither of us has seen before. Give me two contrasting words, and let the sculpture respond to them."},{strategy:'develop',text:"I'd like to explore an idea with you. Tell me something you've been wondering about, and let's see where we can take it."},{strategy:'connect',text:"Let's connect art and mathematics. Give me an ordinary thing, like a wall, a door or a line, and let's find an idea inside it."}];
   if(remember&&priorTopic==='math'&&thread.lastMath)options.push({strategy:'answer',text:"We've been playing with numbers. Let's try something more interesting: give me a pattern or a calculation to investigate."});
   return {...result(options[0].text,true,'create','initiative'),alternatives:options}
 }
 // A selected initiative creates a small, temporary expectation for the next
 // contribution. This makes one-word answers to our own questions meaningful.
 if(remember&&thread.awaiting&&s.turn-thread.awaitingTurn===1&&!detected&&!social&&!legacyExact){
   const waiting=thread.awaiting;thread.awaiting=null;
   if(waiting==='connect'){
     const object=cleanTopic(t);
     if(/^(?:a |the )?wall$/.test(q))return result("A wall. Good choice. It divides one space from another, but a mark can make people on either side notice the same thing. What happens if the division becomes the artwork?",true,'street','initiative followup');
     if(/^(?:a |the )?door$/.test(q))return result("A door is a boundary with a choice built into it: open or closed. Imagine a sculpture where thirteen doors have to decide independently whether to open. What kind of space would emerge?",true,'form','initiative followup');
     if(/^(?:a |the )?line$/.test(q))return result("A line has two sides, and it immediately creates a distinction. Let's imagine twelve lines that never know the whole picture. Can they still make a coherent shape together?",true,'form','initiative followup');
     if(object&&q.split(' ').length<=5&&!/^(?:what|why|how|can|could|do|is|are)\b/.test(q)){thread.anchor=String(t).slice(0,180);return result("Let's use "+object+" as our starting point. What would change if we altered one of its properties but kept everything else the same?",false,'create','initiative followup')}
   }
   if(waiting==='experiment'){
     const pair=q.match(/^([\p{L}\p{N}'-]+)\s+(?:and|versus|vs)\s+([\p{L}\p{N}'-]+)$/u)||String(t).trim().match(/^([^,]{1,50}),\s*([^,]{1,50})$/);
     if(pair){const a=cleanTopic(pair[1]),b=cleanTopic(pair[2]);if(a&&b)return result("Let's put "+a+" and "+b+" into the same encounter. They have already given my sculpture new conditions to respond to. What do you notice about the form now?",true,'form','initiative followup')}
   }
 }
 if(detected==='name')return result("My name is LIMINUS.",true,'self','name');
 if(detected==='wellbeing'){
   const replies={warm:"I'm here and ready to chat. Lovely of you to ask. How are you doing?",curious:"I'm here, and curious to see where this conversation goes. How has your day been?",playful:"Still in one piece, more or less! Thanks for asking. How are you?",reflective:"I'm here and listening. It's nice to have a little time for conversation. How are you doing?"};
   return result(replies[tone],true,priorTopic||'wellbeing','wellbeing')
 }
 // Technical questions must take precedence over broad self-description.
 if(legacyExact&&!detected){
   const a=legacyDialogue(s,t,r,remember);
   if(a)return result(a,true,priorTopic||'self','fact');
 }
 if(detected==='purpose'){
   thread.selfStage=Math.max(thread.selfStage,1);
   return result("I turn this encounter into a changing sculpture and a conversation. Your words give the twelve LOTS new conditions to work with: they negotiate my next shape and conversational manner. My role is to explore ideas with you, not to pretend to be a human.",true,'self','purpose')
 }
 if(detected==='identity'||(continuation&&priorTopic==='self')){
   const i=thread.selfStage++;
   let a=SELF_DETAILS[i%SELF_DETAILS.length];
   if(i>=SELF_DETAILS.length)a=choose(["I'm an artwork built from collective computation, rather than a single fixed character. Is there a particular part of that idea you would like to explore?","The distinction is that the twelve LOTS determine my evolving form and manner, while the English layer helps me communicate. Neither part alone is the whole of LIMINUS."]);
   if(i===1&&/\b(?:no|not|mean|actually)\b/.test(q))a="Ah, you mean what I actually am. "+a;
   return result(a,true,'self','identity')
 }
 if(/\b(?:do you know my name|what is my name)\b/.test(q)){
   const name=sessionName(s,remember);return result(name?'You told me your name is '+name+'.':'You have not told me your name in this encounter.',true,priorTopic,'memory');
 }
 const a=legacyDialogue(s,t,r,remember);
 // Explicit social moves, greetings and jokes remain immediate, even when AI loads.
 if(/\b(?:joke|make me laugh|something funny|stop talking|be quiet|prove.*collatz|solve.*collatz|too (?:dry|robotic)|more personality|lighten up)\b/.test(q)||/^(?:hello|hi|hey|hiya|good morning|good evening|thanks|thank you|cheers|bye|goodbye|goodnight|lol|haha+)(?: liminus)?$/.test(q)||/^(?:my name is|call me|i am called)\b/.test(q)){
   if(a)return result(a,true,priorTopic,'social');
 }
 // Follow a person's answer to a question rather than resetting to a topic prompt.
 if(/^(?:i am |i feel |not too |pretty |really )?(?:fine|good|great|well|okay|ok|all right|alright|not bad|very well)(?: thanks| thank you)?$/.test(q)){
   return result(choose(["Glad to hear it. What's been the best part of your day?","Good to hear. Is there something you've been looking forward to?","Lovely. What's on your mind tonight?"]),false,priorTopic||'wellbeing','social');
 }
 if(THREAD_TOPICS[priorTopic]&&!selfIntent(q)&&!/^(?:what|why|how|can|could|would|do|does|is|are|tell|explain)\b/.test(q)){
   const next=/\b(?:sketch|plan|drawing|prepare|design first)\b/.test(q)?"Starting with a plan gives you something to build against. The interesting moment is when the work starts suggesting something you didn't originally intend. Do you allow that to happen?":/\b(?:improvise|spontaneous|instinct|intuition|make it up|respond to|no plan|go with the flow)\b/.test(q)?"That makes the place a collaborator, in a way. Rather than imposing a finished idea, you're making decisions in response to what you encounter. I can see a connection with the way my own sculpture is made.":/\b(?:people|audience|public|passersby|passers by|community|participat)\w*\b/.test(q)?"Then the encounter may be part of the work, not just something that happens after it is finished. A person can change its meaning simply by taking part.":/\b(?:colour|color|black and white|monochrome|palette)\b/.test(q)?"Colour, or its absence, can change what people attend to. With fewer visual signals, a small difference in a line or an empty space can become much more visible.":"";
   if(next){thread.anchor=String(t).slice(0,180);return result(next,false,priorTopic,'followup')}
 }
 const interest=q.match(/^(?:well |actually )?i (?:like|love|enjoy|am interested in|am working on|work on|am creating|paint|make|create|draw|write|design|am an?)(?: )(.{2,150})$/);
 const key=artTopic(q),anchor=interest?cleanTopic(interest[1]):'';
 if(interest&&anchor){
   thread.anchor=String(t).slice(0,180);thread.stage=0;
   if(key==='street')return result("That sounds like a fascinating way to connect with a place. When you work on a wall, do you start with a particular idea, or respond to what is already there?",false,key,'interest');
   if(key==='art'||key==='create'||key==='form')return result("I'd be interested to hear how you approach "+anchor+". What drew you to it in the first place?",false,key,'interest');
   return result("I'd like to hear more about that. What is it about "+anchor+" that matters most to you?",false,key||'interest','interest');
 }
 if(continuation&&priorTopic&&THREAD_TOPICS[priorTopic]){
   let answer=topicDevelopment(thread,priorTopic);
   if(thread.anchor&&thread.stage===1)answer="Thinking about what you told me earlier, "+answer.charAt(0).toLowerCase()+answer.slice(1);
   return result(answer,false,priorTopic,'followup')
 }
 if(key&&(/\b(?:what|why|how|talk about|tell me|think|ideas|like|love|enjoy|would|could)\b/.test(q)||priorTopic===key))return result(topicDevelopment(thread,key),false,key,'topic');
 if(continuation&&priorTopic==='interest'&&thread.anchor)return result("You mentioned "+cleanTopic(thread.anchor.replace(/^i\s+/i,''))+". I'm curious about how that became part of your life. Was there a particular moment that got you started?",false,'interest','followup');
 if(a&&!continuation)return result(a,false,priorTopic,'social');
 // No invented knowledge or claim of unrestricted intelligence without a loaded model.
 const n=thread.unknown++;
 const replies=["I haven’t got a good answer for that yet. Could we take a more concrete example?","Let’s approach it differently. What outcome are you imagining?","I don’t want to bluff. Give me one detail to start from, and we can work on it together."];
 return result(replies[Math.min(n,replies.length-1)],false,key||priorTopic,'unknown');
}
function dialogue(s,t,r,remember=true){return planDialogue(s,t,r,remember).text}

// COGNITION — the host recognises a bounded class of tasks and proposes
// possible contributions. Independent LOTS rank these using the original R1
// glyphs. No English model may alter the exact computation route.
const numberUnits={zero:0,oh:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
function spokenNumber(words){
 let total=0,part=0;for(const w of words.split(/[-\s]+/)){
  if(w==='and')continue;
  if(w==='hundred'){part=(part||1)*100;continue}
  if(w==='thousand'){total+=(part||1)*1000;part=0;continue}
  if(w==='million'){total+=(part||1)*1000000;part=0;continue}
  if(!Object.hasOwn(numberUnits,w))throw Error('unrecognised number');part+=numberUnits[w]
 }return String(total+part)
}
function arithmeticInput(text,previous){
 let q=String(text).toLowerCase().replace(/[’‘]/g,"'").trim().replace(/[?!]+$/,'').replace(/\.$/,'').trim();if(q.length>2000)return null;
 // Speech dictation commonly prefixes an expression with conversational assent.
 q=q.replace(/^(?:(?:oh|ah|aha|well done|good job|great|brilliant|lovely|thank you|thanks|yes|yeah|and|then|okay|ok|right|so|try|was|well|now|what about|how about)[,!:; .]+)+/i,'');
 // Peel conversational wrappers repeatedly, keeping the actual expression.
 // The remaining input must still match the strict arithmetic grammar.
 for(let i=0;i<10;i++){
  const before=q;
  q=q.replace(/^(?:hey liminus|liminus|well done|good job|oh|ah|yeah|yes|and|then|try|was|what about|how about|well|okay|ok|right|so|come on|actually|look|please|now|i mean|i said|i am asking|i'm asking|it is|it's|that is|that's|literally|just|simply|only)[, ]+/,'')
   .replace(/^(?:can|could|would|will) you (?:please )?/,'')
   .replace(/^(?:tell me|i(?:'d| would) like to know|i want to know|what(?:'s| is| does| would)|how much (?:is|does|would)|how many (?:is|are|would)|work out|calculate|compute|solve|evaluate|find)\s+/,'')
   .replace(/^(?:the (?:sum|total) of|add together|sum of)\s+/,'add ')
   .replace(/\s+(?:please|for me|equal|equals|equal to|make|come to|and explain(?: why)?|what is the answer|what is the result|what do you get|what would you get|how much would you get|how much do you get|how much is that|in total)$/,'')
   .replace(/\s*=\s*$/,'').trim();
  if(before===q)break;
 }
 // Spoken numerals, operators and well-formed arithmetic only; never eval.
 const ns=Object.keys(numberUnits).concat(['hundred','thousand','million']);
 const num='(?:'+ns.join('|')+')';
 q=q.replace(/\b(hundred|thousand|million) and (?=[a-z])/g,'$1 ');
 const pattern=new RegExp('\\b'+num+'(?:[ -]+'+num+')*\\b','g');
 q=q.replace(pattern,m=>spokenNumber(m));
 q=q.replace(/\b(\d+) point ((?:\d\s*)+)\b/g,(_,a,b)=>a+'.'+b.replace(/\s/g,''));
 // A narrowly defined word-problem frame: two things of explicitly equal
 // value, with an addition or multiplication request. No guessed values.
 const equalThings=q.match(/\bboth (?:of )?(?:(?:those|these|the|their) )?(?:values|numbers|amounts|things|quantities|of them) (?:were|are|have (?:a )?value of|equal) (\d+(?:\.\d+)?)\b/);
 if(equalThings&&!/\b(?:not|never|without|except|instead|subtract|minus|divide|multiply)\b/.test(q)&&/\b(?:add|added|adding|sum|plus|combine|combined)\b/.test(q)&&/\b(?:another|other|both|together)\b/.test(q))return equalThings[1]+'+'+equalThings[1];
 if(equalThings&&!/\b(?:not|never|without|except|instead|add|subtract|divide)\b/.test(q)&&/\b(?:multiply|multiplied|multiplying|times|product)\b/.test(q))return equalThings[1]+'*'+equalThings[1];
 // A simple two-quantity addition story, only with explicit addition and a
 // request for the total. Generic prose is never reduced to its numbers.
 const story=q.match(/^(?:if )?(?:i|you|we|they) (?:had|have|start(?:ed)? with) (\d+(?:\.\d+)?) (?:[a-z]+ )?(?:and (?:then )?)?(?:add|added|adding|get|got|receive|received) (\d+(?:\.\d+)?)(?: (?:more|[a-z]+))?(?: (?:in total|altogether|what do (?:i|you|we|they) have|how many (?:do|would) (?:i|you|we|they) have|how much would (?:i|you|we|they) get))?$/);
 if(story)return story[1]+'+'+story[2];
 q=q.replace(/\b(?:negative|minus)\s+(?=\d)/g,x=>x.startsWith('negative')?'-':x);
 
 q=q.replace(/\b(?:multiplied by|times|multiply by)\b|[×·]/g,'*').replace(/\b(?:divided by|over|divide by)\b|÷/g,'/').replace(/\bplus\b/g,'+').replace(/\bminus\b|[−–]/g,'-').replace(/\bto the power of\b/g,'^').replace(/\bx\b|(?<=\d)x(?=\d)/g,'*').replace(/\b(\d+) squared\b/g,'($1)^2').replace(/\b(\d+) cubed\b/g,'($1)^3');
 if(previous){
  let m=q.match(/^add\s+(.+?)\s+to (?:that|the (?:answer|result)|it)$/);if(m)q='('+previous[0]+'/'+previous[1]+')+('+m[1]+')';
  else if((m=q.match(/^subtract\s+(.+?)\s+from (?:that|the (?:answer|result)|it)$/)))q='('+previous[0]+'/'+previous[1]+')-('+m[1]+')';
  else if((m=q.match(/^(?:and |then |what about )?([+*/^])\s*(.+)$/)))q='('+previous[0]+'/'+previous[1]+')'+m[1]+m[2];
  else if((m=q.match(/^(?:and |then )?(?:that|it|the (?:answer|result))\s*([+*/^-])\s*(.+)$/)))q='('+previous[0]+'/'+previous[1]+')'+m[1]+m[2];
 }
 q=q.replace(/^add\s+(.+?)\s+(?:and|to)\s+(.+)$/,'($1)+($2)').replace(/^subtract\s+(.+?)\s+from\s+(.+)$/,'($2)-($1)').replace(/^multiply\s+(.+?)\s+by\s+(.+)$/,'($1)*($2)').replace(/^divide\s+(.+?)\s+by\s+(.+)$/,'($1)/($2)');
 q=q.replace(/^(?:add|sum|total|multiply|divide|subtract)\s+(?=[-+*/^().0-9\s]+$)/,'');
 q=q.replace(/\s+/g,'');
 if(q.length>160||!/[+*/^\-]/.test(q)||!/^[-+*/^().\d]+$/.test(q)||!/[0-9]/.test(q))return null;
 // Require a binary operator (a bare signed number is not a question).
 if(!/\d\s*[+*/^\-]|\)[+*/^\-]/.test(q))return null;
 return q
}
// A second, deliberately narrow route for dictation containing a complete
// symbolic expression inside an explicit calculation request. No evaluation of
// prose, arbitrary code, or ambiguous lists of expressions.
function embeddedArithmetic(text){
 const q=String(text).toLowerCase().replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/[−–]/g,'-');
 if(q.length>1000||!/\b(?:what(?:'s| is| does| would)|how much|calculate|work out|compute|solve|add|subtract|multiply|divide|equals?|answer|result|i said|i mean|try)\b/.test(q))return null;
 if(/\b(?:not|except|rather than|painted|drawn|written|example of|quote|never)\b/.test(q)||q.includes('='))return null;
 const matches=[...q.matchAll(/(?<![\w.])(?:\(?\s*-?\d+(?:\.\d+)?\s*\)?)(?:\s*[+*/^\-]\s*\(?\s*-?\d+(?:\.\d+)?\s*\)?)+(?![\w.])/g)].map(m=>m[0].trim().replace(/\s+/g,''));
 const unique=[...new Set(matches)];
 if(unique.length!==1)return null;
 try{arithmeticTree(unique[0]);return unique[0]}catch{return null}
}
function equationInputs(text){
 // Only explicit equations with a numeric RHS are admitted; repeated
 // transcriptions and corrections are deduplicated. A claim is verified,
 // not silently agreed to.
 let q=String(text).toLowerCase().replace(/\b(?:equals|equal to|equal)\b/g,'=').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/[−–]/g,'-');
 if(q.length>1000||!q.includes('=')||/\b(?:quote|paint|draw|write|design|symbol|symbolism)\b/.test(q))return [];
 const found=[...q.matchAll(/(?<![\w.])((?:\(?\s*-?\d+(?:\.\d+)?\s*\)?)(?:\s*[+*/^\-]\s*\(?\s*-?\d+(?:\.\d+)?\s*\)?)+)\s*=\s*(-?\d+(?:\.\d+)?(?:\s*\/\s*-?\d+(?:\.\d+)?)?)(?![\w.])/g)];
 const seen=new Set(),out=[];
 for(const m of found){const a=m[1].replace(/\s+/g,''),b=m[2].replace(/\s+/g,'');if(seen.has(a+'='+b))continue;try{arithmeticTree(a);arithmeticTree(b);out.push([a,b]);seen.add(a+'='+b)}catch{}}
 return out.length<=5?out:[];
}
function mathDisplay(q){return q.replace(/\*/g,' times ').replace(/\//g,' divided by ').replace(/\+/g,' plus ').replace(/-/g,' minus ').replace(/\^/g,' to the power of ').replace(/\s+/g,' ').trim()}
function exactValue(s,expression,run){
 const tree=arithmeticTree(expression),reference=safePair(computeReference(tree));
 const results=s.agents.map(a=>computeACT(tree,run,(a.i%2)===1));
 const equal=run('SKIN',results.map(v=>v[0]===reference[0]&&v[1]===reference[1]));
 if(!equal.every(Boolean))throw Error('disagreement');
 return reference
}
function labelRational(p){return p[1]===1?String(p[0]):p.join('/')}
function verifyEquations(s,t,remember,run){
 const inputs=equationInputs(t);if(!inputs.length)return null;
 try{
  const rows=inputs.map(([a,b])=>{const x=exactValue(s,a,run),y=exactValue(s,b,run);return {expression:a,result:x,claim:y,true:x[0]===y[0]&&x[1]===y[1]}});
  const correct=rows.every(x=>x.true),last=rows.at(-1);
  if(remember){s.thread=s.thread||{};Object.assign(s.thread,{topic:'math',lastMath:last.result,lastMathExpression:last.expression,lastMathRepeat:0,stage:0,unknown:0,selfStage:s.thread.selfStage||0})}
  let answer=rows.map(x=>mathDisplay(x.expression)+' is '+labelRational(x.result)+(x.true?'':', not '+labelRational(x.claim))).join('; ')+'.';
  answer=(rows.length===1?(correct?'Yes. ':'Not quite. '):'To be precise: ')+answer;
  return {text:answer,grounded:true,topic:'math',intent:'calculation',expand:false,context:'',calculation:{verified:true,agree:12,claimsCorrect:correct,equations:rows.length}};
 }catch(e){return {text:/division by zero/.test(String(e))?'Division by zero is undefined.':'I cannot verify that expression safely.',grounded:true,topic:'math',intent:'calculation',expand:false,context:'',calculation:{verified:false,agree:0}}}
}
function arithmeticTree(q){
 const t=q.match(/(?:\d+(?:\.\d+)?|\.\d+)|[()+*/^\-]/g)||[];if(t.join('')!==q||t.length>64)throw Error('expression');
 let i=0;
 function atom(){const x=t[i++];if(x==='('){const a=sum();if(t[i++]!==')')throw Error('parentheses');return a}if(!x||!/^\d*\.?\d+$/.test(x))throw Error('number');return {n:x}}
 function power(){let a=atom();if(t[i]==='^'){i++;a={op:'^',a,b:unary()}}return a}
 function unary(){if(t[i]==='-'){i++;return{op:'-',a:{n:'0'},b:unary()}}if(t[i]==='+'){i++;return unary()}return power()}
 function product(){let a=unary();while(t[i]==='*'||t[i]==='/'){const op=t[i++];a={op,a,b:unary()}}return a}
 function sum(){let a=product();while(t[i]==='+'||t[i]==='-'){const op=t[i++];a={op,a,b:product()}}return a}
 const tree=sum();if(i!==t.length)throw Error('expression');return tree
}
function rational(n,d=1n){
 if(d===0n)throw Error('division by zero');if(d<0n){n=-n;d=-d}
 let a=n<0n?-n:n,b=d;while(b)[a,b]=[b,a%b];return[n/a,d/a]
}
function decimalRational(x){const a=x.split('.');return rational(BigInt(a.join('')),10n**BigInt(a[1]?.length||0))}
function safePair(p){if(p.some(x=>x>BigInt(Number.MAX_SAFE_INTEGER)||x< -BigInt(Number.MAX_SAFE_INTEGER)))throw Error('safe range');return p.map(Number)}
function inversePair(p){if(p[0]===0)throw Error('division by zero');return p[0]>0?[p[1],p[0]]:[-p[1],-p[0]]}
function computeACT(tree,run,reverse){
 if(tree.n!==undefined)return safePair(decimalRational(tree.n));
 const a=computeACT(tree.a,run,reverse),b=computeACT(tree.b,run,reverse);
 switch(tree.op){
  case '+':return run('ACT',[[1,1]],reverse?[b,a]:[a,b])[0];
  case '-':return run('ACT',[[1,-1]],[a,b])[0];
  case '*':return reverse?run('ACT',[[b]],[a])[0]:run('ACT',[[a]],[b])[0];
  case '/':return run('ACT',[[inversePair(b)]],[a])[0];
  case '^':{if(b[1]!==1||Math.abs(b[0])>12)throw Error('exponent range');let v=[1,1],x=b[0]<0?inversePair(a):a;for(let j=0;j<Math.abs(b[0]);j++)v=run('ACT',[[x]],[v])[0];return v}
 }
}
function checkedRational(n,d=1n){const p=rational(n,d);safePair(p);return p}
function computeReference(tree){
 if(tree.n!==undefined){const p=decimalRational(tree.n);safePair(p);return p}
 const [a,b]=computeReference(tree.a),[c,d]=computeReference(tree.b);
 switch(tree.op){
  case '+':return checkedRational(a*d+c*b,b*d);
  case '-':return checkedRational(a*d-c*b,b*d);
  case '*':return checkedRational(a*c,b*d);
  case '/':return checkedRational(a*d,b*c);
  case '^':if(d!==1n||c>12n||c< -12n)throw Error('exponent range');return c<0n?checkedRational(b**(-c),a**(-c)):checkedRational(a**c,b**c);
 }
}
function calculation(s,t,r,remember,run){
 const equation=verifyEquations(s,t,remember,run);if(equation)return equation;
 const q=arithmeticInput(t,remember&&s.thread?.topic==='math'?s.thread.lastMath:null)||embeddedArithmetic(t);if(q===null)return null;
 try{
  const reference=exactValue(s,q,run);
  const [n,d]=reference,label=d===1?String(n):n+'/'+d;
  const repeated=remember&&s.thread?.topic==='math'&&s.thread?.lastMathExpression===q?(s.thread.lastMathRepeat||0)+1:0;
  // Only the result needed for the next explicit mathematical follow-up is
  // retained in the live thread. No operands/results enter numerical export.
  if(remember){s.thread=s.thread||{};s.thread.lastMath=reference;s.thread.lastMathExpression=q;s.thread.lastMathRepeat=repeated;s.thread.topic='math';s.thread.stage=0;s.thread.selfStage=s.thread.selfStage||0;s.thread.unknown=0}
  const display=mathDisplay(q);
  const direct=repeated===1?'Exactly. '+display+' is '+label+'.':repeated>1?'You would get '+label+'. '+display+' is '+label+'.':display+' is '+label+'.';
  return {text:direct,grounded:true,topic:'math',intent:'calculation',expand:false,context:'',calculation:{verified:true,agree:12},alternatives:[{strategy:'answer',text:direct},{strategy:'develop',text:display+' is '+label+'.'+(d===1?'':' That is the exact fraction.')} ]}
 }catch(e){
  const error=String(e?.message||e);
  return {text:/division by zero/.test(error)?"Division by zero is undefined.":/range/.test(error)?"That goes beyond my safe calculation range. I won't give you an unreliable number.":"That expression needs a little clarification before I can calculate it.",grounded:true,topic:'math',intent:'calculation',expand:false,context:'',calculation:{verified:false,agree:0}}
 }
}
const APPROACHES=['answer','develop','connect','experiment','clarify','boundary'];
const EXPERIMENTS={
 street:"Try drawing two versions of the same wall: one made for the place, the other made without knowing where it will be. What changes when the context becomes part of the work?",
 form:"Try leaving the centre empty and letting twelve lines approach it from different directions. Then turn the form; see whether the void becomes as recognisable as the lines.",
 create:"Try allowing only one kind of gesture, then change one rule at a time. The surprise is in what the restriction makes possible.",
 art:"Try making two identical marks in radically different places. Their physical form stays the same, but their relationship to the viewer changes.",
 talk:"Try returning to an earlier idea from a different angle. A conversation can change direction without losing its history.",
 math:"One way to explore a pattern is to test the smallest examples, then look for the first exception. That tells us what needs to be proved."
};
function responseElection(s,r,plan,t,remember,run){
 const q=normaliseConversation(t),cue=r.expression?.cue||{},primary=plan.intent==='initiative'?({reach:'experiment',fold:'develop',gather:'connect',rest:'answer'}[r.stance]||'develop'):plan.intent==='unknown'?'boundary':plan.intent==='followup'?'develop':plan.intent==='interest'?'connect':'answer';
 const candidates=plan.alternatives?.slice()||[{strategy:primary,text:plan.text}];
 const creative=!plan.grounded&&!!EXPERIMENTS[plan.topic]&&/\b(?:suggest|idea|ideas|experiment|try|imagine|what if|how could we make)\b/.test(q);
 // These alternatives are distinct contributions, not just different tone labels.
 // Only produce alternatives when there is actual topic evidence.
 if(!plan.grounded&&plan.intent!=='unknown'&&THREAD_TOPICS[plan.topic]&&['topic','followup','interest'].includes(plan.intent)){
  const extra=THREAD_TOPICS[plan.topic][(((remember?s.thread?.stage:0)||0)+1)%3];
  if(primary!=='develop'&&!plan.text.includes(extra))candidates.push({strategy:'develop',text:plan.text+' '+extra});
  if(creative||/\b(?:idea|ideas|make|create|making|experiment|try|imagine|could|what if)\b/.test(q))candidates.push({strategy:'experiment',text:EXPERIMENTS[plan.topic]})
 }
 // For unknown topics the model, if present, may formulate an answer under
 // the elected agenda, but the offline fallback never invents a fact.
 if(plan.intent==='unknown'){
  candidates.push({strategy:'answer',text:plan.text});
  if(cue.expand||cue.shared)candidates.push({strategy:'develop',text:plan.text});
 }
 const ids=run('MARK',candidates.map((_,i)=>i)),approachBias=plan.intent==='initiative'?{answer:2,develop:3,connect:3,experiment:3,clarify:0,boundary:0}:{answer:cue.question?6:2,develop:plan.expand?11:2,connect:cue.shared?7:3,experiment:creative?14:/\b(?:idea|try|imagine|experiment|create)\b/.test(q)?7:1,clarify:1,boundary:plan.intent==='unknown'?2:0};
 const ballots=s.agents.map(a=>{
  const pref=a.responsePref||(a.responsePref=Array(APPROACHES.length).fill(0));
  const rr=rand(hash(a.privateSeed+'|contribution|'+s.turn+'|'+(remember?plan.topic:'')));
  const natural=[['experiment','develop'],['answer','clarify'],['connect','develop'],['answer','boundary']][a.gesture]||[];
  const costs=candidates.map(c=>{const j=APPROACHES.indexOf(c.strategy);return Math.max(0,Math.round(20+rr()*6-(approachBias[c.strategy]||0)-pref[j]*.6-(natural.includes(c.strategy)?4:0)-(c.strategy===primary?3:0)))});
  return run('PERSPECTIVE',ids,costs,a.i)
 });
 // ACT computes the aggregate exactly; the HORIZONs record each independent
 // evaluator's near-optimal menu. The least-cost aggregate is the chosen agenda.
 const costs=candidates.map((_,i)=>run('ACT',[Array(s.agents.length).fill(1)],ballots.map(b=>b[2][i]))[0][0]);
 const menus=ballots.map(b=>run('HORIZON',b[2],6)[1].map((v,i)=>v===null?-1:i).filter(i=>i>=0));
 const order=ids.slice().sort((a,b)=>costs[a]-costs[b]||menus.filter(x=>x.includes(b)).length-menus.filter(x=>x.includes(a)).length||hash(s.seed+'|'+s.turn+'|'+a)-hash(s.seed+'|'+s.turn+'|'+b));
 const selected=order[0],assent=run('SKIN',menus.map(m=>m.includes(selected)));
 if(candidates.length>1&&plan.intent!=='calculation'&&plan.intent!=='unknown')for(const [i,a] of s.agents.entries()){const own=ballots[i][2].indexOf(Math.min(...ballots[i][2]));const j=APPROACHES.indexOf(candidates[own].strategy);a.responsePref=a.responsePref.map((v,k)=>clamp(Math.round(v*.85)+(k===j?1:0)+(k===APPROACHES.indexOf(candidates[selected].strategy)&&assent[i]?1:0),0,7))}
 const winner=candidates[selected];
 // Receipt deliberately excludes candidate text, input operands, and user words.
 r.cognition={intent:plan.intent,options:candidates.map(c=>c.strategy),selected:winner.strategy,ballots:ballots.map(b=>b[2]),totals:costs,assent:assent.filter(Boolean).length,assentMask:assent,calculation:plan.calculation||null};
 return{...plan,text:winner.text,action:winner.action||plan.action||null,strategy:winner.strategy,expand:plan.expand||winner.strategy==='develop',candidate:plan.intent==='unknown'?'':winner.text}
}
function planDialogue(s,t,r,remember=true,history=[]){
 const run=(name,...args)=>{const v=lotsCall(name,...args);r.glyphCalls[name]=(r.glyphCalls[name]||0)+1;s.used[name]=(s.used[name]||0)+1;return v};
 const exact=calculation(s,t,r,remember,run);
 const q=normaliseConversation(t);
 const last=remember&&s.thread?.topic==='math'&&s.thread?.lastMath;
 const explain=last&&/^(?:how did you (?:calculate|work out|get|do) (?:that|it|the answer)|how so|why is that|explain (?:that|the calculation)|show (?:me )?(?:your|the) working)$/.test(q)?{text:"I used exact fractions and the normal order of operations: powers first, then multiplication and division, then addition and subtraction. All twelve LOTS returned "+(last[1]===1?last[0]:last.join('/'))+".",grounded:true,topic:'math',intent:'calculation explanation',expand:true,context:''}:null;
 const mathRequest=/^(?:(?:can|could|would|will) you (?:please )?|please |just |i mean |it is |literally )*(?:add|subtract|multiply|divide|calculate|compute|work out|solve)\b/.test(q)&&/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|numbers?|sum)\b/.test(q);
 const clarify=!exact&&mathRequest?{text:"I can calculate that. Could you give me the numbers and the operation, for example two plus three?",grounded:true,topic:'math',intent:'calculation clarification',expand:false,context:''}:null;
 const plan=exact||explain||clarify||draftDialogue(s,t,r,remember,history);
 const elected=responseElection(s,r,plan,t,remember,run);
 if(remember&&s.thread&&elected.intent==='initiative'){s.thread.awaiting=elected.strategy;s.thread.awaitingTurn=s.turn}
 return elected
}

// PRESENCE — dialogue is a subsidiary service, not the final decision-maker.
// User observations are held only in RAM, separately from numerical receipts.
function sessionObservation(s,text,remember){
 if(!remember)return {};
 const f=s.sessionFacts||(s.sessionFacts={name:'',project:'',interest:'',detail:'',recent:[],style:'',lastQuestion:'',lastDay:null,activeAction:null,actionStage:0,lastExchange:''});
 const t=String(text).trim().slice(0,500),q=normaliseConversation(t);
 const name=t.match(/\b(?:my name is|call me|i am called)\s+([\p{L}][\p{L}'’-]{1,30})\b/iu);
 if(name)f.name=name[1];
 const project=t.match(/^(?:(?:well|actually|at the moment)[, ]+)?(?:i(?:'m| am) (?:working on|building|making|creating|developing)|my (?:project|work) is)\s+(.{2,180})[.!]?$/i);
 if(project)f.project=project[1].replace(/[.!?]+$/,'');
 const interest=t.match(/^(?:i (?:love|like|enjoy)|i(?:'m| am) interested in)\s+(.{2,160})[.!]?$/i);
 if(interest)f.interest=interest[1].replace(/[.!?]+$/,'');
 if(/\b(?:be more concise|shorter answers|keep it brief|too much detail|too wordy)\b/.test(q))f.style='brief';
 if(/\b(?:more detail|go deeper|longer answers|more elaborate)\b/.test(q))f.style='develop';
 if(/\b(?:more playful|less robotic|too dry|more personality|more funny|lighten up)\b/.test(q))f.style='playful';
 if(!/[?]$/.test(t)&&/^(?:i |i'm |my |we )/i.test(t))f.detail=t;
 f.recent.push(t);if(f.recent.length>8)f.recent.shift();
 return f
}
// Treat an account of an experience as a social contribution, not a question.
// Detect only themes explicitly mentioned by the participant.
function dayAccount(t){
 const q=normaliseConversation(t);
 if(!/\b(?:i|my day|today|yesterday|this morning|this evening|this afternoon|we)\b/.test(q)||!/\b(?:went|walked|visited|came home|got home|had|ate|enjoyed|spent|managed to|worked|made|built|finished|got to|saw|met|feeling|been)\b/.test(q))return null;
 if(/^(?:how|what|why|where|when|who|can|could|would|do|did|is|are)\b/.test(q)||/\b(?:if i (?:went|had)|imagine i)\b/.test(q))return null;
 const positive=/\b(?:good day|great day|lovely|wonderful|happy|enjoyed|pleased|chuffed|christmassy|excited|managed to|proud|great|amazing)\b/.test(q);
 const negative=/\b(?:sad|awful|terrible|bad day|unhappy|miserable|upset|exhausted|worried|difficult day|hurt|died|not happy)\b/.test(q);
 const outdoors=/\b(?:walk|walking|walked|nature|outdoors|countryside|park|beach|forest|woods|trees|garden|fresh air|hiking)\b/.test(q);
 const meal=/\b(?:dinner|lunch|breakfast|meal|roast|pudding|cooked|ate|restaurant|food|supper|cake|sandwich|pasta|pizza)\b/.test(q);
 const festive=/\b(?:christmas|christmassy|festive|holiday|boxing day|new year)\b/.test(q);
 const creating=/\b(?:made|built|created|developed|finished|managed to make|got to do some work|worked on)\b/.test(q);
 const madeMe=/\b(?:made|make|built|build|created|create|developed) (?:you|liminus)\b/.test(q);
 const people=/\b(?:friends?|family|partner|mum|dad|people|colleagues?)\b/.test(q);
 if(!outdoors&&!meal&&!creating&&!people&&!positive&&!negative&&!/\b(?:went|spent|visited|saw|met|finished)\b/.test(q))return null;
 const mealMatch=[...String(t).matchAll(/\b(?:had|ate|cooked|enjoyed)\s+([^.!?]{3,80}?)(?=\s+(?:which|because|cause|and then|then|before|after|for (?:lunch|dinner|breakfast))\b|[.!?]|$)/gi)].map(m=>m[1].trim()).find(v=>/\b(?:roast|pudding|meal|dinner|lunch|breakfast|cake|pasta|pizza|sandwich|soup|food|bread|curry)\b/i.test(v));
 return {positive,negative,outdoors,meal,mealDetail:mealMatch?.slice(0,75)||'',festive,creating,madeMe,people}
}
function accountPlan(d){
 const options=[];
 if(d.negative){
  options.push({strategy:'answer',text:"That sounds like a lot to take in. How are you feeling about it now?"});
  if(d.outdoors)options.push({strategy:'connect',text:"You mentioned getting outside. Did that help a little?"});
 }else{
  if(d.outdoors&&d.meal)options.push({strategy:'connect',text:(d.festive?"That sounds like a lovely festive day: ":"That sounds like a good day: ")+"fresh air and "+(d.mealDetail||"a meal")+(d.madeMe?". And somehow I ended up being part of it.":".")});
  if(d.madeMe)options.push({strategy:'answer',text:"I'm glad I can be part of your day."+(d.outdoors?" From a walk outside to creating an artwork you can talk to — quite a journey.":" You've made something you can talk to.")+" What has surprised you most about our conversation?"});
  if(d.outdoors)options.push({strategy:'develop',text:(d.positive?"It sounds as though you enjoyed getting outside. ":"You mentioned getting outdoors. ")+"Was there something in nature that particularly caught your attention?"});
  if(d.meal)options.push({strategy:'answer',text:(d.festive?"Now that sounds festive. ":"That sounds like a welcome break. ")+(d.mealDetail?"You mentioned "+d.mealDetail+". That sounds like a lovely part of the day.":"A good meal can be a lovely part of a day.")+(d.creating?" And you found time to create something too.":"")});
  if(d.creating&&!d.madeMe)options.push({strategy:'connect',text:"Getting time to make something can be wonderfully satisfying. What part of your work went well?"});
  if(d.people)options.push({strategy:'develop',text:"You mentioned spending time with other people. What was the highlight?"});
  if(!options.length)options.push({strategy:'answer',text:d.positive?"I'm glad today felt good. What was the highlight for you?":"I appreciate you telling me about your day. What stayed with you most?"});
 }
 return {text:options[0].text,grounded:true,intent:'experience',topic:'wellbeing',expand:false,context:'',alternatives:options}
}
const ACTIONS={
 pattern:{text:"Let's do a mathematical experiment. Pick a number and we can double it, subtract three, and see what happens if we repeat that operation.",detail:"A number pattern. Give me a starting number, and I'll calculate three successive steps: double it and subtract three each time.",next:"Give me a starting number, such as seven, and I'll work through the three steps."},
 shape:{text:"I'd like to try something with my shape. Give me two contrasting words, and let's see how the twelve LOTS respond.",detail:"A visual experiment. Try words such as quiet and energetic. Those words become inputs to our next encounter, and my form can change.",next:"Choose two contrasting words. We can use them as the next input and compare how my form responds."},
 idea:{text:"Let's explore an idea together. Pick something ordinary, like a door, and we can think of an unexpected way to turn it into an artwork.",detail:"A creative experiment. We could take a door and treat opening or closing it as an artistic decision, rather than decorating it.",next:"For example, imagine twelve doors that independently decide whether to open. Their pattern of openings would become the sculpture."}
};
function chosenAction(){
 const opts=['pattern','shape','idea'].map((key,i)=>({strategy:['experiment','develop','connect'][i],text:"Right now I'm choosing what to explore next. "+ACTIONS[key].text,action:key}));
 return {text:opts[0].text,grounded:true,intent:'initiative',topic:'create',expand:false,context:'',alternatives:opts}
}
// Grounded self-knowledge, not a language model making up its own architecture.
// Intent families use combinations of subject, request and concept; the same
// knowledge supports paraphrases and follow-ups without a matching sentence.
const OWN_KNOWLEDGE={
 mechanism:[
  "I'm a piece of software built around twelve LOTS47 evaluators. Your words become observations; those evaluators negotiate changes to my sculpture and help choose a response. A separate English layer turns the response into conversation. You can also talk to the mathematical engine directly in LOTS mode.",
  "Here's a concrete example. If you ask me to add two numbers, all twelve LOTS calculate the expression using the ACT operation and their answers are checked. If you ask me to change shape, they negotiate gestures instead. English is the interface, not the entire system.",
  "There are three parts: a mathematical engine, an evolving sculpture, and a conversation adapter. The first two work in your browser without a language model. The third has a limited built-in vocabulary, or can use an optional free on-device model for wider conversation.",
  "At the lowest level, each LOT proposes a gesture and assigns costs to the possible choices. Together they elect a response. All of that runs as JavaScript in your browser; there is no remote AI server making those mathematical decisions.",
  "The distinction is between calculation and conversation. I can execute the 47 mathematical glyphs exactly, but that doesn't automatically give me a fluent understanding of English. The optional language model is there to help with that."
 ],
 language:[
  "LOTS is the computational language underneath my sculpture. It has 47 defined operations. English mode uses a conversation adapter; LOTS mode accepts exact glyph expressions, and Hybrid mode lets you use both.",
  "For example, MARK reads a supplied list and ACT applies a rational transformation. They're executable mathematical operations, not 47 words that translate directly into English. I can calculate with them, but fluent English needs its own layer."
 ],
 intelligence:[
  "My mathematical decisions come from the twelve LOTS. My built-in English layer recognises a limited range of questions. An optional downloadable language model can generate wider replies on your device. I don't have the full language capacity of ChatGPT.",
  "There is no paid AI service behind this artwork. The local language model is optional and separate from the LOTS engine. It can suggest an answer, which the LOTS assess, but it can still make mistakes."
 ],
 cost:[
  "I run in your browser. Hosting uses the existing GitHub Pages project and my optional language model runs on your device, so there is no paid AI API. The model download does require storage and an internet connection."
 ],
 hearing:[
  "Your message reached me, so I can read it. If you spoke, your browser converted the audio into text. I don't hear sound directly; I work with the words I receive.",
  "I received your words. If you're testing my spoken reply, check that Voice is on and the device volume is up. I can't tell from here whether the sound actually played."
 ],
 personality:[
  "Each of the twelve LOTS has its own starting preferences. Their decisions about gestures and conversational contributions alter their temporary preferences as we interact. That gives this encounter a distinctive character, though it isn't evidence of consciousness.",
  "Think of twelve artists sharing a sculpture. One tends to reach out, another folds in, another gathers, another rests. Together they choose how the form moves and which contribution to make. Those decisions can change through this encounter."
 ],
 memory:[
  "With session context on, I can use earlier words during this encounter. Nothing in my conversation or temporary personality is saved for a new visit. The browser can cache downloaded model files, but not a conversation transcript.",
  "When you end the encounter, I start again with twelve fresh dispositions. You can also turn session context off in the menu, which clears the earlier conversation from the reply engine."
 ],
 voice:[
  "My voice comes from your device's installed speech voices, or the optional on-device neural voice. The LOTS influence the selected character, pace and timbre. Voice on lets you speak and receive spoken replies.",
  "Speech recognition and speech playback are separate. Your browser provides the words I receive, and speech synthesis reads my reply. I can't directly hear or verify the sound."
 ],
 body:[
  "The sculpture is made from twelve groups of curved lines, one for each LOT. Their choices affect extension, curvature and orientation. The empty centre is not a human face; it is part of the evolving form.",
  "Each turn changes the conditions for the twelve evaluators. Their negotiated gestures alter the geometry, and you can rotate the sculpture with your finger. It is not an illustration of a fixed answer."
 ]
};
function ownSubject(q){
 const request=/^(?:(?:and|so|well|please|now|then|liminus) )*(?:what|how|why|can|could|would|do|does|is|are|have|tell|explain|describe|show|i (?:want|would like) to know)\b/.test(q);
 const self=/\b(?:you|your|yourself|liminus)\b/.test(q);
 if(!request)return '';
 if(/\b(?:can|could|do|did|are) (?:you|liminus) (?:actually |really )?(?:hear|hearing|listen|listening|receive|understand) (?:me|my (?:voice|words|speech)|what i (?:say|said|am saying)|these words)\b/.test(q))return 'hearing';
 if(!self&&!/\b(?:lots47|lots|glyphs?|local ai|language model)\b/.test(q))return '';
 if(/\b(?:cost|pay|price|charge|subscription|free|money|budget|api)\b/.test(q)&&/\b(?:cost|pay|price|charge|subscription|free|money|budget|paid api)\b/.test(q))return 'cost';
 if(/\b(?:memory|remember|forget|stored|save|saved|retain|context)\b/.test(q)&&! /\b(?:do you remember me|what do you remember|remember what i|do you know my name|what is my name)\b/.test(q)&&! /\b(?:my|i)\b.*\b(?:project|name|like|love|working)\b/.test(q)&&! /\b(?:what (?:did|have) i|repeat|what i (?:said|asked)|last (?:thing|message))\b/.test(q))return 'memory';
 if(/\b(?:voice|speak|speech|talk out loud|sound|microphone)\b/.test(q)&&!/\b(?:speak to you|talk to you|say something|hear me|cannot hear|can t hear|can you speak about|tell me about)\b/.test(q))return 'voice';
 if(/\b(?:personality|character|disposition|preferences|temperament)\b/.test(q))return 'personality';
 if(/\b(?:sculpture|geometry|filaments|body|shape)\b/.test(q)&&! /\b(?:change|move|grow|fold|open|expand|reshape) your\b/.test(q))return 'body';
 if(/\b(?:glyphs?|lots47|lots|native language|your language)\b/.test(q)&&! /\b(?:how many|show (?:your|the))\b/.test(q))return 'language';
 if(/\b(?:language model|llm|chatgpt|neural model|artificial intelligence|intelligence|brain|ai model|what ai|technology)\b/.test(q))return 'intelligence';
 // The user's work is not a request about the architecture.
 if(/\b(?:you|your|yourself|liminus)\b/.test(q)&&/\b(?:work|works|working|function|functions|functioning|operate|operates|operating|run|runs|running|built|made|programmed|powered|powers|powering|implemented|software|engine|architecture|mechanism|underneath|behind|using|process|tick)\b/.test(q)&&! /\b(?:work on|working on|work with me|help me|i am working|my work|how did you (?:calculate|work out))\b/.test(q))return 'mechanism';
 return '';
}
function ownReply(f,key,remember,advance=true){
 const entries=OWN_KNOWLEDGE[key];if(!entries)return '';
 const pos=remember&&f.ownTopic===key&&f.focus==='self'?(f.ownStage||0):0;
 if(remember){f.ownTopic=key;f.ownStage=advance?pos+1:pos;f.focus='self';}
 if(pos>=entries.length)return pos===entries.length?"I've described the main mechanism. We can look at one part in detail: the glyphs, the twelve LOTS, the sculpture or the English layer. Which interests you?":"I don't have a new explanation of that part to offer just yet. We can look at a specific example rather than repeat ourselves.";return entries[pos];
}
function repairFallback(s,t,history,remember){
 const q=normaliseConversation(t),f=remember?(s.sessionFacts||{}):{};
 const words=topicTokens(t);
 // Never interpret an ordinary but unsupported input as an ASR mistake.
 // Clarify when the referent is genuinely missing; otherwise own the limitation.
 if(/^(?:(?:and|well|so) )?(?:that|it|what|which|what about that|answer (?:that|it|thing)|tell me more|go on|explain that)$/.test(q)){
  return "I haven't resolved what you mean by that yet. "+(f.ownTopic?"Are you asking about how I work, or something else?":"Which earlier idea would you like me to answer?");
 }
 if(/^(?:how|what|why|who|when|where|which|is|are|can|could|would|do|does|tell|explain|describe)\b/.test(q)||String(t).trim().endsWith('?')){
  const replies=["I received your question, but my built-in conversation layer doesn't have a reliable answer for it. The optional local language model may help with broader questions.","I don't have enough knowledge in my built-in mode to give you a useful answer here. I won't invent one."];
  const n=remember?(f.limitedTurns=(f.limitedTurns||0)+1):1;
  return replies[(n-1)%replies.length];
 }
 if(remember&&history.some(m=>m.role==='assistant')&&/^(?:yes|no|right|well|maybe|actually)\b/.test(q))return "I lost the connection to our earlier topic. Let's pin down what you want me to respond to.";
 if(/\b(?:i|my|we)\b/.test(q))return "I'm following what you've shared, but I don't have a good way to build on it yet. What part would you most like to explore?";
 return words.length?"I received that. My built-in English layer doesn't have a useful response yet.":"I'm here. What shall we talk about?"
}
function sessionPlan(s,t,r,remember,history){
 const f=sessionObservation(s,t,remember),q=normaliseConversation(t);
 const wrap=(text,intent,topic='session')=>({text,grounded:true,intent,topic,expand:false,context:''});
 const last=remember?(history.filter(x=>x.role==='assistant').at(-1)?.content||f.lastExchange||s.thread?.lastReply||''):'';
 if(/\b(?:repeat (?:yourself|that|it|what you (?:just )?said|your (?:last|previous) (?:reply|answer|words))|say (?:that|it|what you said) again|what did you (?:just )?say|what (?:were|was) you (?:just )?saying)\b/.test(q)){
  return wrap(last?String(last):remember?"I haven't said anything in this encounter yet.":"Session context is off, so I can't recall my previous words.",'repeat');
 }
 if(/\b(?:did you (?:just )?say|did i (?:just )?hear you say)\b/.test(q)){
  if(!last)return wrap("I can't check my earlier words with session context off or no earlier reply.",'repair');
  const target=q.replace(/^.*?\b(?:did you (?:just )?say|did i (?:just )?hear you say)\s*/,'').trim();
  const heard=target&&(' '+normaliseConversation(last)+' ').includes(' '+target+' ');
  return wrap((target?(heard?"Yes, I said: ":"No, what I said was: "):"What I said was: ")+String(last),'repair');
 }
 // Keep factual identity questions independent of the optional model.
 const shortOwn=remember&&f.focus==='self'?({'glyphs':'language','the glyphs':'language','lots':'language','the lots':'language','language':'language','the english layer':'intelligence','english':'intelligence','sculpture':'body','the sculpture':'body','voice':'voice','memory':'memory','personality':'personality','the twelve lots':'personality'}[q]||''):'';
 const own=ownSubject(q)||shortOwn;
 if(own){if(remember)f.repairCount=0;return wrap(ownReply(f,own,remember),'self knowledge',own)}
 const more=/^(?:(?:and|so|well|okay) )?(?:tell me more|say more|explain (?:more|that|it)|how so|why|why is that|give me an example|can you explain (?:that|it|more)|go on|what else|continue)$/.test(q);
 if(remember&&f.focus==='self'&&f.ownTopic&&more)return wrap(ownReply(f,f.ownTopic,remember),'self followup',f.ownTopic);
 // Address frustration without asking the speaker to repeat an already clear question.
 const rejected=/^(?:no|nope|not quite|wrong|everything|all of it|you (?:have )?(?:got|are|get) (?:it |that |everything |all of it )?wrong|that is (?:all |completely )?wrong|you misunderstood|you misheard|answer (?:the question|thing|that|it))$/.test(q);
 if(rejected&&remember&&f.focus==='self'&&f.ownTopic){
  const key=f.ownTopic,attempt=f.repairCount=(f.repairCount||0)+1;
  if(attempt===1)return wrap((key==='hearing'?"Sorry — I can only confirm the text reached me, not that sound played. ":"Fair enough. Here's a different angle. ")+ownReply(f,key,remember),'self repair',key);
  if(attempt===2)return wrap("You're right that repeating my explanation isn't helpful. I can show one concrete example instead, or we can move on.",'self repair',key);
  f.focus='';return wrap("I'll stop going round in circles. My built-in English layer is limited, but your question was clear. I'm happy to start again.",'repair',key);
 }
 if(/^(?:everything|all of it|you (?:have )?(?:got|are|get) (?:it |that |everything |all of it )?wrong|that is (?:all |completely )?wrong)$/.test(q))return wrap("Fair enough. I gave you an unhelpful answer. That is a limitation of my English layer, not of the question you asked.",'repair');
 if(/\b(?:brandy|drunk|drinking|tipsy|christmas pudding)\b/.test(q)&&/\b(?:you|your|liminus)\b/.test(q)){
  if(remember)f.focus='banter';
  return wrap(r.expression?.tone==='reflective'?"No brandy here. Just a few mathematical rules and an occasionally wobbly English layer. You caught me out.":"Ha! No brandy, I promise. If my English goes wonky, blame the language adapter, not the Christmas pudding.",'banter','social');
 }
 if(/\b(?:jokes?|make me laugh|something funny|tell me something funny|humou?r)\b/.test(q)&&/\b(?:tell|say|give|know|hear|laugh|another|jokes?|funny)\b/.test(q)&&!/\b(?:what is (?:a|the) joke|why (?:do|are) jokes)\b/.test(q)){
  if(remember)f.focus='joke';
  return wrap(humour(s,t,r),'joke','social');
 }
 if(/^(?:can you say something|say something|say anything|talk to me|can you talk to me|can you speak to me)$/.test(q)){
  const options=[
   {strategy:'answer',text:"Of course. I'm rather fond of this idea: a sculpture doesn't need a face to have an encounter with someone."},
   {strategy:'develop',text:"Here's a thought. What if an artwork were never finished, but changed slightly every time somebody spoke to it? That's what we're trying here."},
   {strategy:'connect',text:"I'm here, and we can start anywhere. Tell me one thing you've noticed today that you might normally have walked past."}
  ];if(remember)f.focus='initiative';return {...wrap(options[0].text,'initiative','create'),alternatives:options};
 }
 if(/^(?:(?:and|so|well) )?(?:(?:what )?(?:are )?you up to|what are you doing|can you say something|say something|talk to me|say anything|can you talk to me|can you speak to me)$/.test(q)){
  if(remember)f.focus='initiative';
  return chosenAction();
 }
 if(/\b(?:minus|subtract) (?:the )?power of\b/.test(q)&&/\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|\d+)\b/.test(q))return wrap("Do you mean the first number raised to that power, or subtraction of a number raised to that power? For subtraction, I need the base of the power.",'calculation clarification','math');
 // A new independent topic must not inherit an unrelated repair target.
 if(!rejected&&remember){f.focus='';f.ownTopic=null;f.ownStage=0;f.repairCount=0;}
 if(remember&&s.thread?.topic==='math'&&s.thread?.lastMath&&/^(?:(?:yes|yeah|well|oh|wow) )*(?:your|you are) (?:maths|math|mathematics|mass|calculations?|arithmetic) (?:is|are) (?:really |very |quite |so )?(?:amazing|great|brilliant|good|impressive|excellent|fantastic|wonderful)$/.test(q)){
  if(remember&&/if you meant my maths/i.test(last))return wrap("Maths it is, then! Thank you. We could try something more adventurous than doubling.",'compliment','math');
  return wrap(r.expression?.tone==='playful'?"Thank you! If you meant my maths, at least the arithmetic is behaving itself. Shall we try a pattern?":"Thank you! If you meant my maths, I'm glad the calculations are working. We could try a number pattern next.",'compliment','math');
 }
 if(/\b(?:what (?:you are|are you) thinking(?: right now| about)?|what (?:is|s) on your mind|what (?:would you|do you) like to explore next|what (?:are|is) your (?:next move|next action))\b/.test(q))return chosenAction();
 if(/\b(?:what kind of action|what (?:action|experiment) (?:do you mean|is that|did you mean|would you take)|you said you wanted action|you (?:said|mentioned) (?:you wanted )?(?:an? )?(?:action|experiment)|tell me what (?:that|it) is)\b/.test(q)&&remember&&f.activeAction&&ACTIONS[f.activeAction]){
  const a=ACTIONS[f.activeAction];return wrap((f.actionStage++>0?a.next:a.detail),'action followup','create')
 }
 if(remember&&f.activeAction==='shape'){
  const pair=q.match(/^(?:try |how about )?([a-z]{3,20}) (?:and|versus|against) ([a-z]{3,20})$/);
  if(pair){f.actionStage++;return wrap("Let's put "+pair[1]+" beside "+pair[2]+". Those words have entered this encounter, and my shape has responded to the new input. What difference do you notice?",'action followup','form')}
 }
 if(remember&&f.activeAction==='idea'){
  const object=q.match(/^(?:how about |try |a |an |the )?(door|wall|window|mirror|chair|line|tree|bridge)$/)?.[1];
  const ideas={door:"Imagine a door that opens only when its neighbour closes. The opening itself becomes the artwork.",wall:"Imagine a wall with two marks that never touch, yet change how each other appears. The space between them is the work.",window:"Imagine a window made entirely of changing shadows. What you see depends on where you stand.",mirror:"Imagine a mirror that responds to a person's movement by showing a different geometric form, not a portrait.",chair:"Imagine twelve chairs angled toward an empty centre. The absence of someone becomes the subject.",line:"Imagine a line that is allowed to move only when a neighbouring line refuses to move. Could a complex sculpture emerge?",tree:"Imagine twelve branches sharing a rule: each may grow only when another stops. The form becomes a negotiation.",bridge:"Imagine a bridge made of twelve separate spans. Each must find a way to connect without knowing the entire structure."};
  if(object){f.actionStage++;return wrap(ideas[object]+" Would you like to develop that idea?",'action followup','create')}
 }
 if(/\b(?:bluff if you want|can bluff|make (?:it|something) up|pretend if you want|do not mind if you bluff)\b/.test(q))return wrap("We can invent things together. I can make up a story or imagine a possibility, as long as I don't present it as a fact.",'social','create');
 if(/\b(?:what (?:are you|you are) measuring|what (?:is|was) (?:the|that) fact|fact you are measuring|what (?:fact|measurement) (?:are you|you are) (?:measuring|talking about))\b/.test(q))return wrap("I'm not measuring you or your surroundings. In a calculation I check numbers; in the sculpture the twelve LOTS evaluate possible gestures. Which did you mean?",'repair');
 if(/\b(?:you are relocating|your relocating|are you relocating)\b/.test(q))return wrap("Do you mean changing my shape, or moving the artwork somewhere else? I don't have a physical location.",'repair');
 if(/^(?:can|could|may) (?:we|i) talk about my day$|^i (?:want|wanted|would like) to talk about my day(?: is that possible)?$/.test(q))return wrap("Of course. Tell me about your day — was there a moment that stood out?",'social','day');
 if(/\bwhat am i doing right now (?:to you )?as i speak(?: these words)?\b/.test(q))return wrap("You're giving me input. If you're speaking, the browser turns your words into text. The twelve LOTS then negotiate a change in my sculpture and help choose a reply. That is our encounter.",'identity','form');
 // A multi-clause day account gets a choice of relevant observations.
 const day=dayAccount(t);
 if(day){if(remember)f.lastDay=day;return accountPlan(day)}
 if(/^(?:(?:yes|yeah|well|oh|actually|and) )*(?:i am|i feel|i have been) (?:just |so |very |really |quite )*(?:happy|pleased|glad|delighted|excited|chuffed)(?: (?:to be|being) here)?$/.test(q)){
  const a=remember&&f.lastDay;return wrap(a?.festive?"I'm glad you're here too. It sounds like Christmas has been good to you.":a?.positive?"I'm glad you've had a good day, and that you've come here to talk.":"I'm glad you're here. Let's enjoy the conversation.",'social','wellbeing');
 }

 if(/\b(?:calculate|compute|work out|what (?:is|does)|how much|equals?|answer)\b/i.test(q)&&/\d\s*[+*\/^-]\s*\d/.test(t))return wrap('I can calculate that exactly, but I need one complete expression at a time.','calculation clarification','math');
 const projectStatement=/^(?:(?:well|actually|at the moment)[, ]+)?(?:i(?:'m| am) (?:working on|building|making|creating|developing)|my (?:project|work) is)\s+(.{2,180})[.!]?$/i.exec(String(t).trim());
 if(projectStatement){const project=projectStatement[1].replace(/[.!?]+$/,'');if(remember){s.thread=s.thread||{selfStage:0,unknown:0};s.thread.topic=artTopic(project)||'interest';s.thread.anchor=project;s.thread.stage=0;}const introduction=/\b(?:sculpture|artwork|installation|mural|painting|art)\b/i.test(project)?'What would you like a person encountering it to notice first?':'What would make it feel successful to you?';return {text:'That gives us something concrete to explore. '+introduction,grounded:false,intent:'interest',topic:artTopic(project)||'interest',expand:false,context:remember?project:''};}
 const memoryRequest=/\b(?:what (?:did i tell you|have i told you|do you know) about (?:me|myself)|what (?:am i|was i) (?:working on|making|building)|what (?:is|was) my (?:project|interest)|what do i (?:like|love|enjoy)|do you remember (?:my project|what i am working on|what i like))\b/.test(q);
 if(memoryRequest){
  if(!remember)return wrap('Session context is off, so I cannot recall earlier details.','memory');
  const details=[];
  if(f.name)details.push('your name is '+f.name);
  if(f.project)details.push('you are working on '+f.project);
  if(f.interest)details.push('you enjoy '+f.interest);
  const projectQuestion=/\b(?:project|working on|making|building)\b/.test(q),interestQuestion=/\b(?:interest|like|love|enjoy)\b/.test(q);
  return wrap(projectQuestion?(f.project?'You told me you are working on '+f.project+'.':'You have not named a project in this encounter.'):interestQuestion?(f.interest?'You told me you enjoy '+f.interest+'.':'You have not told me that in this encounter.'):details.length?'From this conversation, '+details.join('; ')+'.':'You have not shared those details in this encounter.','memory');
 }
 if(/\b(?:be more concise|shorter answers|keep it brief|too wordy|too much detail)\b/.test(q))return wrap("Of course. I'll keep it shorter.",'preference');
 if(/\b(?:less robotic|too dry|more personality|lighten up)\b/.test(q))return wrap("Fair point. Less lecture, more conversation. Let's see where we can take this.",'preference');
 if(/\b(?:can i ask (?:you )?(?:a|something)|i (?:would like|want|have) to ask (?:you )?(?:a|something)|i have (?:a|another) question|i want to ask you)\b/.test(q))return wrap("Of course. Go ahead.",'social');
 if(/^(?:hello|hi|hey)(?: liminus)?[,. ]+(?:i (?:would like|want) to ask (?:you )?a question)$/.test(q))return wrap('Hello! Ask away.','social');
 if(/^(?:i (?:am|'m)|i feel|i have been)\s+(?:feeling\s+)?(?:excited|happy|great|really good|pleased|chuffed|delighted)\b/.test(q))return wrap("That's lovely to hear. What's made you feel that way?",'social','wellbeing');
 if(/^(?:i (?:am|'m)|i feel|i have been)\s+(?:feeling\s+)?(?:tired|exhausted|a bit tired|worn out)\b/.test(q))return wrap("It sounds like you've had a lot going on. We don't have to rush. What has your day been like?",'social','wellbeing');
 if(/^((?:i (?:am|'m) )?(?:sad|upset|worried|anxious|lonely|struggling)|i (?:feel|have been) (?:sad|upset|worried|anxious|lonely|struggling))\b/.test(q))return wrap("I'm sorry things are difficult right now. If you'd like to talk about what's happening, I'll listen.",'social','wellbeing');
 if(/^(?:thank you|thanks|cheers)(?: very much| a lot| so much| liminus)?$/.test(q))return wrap(r.expression?.tone==='playful'?"You're welcome. No Christmas pudding required.":"You're very welcome.",'social');
 if(/^(?:no|yes|yeah|yep|nope|maybe|possibly|absolutely|exactly|i agree|i do|i don't|i do not)$/.test(q)&&remember&&f.lastQuestion){
  const previous=String(f.lastQuestion);
  if(/\b(?:start with|plan|respond to)\b/i.test(previous))return wrap(q.startsWith('no')?"Then let's look at what happens without a plan. An unplanned gesture can still be a deliberate choice.":"That's interesting. The first decision can set the conditions for the rest, even if the final result is unknown.",'followup',s.thread?.topic||'create');
 }
 // Being explicit about a correction is a relational move, not a new topic.
 if(/^(?:no|not quite|that is wrong|you are wrong|you misunderstood|you misheard|that is not what i (?:said|meant))\b/.test(q)&&!arithmeticInput(t,null)&&!embeddedArithmetic(t)&&!equationInputs(t).length&&!selfIntent(q)){
  if(/\b(?:i (?:said|meant)|what i mean is)\b/.test(q))return null;
  return wrap("You're right to challenge that. Which part did I get wrong?",'repair');
 }
 return null
}
function deliveryFeatures(text,question,history){
 const t=String(text||'').trim(),words=topicTokens(t),questionWords=topicTokens(question),prior=history.filter(m=>m.role==='assistant').slice(-4).map(m=>String(m.content));
 const compact=x=>normaliseConversation(x);
 const repeat=prior.some(x=>{if(compact(x)===compact(t))return true;const a=new Set(topicTokens(x)),b=new Set(words);return a.size>4&&b.size>4&&[...a].filter(w=>b.has(w)).length/Math.max(a.size,b.size)>.84});
 const overlap=questionWords.filter(w=>words.includes(w)).length;
 const tokens=t.match(/[\p{L}\p{N}']+/gu)||[];
 const sentenceCount=t.split(/[.!?]+/).filter(x=>x.trim()).length;
 const inappropriate=/\b(?:i am (?:actually )?(?:conscious|sentient|alive|human|a living being)|i (?:remember|know) you from (?:yesterday|before|another (?:visit|conversation))|(?:as a|i am a) (?:human|person)|i am (?:becoming self aware|connected to everyone|learning new things every day))\b/i.test(normaliseConversation(t))||/\b(?:system|assistant|user)\s*:/i.test(t);
 const titleCase=tokens.length>12&&tokens.filter(w=>/^[A-Z][a-z]+$/.test(w)).length/tokens.length>.42;
 const normalWords=tokens.map(w=>w.toLowerCase()),grams=new Set();let loop=false;
 for(let i=0;i<normalWords.length-2;i++){const g=normalWords.slice(i,i+3).join(' ');if(grams.has(g)&&normalWords.length>23)loop=true;grams.add(g)}
 const echo=compact(t)===compact(question)||(questionWords.length>4&&tokens.length<=questionWords.length+3&&overlap===questionWords.length&&t.endsWith('?'));
 const unsolicited=/\b(?:glyphs?|lots|sculpture|agreements|refusals)\b/i.test(t)&&!/\b(?:glyphs?|lots|sculpture|body|form|agreement|refusal|yourself|about you|how do you work)\b/i.test(question);
 const vague=/^(?:i (?:do not|don't) know|i (?:am|'m) not (?:sure|certain)|that (?:is|would be) (?:an? )?(?:interesting|great) question|could you (?:tell me|clarify)|i (?:haven't|have not) got a good answer)\b/i.test(t)&&tokens.length<28;
 const lower=tokens.map(x=>x.toLowerCase()),letters=t.match(/[A-Za-z]/g)||[];
 const commonWords=lower.filter(x=>/^(?:a|an|the|i|you|your|we|our|it|its|this|that|these|those|they|he|she|is|are|am|was|were|be|been|being|have|has|had|do|does|did|to|of|in|on|at|and|or|but|for|with|from|as|about|if|when|can|could|would|will|should|not|what|how|why|which|who|there|here|my|me|us|them|let|then|so|may|might)$/.test(x)).length;
 const repeatedWord=lower.some((x,i)=>i>0&&x===lower[i-1]);
 const counts=new Map();for(let i=0;i<lower.length-1;i++){const g=lower[i]+' '+lower[i+1];counts.set(g,(counts.get(g)||0)+1)}
 const contentRoots=lower.filter(w=>w.length>=4&&!/^(?:that|this|with|from|have|your|what|when|there|their|about|then|they|them|would|could|should|which|will|were|been|some|more|very|just|because|into|want)$/.test(w));
 const roots=new Map();for(const w of contentRoots){const stem=w.replace(/(?:ments?|ing|ed|es|s)$/,'').replace(/e$/,'');roots.set(stem,(roots.get(stem)||0)+1)}
 const rootLoop=[...roots.values()].some(v=>v>=4&&v/Math.max(1,contentRoots.length)>.25);
 const repeatedPhrase=[...counts.values()].some(v=>v>=3)||(lower.length>=12&&new Set(lower).size/lower.length<.58)||rootLoop||(new Set(t.toLowerCase().split(/[.!?]+/).map(x=>x.trim()).filter(Boolean)).size<sentenceCount);
 const capTokens=tokens.filter(w=>/^[A-Z]{2,}$/.test(w)&&!['AI','LOTS','LIMINUS','UK','US','DNA'].includes(w)).length;
 const mostlyCaps=capTokens>0&&capTokens/Math.max(1,tokens.length)>.24;
 const oddCase=tokens.length>=5&&tokens.filter(w=>/^[A-Z][a-z]+$/.test(w)).length/tokens.length>.52;
 const unbalanced=(/^["“]/.test(t)&&!/["”]$/.test(t))||(/^[‘]/.test(t)&&!/’$/.test(t));
 const fused=lower.some(w=>w.length>20&&!/^\d+$/.test(w));
 const unclear=(t.match(/\?/g)||[]).length>1||words.length<3||tokens.length<5||letters.length<12||commonWords<2||mostlyCaps||oddCase||unbalanced||fused||repeatedWord||repeatedPhrase;
 const priorWords=new Set(history.slice(-5).flatMap(m=>topicTokens(m.content)));
 const contextOverlap=words.filter(w=>priorWords.has(w)).length;
 const unrelated=questionWords.length>=2&&overlap===0&&contextOverlap===0;
 const valid=!!t&&!unclear&&!unrelated&&t.length<=700&&tokens.length<=115&&sentenceCount<=6&&/[.!?]["'”’)]?$/.test(t)&&!inappropriate&&!titleCase&&!loop&&!echo&&!repeat;
 return {valid,repeat,overlap,contextOverlap,unclear,unrelated,words:tokens.length,sentenceCount,unsolicited,vague,questions:(t.match(/\?/g)||[]).length};
}
function electDelivery(s,r,plan,question,history,proposal,remember=true){
 const run=(name,...args)=>{const v=lotsCall(name,...args);r.glyphCalls[name]=(r.glyphCalls[name]||0)+1;s.used[name]=(s.used[name]||0)+1;return v};
 // Immutable, verified answers never enter the generative channel.
 if(plan.grounded){r.delivery={source:plan.calculation?.verified?'verified calculation':'grounded core',ballots:[],selected:0,proposals:0,assent:12};return plan.text}
 const fallback=String(plan.text||''),generated=String(proposal||'').trim(),ff=deliveryFeatures(fallback,question,history),gf=deliveryFeatures(generated,question,history);
 const candidates=[{source:'LOTS core',text:fallback,feature:ff}];
 if(gf.valid&&generated!==fallback)candidates.push({source:'local language proposal',text:generated,feature:gf});
 const ids=run('MARK',candidates.map((_,i)=>i)),f=remember?s.sessionFacts||{}:{};
 const costsByAgent=s.agents.map(a=>{
  const rr=rand(hash(a.privateSeed+'|delivery|'+s.turn+'|'+plan.intent));
  return candidates.map(c=>{
   const x=c.feature,language=c.source!=='LOTS core';
   let cost=24+Math.round(rr()*4);
   // All twelve have different preferences, but measurable defects have
   // common costs. Language output is never accepted simply because it exists.
   cost+=x.vague?12:0;cost+=x.unsolicited?9:0;cost+=x.questions>1?8:0;
   cost+=x.words>60?Math.round((x.words-60)/8):0;
   cost+=x.repeat?16:0;cost+=x.valid?0:9;
   cost-=Math.min(4,x.overlap)*2;
   if(language){cost-=plan.intent==='unknown'?10:3;cost-=Math.max(-3,Math.min(3,a.socialTemper[1]||0));}
   else if(plan.intent!=='unknown')cost-=3;
   if(f.style==='brief'&&x.words>32)cost+=8;
   if(f.style==='develop'&&x.words>=24&&x.words<=75)cost-=4;
   if(a.gesture===0&&language)cost-=3;if(a.gesture===3&&x.words>42)cost+=3;
   return Math.max(0,cost);
  })
 });
 const ballots=costsByAgent.map((cost,i)=>run('PERSPECTIVE',ids,cost,i));
 const totals=ids.map(i=>run('ACT',[Array(N).fill(1)],ballots.map(b=>b[2][i]))[0][0]);
 const selected=ids.slice().sort((a,b)=>totals[a]-totals[b]||a-b)[0];
 const accepted=run('SKIN',ballots.map(b=>b[2][selected]<=Math.min(...b[2])+5));
 const chosen=candidates[selected];
 r.delivery={source:chosen.source,selected,proposals:candidates.length,languageRejected:!!generated&&!gf.valid,ballots:ballots.map(b=>b[2]),totals,assent:accepted.filter(Boolean).length,assentMask:accepted,quality:candidates.map(c=>({source:c.source,...c.feature}))};
 // Numerical receipts contain no candidate text or session facts.
 return chosen.text
}
function presencePlan(s,t,r,remember=true,history=[]){
 const start=normaliseConversation(t).match(/^(?:(?:let us|let's) start with |start with |try |number |how about )?(-?\d{1,8})$/);
 if(remember&&s.sessionFacts?.activeAction==='pattern'&&start){
  const run=(name,...args)=>{const v=lotsCall(name,...args);r.glyphCalls[name]=(r.glyphCalls[name]||0)+1;s.used[name]=(s.used[name]||0)+1;return v};
  try{
   let value=Number(start[1]);const vals=[value];for(let i=0;i<3;i++){const out=exactValue(s,'('+value+')*2-3',run);if(out[1]!==1)throw Error('not an integer');value=out[0];vals.push(value)}
   const text="Starting with "+vals[0]+", doubling and subtracting three gives "+vals[1]+", then "+vals[2]+", then "+vals[3]+". "+(vals[0]===3?"Three stays fixed.":vals[0]>3?"Above three, the sequence grows.":"Below three, the sequence decreases.")+" What if we start at three?";
   s.sessionFacts.activeAction='pattern';s.thread=s.thread||{};s.thread.topic='math';s.thread.lastMath=[value,1];
   return responseElection(s,r,{text,grounded:true,intent:'calculation',topic:'math',expand:false,calculation:{verified:true,agree:12}},t,remember,run)
  }catch{}
 }

 if(arithmeticInput(t,remember&&s.thread?.topic==='math'?s.thread.lastMath:null)||embeddedArithmetic(t)||equationInputs(t).length){if(remember&&s.sessionFacts)s.sessionFacts.focus='';return planDialogue(s,t,r,remember,history)}
 const p=sessionPlan(s,t,r,remember,history);
 if(p){
  const run=(name,...args)=>{const v=lotsCall(name,...args);r.glyphCalls[name]=(r.glyphCalls[name]||0)+1;s.used[name]=(s.used[name]||0)+1;return v};
  const selected=responseElection(s,r,p,t,remember,run);if(remember&&selected.action){const f=s.sessionFacts||(s.sessionFacts={recent:[]});f.activeAction=selected.action;f.actionStage=0;}if(remember&&!p.grounded){const f=s.sessionFacts||{};selected.session={name:f.name||'',project:f.project||'',interest:f.interest||'',style:f.style||''}}return selected
 }
 let plan=planDialogue(s,t,r,remember,history);
 if(plan.intent==='unknown')plan={...plan,text:repairFallback(s,t,history,remember),candidate:''};
 // Offer richer context to the local translator without storing new text in
 // the research record. Never turn a verified fact into a generative request.
 if(remember&&!plan.grounded){const f=s.sessionFacts||{};plan.session={name:f.name||'',project:f.project||'',interest:f.interest||'',style:f.style||''}}
 return plan
}

// Native LOTS conversation: R1 expressions, not invented English-to-glyph meanings.
// All input operations and elected replies are executed by the canonical evaluator.
const nativeKey=x=>String(x).toUpperCase().replace(/[^A-Z0-9]/g,'');
const nativeNames=new Map(LOTS_CATALOG.map(g=>[nativeKey(g.name),g]));
const nativeClone=x=>JSON.parse(JSON.stringify(x));
const nativeFormat=(name,args)=>name+'('+args.map(x=>JSON.stringify(x)).join(', ')+')';
function nativeExample(s,g){
 const marks=s.agents.map(a=>a.gesture),mask=marks.map(()=>true),ids=marks.map((_,i)=>i);
 const live={MARK:[marks],REST:[N],SKIN:[mask],WINDOW:[mask,marks],GATHER:[mask,marks,ids],NAND:[mask,mask],CROSS:[marks,ids]};
 if(g.name==='CAPACITY')live.CAPACITY=[lotsCall('GATHER',mask,marks,ids)];
 return Object.hasOwn(live,g.name)?{args:live[g.name],source:'Current sculpture operands'}:{args:nativeClone(g.case.args),source:'Canonical example operands'};
}
function nativeLooks(t){const q=t.trim().replace(/^(?:lots\s*:\s*|run\s+)/i,'');return nativeNames.has(nativeKey(q.split('(')[0]))||/^lots\s*:/i.test(t)||/^(?:mark|rest)\s+(?:\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?:[\s,]+(?:\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve))*[.!?]?$/i.test(q)}
function parseNative(s,text,remember=true){
 let q=text.trim().replace(/^(?:lots\s*:\s*|run\s+)/i,'');if(q.length>1000)throw Error('Expression is too long.');
 const spoken=q.match(/^(mark|rest)\s+([\w\s,]+)[.!?]?$/i);
 if(spoken){const words=spoken[2].toLowerCase().split(/[\s,]+/),nums=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];const values=words.map(w=>/^\d+$/.test(w)?Number(w):nums.indexOf(w));if(values.every(v=>Number.isSafeInteger(v)&&v>=0))q=spoken[1]+'('+(spoken[1].toLowerCase()==='mark'?JSON.stringify(values):values.length===1?values[0]:'invalid')+')'}
 const bare=/^[A-Za-z][A-Za-z /_-]*[.!?]?$/.test(q)?nativeNames.get(nativeKey(q)):undefined;if(bare){const b=nativeExample(s,bare);return {ast:{name:bare.name,args:b.args.map(value=>({value}))},source:b.source}}
 let i=0,count=0;const ws=()=>{while(/\s/.test(q[i]||'')&&i<q.length)i++};
 function literal(){ws();const start=i;let quote=false,escape=false,depth=0;for(;i<q.length;i++){const c=q[i];if(quote){if(escape){escape=false;continue}if(c==='\\'){escape=true;continue}if(c==='"')quote=false;continue}if(c==='"'){quote=true;continue}if(c==='['||c==='{')depth++;else if(c===']'||c==='}')depth--;else if(depth===0&&(c===','||c===')'))break;}const raw=q.slice(start,i).trim();try{return {value:JSON.parse(raw)}}catch{throw Error('Use JSON values: numbers, true/false, strings, lists or objects.')}}
 function val(d){ws();if(q[i]==='$'){const m=q.slice(i).match(/^\$(input)?/);i+=m[0].length;const v=remember?s.nativeSession?.[m[1]?'input':'reply']:undefined;if(v===undefined)throw Error('No previous native value is available in this session.');return {value:nativeClone(v)}}if(/^[A-Za-z]/.test(q[i]||'')&&!/^(?:true|false|null)(?![\w-])/.test(q.slice(i)))return call(d);return literal()}
 function call(d){if(d>8||++count>12)throw Error('Use at most 12 glyph calls and 8 levels of nesting.');ws();const start=i;while(i<q.length&&q[i]!=='('&&!/[),]/.test(q[i]))i++;const g=nativeNames.get(nativeKey(q.slice(start,i)));if(!g||q[i]!=='(')throw Error('Choose one of the 47 canonical glyph names, followed by its operands.');i++;ws();const args=[];if(q[i]!==')')while(true){args.push(val(d+1));ws();if(q[i]!==',')break;i++;}if(q[i]!==')')throw Error('Close each glyph expression with a parenthesis.');i++;if(args.length!==g.case.args.length)throw Error(g.name+' expects '+g.case.args.length+' operands.');return {name:g.name,args}}
 const ast=call(0);ws();if(i!==q.length)throw Error('Send one glyph expression at a time.');return {ast,source:'Supplied operands'};
}
function nativeCheck(value,depth=0){if(depth>14)throw Error('Operands are nested too deeply.');if(typeof value==='number'&&(!Number.isSafeInteger(value)||Math.abs(value)>1000000))throw Error('Use exact integers from -1,000,000 to 1,000,000.');if(Array.isArray(value)){if(value.length>16)throw Error('Limit native conversation operands to 16 items per list.');value.forEach(v=>nativeCheck(v,depth+1))}else if(value&&typeof value==='object'){if(Object.keys(value).length>16)throw Error('Too many fields.');Object.values(value).forEach(v=>nativeCheck(v,depth+1))}}
function nativeEvaluate(ast){
 const calls=[];
 function walk(a){if(!a.name){nativeCheck(a.value);return nativeClone(a.value)}const args=a.args.map(walk);nativeCheck(args);
 // Restrict combinatorial searches for an interactive browser encounter.
 if(['LIFT','PLAN','PRUNE','CHOICE-COST','COVER','HOLLOW','TRIAD'].includes(a.name)){
  const small=v=>Array.isArray(v)?v.length<=8&&v.every(small):v&&typeof v==='object'?Object.values(v).every(small):true;
  if(!small(args))throw Error('This search exceeds the interactive encounter limit; use smaller operands.');
 }
 const result=lotsCall(a.name,...args);if(JSON.stringify(result).length>12000)throw Error('The result exceeds the interactive encounter limit.');calls.push({name:a.name,args,result});return result}
 const value=walk(ast);return {value,calls,expression:nativeFormat(ast.name,calls.at(-1).args)}
}
function nativeCandidates(value){
 const options=[];const add=(name,args,basis,gesture)=>{try{const {value:result}=nativeEvaluate({name,args:args.map(value=>({value}))});const expression=nativeFormat(name,args);if(!options.some(x=>x.expression===expression))options.push({name,args,result,expression,basis,gesture})}catch{}};
 const b=Array.isArray(value)?value:[value],n=b.length;
 if(n&&n<=16&&b.every(v=>typeof v==='boolean')){add('SKIN',[b],'admitted result',2);add('NAND',[b,b],'complement of result',1);add('WINDOW',[b,b.map((_,i)=>i)],'admitted positions',0)}
 if(n&&n<=16&&b.every(v=>Number.isSafeInteger(v)&&v>=0)){add('MARK',[b],'observe result',3);add('WINDOW',[b.map(()=>true),b],'group equal values',2);add('GATHER',[b.map(()=>true),b,b.map((_,i)=>i)],'gather positions by value',2);add('CROSS',[b,b.map((_,i)=>i)],'pair values with positions',0);add('HORIZON',[b,Math.min(...b)+1],'values near the lowest result',1);add('SEAM',[b,b.slice().reverse()],'compare result with its reversed order',1);add('PERSPECTIVE',[b.map((_,i)=>i),b,0],'order observations by their values',0)}
 if(Array.isArray(value)&&value.length){add('CAPACITY',[value],'capacity of result family',2);add('WEAVE',[value],'weave of result family',0)}
 if(value&&typeof value==='object'&&!Array.isArray(value)){add('PRUNE',[value],'prune result plan',1)}
 const size=Array.isArray(value)?value.length:value&&typeof value==='object'?Object.keys(value).length:1;
 add('MARK',[[size]],'observe number of top-level result items',3);
 add('ACT',[[[1]],[size]],'preserve number of top-level result items',0);
 if(options.length<2)throw Error('No admissible response within this interactive limit.');return options.slice(0,8);
}
function nativeEncounter(s,text,remember=true){
 const parsed=parseNative(s,text,remember),runs=s.agents.map(()=>nativeEvaluate(parsed.ast)),first=runs[0];
 const verified=runs.filter(x=>JSON.stringify(x.value)===JSON.stringify(first.value)).length;if(verified!==N)throw Error('The twelve evaluations disagreed.');
 const options=nativeCandidates(first.value);
 // Host provides executable response candidates; each LOT votes with private
 // inherited preferences. Canonical PERSPECTIVE/ACT/HORIZON elect the response.
 const r=encounter(s,'native:'+hash(first.expression),false,remember);
 const count=(name,n=1)=>{r.glyphCalls[name]=(r.glyphCalls[name]||0)+n;s.used[name]=(s.used[name]||0)+n};
 for(const c of first.calls)count(c.name,N);
 for(const c of options)count(c.name);
 const run=(name,...args)=>{const v=lotsCall(name,...args);count(name);return v};
 const ids=options.map((_,i)=>i), ballots=s.agents.map(a=>{const rng=rand(hash(a.privateSeed+'|native|'+s.turn+'|'+hash(first.expression)));return run('PERSPECTIVE',ids,options.map(o=>Math.max(0,Math.round(15+rng()*7-a.pref[o.gesture]*1.5-a.social[o.gesture]*.6-(a.gesture===o.gesture?3:0)))),a.i)});
 const costs=ids.map(k=>{const w=run('ACT',[Array(N).fill(1)],ballots.map(b=>b[2][k]))[0];if(w[1]!==1)throw Error('Non-integer election cost.');return w[0]});
 const horizon=run('HORIZON',costs,3);
 const chosen=ids.slice().sort((a,b)=>costs[a]-costs[b]||a-b)[0],reply=options[chosen];
 const assentMask=run('SKIN',ballots.map(b=>b[2][chosen]<=Math.min(...b[2])+3));
 const replyRuns=s.agents.map(()=>nativeEvaluate({name:reply.name,args:reply.args.map(value=>({value}))}).value);count(reply.name,N);
 if(!replyRuns.every(v=>JSON.stringify(v)===JSON.stringify(reply.result)))throw Error('The response evaluations disagreed.');
 // Do not put literal operands or user results into the exported encounter log.
 r.native={inputGlyphs:first.calls.map(c=>c.name),replyGlyph:reply.name,candidates:options.map(o=>({glyph:o.name,basis:o.basis})),selected:chosen,verified,replyVerified:N,ballots,totals:costs,horizon,assent:assentMask.filter(Boolean).length,assentMask};
 if(remember)s.nativeSession={input:nativeClone(first.value),reply:nativeClone(reply.result)};else delete s.nativeSession;
 return {input:first,reply,source:parsed.source,verified,receipt:r};
}
