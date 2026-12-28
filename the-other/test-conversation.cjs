/* Offline fixture tests: models/voice hardware are not exercised. */
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const c=vm.createContext({console});
vm.runInContext(['r1-runtime.js','collective.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n')+';globalThis.api={newState,encounter,presencePlan,electDelivery,lotsSelfTest,deliveryFeatures};',c);
const a=c.api;
let turns=0,exact=0;
function encounterUser(seed){
 const s=a.newState(seed);a.encounter(s,'birth',true);const history=[];
 return {s,ask(q,proposal='',remember=true){
  history.push({role:'user',content:q});
  const r=a.encounter(s,q,false,remember),p=a.presencePlan(s,q,r,remember,history),text=a.electDelivery(s,r,p,q,history,proposal,remember);
  history.push({role:'assistant',content:text});if(remember&&s.sessionFacts)s.sessionFacts.lastExchange=text;
  turns++;return {p,text,r};
 }}
}
const rejected=['ACTION.','Fact.','Hey there there there again this time.','"I Haven\'t Repeat Yourself."','"Siri canyourepeatthismoment?"','Ablese se comunicating.','My example shows me a measured breathing process that is a measured fact. Measured fact. A measurement of reality. Measuring fact.','If you want me to bluff? If you want to know if something can be blued?'];
for(const x of rejected)assert(!a.deliveryFeatures(x,'Can you explain what you are measuring?',[]).valid,x);
const actions=new Set();
for(let seed=1;seed<=5;seed++){
 const {s,ask}=encounterUser(seed);
 let x=ask('I had a wonderful day because I went walking in the woods and had a bowl of soup and then made an artwork.');
 assert.equal(x.p.intent,'experience');assert(/walk|outside|outdoors|soup|meal|work|creat|wood/i.test(x.text));assert.equal(x.r.cognition.ballots.length,12);
 x=ask("Yes I'm just really happy to be here");assert.equal(x.p.intent,'social');const previous=x.text;
 assert.equal(ask('Can you repeat yourself',rejected[0]).text,previous);
 assert.equal(ask('Can you say that again?',rejected[2]).text,previous);
 for(const [q,n] of [['1+1',2],['2+2',4],['4+4',8],['8+8',16],['16+16',32],['32+32',64],['64-3',61]]){
  x=ask(q,'The answer is 999.');assert(x.p.calculation?.verified);assert(x.text.includes('is '+n));exact++;
 }
 x=ask('Your mass is amazing',rejected[6]);assert.equal(x.p.intent,'compliment');assert(/maths|arithmetic/.test(x.text));
 x=ask('What are you thinking right now?',rejected[0]);assert.equal(x.p.intent,'initiative');assert(s.sessionFacts.activeAction);actions.add(s.sessionFacts.activeAction);
 x=ask('What kind of action?',rejected[1]);assert.equal(x.p.intent,'action followup');assert(x.text.length>35);
 const last=x.text;x=ask('Did you just say rude?',rejected[2]);assert(x.text.includes(last));assert(x.text.startsWith('No'));
 x=ask('You can bluff if you want',rejected.at(-1));assert(x.text.includes('fact'));
 x=ask('Can you repeat yourself','ACTION.',false);assert(x.text.includes('context is off'));
}
const {s,ask}=encounterUser(123);
ask('Hello');s.sessionFacts.activeAction='pattern';
let x=ask('Start with 7');assert(x.p.calculation.verified);assert(x.text.includes('11, then 19, then 35'));exact++;
assert(a.lotsSelfTest().passed===47);
console.log(JSON.stringify({passed:true,turns,exactVerified:exact,rejectedProposalFixtures:rejected.length,canonicalGlyphChecks:47,actions:[...actions]},null,2))
