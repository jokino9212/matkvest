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
    // Independently enumerate admission and every position of the actual
    // freshQuiz path in sequence. Unlike the prior sample, preserve each
    // stage's signature history and generated prompts. This is a generator
    // census, not an end-to-end attempt/transaction or independent math proof.
    const seq=report.sequential={topics:0,stages:0,attempted:0,encoded:0,admissionFailures:[],failures:{},renderers:{},modes:{},excluded:[]};
    for(const grade of [1,2,3,4,5,6,7,8]){
      const catalog=grade===4?TOPICS:window['g'+grade+'AllTopics']();
      for(const row of catalog){
        const raw=rawCourseId(row.id),key=grade===4?raw:'g'+grade+':'+raw,kind=grade===4?'quiz':'g'+grade+'quiz';
        const expected=row.implemented!==false&&row.status!=='pending'&&row.rendererType!=='pending'&&!(grade===3&&g3WrittenMode(raw))&&!(grade===4&&['column','table'].includes(raw))&&!(grade===5&&raw==='fraction_mix');
        const spec=mk306Runtime.ordinaryTopicSpec(grade,key);
        if(Boolean(spec)!==expected||spec&&(spec.grade!==grade||spec.topicId!==raw||spec.key!==key||spec.kind!==kind))seq.admissionFailures.push({grade,id:row.id,renderer:row.rendererType||null,expected,spec});
        if(!expected){seq.excluded.push({grade,id:row.id});continue}
        seq.topics++;const renderer=row.rendererType||'default';seq.renderers[renderer]=(seq.renderers[renderer]||0)+1;
        for(let stage=0;stage<3;stage++){
          seq.stages++;state=structuredClone(oldState);qid=key;
          blockSession={grade,topicId:raw,key,kind,stageIndex:stage,total:STAGES[stage].count,done:0,correct:0,usedSignatures:[],items:[],finished:false};
          for(let pos=0;pos<blockSession.total;pos++){
            blockSession.done=pos;seq.attempted++;
            try{
              const before=new Set(blockSession.usedSignatures);
              const generated=freshQuiz(key),{question,mode}=codec.encodeGeneratedQuestion(generated);
              if(!question._signature||before.has(question._signature))throw Error('Missing or repeated in-block signature');
              if(question.__mk14master&&(question.sig!==question._signature||!blockSession.usedSignatures.includes(question.sig)))throw Error('Master replacement signature not registered');
              if(JSON.stringify(question)!==JSON.stringify(generated))throw Error('Wire mismatch');
              blockSession.items.push({prompt:quizAttemptPrompt(question),questionSignature:question.sig||question._signature,sourceTopicId:question.sourceTopicId||raw,finalCorrect:true,firstTry:true});
              blockSession.correct++;seq.encoded++;seq.modes[mode]=(seq.modes[mode]||0)+1;
            }catch(e){
              const label=(e.code||e.name||'Error')+':'+(e.path||String(e.message).slice(0,120))+(e.reason?':'+e.reason:'');
              const bucket=seq.failures[label]||(seq.failures[label]={count:0,examples:[]});bucket.count++;
              if(bucket.examples.length<8)bucket.examples.push({grade,id:row.id,stage,pos,renderer,error:String(e)});
            }
          }
        }
      }
      for(const bad of ['__unknown_v306__','g'+(grade===8?1:grade+1)+':numbers'])if(mk306Runtime.ordinaryTopicSpec(grade,bad))seq.admissionFailures.push({grade,bad,reason:'invalid id admitted'});
    }
    const q0=report.attempted,e0=report.encoded;
    const z0=mk306GeometryZeroCounts().quadratic;
    for(const id of ['quadratic_discriminant_formula','quadratic_roots_cases','vieta_theorem'])
      for(let stage=0;stage<3;stage++)for(let pos=0;pos<STAGES[stage].count;pos++)for(let repeat=0;repeat<32;repeat++){
        seed=(seed0+Math.imul(8000+stage*100+pos,2654435761)+repeat)>>>0;sample(8,id,stage,pos,repeat,false);
      }
    report.quadratic={attempted:report.attempted-q0,encoded:report.encoded-e0,projectedZeros:mk306GeometryZeroCounts().quadratic-z0};
   }finally{Math.random=oldRandom;blockSession=oldBlock;qid=oldQid;state=oldState}
   return report;
  });
  fs.mkdirSync('audits/out',{recursive:true});fs.writeFileSync('audits/out/v306-question-matrix.json',JSON.stringify(report,null,2));
  console.log('V306_QUESTION_MATRIX',JSON.stringify({attempted:report.attempted,encoded:report.encoded,modes:report.modes,omitted:report.omitted,failures:report.failures,catalogs:report.catalogs,target:{attempted:report.target.attempted,encoded:report.target.encoded,variants:Object.keys(report.target.variants).length,failures:report.target.failures.slice(0,15)}}));
  console.log('V306_STAGE2_SEQUENTIAL_CATALOG',JSON.stringify(report.sequential));
  assert.equal(Object.keys(report.evaluatorModes).length,9);for(const [mode,r] of Object.entries(report.evaluatorModes))assert(r.correct&&r.wrong&&r.wireParity,JSON.stringify({mode,r}));
  console.log('V306_ALL_EVALUATOR_MODES_PASS '+Object.keys(report.evaluatorModes).join(','));
  assert(report.target.attempted>0);assert.equal(report.target.encoded,report.target.attempted,JSON.stringify(report.target.failures.slice(0,15)));
  console.log('V306_QUESTION_TARGET_MATRIX_PASS '+report.target.encoded+' conversion cases');
  console.log('V306_STAGE2_GEOMETRY_MATRIX',JSON.stringify(report.geometry));
  assert.equal(report.geometry.encoded,report.geometry.attempted,JSON.stringify(report.failures));
  assert(report.geometry.projectedZeros.vectors>0,'Historical G6 signed-zero defect not exercised');
  console.log('V306_STAGE2_QUADRATIC_MATRIX',JSON.stringify(report.quadratic));
  assert.equal(report.quadratic.encoded,report.quadratic.attempted,JSON.stringify(report.failures));
  assert(report.quadratic.projectedZeros>0,'Quadratic signed-zero regression not exercised');
  assert.equal(report.encoded,report.attempted,JSON.stringify(report.failures));
  assert.equal(report.sequential.admissionFailures.length,0,JSON.stringify(report.sequential.admissionFailures));
  assert.equal(report.sequential.encoded,report.sequential.attempted,JSON.stringify(report.sequential.failures));
 }finally{await ctx.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
