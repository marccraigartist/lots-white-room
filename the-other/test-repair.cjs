const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
for(const f of ['r1-runtime.js','collective.js'])vm.runInThisContext(fs.readFileSync(path.join(__dirname,f),'utf8'));
const transcript=[
 ['What is you using that is making it so that you can work','self knowledge'],
 ['Tell me how you work','self knowledge'],
 ['Tell me how you work','self knowledge'],
 ['Can you explain how you function','self knowledge'],
 ['No','self repair'],['Everything','self repair'],['You have got everything wrong','repair'],
 ['Have you been drinking brandy','banter'],['Tell me something about a joke','joke'],
 ['What is your name','name'],['And what makes you function','self knowledge'],
 ['What is 1+1','calculation',2],['What is 2+22','calculation',24],
 ['What is three minus the power of seven','calculation clarification'],
 ['What is 7-8','calculation',-1],['You up to','initiative'],
 ['Can you hear me','self knowledge'],['No','self repair'],['Answer thing','self repair'],
 ['Can you say something','initiative']
];
let turns=0,verified=0;
function boot(seed){const s=newState(seed);encounter(s,'birth',true,true);const history=[];return{ask(q,remember=true){history.push({role:'user',content:q});const r=encounter(s,q,false,remember),p=presencePlan(s,q,r,remember,history),text=electDelivery(s,r,p,q,history,'',remember);history.push({role:'assistant',content:text});if(remember&&s.sessionFacts){s.sessionFacts.lastExchange=text;s.sessionFacts.lastQuestion=text.includes('?')?text:''}turns++;assert(r.cognition.ballots.length===12);return {p,text,r}},s}}
for(let seed=1;seed<=12;seed++){
 const {ask}=boot(seed);const replies=[];
 for(const [q,intent,n] of transcript){
  const x=ask(q);assert.equal(x.p.intent,intent,q+' -> '+x.text);
  assert(!/may have misheard|put it another way|didn't quite follow/i.test(x.text),q);
  if(typeof n==='number'){assert(x.p.calculation.verified);assert(x.text.includes('is '+n+'.'));verified++}
  if(q==='Can you hear me')assert(/message reached me|received your words/.test(x.text));
  if(q==='Everything')assert(x.text.includes('repeating'));
  replies.push(x.text)
 }
 assert.equal(new Set(replies.slice(0,7)).size,7,'repetitious self-description');
}
const {ask,s}=boot(13);
for(const q of ['What powers you?', 'How do you operate?', 'What makes you tick?', 'Explain your architecture', 'What software are you using?', 'Describe the way you function.'])assert.equal(ask(q).p.intent,'self knowledge',q);
assert.equal(ask('glyphs').p.topic,'language');
assert.equal(ask('Why?').p.intent,'self followup');
assert.equal(ask('How do you remember things?').p.topic,'memory');
assert.equal(ask('How do you choose your personality?').p.topic,'personality');
assert.equal(ask('What is the capital of Chile?').p.intent,'unknown');
assert(!/misheard|put it another way/.test(ask('What is the capital of Chile?').text));
assert(ask('three to the power of seven').text.includes('2187'));verified++;
assert.equal(ask('Can you hear me?',false).p.intent,'self knowledge');
assert.equal(lotsSelfTest().passed,47);
console.log(JSON.stringify({turns,transcriptRepeats:12,transcriptLength:20,exactArithmeticVerified:verified,canonicalGlyphChecks:47,success:true},null,2));
