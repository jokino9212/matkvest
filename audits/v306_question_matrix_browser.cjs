'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
withMatkvestBrowser(async(browser,url)=>{
 const ctx=await browser.newContext({serviceWorkers:'block'});
 try{
  const p=await ctx.newPage();await p.addInitScript(()=>sessionStorage.setItem('mk306_runtime_fixture','synthetic'));
  await p.goto(url+'?mk306_runtime=synthetic');await p.waitForFunction(()=>mk854HistoryReady&&typeof mk306QuestionCodec==='object');
  const report=await p.evaluate(()=>{
   const seed0=20261201;let seed=seed0;
   const oldRandom=Math.random,oldBlock=blockSession,oldQid=qid,oldState=state;
   Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
   const report={seed:seed0,attempted:0,encoded:0,modes:{},omitted:{},failures:{},target:{attempted:0,encoded:0,variants:{},failures:[]},catalogs:[],skipped:[]};
   const codec=mk306QuestionCodec;
   function sample(grade,id,stage,pos,repeat,focus){
    const prefix='g'+grade+':',key=grade===4?String(id):String(id).startsWith(prefix)?String(id):prefix+id;
    qid=key;blockSession={kind:'g'+grade+'quiz',key,stageIndex:stage,total:STAGES[stage].count,done:pos,usedSignatures:[],items:[],finished:false};
    state=structuredClone(oldState);
    report.attempted++;if(focus)report.target.attempted++;
    let raw;
    try{
     if([3,4,5,6,7].includes(grade))raw=freshQuiz(key);
     else raw=window['makeG'+grade+'Question'](id,stage);
     const {question,mode,omissions}=codec.encodeGeneratedQuestion(raw);
     if(JSON.stringify(question)!==JSON.stringify(raw))throw Error('Wire mismatch');
     if(focus){
      if(!['fraction','number'].includes(mode)||!question._signature)throw Error('Unsupported fraction conversion variant');
      const {n,d}=question.answerRat;
      let answer;
      if(mode==='number')answer=d===1?String(n):String(n/d);
      else {
       const f=question.stage18AnswerForm,den=question.stage18FixedDenominator||d,whole=Math.floor(n/d);
       if(f?.kind==='exact')answer={stage18Fraction:true,whole:'',numerator:String(f.n),denominator:String(f.d)};
       else if(question.stage18ConversionType==='improper'||f?.kind==='improper')answer={stage18Fraction:true,whole:'',numerator:String(n*den/d),denominator:String(den)};
       else if(d===1&&!question.stage18FixedDenominator)answer={stage18Fraction:true,whole:String(n),numerator:'',denominator:''};
       else answer={stage18Fraction:true,whole:String(whole),numerator:String((n-whole*d)*den/d),denominator:String(den)};
      }
      const a=quizInputEvaluation(raw,answer),b=quizInputEvaluation(question,answer);
      if(!a.valid||!a.ok||JSON.stringify(a)!==JSON.stringify(b))throw Error('Correct answer/evaluator divergence: '+JSON.stringify({mode,form:question.stage18AnswerForm,answer,valid:a.valid,ok:a.ok}));
      report.target.encoded++;const variant=[id,stage,question.templateId||question.conversionAudit?.family||mode,mode].join(':');report.target.variants[variant]=(report.target.variants[variant]||0)+1;
     }
     report.encoded++;report.modes[mode]=(report.modes[mode]||0)+1;
     for(const path of omissions)report.omitted[path]=(report.omitted[path]||0)+1;
    }catch(e){
     const key=(e.code||e.name||'Error')+':'+(e.path||String(e.message).slice(0,180))+(e.reason?':'+e.reason:'');
     const row=report.failures[key]||(report.failures[key]={count:0,examples:[]});row.count++;
     const detail={grade,id,stage,pos,repeat,mode:raw?.answerMode||'choice',error:String(e),path:e.path||null};
     if(row.examples.length<5)row.examples.push(detail);
     if(focus)report.target.failures.push(detail);
    }
   }
   try{
    const fixtures={
      choice:{question:{choices:[{key:'a',label:'1'},{key:'b',label:'2'}],ans:'a'},right:'a',wrong:'b'},
      number:{question:{answerRat:{n:2,d:1}},right:'2',wrong:'3'},
      fraction:{question:{answerRat:{n:7,d:3},stage18AnswerForm:{kind:'exact',n:7,d:3},stage18FixedDenominator:3},right:{stage18Fraction:true,whole:'',numerator:'7',denominator:'3'},wrong:{stage18Fraction:true,whole:'',numerator:'8',denominator:'3'}},
      time:{question:{answerMinutes:600},right:'10:00',wrong:'10:01'},
      coordinate:{question:{answerPoint:{x:{n:-2,d:1},y:{n:3,d:1}}},right:{x:'-2',y:'3'},wrong:{x:'2',y:'3'}},
      remainder:{question:{answerQuotient:4,answerRemainder:1},right:{q:'4',r:'1'},wrong:{q:'4',r:'2'}},
      linear:{question:{answerLinear:{a:{n:2,d:1},b:{n:3,d:1}},requireCanonicalLinear:true},right:'2x+3',wrong:'2x+4'},
      ratio:{question:{answerRatio:[2,3],requireReducedRatio:true},right:'2:3',wrong:'4:6'},
      multi:{question:{answerList:[1,2,3]},right:'1 2 3',wrong:'3 2 1'}
    };
    qid='g5:frac_to_mixed';blockSession={key:qid,kind:'g5quiz',stageIndex:0,done:0,total:5};
    report.evaluatorModes={};
    for(const [mode,f] of Object.entries(fixtures)){
      const raw={text:'Synthetic answer contract',answerMode:mode,...f.question,ex:'Explanation',correctText:'Answer',stage18ConversionType:undefined,mk5Audit:{numerator:undefined}};
      const encoded=codec.encodeGeneratedQuestion(raw).question;
      const evaluate=(question,answer)=>mode==='choice'?{valid:true,ok:String(answer)===String(question.ans)}:quizInputEvaluation(question,answer);
      const a=evaluate(raw,f.right),b=evaluate(encoded,f.right),c=evaluate(raw,f.wrong),d=evaluate(encoded,f.wrong);
      report.evaluatorModes[mode]={correct:a.valid&&a.ok,wrong:c.valid&&!c.ok,wireParity:JSON.stringify(a)===JSON.stringify(b)&&JSON.stringify(c)===JSON.stringify(d)};
    }
    // Full conversion family/position matrix in the currently integrated topic
    // and its inverse. Each stage, every item position, 12 deterministic seeds.
    for(const id of ['frac_to_mixed','mixed_to_frac'])for(let stage=0;stage<3;stage++)
     for(let pos=0;pos<STAGES[stage].count;pos++)for(let repeat=0;repeat<12;repeat++)sample(5,id,stage,pos,repeat,true);
    // Broader cross-grade serialization census. No application of these topics.
    for(const grade of [1,2,3,4,5,6,7,8]){
     const catalog=grade===4?()=>TOPICS:window['g'+grade+'AllTopics'],maker=grade===4?makeQ:window['makeG'+grade+'Question'];
     if(typeof catalog!=='function'||typeof maker!=='function'){report.skipped.push({grade,reason:'catalog/generator not exposed'});continue}
     const rows=catalog();report.catalogs.push({grade,topics:rows.length});
     for(const t of rows){
      if(t.rendererType==='column'||grade===4&&['column','table'].includes(t.id)||t.implemented===false||t.status==='pending'){report.skipped.push({grade,id:t.id,reason:'non-quiz or pending'});continue}
      for(let stage=0;stage<3;stage++)for(let pos=0;pos<Math.min(3,STAGES[stage].count);pos++)sample(grade,t.id,stage,pos,0,false);
     }
    }
    // Retain original broad seed/order above. Independently stress the two
    // implicated mathematical models across every position, difficulty and seed.
    const before={attempted:report.attempted,encoded:report.encoded};
    report.geometry={families:[],attempted:0,encoded:0};
    for(const [grade,id] of [[6,'g6:parallel_perpendicular'],[8,'linear_system_graphical']]){
     const a=report.attempted,e=report.encoded;
     for(let stage=0;stage<3;stage++)for(let pos=0;pos<STAGES[stage].count;pos++)for(let repeat=0;repeat<32;repeat++){
      seed=(seed0+Math.imul(grade*1000+stage*100+pos,2654435761)+repeat)>>>0;
      sample(grade,id,stage,pos,repeat,false);
     }
     report.geometry.families.push({grade,id,attempted:report.attempted-a,encoded:report.encoded-e});
    }
    report.geometry.attempted=report.attempted-before.attempted;
    report.geometry.encoded=report.encoded-before.encoded;
    report.geometry.projectedZeros=mk306GeometryZeroCounts();
   }finally{Math.random=oldRandom;blockSession=oldBlock;qid=oldQid;state=oldState}
   return report;
  });
  fs.mkdirSync('audits/out',{recursive:true});fs.writeFileSync('audits/out/v306-question-matrix.json',JSON.stringify(report,null,2));
  console.log('V306_QUESTION_MATRIX',JSON.stringify({attempted:report.attempted,encoded:report.encoded,modes:report.modes,omitted:report.omitted,failures:report.failures,catalogs:report.catalogs,target:{attempted:report.target.attempted,encoded:report.target.encoded,variants:Object.keys(report.target.variants).length,failures:report.target.failures.slice(0,15)}}));
  assert.equal(Object.keys(report.evaluatorModes).length,9);for(const [mode,r] of Object.entries(report.evaluatorModes))assert(r.correct&&r.wrong&&r.wireParity,JSON.stringify({mode,r}));
  console.log('V306_ALL_EVALUATOR_MODES_PASS '+Object.keys(report.evaluatorModes).join(','));
  assert(report.target.attempted>0);assert.equal(report.target.encoded,report.target.attempted,JSON.stringify(report.target.failures.slice(0,15)));
  console.log('V306_QUESTION_TARGET_MATRIX_PASS '+report.target.encoded+' conversion cases');
  console.log('V306_STAGE2_GEOMETRY_MATRIX',JSON.stringify(report.geometry));
  assert.equal(report.geometry.encoded,report.geometry.attempted,JSON.stringify(report.failures));
  assert(report.geometry.projectedZeros.vectors>0,'Historical G6 signed-zero defect not exercised');
  assert.equal(report.encoded,report.attempted,JSON.stringify(report.failures));
 }finally{await ctx.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
