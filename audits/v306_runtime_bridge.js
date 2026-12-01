/* Materialized only into an isolated synthetic loopback copy of actual v306.
 * This is a partial integration, not a cutover. No live source import.
 * All unsupported legacy writes fail closed after explicit activation.
 */
(() => {
 'use strict';
 if(location.hostname!=='127.0.0.1'||location.protocol!=='http:'||
    new URLSearchParams(location.search).get('mk306_runtime')!=='synthetic'||
    sessionStorage.getItem('mk306_runtime_fixture')!=='synthetic')return;
 // A mathematical zero has no direction in a Cartesian vector or line
 // coefficient. Project only these known generated model families, before
 // the lossless question codec. Do not repair arbitrary stored values.
 const geometryZeroCounts={vectors:0,lines:0,quadratic:0};
 function mathematicalZero(obj,key,family){
   if(!obj||Object.getPrototypeOf(obj)!==Object.prototype)return;
   const descriptor=Object.getOwnPropertyDescriptor(obj,key);
   if(descriptor&&Object.hasOwn(descriptor,'value')&&Object.is(descriptor.value,-0)){
     Object.defineProperty(obj,key,{...descriptor,value:0});geometryZeroCounts[family]++;
   }
 }
 function projectGeneratedGeometry(id,question){
   if(id==='g6:parallel_perpendicular'){
     const vectors=question?.visual?.data?.vectors;
     if(Array.isArray(vectors))for(const vector of vectors)for(const axis of ['x','y'])mathematicalZero(vector,axis,'vectors');
   }
   if(id==='g8:linear_system_graphical'){
     const model=question?.audit?.model;
     for(const line of [model?.e1,model?.e2])for(const coefficient of ['a','b','c'])mathematicalZero(line,coefficient,'lines');
   }
   if(['g8:quadratic_discriminant_formula','g8:quadratic_roots_cases','g8:vieta_theorem'].includes(id)&&question?.audit?.model){
     mathematicalZero(question.audit.model,'b','quadratic');
   }
   return question;
 }
 const previousFreshQuiz=freshQuiz;
 freshQuiz=function(id,...args){return projectGeneratedGeometry(String(id),previousFreshQuiz.call(this,id,...args))};
 const previousG8Question=window.makeG8Question;
 if(typeof previousG8Question==='function')window.makeG8Question=function(id,...args){
   const key=String(id).startsWith('g8:')?String(id):'g8:'+String(id);
   return projectGeneratedGeometry(key,previousG8Question.call(this,id,...args));
 };
 window.mk306GeometryZeroCounts=()=>({...geometryZeroCounts});
 const api=window.mk306SyntheticIdb,clone=x=>structuredClone(x);
 const fail=code=>Object.assign(new Error(code),{code});
 let db,commit,profileCommit,active=false,blocked=false,epoch=null,selected=null,tail=Promise.resolve(),lastError=null,legacyAttempts=0,source=null,sequence=0,lastCommitted=null;
 let learningBusy=false;
 const cache=new Map(),names=new Map(),pending=new Map();
 const rawSource=()=>JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]));
 const authorityName='matkvest-v306-idb-synthetic-audit-v1';
 const digest=async raw=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))].map(x=>x.toString(16).padStart(2,'0')).join('');
 const deny=()=>{legacyAttempts++;throw fail('LEGACY_WRITE_DISABLED_IN_SYNTHETIC_RUNTIME')};
 function assertSource(){
   if(!active||blocked)throw fail('RUNTIME_BLOCKED');
   if(rawSource()!==source){blocked=true;throw fail('HISTORICAL_SOURCE_CHANGED')}
 }
 function project(id){
   const rec=cache.get(id);if(!rec)throw fail('UNKNOWN_PROFILE');
   const next=Object.create(null);
   for(const [key,name] of names)next[name]=clone(cache.get(key).profile);
   profiles=next;currentProfile=names.get(id);state={...EMPTY_STATE,...clone(rec.profile)};
   mk305LocalProfiles=clone(next);selected=id;
 }
 // Ordinary school quiz admission comes from the actual published catalog.
 // Written/column/table, mix, quick and review kinds have separate lifecycles
 // and are not admitted by this ordinary reducer.
 const ordinaryCatalogs={1:()=>g1AllTopics(),2:()=>g2AllTopics(),3:()=>g3AllTopics(),4:()=>TOPICS,5:()=>g5AllTopics(),6:()=>g6AllTopics(),7:()=>g7AllTopics(),8:()=>g8AllTopics()};
 function topicSpec(grade,id){
   if(!Number.isInteger(grade)||!Object.hasOwn(ordinaryCatalogs,grade)||typeof id!=='string'||!id)return null;
   if(/^g[1-8]:/.test(id)&&!id.startsWith('g'+grade+':'))return null;
   const raw=rawCourseId(id),key=grade===4?raw:'g'+grade+':'+raw,kind=grade===4?'quiz':'g'+grade+'quiz';
   const rows=ordinaryCatalogs[grade]().filter(t=>rawCourseId(t.id)===raw);
   if(rows.length!==1)return null;
   const t=rows[0];
   // In the actual legacy entry points G1/G2/G6/G7/G8, every ready
   // catalog row is opened by startG*QuizStage -> openG*Quiz. rendererType
   // labels describe the visual within that quiz, not a separate writer.
   // G3 dispatches written arithmetic explicitly; G4 has separate column/table.
   if(t.implemented===false||t.status==='pending'||t.rendererType==='pending'||grade===3&&g3WrittenMode(raw)||grade===4&&['column','table'].includes(raw)||grade===5&&raw==='fraction_mix')return null;
   return {grade,topicId:raw,key,kind};
 }
 const mixStage={name:'Микс дробей',ico:'🎲',count:12,need:9,desc:'12 разных заданий по обыкновенным дробям'};
 const stageFor=b=>b.kind==='g5mix'?mixStage:STAGES[b.stageIndex];
 function schoolSpec(grade,id){
   if(grade===5&&['fraction_mix','g5:fraction_mix'].includes(id))return {grade:5,topicId:'fraction_mix',key:'g5:fraction_mix',kind:'g5mix'};
   const ordinary=topicSpec(grade,id);if(ordinary)return ordinary;
   if(typeof id!=='string'||(/^g[1-8]:/.test(id)&&!id.startsWith('g'+grade+':')))return null;
   const raw=rawCourseId(id);
   if(grade===3&&Object.hasOwn(G3_WRITTEN_MODES,raw)){
     const row=g3InfoById('g3:'+raw);if(!row||row.implemented===false||row.status==='pending')return null;
     return {grade,topicId:raw,key:'g3:'+raw,kind:'g3column',taskMode:G3_WRITTEN_MODES[raw]};
   }
   if(grade===4&&raw==='table')return {grade,topicId:raw,key:raw,kind:'table'};
   if(grade===4&&/^column:(add|sub|mul|div)$/.test(raw))return {grade,topicId:raw,key:raw,kind:'column',taskMode:raw.split(':')[1]};
   return null;
 }
 const isColumn=b=>b?.kind==='column'||b?.kind==='g3column';
 const isWritten=b=>isColumn(b)||b?.kind==='table';
 const knownLearning=b=>{const t=b&&schoolSpec(b.grade,b.topicId);return !!t&&t.key===b.key&&t.kind===b.kind};
 const ownedLearning=record=>['g5-fraction-v1','ordinary-quiz-v1','school-written-v1'].includes(record?.learningMode);
 const solvedField=b=>b?.kind==='table'?'tableSolved':isColumn(b)?'columnSolved':'answered';
 const penaltyField=b=>b.kind==='table'?'tablePenalty':isColumn(b)?'columnPenalty':'quizPenalty';
 const settled=d=>!!d?.values?.[solvedField(d.values.block)];
 const exerciseId=b=>b?.kind==='table'?'tstage':isColumn(b)?'stage':'qstage';
 const feedbackId=b=>b?.kind==='table'?'tfb':isColumn(b)?'fb':'qfb';
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function inLearningContext(p,b,fn){
   const oldState=state,oldBlock=blockSession,oldQid=qid;
   state=p;blockSession=b;qid=b.key;
   try{return fn()}finally{state=oldState;blockSession=oldBlock;qid=oldQid}
 }
 function syncLearningAttempt(p,b){
   p.activeAttempt={id:b.attemptId,key:b.key,kind:b.kind,stageIndex:b.stageIndex,grade:b.grade,topicId:b.topicId,startedAt:b.startedAt,total:b.total,done:b.done,correct:b.correct,title:attemptTitle(b.key),stageName:stageFor(b).name,status:b.finished?'finishing':'active',errorXpEarned:0,errorCoinsEarned:0,practiceXpEarned:0,practiceCoinsEarned:0,practiceMode:null,controlXpEarned:0,controlCoinsEarned:0,controlBonusXp:0,controlGradeChoice:null,items:clone(b.items),currentItem:clone(b.currentItem)};
 }
 function makeLearningQuestion(p,b){
   const before=new Set(b.usedSignatures);
   const generated=inLearningContext(p,b,()=>freshQuiz(b.key));
   const {question,mode,omissions}=window.mk306QuestionCodec.encodeGeneratedQuestion(generated);
   if(!window.mk306QuestionCodec.modes.includes(mode)||!question._signature||before.has(question._signature)){
     console.error('V306_GENERATOR_REJECTED',JSON.stringify({mode,signature:question?._signature,duplicate:before.has(question?._signature),topic:b.key,done:b.done}));
     throw fail('QUESTION_GENERATION_FAILED');
   }
   if(omissions.length)console.log('V306_QUESTION_WIRE_OPTIONALS',JSON.stringify({mode,paths:omissions}));
   const signature=question.sig||question._signature;
   b.currentItem={itemId:newAttemptItemId(),index:b.items.length+1,startedAt:Date.now(),checks:[],finalCorrect:false,firstTry:false,skipped:false,kind:'quiz',label:quizTitleForId(b.key),prompt:quizAttemptPrompt(question),correctAnswer:correctChoicePlain(question),correctAnswerHtml:question.correctHtml||null,answerMode:mode,explanation:question.ex||'',grade:b.grade,topicId:b.topicId,sourceTopicId:question.sourceTopicId||b.topicId,questionSignature:signature,questionSubtype:g3QuestionSubtype(question)||null,rewardState:mk855NewRewardState(signature)};
   b.lastAnswerReward={xp:0,coins:0,bonus:''};
   return clone(question);
 }
 function fieldsFor(question,grade,raw={},ok=false,bad=false){
   const mode=question.answerMode??'choice',field=(key,value)=>({key,value,good:ok,ok:false,bad});
   if(mode==='choice')return [];
   if(mode==='coordinate')return [field('quizInputX',raw.x||''),field('quizInputY',raw.y||'')];
   if(mode==='remainder')return [field('quizInputQ',raw.q||''),field('quizInputR',raw.r||'')];
   if(mode!=='fraction'||![5,6].includes(grade))return [field('quizInput',typeof raw==='string'?raw:'')];
   const den=question.stage18FixedDenominator;
   return [['quizFracWhole',raw.whole||''],['quizFracNum',raw.numerator||''],['quizFracDen',raw.denominator||String(den||'')]].map(([key,value])=>field(key,value));
 }
 function evaluateLearningAnswer(question,raw){
   const mode=question.answerMode??'choice';
   if(mode==='choice'){
     if(!Number.isSafeInteger(raw)||raw<0||raw>=question.choices.length)throw fail('INVALID_ANSWER');
     const picked=question.choices[raw],correct=question.choices.find(c=>String(c.key)===String(question.ans));
     const studentText=String(choicePlain(picked)),correctText=String(choicePlain(correct)),ok=String(picked.key)===String(question.ans);
     return {valid:true,ok,studentText,studentHtml:esc(studentText),correctText,correctHtml:question.correctHtml||esc(correctText),detail:'Выбрано: '+studentText+'; правильный ответ: '+correctText};
   }
   const bounded=v=>typeof v==='string'&&v.length<=100;
   if(mode==='fraction'&&stage18UsesFractionBoxes(question)){
     if(!raw||Object.keys(raw).sort().join(',')!=='denominator,numerator,stage18Fraction,whole'||raw.stage18Fraction!==true||!['whole','numerator','denominator'].every(k=>bounded(raw[k]))||question.stage18FixedDenominator&&raw.denominator!==String(question.stage18FixedDenominator))throw fail('INVALID_ANSWER');
   }else if(mode==='coordinate'||mode==='remainder'){
     const keys=mode==='coordinate'?['x','y']:['q','r'];
     if(!raw||Object.keys(raw).sort().join(',')!==keys.join(',')||!keys.every(k=>bounded(raw[k])))throw fail('INVALID_ANSWER');
   }else if(!bounded(raw)||!raw.trim())throw fail('INVALID_ANSWER');
   return quizInputEvaluation(question,raw);
 }
 function writtenCells(t,operation){
   const model=columnExerciseModel(t,operation);
   const fields=[...model.rows.flatMap(row=>row.cells),...(model.division?.quotient||[])].filter(c=>c.field).map(c=>({key:c.row+':'+c.col,row:c.row,col:c.col,expected:String(c.expected??''),optional:c.className.split(' ').includes('mark-in')}));
   if(!fields.length||fields.length>200||new Set(fields.map(c=>c.key)).size!==fields.length)throw fail('INVALID_WRITTEN_MODEL');
   return fields;
 }
 function makeSchoolExercise(p,b){
   if(!isWritten(b))return makeLearningQuestion(p,b);
   const before=new Set(b.usedSignatures);
   const model=inLearningContext(p,b,()=>{
     if(b.kind==='table')return freshCandidate(tableCandidate,tableSignature,160);
     const oldMode=mode;mode=b.taskMode;
     try{return freshCandidate(generateColumnTask,t=>b.kind==='g3column'?g3ColumnSignature(b.key,t):columnSignature(t))}
     finally{mode=oldMode}
   });
   const signature=model?._signature;
   if(!signature||before.has(signature))throw fail('QUESTION_GENERATION_FAILED');
   const table=b.kind==='table',answer=String(table?model.a*model.b:model.ans);
   if(!table)writtenCells(model,b.taskMode);
   const prompt=table?model.a+' × '+model.b+' = ?':model.a+' '+(b.taskMode==='div'?':':model.op)+' '+model.b;
   const explanation=table?model.a+' × '+model.b+' = '+answer+'. Проверка делением: '+answer+' ÷ '+model.b+' = '+model.a+'.':b.kind==='g3column'?g3ColumnExplanation(model,b.taskMode):g4ColumnExplanation(model,b.taskMode);
   b.currentItem={itemId:newAttemptItemId(),index:b.items.length+1,startedAt:Date.now(),checks:[],finalCorrect:false,firstTry:false,skipped:false,kind:b.kind,label:table?'Таблица умножения':attemptTitle(b.key),prompt,correctAnswer:answer,correctAnswerHtml:esc(answer),explanation,grade:b.grade,topicId:b.topicId,sourceTopicId:b.topicId,questionSignature:signature,rewardState:mk855NewRewardState(signature),...(table?{}:{taskMode:b.taskMode})};
   b.lastAnswerReward={xp:0,coins:0,bonus:''};return model;
 }
 function writtenAnswer(d,raw){
   const v=d.values,b=v.block;
   if(b.kind==='table'){
     if(typeof raw!=='string'||raw.length>100||!raw.trim())return {valid:false};
     const studentText=raw.trim(),correctText=String(v.ta*v.tb),ok=Number(studentText)===v.ta*v.tb;
     return {valid:true,ok,studentText,studentHtml:esc(studentText),correctText,correctHtml:esc(correctText),details:ok?[]:['Введено '+studentText+', нужно '+correctText],fields:[{key:'fin',value:raw,good:false,ok:false,bad:false}]};
   }
   const fields=writtenCells(v.task,v.mode);
   if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==fields.length||!fields.every(c=>Object.hasOwn(raw,c.key)&&typeof raw[c.key]==='string'&&raw[c.key].length<=1&&(c.optional||raw[c.key].trim())))return {valid:false};
   const details=[],view=fields.map(c=>{
     const value=raw[c.key],filled=!(c.optional&&value===''),right=value===c.expected;
     if(filled&&!right)details.push(rowHumanName(c.row)+': '+(value||'пусто')+' → нужно '+(c.expected||'пусто'));
     return {key:c.key,value,good:false,ok:filled&&right,bad:filled&&!right};
   });
   const studentText=fields.filter(c=>c.row===(v.mode==='div'?'quot':'final')).sort((a,b)=>a.col-b.col).map(c=>raw[c.key]).join('');
   const correctText=String(v.task.ans);return {valid:true,ok:!details.length,studentText,studentHtml:esc(studentText),correctText,correctHtml:esc(correctText),details,fields:view};
 }
 function buildLearningDraft(p,b,question){
   const written=isWritten(b),table=b.kind==='table';
   const fields=written?(table?[{key:'fin',value:'',good:false,ok:false,bad:false}]:writtenCells(question,b.taskMode).map(c=>({key:c.key,value:'',good:false,ok:false,bad:false}))):fieldsFor(question,b.grade);
   return {schema:2,profileId:p.profileId,mode:'block',attemptId:b.attemptId,key:b.key,stage:b.stageIndex,updatedAt:Date.now(),title:attemptTitle(b.key),view:{fields,wrongChoices:[],message:''},values:{block:b,qid:b.key,q:written?null:question,answered:false,quizPenalty:false,mode:isColumn(b)?b.taskMode:'add',task:isColumn(b)?question:null,columnSolved:false,columnPenalty:false,ta:table?question.a:0,tb:table?question.b:0,tableSolved:false,tablePenalty:false,errorWorkGradeFilter:'all',errorWorkStatusFilter:'active',errorWorkTopicFilter:null,weakGradeFilter:'all',weakStatusFilter:'all',controlSetupGrade:4,controlSetupCount:10}};
 }
 function reduceLearning(record,op){
   const p=record.profile,pl=op.payload;
   if(op.type==='learning.start'){
     const spec=schoolSpec(pl.grade,pl.topic);
     if(Object.keys(pl).sort().join(',')!=='attemptId,grade,stageIndex,topic'||!spec||pl.topic!==spec.topicId||!Number.isInteger(pl.stageIndex)||pl.stageIndex<0||pl.stageIndex>2||p.activeAttempt||record.draft||record.learningMode)throw fail('LEARNING_START_NOT_ALLOWED');
     if(pl.stageIndex>0&&!progressStagePassed(p.courseProgress?.[courseKey(spec.key)],pl.stageIndex-1))throw fail('STAGE_LOCKED');
     if(spec.kind==='g5mix'&&pl.stageIndex!==0)throw fail('INVALID_MIX_STAGE');
     const stage=stageFor({...spec,stageIndex:pl.stageIndex}),b={...spec,stageIndex:pl.stageIndex,customStage:spec.kind==='g5mix'?clone(mixStage):null,done:0,correct:0,total:stage.count,finished:false,usedSignatures:[],items:[],currentItem:null,startedAt:Date.now(),attemptId:pl.attemptId,reportId:null};
     const question=makeSchoolExercise(p,b);syncLearningAttempt(p,b);
     record.learningMode=isWritten(b)?'school-written-v1':'ordinary-quiz-v1';record.draft=buildLearningDraft(p,b,question);
     ensureProfileIdentity(p,{touch:true});return {record,result:{attemptId:b.attemptId,itemId:b.currentItem.itemId}};
   }
   const d=record.draft,b=d?.values?.block,question=d?.values?.q,a=p.activeAttempt;
   if(!ownedLearning(record)||!b||(!isWritten(b)&&!question)||(isWritten(b)&&record.learningMode!=='school-written-v1')||!knownLearning(b)||a?.key!==b.key||a?.kind!==b.kind||a?.grade!==b.grade||a?.topicId!==b.topicId||a?.id!==pl.attemptId||d.attemptId!==pl.attemptId||b.attemptId!==pl.attemptId||a.done!==b.done||a.correct!==b.correct||!same(a.items,b.items)||!same(a.currentItem,b.currentItem))throw fail('LEARNING_IDENTITY_CONFLICT');
   if(op.type==='learning.next'){
     if(Object.keys(pl).sort().join(',')!=='attemptId,itemId'||!settled(d)||b.currentItem||b.finished||b.done>=b.total||b.items.at(-1)?.itemId!==pl.itemId)throw fail('NEXT_NOT_ALLOWED');
     const next=makeSchoolExercise(p,b);syncLearningAttempt(p,b);
     record.draft=buildLearningDraft(p,b,next);ensureProfileIdentity(p,{touch:true});
     return {record,result:{attemptId:b.attemptId,itemId:b.currentItem.itemId}};
   }
   if(op.type==='learning.skip'){
     if(Object.keys(pl).sort().join(',')!=='attemptId,itemId'||!b.currentItem||b.finished||settled(d)||b.currentItem.itemId!==pl.itemId)throw fail('SKIP_NOT_ALLOWED');
     const item=b.currentItem,correctAnswer=isWritten(b)?item.correctAnswer:correctChoicePlain(question);
     const correctAnswerHtml=question?.correctHtml||question?.choices?.find(c=>String(c.key)===String(question.ans))?.label||esc(correctAnswer);
     Object.assign(item,{finalCorrect:false,firstTry:false,skipped:true,endedAt:Date.now(),studentAnswer:'—',correctAnswer,correctAnswerHtml,explanation:isWritten(b)?item.explanation:question.ex||''});
     item.durationMs=Math.max(0,item.endedAt-item.startedAt);
     b.items.push(item);b.currentItem=null;b.done++;b.finished=b.done===b.total;
     b.lastAnswerReward={xp:0,coins:0,bonus:''};d.values[solvedField(b)]=true;d.view.message='';d.updatedAt=Date.now();
     recordQuestEvent({type:'answer',item:clone(item),recordKind:b.kind,key:b.key,at:item.endedAt},p);
     syncLearningAttempt(p,b);ensureProfileIdentity(p,{touch:true});
     return {record,result:{attemptId:b.attemptId,itemId:pl.itemId,skipped:true,xp:0,coins:0,done:b.done}};
   }
   if(op.type!=='learning.check'||Object.keys(pl).sort().join(',')!=='attemptId,itemId,raw'||!b.currentItem||b.finished||settled(d)||b.currentItem.itemId!==pl.itemId)throw fail('ANSWER_NOT_ALLOWED');
   const raw=pl.raw;
   const mode=isWritten(b)?b.kind:question.answerMode??'choice';
   const ev=inLearningContext(p,b,()=>isWritten(b)?writtenAnswer(d,raw):evaluateLearningAnswer(question,raw));
   if(!ev.valid)throw fail('INVALID_ANSWER');
   const item=b.currentItem,rs=item.rewardState,check={answer:ev.studentText,correct:!!ev.ok,details:ev.ok?[]:(ev.details||[ev.detail])},key=attemptCheckKey(check);
   const wrongChoices=mode==='choice'?[...d.view.wrongChoices]:[];
   if(!rs||rs.rewardGranted||!Array.isArray(rs.wrongAnswerKeys)||!Array.isArray(item.checks))throw fail('INVALID_REWARD_STATE');
   if(!ev.ok&&rs.wrongAnswerKeys.includes(key))throw fail('DUPLICATE_ANSWER');
   item.checks.push({at:Date.now(),...check});
   let xp=0,coins=0,bonus='';
   if(!ev.ok){
     rs.wrongAnswerKeys.push(key);rs.wrongAttempts++;rs.rewardEligibility=rs.wrongAttempts===1?'half':'none';
     const want=Math.max(0,Math.min(mk855PenaltyStep(rs.wrongAttempts,false),mk855PenaltyCap(false)-rs.penaltyApplied)),actual=Math.min(want,p.xp);
     rs.penaltyApplied+=actual;p.xp-=actual;p.streak=0;p.mistakes=Number(p.mistakes||0)+1;xp=actual===0?0:-actual;
     d.values[penaltyField(b)]=true;
     if(mode==='choice'&&!wrongChoices.includes(raw))wrongChoices.push(raw);
     d.view={fields:ev.fields||fieldsFor(question,b.grade,raw,false,true),wrongChoices,message:'Пока неверно. Попробуй ещё раз.'};
   }else{
     rs.rewardGranted=true;const firstTry=rs.wrongAttempts===0,cfg=b.kind==='column'?MK859_REWARD_CONFIG.column:MK859_REWARD_CONFIG.normal,beforeLevel=levelFor(p.xp);
     p.solved=Number(p.solved||0)+1;
     if(firstTry){p.streak=Number(p.streak||0)+1;p.bestStreak=Math.max(Number(p.bestStreak||0),p.streak);xp=cfg.xp;coins=cfg.coins;if(p.streak%10===0){coins+=15;bonus=' • серия '+p.streak+': +15 🪙'}else if(p.streak%5===0){coins+=5;bonus=' • серия '+p.streak+': +5 🪙'}}
     else{p.streak=0;if(rs.wrongAttempts===1){xp=Math.max(1,Math.round(cfg.xp*.5));rs.rewardEligibility='half'}else rs.rewardEligibility='none'}
     p.xp+=xp;p.coins+=coins;if(levelFor(p.xp)>beforeLevel)bonus+=' • новый уровень '+levelFor(p.xp)+'!';
     Object.assign(item,{finalCorrect:true,firstTry,endedAt:Date.now(),studentAnswer:ev.studentText,studentAnswerHtml:ev.studentHtml,correctAnswer:ev.correctText,correctAnswerHtml:ev.correctHtml,explanation:isWritten(b)?item.explanation:question.ex||''});
     item.durationMs=Math.max(0,item.endedAt-item.startedAt);
     b.items.push(item);b.currentItem=null;b.done++;if(firstTry)b.correct++;b.finished=b.done===b.total;
     b.lastAnswerReward={xp,coins,bonus,wrongAttempts:rs.wrongAttempts};
     d.values[solvedField(b)]=true;d.view={fields:ev.fields||fieldsFor(question,b.grade,raw,true,false),wrongChoices,message:''};
     recordQuestEvent({type:'answer',item:clone(item),recordKind:b.kind,key:b.key,at:item.endedAt},p);
   }
   d.updatedAt=Date.now();syncLearningAttempt(p,b);ensureProfileIdentity(p,{touch:true});
   return {record,result:{attemptId:b.attemptId,itemId:pl.itemId,correct:!!ev.ok,xp,coins,bonus,wrongAttempts:rs.wrongAttempts,done:b.done}};
 }
 // Use the real v306 chest rules and catalog helpers, without the legacy
 // synchronous save/reveal boundary. No UI effect until transaction complete.
 // Quick sessions are open-ended; spaced review may repeat facts, but
 // question instances, completed history and rewards are transaction-fenced.
 const quickOwned=rec=>rec?.learningMode==='quick-trainer-v1';
 function inQuickContext(p,v,fn){
   const old=[state,quickTrainerId,quickSelection,quickSession,quickQuestion,quickQuestionSettled,quickPenalty,quickMode];
   [state,quickTrainerId,quickSelection,quickSession,quickQuestion,quickQuestionSettled,quickPenalty,quickMode]=[p,v.quickTrainerId,v.quickSelection,v.quickSession,v.quickQuestion,v.quickQuestionSettled,v.quickPenalty,'training'];
   try{return fn()}finally{[state,quickTrainerId,quickSelection,quickSession,quickQuestion,quickQuestionSettled,quickPenalty,quickMode]=old}
 }
 function quickNewQuestion(p,v){
   const q=inQuickContext(p,v,()=>quickFresh(v.quickTrainerId));
   if(!q||!q.sig||!q.factKey||typeof q.text!=='string'||!Array.isArray(q.options)||!q.options.some(x=>String(x)===String(q.correct)))throw fail('QUICK_GENERATION_FAILED');
   v.quickQuestion={...q,instanceId:'qq_'+crypto.randomUUID(),startedAt:Date.now(),checks:[],rewardState:mk855NewRewardState(q.sig),factUpdated:false};
   v.quickQuestionSettled=false;v.quickPenalty=false;
 }
 function quickGoalProgress(p,s,item){
   const g=p.activeTrainingGoal;
   if(!g||g.status!=='active'||g.completed||quickKey(g.trainerId)!==quickKey(item.trainerId))return;
   if(g.type==='correct'&&item.firstTry)g.progress=Math.min(g.target,g.progress+1);
   else if(g.type==='streak')g.progress=Math.min(g.target,Math.max(g.progress,s.currentStreak));
   else if(['weak','errors'].includes(g.type)&&item.firstTry&&g.eligibleFactKeys.includes(item.factKey)&&!g.countedFactKeys.includes(item.factKey)){
     g.countedFactKeys.push(item.factKey);g.progress=Math.min(g.target,g.countedFactKeys.length);
   }
   if(g.progress<g.target)return;
   g.progress=g.target;g.completed=true;g.status='completed';g.completedAt=Date.now();
   if(s.goalIdAtStart===g.goalId)s.goalCompleted=true;
   if(!g.rewardClaimed){g.rewardClaimed=true;p.xp+=Number(g.rewardXP||0);p.coins+=Number(g.rewardCoins||0);p.completedTrainingGoals=Math.max(0,Number(p.completedTrainingGoals||0))+1}
 }
 function reduceQuick(record,op){
   const p=record.profile,pl=op.payload,keys=Object.keys(pl).sort().join(',');
   if(op.type==='quick.start'){
     const meta=quickMeta(pl.trainerId);
     if(keys!=='attemptId,selection,trainerId'||!meta||quickKey(meta.id)!==pl.trainerId||p.activeAttempt||record.draft||record.learningMode||(p.attemptHistory||[]).some(x=>x.id===pl.attemptId||x.kind==='quicktrainer'&&x.status==='active'))throw fail('QUICK_START_NOT_ALLOWED');
     const config=quickNormalizeSelection(pl.trainerId,pl.selection);
     if(!same(config,pl.selection))throw fail('INVALID_QUICK_SELECTION');
     const now=Date.now(),g=p.activeTrainingGoal,goal=g?.status==='active'&&quickKey(g.trainerId)===pl.trainerId?g:null;
     const s={sessionId:'qs_'+crypto.randomUUID(),recordId:pl.attemptId,trainerId:meta.id,selectedConfig:clone(config),startedAt:now,answered:0,correct:0,wrong:0,currentStreak:0,bestSessionStreak:0,earnedXP:0,earnedCoins:0,startXP:p.xp,startCoins:p.coins,usedSignatures:[],lastSig:'',lastCore:'',lastTemplate:'',lastFactKey:'',reviewQueue:[],problemFacts:{},goalIdAtStart:goal?.goalId||null,goalTypeAtStart:goal?.type||null,goalCompleted:false,finalized:false};
     const v={quickTrainerId:pl.trainerId,quickQuestion:null,quickQuestionSettled:false,quickPenalty:false,quickSession:s,quickMode:'training',quickSelection:clone(config)};
     if(!inQuickContext(p,v,()=>quickModeFacts(pl.trainerId,config).length))throw fail('QUICK_EMPTY_POOL');
     const history={id:pl.attemptId,key:meta.id,kind:'quicktrainer',activityType:'quick_trainer',trainerId:meta.id,grade:0,topicId:meta.id,title:meta.title,stageName:'Быстрый тренажёр',selectedConfig:clone(config),startedAt:now,endedAt:null,status:'active',items:[],total:0,done:0,correct:0};
     p.attemptHistory=[history,...(p.attemptHistory||[])].slice(0,50);
     quickNewQuestion(p,v);
     record.learningMode='quick-trainer-v1';record.draft={schema:2,profileId:p.profileId,mode:'quick',attemptId:pl.attemptId,key:pl.trainerId,stage:null,updatedAt:now,title:meta.title,view:null,values:v};
     ensureProfileIdentity(p,{touch:true});return {record,result:{attemptId:pl.attemptId,itemId:v.quickQuestion.instanceId}};
   }
   const d=record.draft,v=d?.values,s=v?.quickSession,q=v?.quickQuestion,meta=quickMeta(d?.key),history=p.attemptHistory?.find(x=>x.id===pl.attemptId);
   if(!quickOwned(record)||d.mode!=='quick'||d.profileId!==p.profileId||d.attemptId!==pl.attemptId||s?.recordId!==pl.attemptId||!meta||v.quickTrainerId!==d.key||s.trainerId!==meta.id||!history||history.kind!=='quicktrainer'||history.trainerId!==meta.id||history.status!=='active'||s.finalized||!q||history.items.length!==s.answered||history.correct!==s.correct||!same(s.selectedConfig,v.quickSelection))throw fail('QUICK_IDENTITY_CONFLICT');
   if(op.type==='quick.finish'){
     if(keys!=='attemptId,itemId'||pl.itemId!==q.instanceId)throw fail('QUICK_FINISH_NOT_ALLOWED');
     s.earnedXP=Math.max(0,p.xp-s.startXP);s.earnedCoins=Math.max(0,p.coins-s.startCoins);s.finalized=true;
     history.status='finished';history.endedAt=Date.now();history.sessionSummary=clone(s);
     inQuickContext(p,v,()=>{
       const st=quickStatsFor(v.quickTrainerId);st.sessionsCompleted++;st.bestStreak=Math.max(st.bestStreak,s.bestSessionStreak);st.totalEarnedXP+=s.earnedXP;st.totalEarnedCoins+=s.earnedCoins;
       if(s.answered>0)recordTrainingSession(s,false);
     });
     delete record.draft;delete record.learningMode;ensureProfileIdentity(p,{touch:true});
     return {record,result:{attemptId:pl.attemptId,summary:clone(s)}};
   }
   if(op.type==='quick.next'){
     if(keys!=='attemptId,itemId'||pl.itemId!==q.instanceId||!v.quickQuestionSettled||!q.factUpdated||!q.rewardState.rewardGranted)throw fail('QUICK_NEXT_NOT_ALLOWED');
     quickNewQuestion(p,v);d.updatedAt=Date.now();ensureProfileIdentity(p,{touch:true});return {record,result:{attemptId:pl.attemptId,itemId:v.quickQuestion.instanceId}};
   }
   if(op.type!=='quick.check'||keys!=='attemptId,itemId,raw'||pl.itemId!==q.instanceId||v.quickQuestionSettled||q.factUpdated||q.rewardState.rewardGranted||typeof pl.raw!=='string'||pl.raw.length>100||!q.options.some(x=>String(x)===pl.raw))throw fail('QUICK_ANSWER_NOT_ALLOWED');
   const raw=pl.raw,ok=raw===String(q.correct),rs=q.rewardState,key=quickCheckKey(raw,ok),now=Date.now();
   if(!ok&&rs.wrongAnswerKeys.includes(key))throw fail('DUPLICATE_ANSWER');
   q.checks.push({at:now,answer:raw,correct:ok});
   let xp=0,coins=0;
   if(!ok){
     rs.wrongAnswerKeys.push(key);rs.wrongAttempts++;rs.rewardEligibility=rs.wrongAttempts===1?'half':'none';
     const penalty=Math.min(p.xp,Math.max(0,Math.min(mk855PenaltyStep(rs.wrongAttempts,false),mk855PenaltyCap(false)-rs.penaltyApplied)));
     p.xp-=penalty;rs.penaltyApplied+=penalty;xp=penalty?-penalty:0;p.streak=0;p.mistakes=Number(p.mistakes||0)+1;s.currentStreak=0;v.quickPenalty=true;
   }else{
     rs.rewardGranted=true;const firstTry=rs.wrongAttempts===0,cfg=MK859_REWARD_CONFIG.quick;
     p.solved=Number(p.solved||0)+1;
     if(firstTry){xp=cfg.xp;coins=cfg.coins;p.streak=Number(p.streak||0)+1;p.bestStreak=Math.max(Number(p.bestStreak||0),p.streak)}
     else{p.streak=0;xp=rs.wrongAttempts===1?Math.max(1,Math.round(cfg.xp*.5)):0}
     p.xp+=xp;p.coins+=coins;s.currentStreak++;s.bestSessionStreak=Math.max(s.bestSessionStreak,s.currentStreak);s.answered++;if(firstTry)s.correct++;else s.wrong++;
     const item={itemId:'qti_'+q.instanceId,index:history.items.length+1,startedAt:q.startedAt,endedAt:now,durationMs:Math.max(0,now-q.startedAt),kind:'quicktrainer',activityType:'quick_trainer',trainerId:meta.id,factKey:q.factKey,label:meta.title,prompt:quickPromptPlain(q),correctAnswer:String(q.correct),studentAnswer:raw,checks:clone(q.checks),finalCorrect:true,firstTry,skipped:false,questionSignature:q.sig,templateId:q.templateId,questionModel:clone(q.model),selectedConfig:clone(s.selectedConfig),explanation:q.ex,rewardXP:xp,rewardCoins:coins};
     history.items.push(item);history.total=history.done=history.items.length;history.correct=s.correct;
     inQuickContext(p,v,()=>{
       const st=quickStatsFor(v.quickTrainerId);st.questionsAnswered++;if(firstTry)st.correctAnswers++;
       quickUpdateFactStats(v.quickTrainerId,q.factKey,firstTry,now);
       if(!firstTry){s.problemFacts[q.factKey]=(s.problemFacts[q.factKey]||0)+1;quickScheduleReview(q.factKey)}
     });
     recordQuestEvent({type:'answer',item:clone(item),recordKind:'quicktrainer',key:meta.id,at:now},p);
     quickGoalProgress(p,s,item);q.factUpdated=true;v.quickQuestionSettled=true;
   }
   s.earnedXP=Math.max(0,p.xp-s.startXP);s.earnedCoins=Math.max(0,p.coins-s.startCoins);d.updatedAt=now;ensureProfileIdentity(p,{touch:true});
   return {record,result:{attemptId:pl.attemptId,itemId:q.instanceId,correct:ok,xp,coins,answered:s.answered}};
 }
 function renderOwnedQuick(rec){
   const d=rec.draft,v=clone(d.values);
   if(!quickOwned(rec)||!mk872DraftUsable(d))throw fail('INVALID_QUICK_DRAFT');
   mk872Restoring=true;
   try{
     quickTrainerId=v.quickTrainerId;quickSelection=v.quickSelection;quickSession=v.quickSession;quickQuestion=v.quickQuestion;quickQuestionSettled=v.quickQuestionSettled;quickPenalty=v.quickPenalty;quickMode='training';trainingPlanRunContext=null;currentGrade=null;
     const history=rec.profile.attemptHistory.find(x=>x.id===d.attemptId&&x.status==='active');
     if(!history)throw fail('QUICK_HISTORY_MISSING');
     mk872RenderQuickDraft(history);stats();
   }finally{mk872Restoring=false}
 }
 async function quickCommand(type,payload){
   if(!active||learningBusy)return null;
   const owner=selected;learningBusy=true;
   try{
     const {promise}=enqueue(owner,type,payload),receipt=await promise,result={...receipt.result,committed:true,operationId:receipt.operationId};
     if(selected!==owner||blocked)return {...result,presentationPending:true};
     try{
       if(type==='quick.finish'){
         quickSession=null;quickQuestion=null;quickQuestionSettled=true;quickMode='summary';
         rememberQuickResult(result.attemptId);refreshQuickTrainerFrame();renderQuickSummary(result.summary);stats();
       }else renderOwnedQuick(cache.get(owner));
       return result;
     }catch(e){blocked=true;lastError='COMMITTED_RENDER_FAILED';console.error('V306_QUICK_RENDER_FAILURE',String(e));return {...result,presentationPending:true}}
   }catch(e){lastError=e.code||e.name||String(e);return null}finally{learningBusy=false}
 }
 function startOwnedQuick(){
   if(!quickTrainerId||quickMode!=='intro'||trainingPlanRunContext||mk872HasActiveLearning()||cache.get(selected)?.draft)return null;
   const config=quickNormalizeSelection(quickTrainerId,quickSelection);
   if(!quickModeFacts(quickTrainerId,config).length)return renderQuickIntro('Нет примеров для повторения.');
   return quickCommand('quick.start',{attemptId:newAttemptId(),trainerId:quickTrainerId,selection:config});
 }
 function quickOwnedAction(type,raw){
   const rec=cache.get(selected),v=rec?.draft?.values;
   if(!quickOwned(rec)||!v||quickSession?.recordId!==rec.draft.attemptId||quickQuestion?.instanceId!==v.quickQuestion.instanceId)return null;
   return quickCommand(type,{attemptId:rec.draft.attemptId,itemId:v.quickQuestion.instanceId,...(type==='quick.check'?{raw:String(raw)}:{})});
 }
 async function resumeOwnedQuick(attemptId){
   if(!active||learningBusy||pending.size)return null;
   const owner=selected;learningBusy=true;
   try{
     await tail;assertSource();const gate=await api.gate(db);
     if(gate.phase!=='open'||gate.epoch!==epoch)throw fail('WRITER_FROZEN');
     const rec=await api.read(db,owner);
     if(rec.archivedAt!==undefined||!quickOwned(rec)||rec.draft?.attemptId!==attemptId||owner!==selected)throw fail('QUICK_IDENTITY_CONFLICT');
     cache.set(owner,rec);project(owner);renderOwnedQuick(rec);lastError=null;return {attemptId,resumed:true,revision:rec.revision};
   }catch(e){lastError=e.code||e.name||String(e);return null}finally{learningBusy=false}
 }
 function reduce(record,op){
   const p=record.profile;
   if(op.type.startsWith('quick.'))return reduceQuick(record,op);
   if(op.type.startsWith('learning.'))return reduceLearning(record,op);
   if(op.type==='draft.capture'){
     const d=op.payload.draft;
     if(!d||d.schema!==2||d.profileId!==p.profileId||typeof d.attemptId!=='string'||!d.attemptId||
        !['block','quick'].includes(d.mode)||!d.values||typeof d.values!=='object')throw fail('INVALID_LEGACY_DRAFT');
     if(record.draft&&record.draft.attemptId!==d.attemptId)throw fail('ACTIVE_ATTEMPT_CONFLICT');
     if(Array.isArray(p.attemptHistory)&&p.attemptHistory.some(r=>String(r.id)===d.attemptId&&r.status==='finished'))throw fail('ATTEMPT_ALREADY_COMPLETED');
     if(quickOwned(record))throw fail('QUICK_DRAFT_IS_COMMAND_OWNED');
     if(ownedLearning(record)){
       const old=record.draft;
       if(!old||d.attemptId!==old.attemptId||!same(d.values.block,old.values.block)||!same(d.values.q,old.values.q)||d.values.answered!==old.values.answered||d.values.quizPenalty!==old.values.quizPenalty)throw fail('STALE_LEARNING_DRAFT');
       if(isWritten(old.values.block)&&['task','mode','ta','tb','columnSolved','columnPenalty','tableSolved','tablePenalty'].some(k=>!same(d.values[k],old.values[k])))throw fail('STALE_WRITTEN_DRAFT');
       if(!settled(old)){old.view=clone(d.view);old.updatedAt=d.updatedAt}
     }else record.draft=clone(d);
     return {record,result:{attemptId:d.attemptId,updatedAt:d.updatedAt}};
   }
   if(op.type==='stage.complete'){
     const a=p.activeAttempt,attemptId=op.payload.attemptId;
     if(Object.keys(op.payload).join(',')!=='attemptId'||!a||a.id!==attemptId||!knownLearning(a)||
       !['active','finishing'].includes(a.status)||!Number.isInteger(a.stageIndex)||a.stageIndex<0||a.stageIndex>2||
       !Number.isInteger(a.total)||a.total<=0||a.done!==a.total||!Array.isArray(a.items)||a.items.length!==a.total||a.currentItem)
       throw fail('STAGE_NOT_READY');
     const stage=stageFor(a);
     if(!stage||a.total!==stage.count||a.items.some(x=>!x.itemId||typeof x.finalCorrect!=='boolean'||typeof x.firstTry!=='boolean')||
       new Set(a.items.map(x=>x.itemId)).size!==a.total)throw fail('INVALID_STAGE_RESULTS');
     const correct=a.items.filter(x=>x.finalCorrect&&x.firstTry&&!x.skipped).length,corrected=a.items.filter(x=>x.finalCorrect&&!x.firstTry&&!x.skipped).length;
     if(a.correct!==correct)throw fail('INVALID_STAGE_SCORE');
     if(record.draft&&record.draft.attemptId!==attemptId)throw fail('ACTIVE_ATTEMPT_CONFLICT');
     if((p.attemptHistory||[]).some(x=>x.id===attemptId))throw fail('ATTEMPT_ALREADY_COMPLETED');
     const key=courseKey(a.key);
     p.courseProgress=p.courseProgress||{};
     const progress=p.courseProgress[key]||(p.courseProgress[key]={best:[0,0,0],bonus:[false,false,false]});
     if(!Array.isArray(progress.best)||!Array.isArray(progress.bonus))throw fail('INVALID_STAGE_PROGRESS');
     progress.best[a.stageIndex]=Math.max(Number(progress.best[a.stageIndex]||0),correct);
     const passedWithCorrection=stage.needWithCorrection!==undefined&&correct===stage.needWithCorrection&&corrected>0;
     const passed=correct>=stage.need||passedWithCorrection;
     if(passedWithCorrection)progress.masterPassedWithCorrection=true;
     let bonusXP=0,bonusCoins=0;
     if(passed&&!progress.bonus[a.stageIndex]){bonusXP=a.kind==='g5mix'?20:[10,20,30][a.stageIndex];bonusCoins=a.kind==='g5mix'?8:[5,8,12][a.stageIndex];progress.bonus[a.stageIndex]=true;p.xp+=bonusXP;p.coins+=bonusCoins}
     const ratio=correct/a.total,stars=ratio>=1?3:ratio>=.8?2:ratio>=.6?1:0;
     const {currentItem,...rest}=a,finished={...rest,endedAt:Date.now(),passed,stars,status:'finished'};
     p.attemptHistory=[finished,...(p.attemptHistory||[])].slice(0,50);p.activeAttempt=null;
     recordQuestEvent({type:'blockFinished',kind:a.kind,key:a.key,grade:a.grade,stageIndex:a.stageIndex,passed,stars,total:a.total,ordinaryStage:!['g1quiz','g5mix'].includes(a.kind),at:finished.endedAt},p);
     delete record.draft;delete record.learningMode;ensureProfileIdentity(p,{touch:true});
     return {record,result:{attemptId,passed,stars,correct,total:a.total,bonusXP,bonusCoins,stageName:stage.name,firstTry:correct,corrected,skipped:a.items.filter(x=>x.skipped).length,wrong:a.items.filter(x=>!x.finalCorrect&&!x.skipped).length}};
   }
   if(op.type==='quest.claim'){
     const {instanceId}=op.payload;
     if(Object.keys(op.payload).join(',')!=='instanceId'||typeof instanceId!=='string'||!instanceId)throw fail('INVALID_QUEST');
     normalizeQuestState(p);
     const qs=p.quests,q=qs.active.find(x=>x.id===instanceId);
     if(!q||q.status!=='completed'||q.claimed||qs.history.some(x=>x.id===instanceId&&x.claimed))throw fail('QUEST_NOT_CLAIMABLE');
     const coins=Number(q.reward?.coins||0),xp=Number(q.reward?.xp||0);
     if(!Number.isSafeInteger(coins)||coins<0||!Number.isSafeInteger(xp)||xp<0)throw fail('INVALID_QUEST_REWARD');
     q.claimed=true;q.claimedAt=Date.now();p.coins+=coins;p.xp+=xp;
     questPushRecent(qs,q.templateId);qs.history.unshift({...clone(q),status:'completed',claimed:true});
     qs.history=qs.history.slice(0,QUEST_HISTORY_LIMIT);qs.active=qs.active.filter(x=>x.id!==instanceId);
     qs.claimsSinceReset=Number(qs.claimsSinceReset||0)+1;
     if(qs.claimsSinceReset>=3){qs.claimsSinceReset=0;qs.rerollUsed=false}
     const template=questTemplate(q.templateId),replacement=generateQuest(p,[q.templateId],template?.slot||null,[template?.family].filter(Boolean));
     if(replacement)qs.active.push(replacement);
     ensureProfileIdentity(p,{touch:true});return {record,result:{instanceId,coins,xp,coinsAfter:p.coins,xpAfter:p.xp}};
   }
   if(op.type.startsWith('shop.')){
     // Supported categories only; stickers/collector achievement and badge
     // toggling remain blocked until their additional lifecycle is integrated.
     const {type,id}=op.payload;
     const slots={avatars:'avatar',frames:'frame',pets:'pet',titles:'title',backgrounds:'background',accessories:'accessory',effects:'effect'};
     if(Object.keys(op.payload).sort().join(',')!=='id,type'||typeof type!=='string'||!Object.hasOwn(SHOP_CATALOG,type)||!Array.isArray(SHOP_CATALOG[type])||typeof id!=='string'||(op.type!=='shop.sellChest'&&!Object.hasOwn(slots,type)))throw fail('UNSUPPORTED_SHOP_ITEM');
     normalizeProfileShopData(p,{syncRewards:false});mk861NormalizeChestProfile(p);mk865NormalizeSaleProfile(p);
     const item=catalogItem(type,id),owned=p.inventory[type]?.includes(id);
     if(!item||item.retiredPet||type==='avatars'&&mk873IsArchivedAvatar(id))throw fail('UNAVAILABLE_ITEM');
     if(op.type==='shop.buy'){
       if(owned||item.rewardOnly||!Number.isSafeInteger(item.price)||item.price<=0)throw fail('ITEM_NOT_PURCHASABLE');
       if(levelFor(p.xp)<item.level)throw fail('LEVEL_REQUIRED');
       if(p.coins<item.price)throw fail('INSUFFICIENT_COINS');
       const ever=mk865WasEverOwned(p,type,id),old=mk865Acquisition(p,type,id);
       p.coins-=item.price;p.inventory[type]=[...(p.inventory[type]||[]),id];
       p.shopStats.spent+=item.price;if(!ever)p.shopStats.purchases++;
       mk865SetAcquisition(p,type,id,'store',item.price,Math.max(Date.now(),Number(old?.purchaseTimestamp||0)+1,Number(old?.soldTimestamp||0)+1),{soldTimestamp:null,lastRefundRate:null,lastRefundCoins:null});
       p.equipped[slots[type]]=id;
     }else if(op.type==='shop.equip'){
       if(!owned)throw fail('ITEM_NOT_OWNED');
       p.equipped[slots[type]]=id;
     }else if(op.type==='shop.sellChest'){
       if(!owned)throw fail('ITEM_NOT_OWNED');
       const e=mk865SellEligibility(type,id,p);
       if(!e.ok||!e.chest)throw fail('CHEST_SALE_NOT_ELIGIBLE');
       const key=mk865ItemKey(type,id),refund=e.refundNow,soldAt=Math.max(Date.now(),Number(e.acq.purchaseTimestamp||0));
       if(!Number.isSafeInteger(refund)||refund<0)throw fail('INVALID_REFUND');
       p.inventory[type]=p.inventory[type].filter(x=>x!==id);mk865FallbackAfterSale(type,id,p);
       p.coins+=refund;p.shopStats.sales=Number(p.shopStats.sales||0)+1;p.shopStats.refundedCoins=Number(p.shopStats.refundedCoins||0)+refund;
       const rec=p.acquisitionMetadata[key];rec.soldTimestamp=soldAt;rec.lastRefundRate=0.5;rec.lastRefundCoins=refund;
       const sale={transactionId:'chest-sale:'+key+':'+rec.purchaseTimestamp,type,id,itemName:e.item.name,source:'chest',paidPrice:0,referencePrice:e.referencePrice,purchaseTimestamp:rec.purchaseTimestamp,soldAt,refundRate:0.5,refundCoins:refund};
       p.saleHistory=[...(p.saleHistory||[]),sale].slice(-MK865_SALE_HISTORY_LIMIT);
       mk865RememberEverOwned(p,type,id);ensureProfileIdentity(p,{touch:true});
       return {record,result:{...sale,coinsAfter:p.coins}};
     }else throw fail('UNINTEGRATED_RUNTIME_COMMAND');
     ensureProfileIdentity(p,{touch:true});
     return {record,result:{type,id,coinsAfter:p.coins}};
   }
   if(op.type!=='chest.open')throw fail('UNINTEGRATED_RUNTIME_COMMAND');
   if(Object.keys(op.payload).length)throw fail('INVALID_CHEST_PAYLOAD');
   normalizeProfileShopData(p,{syncRewards:false});mk861NormalizeChestProfile(p);
   if(MK861_POOL_VALIDATION_ERRORS.length)throw fail('INVALID_CHEST_POOL');
   if(mk861ChestCollectionComplete(p))throw fail('CHEST_COLLECTION_COMPLETE');
   if(Number(p.coins||0)<MK861_CHEST_PRICE)throw fail('INSUFFICIENT_COINS');
   const rarity=mk861RollRarity(p.chestPity),picked=mk861PickArray(mk861UnownedEntries(p,rarity));
   const compensation=!picked,compensationCoins=compensation?MK861_CHEST_COMPENSATION[rarity]:0;
   const bonusXp=picked?MK305_CHEST_XP[rarity]:0;
   p.xp=Number(p.xp||0)+bonusXp;p.chestStats.bonusXp+=bonusXp;
   p.coins=Number(p.coins||0)-MK861_CHEST_PRICE+compensationCoins;
   if(picked){
     p.inventory[picked.type]=Array.isArray(p.inventory[picked.type])?p.inventory[picked.type]:[];
     if(!p.inventory[picked.type].includes(picked.item.id))p.inventory[picked.type].push(picked.item.id);
     if(!p.chestOwnedIds.includes(picked.item.id))p.chestOwnedIds.push(picked.item.id);
     mk865SetAcquisition(p,picked.type,picked.item.id,'chest',0,Date.now());
   }
   p.chestPity=mk861NextPity(p.chestPity,rarity);
   p.chestStats.totalOpened++;
   if(rarity==='rare')p.chestStats.rareCount++;else if(rarity==='epic')p.chestStats.epicCount++;else p.chestStats.legendaryCount++;
   p.chestStats.compensationCoins+=compensationCoins;p.chestStats.lastOpenedAt=Date.now();
   const h={transactionId:'chest:'+crypto.randomUUID(),rarity,rewardId:picked?.item?.id||null,type:picked?.type||null,timestamp:p.chestStats.lastOpenedAt,compensation,compensationCoins,bonusXp};
   p.chestHistory=[...(p.chestHistory||[]),h].slice(-MK861_CHEST_HISTORY_LIMIT);
   normalizeProfileShopData(p,{syncRewards:false});mk861NormalizeChestProfile(p);ensureProfileIdentity(p,{touch:true});
   return {record,result:{...h,coinsAfter:p.coins,pity:clone(p.chestPity)}};
 }
 function enqueue(id,type,payload){
   const captured=clone(payload),operationId='runtime_'+crypto.randomUUID(),n=++sequence;
   const promise=tail.then(async()=>{
     assertSource();
     const rec=cache.get(id);if(!rec)throw fail('UNKNOWN_PROFILE');
     const receipt=await commit({id:operationId,profileId:id,expectedEpoch:epoch,expectedRevision:rec.revision,type,payload:captured});
     // IDB transaction complete is the sole commit boundary. A subsequent
     // projection/renderer failure cannot turn this durable receipt into null.
     lastCommitted=clone(receipt);
     if(type==='draft.capture'&&pending.get(id)?.sequence===n)pending.delete(id);
     try{
       const latest=await api.read(db,id);cache.set(id,latest);
       if(selected===id&&type!=='draft.capture')project(id);
       if(rawSource()!==source){blocked=true;lastError='HISTORICAL_SOURCE_CHANGED'}
       else lastError=null;
     }catch(e){blocked=true;lastError='COMMITTED_PROJECTION_FAILED';}
     return receipt;
   });
   tail=promise.then(()=>true,e=>{lastError=e.code||e.name||String(e);return false});
   return {promise,n};
 }
 function captureDraft(d){
   if(!active||learningBusy||quickOwned(cache.get(selected)))return false;
   if(ownedLearning(cache.get(selected))){const old=cache.get(selected).draft;if(!old||settled(old)||same(old.view,d.view))return false}
   if(d.profileId!==selected){lastError='DRAFT_PROFILE_MISMATCH';return false}
   const {promise,n}=enqueue(selected,'draft.capture',{draft:d});
   pending.set(selected,{sequence:n,draft:clone(d)});
   promise.catch(()=>{});
   // Legacy synchronous callers must not mistake a queued IDB write for durability.
   return false;
 }
 function readDraft(id){return cache.has(id)&&cache.get(id).draft?clone(cache.get(id).draft):null}
 async function openChest(){
   if(!active||MK861_CHEST_TRANSACTION_LOCK)return null;
   MK861_CHEST_TRANSACTION_LOCK=true;
   try{
     const id=selected,{promise}=enqueue(id,'chest.open',{}),receipt=await promise;
     const r=receipt.result;
     const result={...r,item:r.rewardId?catalogItem(r.type,r.rewardId):null,committed:true,operationId:receipt.operationId};
     if(selected!==id||blocked){MK861_CHEST_TRANSACTION_LOCK=false;return {...result,presentationPending:true}}
     try{
       MK861_PENDING_REVEAL=result;
       stats();if(typeof mk861ShowReveal==='function')mk861ShowReveal(result);else MK861_CHEST_TRANSACTION_LOCK=false;
       return result;
     }catch(e){
       blocked=true;lastError='COMMITTED_RENDER_FAILED';MK861_CHEST_TRANSACTION_LOCK=false;
       return {...result,presentationPending:true};
     }
   }catch(e){lastError=e.code||e.name||String(e);MK861_CHEST_TRANSACTION_LOCK=false;return null}
 }
 function renderOwnedLearning(d,initial){
   if(!d||!d.values)throw fail('MISSING_LEARNING_DRAFT');
   mk872Restoring=true;
   try{
     const val=clone(d.values);blockSession=val.block;qid=val.qid;q=val.q;answered=val.answered;quizPenalty=val.quizPenalty;trainingPlanRunContext=null;
     mode=val.mode;task=val.task;columnSolved=val.columnSolved;columnPenalty=val.columnPenalty;ta=val.ta;tb=val.tb;tableSolved=val.tableSolved;tablePenalty=val.tablePenalty;
     const render=()=>mk872RenderDraftExercise(d.view);
     if(initial||!document.getElementById(exerciseId(blockSession)))mk872RenderDraftFrame(render);else{refreshBlockHead();render()}
     stats();
   }finally{mk872Restoring=false}
 }
 async function resumeOwnedLearning(expectedAttemptId){
   if(!active||learningBusy||pending.size)return null;
   const owner=selected;
   learningBusy=true;
   try{
     await tail;assertSource();
     const gate=await api.gate(db);
     if(gate.phase!=='open'||gate.epoch!==epoch)throw fail('WRITER_FROZEN');
     const rec=await api.read(db,owner),d=rec.draft,b=d?.values?.block,a=rec.profile.activeAttempt;
     if(rec.archivedAt!==undefined||!ownedLearning(rec)||!d||d.profileId!==owner||!b||!a||d.attemptId!==expectedAttemptId||a.id!==expectedAttemptId||
       b.attemptId!==expectedAttemptId||!knownLearning(b)||a?.key!==b.key||a?.kind!==b.kind||a?.grade!==b.grade||a?.topicId!==b.topicId||a.done!==b.done||a.correct!==b.correct||!same(a.items,b.items)||!same(a.currentItem,b.currentItem))throw fail('LEARNING_IDENTITY_CONFLICT');
     if(selected!==owner||pending.size)throw fail('SELECTION_CHANGED');
     assertSource();cache.set(owner,rec);project(owner);
     if(!mk872DraftUsable(d))throw fail('INVALID_LEGACY_DRAFT');
     renderOwnedLearning(d,true);lastError=null;
     return {attemptId:d.attemptId,revision:rec.revision,resumed:true};
   }catch(e){lastError=e.code||e.name||String(e);return null}
   finally{learningBusy=false}
 }
 async function learningCommand(type,payload,initial=false){
   if(!active||learningBusy)return null;
   const owner=selected;
   learningBusy=true;
   const host=document.getElementById(exerciseId(blockSession));if(host)host.inert=true;
   try{
     const {promise}=enqueue(owner,type,payload),receipt=await promise;
     const result={...receipt.result,committed:true,operationId:receipt.operationId};
     if(selected!==owner||blocked)return {...result,presentationPending:true};
     try{renderOwnedLearning(cache.get(owner).draft,initial);return result}
     catch(e){blocked=true;lastError='COMMITTED_RENDER_FAILED';return {...result,presentationPending:true}}
   }catch(e){lastError=e.code||e.name||String(e);const fb=document.getElementById(feedbackId(blockSession));if(fb&&lastError!=='DUPLICATE_ANSWER')fb.textContent='Не сохранено: '+lastError;return null}
   finally{learningBusy=false;if(host)host.inert=false}
 }
 function startLearning(grade,topic,stageIndex){
   const spec=schoolSpec(grade,topic);
   if(!spec){lastError='ORDINARY_TOPIC_NOT_ALLOWED';return null}
   if(trainingPlanRunContext||mk872HasActiveLearning()){lastError='ACTIVE_OR_SPECIAL_LEARNING';return null}
   return learningCommand('learning.start',{grade,topic:spec.topicId,stageIndex,attemptId:newAttemptId()},true);
 }
 function checkLearningInput(){
   if(!ownedLearning(cache.get(selected))||!blockSession?.currentItem||answered||learningBusy)return null;
   const raw=quizInputRaw(q);
   // The visible preflight retains the legacy friendly validation; the
   // stricter typed raw shape is checked again inside the transaction.
   if((q.answerMode??'choice')==='choice')return null;
   const ev=quizInputEvaluation(q,raw);
   if(!ev.valid){const fb=document.getElementById('qfb');if(fb)fb.textContent=ev.message;return null}
   return learningCommand('learning.check',{attemptId:blockSession.attemptId,itemId:blockSession.currentItem.itemId,raw});
 }
 function chooseLearning(index){
   if(!ownedLearning(cache.get(selected))||!blockSession?.currentItem||answered||learningBusy||(q.answerMode??'choice')!=='choice')return null;
   return learningCommand('learning.check',{attemptId:blockSession.attemptId,itemId:blockSession.currentItem.itemId,raw:index});
 }
 function checkWritten(){
   const rec=cache.get(selected),b=blockSession;
   if(!ownedLearning(rec)||!isWritten(b)||!b.currentItem||settled(rec.draft)||learningBusy)return null;
   const host=document.getElementById(exerciseId(b));if(!host)return null;
   const raw=b.kind==='table'?host.querySelector('#fin')?.value:Object.fromEntries([...host.querySelectorAll('input[data-row][data-col]')].map(el=>[mk872FieldKey(el),el.value]));
   const ev=writtenAnswer(rec.draft,raw);
   if(!ev.valid){const fb=document.getElementById(feedbackId(b));if(fb)fb.textContent='Заполни обязательные поля. Пустой ответ не считается ошибкой.';return null}
   return learningCommand('learning.check',{attemptId:b.attemptId,itemId:b.currentItem.itemId,raw});
 }
 function skipLearning(){
   if(!ownedLearning(cache.get(selected))||!blockSession?.currentItem||settled(cache.get(selected).draft)||learningBusy)return null;
   return learningCommand('learning.skip',{attemptId:blockSession.attemptId,itemId:blockSession.currentItem.itemId});
 }
 function requestLearningSkip(){
   if(!ownedLearning(cache.get(selected)))return deny();
   return mk872RequestExerciseSkip(document.getElementById('qstage'),skipLearning);
 }
 function advanceLearning(){
   if(!ownedLearning(cache.get(selected))||!blockSession||!settled(cache.get(selected).draft)||learningBusy)return null;
   if(blockSession.finished)return completeLearningStage();
   return learningCommand('learning.next',{attemptId:blockSession.attemptId,itemId:blockSession.items.at(-1).itemId});
 }
 async function completeLearningStage(){
   if(!active||learningBusy||!blockSession||!knownLearning(blockSession)||blockSession.customStage&&blockSession.kind!=='g5mix')return null;
   const owner=selected,attemptId=blockSession.attemptId;
   try{
     if(blockSession.done!==blockSession.total)throw fail('STAGE_NOT_READY');
     const {promise}=enqueue(owner,'stage.complete',{attemptId}),receipt=await promise;
     const result={...receipt.result,committed:true,operationId:receipt.operationId};
     if(selected!==owner||blocked)return {...result,presentationPending:true};
     try{
       blockSession.reportId=attemptId;blockSession.finished=true;
       stats();renderTopics();
       const spec=schoolSpec(blockSession.grade,blockSession.topicId),level=blockSession.stageIndex;
       const start=index=>startLearning(spec.grade,spec.topicId,index);
       showVueResult('mountStageResult',{title:result.stageName+' завершена',stars:result.stars,correct:result.correct,total:result.total,firstTry:result.firstTry,corrected:result.corrected,wrong:result.wrong,skipped:result.skipped,message:result.passed?'Этап пройден.':'Этап завершён.',bonusXP:result.bonusXP,bonusCoins:result.bonusCoins},attemptId,{repeat:()=>start(level),next:spec.kind!=='g5mix'&&result.passed&&level<2?()=>start(level+1):null});
       return result;
     }catch(e){blocked=true;lastError='COMMITTED_RENDER_FAILED';return {...result,presentationPending:true}}
   }catch(e){lastError=e.code||e.name||String(e);return null}
 }
 async function claimLearningQuest(instanceId){
   if(!active)return null;const owner=selected;
   try{
     if(mk872HasActiveLearning())throw fail('ACTIVE_LESSON');
     const {promise}=enqueue(owner,'quest.claim',{instanceId}),receipt=await promise;
     const result={...receipt.result,committed:true,operationId:receipt.operationId};
     if(selected!==owner||blocked)return {...result,presentationPending:true};
     try{stats();rewardPop('Квест выполнен: +'+result.coins+' 🪙');openQuests();return result}
     catch(e){blocked=true;lastError='COMMITTED_RENDER_FAILED';return {...result,presentationPending:true}}
   }catch(e){lastError=e.code||e.name||String(e);return null}
 }
 async function shopCommand(command,type,id,options={}){
   if(!active)return null;
   const owner=selected;
   try{
     if(mk872HasActiveLearning())throw fail('ACTIVE_LESSON');
     const {promise}=enqueue(owner,command,{type,id}),receipt=await promise;
     const result={...receipt.result,committed:true,operationId:receipt.operationId};
     if(selected!==owner||blocked)return {...result,presentationPending:true};
     try{
       stats();
       if(command==='shop.sellChest'){mk865CloseSaleOverlay();const fromReveal=!!modal.querySelector('.mk861-reveal');if(fromReveal)mk861FinishReveal();rewardPop('Продано: +'+result.refundCoins+' 🪙');if(fromReveal)return result;}
       else rewardPop(command==='shop.buy'?'Предмет куплен':'Оформление профиля изменено');
       if(options.fromCollection)openCollection();else openShop(type);
       return result;
     }catch(e){blocked=true;lastError='COMMITTED_RENDER_FAILED';return {...result,presentationPending:true}}
   }catch(e){lastError=e.code||e.name||String(e);return null}
 }
 function reduceProfile(old,op){
   const p=old?old.profile:clone(EMPTY_STATE);
   if(!old){
     p.profileId=op.profileId;p.nicknameStyleId='default';p.courseProgress={};p.questionHistory={};
     p.attemptHistory=[];p.activeAttempt=null;
     normalizeProfileShopData(p,{syncRewards:false});mk861NormalizeChestProfile(p);mk865NormalizeSaleProfile(p);
   }else{
     const premium=mk855PremiumNicknameItem(op.style);
     if(premium&&!p.inventory.nicknameStyles?.includes(premium.id))throw fail('STYLE_NOT_OWNED');
     p.nicknameStyleId=Object.hasOwn(NICKNAME_STYLES_854,op.style)?op.style:'default';
   }
   p.mk306SyntheticName=op.name;normalizeNicknameProfile854(p);ensureProfileIdentity(p,{touch:true});
   return {...(old||{}),profile:p};
 }
 async function refreshDirectory(){
   const rows=await api.runtimeDirectory(db);
   names.clear();cache.clear();
   for(const [id,r] of rows){if(r.archivedAt!==undefined)continue;names.set(id,r.profile.mk306SyntheticName);cache.set(id,r)}
 }
 function profileCommand(action,rawName,style){
   const checked=nicknameInput854(rawName||'');
   if(!checked.ok){lastError='INVALID_PROFILE_NAME';return Promise.resolve(null)}
   const owner=action==='create'?'synthetic_new_'+crypto.randomUUID():selected,opId='profile_'+crypto.randomUUID();
   const promise=tail.then(async()=>{
     assertSource();
     if(pending.size||mk872HasActiveLearning())throw fail('ACTIVE_LESSON');
     const record=cache.get(owner);
     const receipt=await profileCommit({id:opId,action,profileId:owner,name:checked.name,style,expectedEpoch:epoch,expectedRevision:action==='create'?null:record?.revision});
     lastCommitted=clone(receipt);
     try{await refreshDirectory();project(owner);if(rawSource()!==source)throw fail('HISTORICAL_SOURCE_CHANGED');stats();closeModal();lastError=null;}
     catch(e){blocked=true;lastError='COMMITTED_PROJECTION_FAILED';return {...receipt,committed:true,presentationPending:true}}
     return {...receipt,committed:true};
   });
   tail=promise.then(()=>true,e=>{lastError=e.code||e.name||String(e);return false});
   return promise.catch(()=>null);
 }
 function showArchiveConfirmation(id){
   if(!teacherUnlocked)return openTeacherEntry();
   const name=names.get(id);if(!name)return;
   // Actual teacher action: explicit reversible retention, not the legacy
   // misleading "permanent deletion" dialog. No raw-data deletion.
   show('<div class="mtop"><h2>Архивировать профиль?</h2></div><p>Данные сохранятся в архиве. Профиль исчезнет из списка. Введите точное имя: <b>'+esc(name)+'</b></p><input id="mk306ArchiveName" autocomplete="off"><div class="actions"><button class="btn" id="mk306ArchiveCancel">Отмена</button><button class="btn" id="mk306ArchiveConfirm" disabled>Архивировать</button></div><div id="mk306ArchiveError" role="alert"></div>');
   const input=document.getElementById('mk306ArchiveName'),button=document.getElementById('mk306ArchiveConfirm');
   input.addEventListener('input',()=>{button.disabled=input.value.trim()!==name});
   document.getElementById('mk306ArchiveCancel').onclick=()=>closeModal();
   button.onclick=async()=>{button.disabled=true;const result=await archiveProfile(id,input.value);if(!result?.committed){const error=document.getElementById('mk306ArchiveError');if(error)error.textContent='Архивирование не выполнено: '+lastError;button.disabled=input.value.trim()!==name}};
 }
 function archiveProfile(id,value){
   if(!teacherUnlocked||names.get(id)!==String(value||'').trim()){lastError='ARCHIVE_CONFIRMATION_REQUIRED';return Promise.resolve(null)}
   const name=names.get(id),revision=cache.get(id)?.revision,opId='profile_'+crypto.randomUUID();
   const promise=tail.then(async()=>{
     assertSource();
     if(!teacherUnlocked)throw fail('ARCHIVE_CONFIRMATION_REQUIRED');
     if(pending.size||mk872HasActiveLearning())throw fail('ACTIVE_LESSON');
     const receipt=await profileCommit({id:opId,action:'archive',profileId:id,name,style:'default',expectedEpoch:epoch,expectedRevision:revision});
     lastCommitted=clone(receipt);
     try{
       await refreshDirectory();project(names.has(selected)?selected:names.keys().next().value);
       if(teacherViewingProfileId===id)teacherViewingProfileId=null;
       if(rawSource()!==source)throw fail('HISTORICAL_SOURCE_CHANGED');
       closeModal();stats();lastError=null;
     }catch(e){blocked=true;lastError='COMMITTED_PROJECTION_FAILED';return {...receipt,committed:true,presentationPending:true}}
     return {...receipt,committed:true};
   });
   tail=promise.then(()=>true,e=>{lastError=e.code||e.name||String(e);return false});
   return promise.catch(()=>null);
 }
 async function showArchivedProfiles(){
   if(!teacherUnlocked)return openTeacherEntry();
   try{
     await tail;assertSource();
     const rows=(await api.runtimeDirectory(db)).filter(([,r])=>r.archivedAt!==undefined);
     show('<div class="mtop"><h2>Архив учеников</h2></div><div id="mk306ArchiveRows"></div><button class="btn" id="mk306ArchiveBack">Закрыть</button>');
     const host=document.getElementById('mk306ArchiveRows');
     for(const [id,r] of rows){
       const row=document.createElement('div'),label=document.createElement('label'),input=document.createElement('input'),button=document.createElement('button');
       label.textContent=r.profile.mk306SyntheticName;input.placeholder='Точное имя ученика';input.setAttribute('aria-label','Имя '+r.profile.mk306SyntheticName);
       button.textContent='Восстановить';button.className='btn';button.disabled=true;
       input.oninput=()=>{button.disabled=input.value.trim()!==r.profile.mk306SyntheticName};
       button.onclick=async()=>{button.disabled=true;const res=await unarchiveProfile(id,r,input.value);if(res?.committed){await showArchivedProfiles()}else{button.disabled=false;const msg=document.createElement('p');msg.textContent='Не восстановлено: '+lastError;row.append(msg)}};
       row.append(label,input,button);host.append(row);
     }
     if(!rows.length)host.textContent='Архив пуст';
     document.getElementById('mk306ArchiveBack').onclick=()=>closeModal();
   }catch(e){lastError=e.code||e.name||String(e);return null}
 }
 function unarchiveProfile(id,snapshot,value){
   if(!teacherUnlocked||snapshot.profile.mk306SyntheticName!==String(value||'').trim()){lastError='ARCHIVE_CONFIRMATION_REQUIRED';return Promise.resolve(null)}
   const promise=tail.then(async()=>{
     assertSource();
     if(!teacherUnlocked||pending.size||mk872HasActiveLearning())throw fail('ARCHIVE_CONFIRMATION_REQUIRED');
     const receipt=await profileCommit({id:'profile_'+crypto.randomUUID(),action:'unarchive',profileId:id,name:snapshot.profile.mk306SyntheticName,style:'default',expectedEpoch:epoch,expectedRevision:snapshot.revision});
     lastCommitted=clone(receipt);
     try{await refreshDirectory();project(selected);stats();if(rawSource()!==source)throw fail('HISTORICAL_SOURCE_CHANGED');lastError=null;}
     catch(e){blocked=true;lastError='COMMITTED_PROJECTION_FAILED';return {...receipt,committed:true,presentationPending:true}}
     return {...receipt,committed:true};
   });
   tail=promise.then(()=>true,e=>{lastError=e.code||e.name||String(e);return false});
   return promise.catch(()=>null);
 }
 async function select(i){
   await tail;assertSource();
   const name=window._profileNames?.[i],id=[...names].find(([,v])=>v===name)?.[0];
   if(!id)throw fail('UNKNOWN_PROFILE');
   if(pending.size)throw fail('PENDING_DRAFT');
   if(mk872HasActiveLearning())throw fail('ACTIVE_LESSON');
   await refreshDirectory();if(!cache.has(id))throw fail('UNKNOWN_PROFILE');project(id);stats();closeModal();return true;
 }
 function installGuard(){
   const set=Storage.prototype.setItem,remove=Storage.prototype.removeItem,clear=Storage.prototype.clear;
   Storage.prototype.setItem=function(k,v){if(this===localStorage)deny();return set.call(this,k,v)};
   Storage.prototype.removeItem=function(k){if(this===localStorage)deny();return remove.call(this,k)};
   Storage.prototype.clear=function(){if(this===localStorage)deny();return clear.call(this)};
   // Fail closed on the known separate legacy archive database too. This
   // only constrains cooperating code in this document, not another tab.
   const open=IDBFactory.prototype.open,tx=IDBDatabase.prototype.transaction;
   IDBFactory.prototype.open=function(name,...args){if(name!==authorityName)deny();return open.call(this,name,...args)};
   IDBFactory.prototype.deleteDatabase=deny;
   IDBDatabase.prototype.transaction=function(stores,mode,...args){if(this.name!==authorityName&&mode==='readwrite')deny();return tx.call(this,stores,mode,...args)};
   for(const method of ['put','add','delete','clear']){
     const original=IDBObjectStore.prototype[method];
     IDBObjectStore.prototype[method]=function(...args){if(this.transaction.db.name!==authorityName)deny();return original.apply(this,args)};
   }
   mkV877ProtectedSet=deny;mk305PublishProfiles=deny;mk305QueueProtectedWrite=deny;mk305DrainWrites=deny;
   mkV877WriteReplacement=deny;mk305WithProfileTransaction=async()=>{lastError='UNINTEGRATED_LEGACY_TRANSACTION';return null};
   save=deny;persistSilently=deny;
   mk861OpenChestTransaction=openChest;selectProfile=select;
   createProfile=()=>profileCommand('create',document.getElementById('newProfileName')?.value,'default');
   saveProfileEdit854=(name=document.getElementById('mk854NicknameInput')?.value,style=mk854EditStyleId)=>profileCommand('rename',name,style);
   // Keep the destructive synchronous legacy entry point disabled.
   deleteProfileById=deny;
   const previousTeacherDashboard=openTeacherDashboard;
   openTeacherDashboard=function(...args){const result=previousTeacherDashboard.apply(this,args);if(teacherUnlocked){const button=document.createElement('button');button.className='btn';button.id='mk306OpenArchive';button.textContent='Архив учеников';button.onclick=showArchivedProfiles;modal.append(button);}return result};
   requestTeacherDelete=showArchiveConfirmation;
   confirmTeacherDeleteFinal=(id,value)=>archiveProfile(id,value);
   claimQuest=claimLearningQuest;
   finishBlock=completeLearningStage;
   const previousRestoreDraft=mk872RestoreDraft;
   mk872RestoreDraft=function(d){if(quickOwned(cache.get(selected)))return resumeOwnedQuick(d?.attemptId);if(ownedLearning(cache.get(selected)))return resumeOwnedLearning(d?.attemptId);return previousRestoreDraft(d)};
   startQuickTraining=startOwnedQuick;
   quickAnswer=(host,value)=>quickOwnedAction('quick.check',value);
   quickNext=()=>quickOwnedAction('quick.next');
   quickFinishTraining=()=>quickOwnedAction('quick.finish');
   startG1QuizStage=(id,level)=>startLearning(1,id,level);
   startG2QuizStage=(id,level)=>startLearning(2,id,level);
   startG3QuizStage=(id,level)=>startLearning(3,id,level);
   startQuizStage=(id,level)=>startLearning(4,id,level);
   startG5QuizStage=(id,level)=>startLearning(5,id,level);
   startG5FractionMix=()=>startLearning(5,'fraction_mix',0);
   startG6QuizStage=(id,level)=>startLearning(6,id,level);
   startG7QuizStage=(id,level)=>startLearning(7,id,level);
   startG8QuizStage=(id,level)=>startLearning(8,id,level);
   startG3WrittenStage=(id,level)=>startLearning(3,id,level);
   startColumnStage=(m,level)=>startLearning(4,'column:'+m,level);
   startTableStage=level=>startLearning(4,'table',level);
   checkColumn=checkWritten;checkTable=checkWritten;newTask=advanceLearning;practice=advanceLearning;
   checkQuizInput=checkLearningInput;pick=chooseLearning;
   nextQ=advanceLearning;quizAdvanceResolved=advanceLearning;requestQuizSkip=requestLearningSkip;
   buyShopItem=(type,id)=>shopCommand('shop.buy',type,id);
   equipShopItem=(type,id,options)=>shopCommand('shop.equip',type,id,options);
   mk865SellItem=(type,id,rate)=>Number(rate)===0.5?shopCommand('shop.sellChest',type,id):null;
   window.addEventListener('storage',e=>{if(e.storageArea===localStorage&&rawSource()!==source)blocked=true});
 }
 async function start({initialize=false,recoveryIssuerJwk}={}){
   if(active)throw fail('ALREADY_ACTIVE');
   if(!mk854HistoryReady||mkV877CorruptProfiles)throw fail('LEGACY_BOOT_NOT_READY');
   if(await mk305FlushWrites()===false)throw fail('LEGACY_BOOT_WRITE_FAILED');
   const initialSource=rawSource(),initialDigest=await digest(initialSource);
   db=await api.open();
   if(initialize){
     // Fresh test fixture only, generated by the actual v306 boot in an empty
     // browser context. Never import an arbitrary user-supplied profile set.
     if(Object.keys(profiles).length!==1)throw fail('FIXTURE_NOT_FRESH');
     const a=clone(state);a.mk306SyntheticName=currentProfile;
     normalizeProfileShopData(a,{syncRewards:false});mk861NormalizeChestProfile(a);
     const b=clone(a);b.profileId='synthetic_other_'+crypto.randomUUID();b.mk306SyntheticName='Синтетический второй ученик';b.coins=50;b.xp=0;
     await api.seed(db,{synthetic:true,sourceRevision:'isolated_runtime_fixture',legacySourceSha256:initialDigest,...(recoveryIssuerJwk?{recoveryIssuerJwk}:{}),profiles:[a,b]});
   }
   const snap=JSON.parse((await api.checkpoint(db)).raw);
   const meta=new Map(snap.records.meta).get('authority');
   if(meta?.legacySourceSha256!==initialDigest||rawSource()!==initialSource)throw fail('HISTORICAL_SOURCE_CHANGED');
   for(const [id,rec] of snap.records.profiles){
     if(typeof rec.profile.mk306SyntheticName!=='string')throw fail('NOT_RUNTIME_FIXTURE');
     if(rec.archivedAt!==undefined)continue;
     names.set(id,rec.profile.mk306SyntheticName);cache.set(id,rec);
   }
   if(names.size<1||new Set(names.values()).size!==names.size)throw fail('NOT_RUNTIME_FIXTURE');
   const gate=await api.gate(db);if(gate.phase!=='open')throw fail('WRITER_FROZEN');
   epoch=gate.epoch;commit=api.bindRuntime(db,reduce);profileCommit=api.bindProfileLifecycle(db,reduceProfile);
   const id=cache.has(state.profileId)?state.profileId:([...names].find(([,n])=>n===currentProfile)?.[0]||names.keys().next().value);
   if(!id)throw fail('FIXTURE_IDENTITY_MISMATCH');
   if(rawSource()!==initialSource)throw fail('HISTORICAL_SOURCE_CHANGED');
   source=initialSource;active=true;project(id);installGuard();
   // Resume only from the authoritative draft, never from a legacy snapshot.
   if(quickOwned(cache.get(id))){const resumed=await resumeOwnedQuick(cache.get(id).draft?.attemptId);if(!resumed){blocked=true;throw fail('QUICK_RESUME_FAILED')}}
   if(ownedLearning(cache.get(id))){const resumed=await resumeOwnedLearning(cache.get(id).draft?.attemptId);if(!resumed){blocked=true;throw fail('LEARNING_RESUME_FAILED')}}
   return {selected:id,profiles:[...names],epoch};
 }
 // Explicit signed recovery in the synthetic runtime only. The maintenance
 // operator must already have frozen the authority; the bridge does not
 // authorize the freeze or resume, nor does it accept unsigned imports.
 async function recoverSignedDraft(raw,signature,options){
   await tail;assertSource();if(pending.size)throw fail('PENDING_DRAFT');
   const receipt=await api.recoverDraft(db,raw,signature,options);
   lastCommitted=clone(receipt);
   try{cache.set(receipt.profileId,await api.read(db,receipt.profileId));lastError=null;}
   catch(e){blocked=true;lastError='COMMITTED_PROJECTION_FAILED'}
   if(rawSource()!==source)blocked=true;
   return receipt;
 }
 window.mk306RuntimeActive=()=>active;
 window.mk306RuntimeSkipExercise=skipLearning;
 window.mk306RuntimeCaptureDraft=captureDraft;
 window.mk306RuntimeReadDraft=readDraft;
 window.mk306Runtime=Object.freeze({start,showArchivedProfiles,recoverSignedDraft,resumeOwnedLearning,resumeOwnedQuick,ordinaryTopicSpec:topicSpec,schoolTopicSpec:schoolSpec,flush:()=>tail,read:id=>api.read(db,id),checkpoint:()=>api.checkpoint(db),
   status:()=>({active,blocked,lastError,legacyAttempts,selected,epoch,lastCommitted:clone(lastCommitted),pending:[...pending.values()].map(clone)})});
})();
