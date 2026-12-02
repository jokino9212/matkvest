'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {gotoApp}=require('./v306_test_navigation.cjs');
withMatkvestBrowser(async(browser,url)=>{
 const ctx=await browser.newContext({serviceWorkers:'block'});
 try{
  const p=await ctx.newPage();await gotoApp(p,url);
  const report=await p.evaluate(()=>{
   let seed=20261201;const original=Math.random;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
   const oldState=state,oldBlock=blockSession,oldQid=qid;
   const report={topics:0,stages:0,attempted:0,passed:0,failures:[],modes:{}};
   try{
    for(const grade of [1,2,3,4,5,6,7,8]){
     const catalog=grade===4?TOPICS:window['g'+grade+'AllTopics']();
     for(const row of catalog){
      const raw=rawCourseId(row.id),key=grade===4?raw:'g'+grade+':'+raw,kind=grade===4?'quiz':'g'+grade+'quiz';
      if(row.implemented===false||row.status==='pending'||row.rendererType==='pending'||grade===3&&g3WrittenMode(raw)||grade===4&&['column','table'].includes(raw)||grade===5&&raw==='fraction_mix')continue;
      report.topics++;
      for(let stage=0;stage<3;stage++){
       report.stages++;state=structuredClone(oldState);qid=key;
       blockSession={grade,topicId:raw,key,kind,stageIndex:stage,total:STAGES[stage].count,done:0,correct:0,usedSignatures:[],items:[],finished:false};
       for(let pos=0;pos<blockSession.total;pos++){
        blockSession.done=pos;report.attempted++;
        try{
         const prior=new Set(blockSession.usedSignatures),question=freshQuiz(key),mode=question.answerMode||'choice';
         if(!question._signature||prior.has(question._signature))throw Error('Missing/repeated signature');
         if(!question.text||!question.ex)throw Error('Blank exercise');
         if(question.__mk14master&&(question.sig!==question._signature||!blockSession.usedSignatures.includes(question.sig)))throw Error('Master replacement signature not registered');
         const wire=JSON.parse(JSON.stringify(question));if(wire._signature!==question._signature)throw Error('Wire signature mismatch');
         blockSession.items.push({prompt:quizAttemptPrompt(question),questionSignature:question.sig||question._signature,sourceTopicId:question.sourceTopicId||raw,finalCorrect:true,firstTry:true});
         blockSession.correct++;report.passed++;report.modes[mode]=(report.modes[mode]||0)+1;
        }catch(e){report.failures.push({grade,id:row.id,stage,pos,error:String(e)})}
       }
      }
     }
    }
   }finally{Math.random=original;state=oldState;blockSession=oldBlock;qid=oldQid}
   return report;
  });
  fs.mkdirSync('audits/out',{recursive:true});fs.writeFileSync('audits/out/v306-stage2-sequential.json',JSON.stringify(report,null,2));
  console.log('STAGE2_SEQUENTIAL',JSON.stringify({...report,failures:report.failures.slice(0,40)}));assert.equal(report.passed,report.attempted);
 }finally{await ctx.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
