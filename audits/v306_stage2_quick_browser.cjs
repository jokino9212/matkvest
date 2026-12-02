'use strict';
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {gotoApp,reloadApp}=require('./v306_test_navigation.cjs');
withMatkvestBrowser(async(browser,url)=>{
 const catalogCtx=await browser.newContext({serviceWorkers:'block'});
 let trainers;
 try{const p=await catalogCtx.newPage();await gotoApp(p,url);trainers=await p.evaluate(()=>Object.keys(QUICK_TRAINERS));assert(trainers.length>0)}finally{await catalogCtx.close()}
 const failures=[];
 for(const trainer of trainers){
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});
  try{
   const p=await ctx.newPage();await gotoApp(p,url);
   const original=await p.evaluate(()=>JSON.stringify(mk306Runtime.original()));
   await p.evaluate(async trainer=>{state.xp=10000;save();await mk305FlushWrites();openQuickTrainer(trainer);startQuickTraining()},trainer);
   await p.locator('#quickStage .quick-answer').first().waitFor();
   const before=await p.evaluate(async()=>{if(!await mk305FlushWrites())throw Error('unconfirmed start');return {xp:state.xp,coins:state.coins,q:quickQuestion,session:quickSession,draft:mk872ReadDraft()}});
   assert(before.draft?.attemptId,'quick draft missing');
   const wrong=before.q.options.find(x=>String(x)!==String(before.q.correct));
   assert.notEqual(wrong,undefined);
   const option=v=>p.locator('#quickStage .quick-answer[data-quick-option='+JSON.stringify(String(v))+']');
   await option(wrong).click();
   const bad=await p.evaluate(async()=>{if(!await mk305FlushWrites())throw Error('unconfirmed wrong answer');return {xp:state.xp,coins:state.coins,draft:mk872ReadDraft()}});
   assert.equal(bad.xp,before.xp-2);assert.equal(bad.coins,before.coins);
   await p.evaluate(raw=>quickAnswer(document.getElementById('quickStage'),raw),String(wrong));
   assert.deepEqual(await p.evaluate(async()=>{await mk305FlushWrites();return {xp:state.xp,coins:state.coins}}),{xp:bad.xp,coins:bad.coins});
   await reloadApp(p);
   await p.locator('.mk872-training-dialog').getByRole('button',{name:'Продолжить',exact:true}).click();
   assert.deepEqual(await p.evaluate(()=>({id:mk872ReadDraft()?.attemptId,question:quickQuestion.correct,xp:state.xp,coins:state.coins})),{id:before.draft.attemptId,question:before.q.correct,xp:bad.xp,coins:bad.coins});
   await option(before.q.correct).click();await p.locator('#quickNextBtn').waitFor();
   const corrected=await p.evaluate(async()=>{await mk305FlushWrites();return {xp:state.xp,coins:state.coins,answered:quickSession.answered}});
   assert.equal(corrected.xp,bad.xp+2);assert.equal(corrected.coins,bad.coins);assert.equal(corrected.answered,1);
   await p.locator('#quickNextBtn').click();
   await p.locator('#quickStage .quick-answer').first().waitFor();
   const next=await p.evaluate(()=>quickQuestion);
   await option(next.correct).click();await p.locator('#quickNextBtn').waitFor();
   const correct=await p.evaluate(async()=>{await mk305FlushWrites();return {xp:state.xp,coins:state.coins,answered:quickSession.answered,achievementIds:ACHIEVEMENTS.filter(a=>state.achievementUnlocks?.[a.id]?.rewardGranted).map(a=>a.id),recordId:quickSession.recordId,sessions:quickStatsFor(quickTrainerId).sessionsCompleted}});
   assert.equal(correct.xp,corrected.xp+3);assert.equal(correct.coins,corrected.coins+1);assert.equal(correct.answered,2);
   await p.locator('.quick-end-btn').click();
   await p.evaluate(()=>mk305FlushWrites());
   await reloadApp(p);
   const after=await p.evaluate(({achievementIds,recordId,trainer})=>{
    const newlyGranted=ACHIEVEMENTS.filter(a=>!achievementIds.includes(a.id)&&state.achievementUnlocks?.[a.id]?.rewardGranted).map(a=>({id:a.id,xp:Number(a.reward?.xp||0),coins:Number(a.reward?.coins||0)}));
    const record=state.attemptHistory.find(x=>x.id===recordId);
    return {xp:state.xp,coins:state.coins,draft:mk872ReadDraft(),original:JSON.stringify(mk306Runtime.original()),newlyGranted,record,sessions:quickStatsFor(trainer).sessionsCompleted};
   },{achievementIds:correct.achievementIds,recordId:correct.recordId,trainer});
   assert.equal(after.xp,correct.xp+after.newlyGranted.reduce((n,a)=>n+a.xp,0));
   assert.equal(after.coins,correct.coins+after.newlyGranted.reduce((n,a)=>n+a.coins,0));
   assert.equal(after.record?.status,'finished');assert.equal(after.record.items.length,2);assert.equal(after.record.correct,1);assert.equal(after.sessions,correct.sessions+1);
   assert(!after.draft);assert.equal(after.original,original);
   await p.evaluate(async()=>{quickFinishTraining();return mk305FlushWrites()});
   assert.deepEqual(await p.evaluate(()=>({xp:state.xp,coins:state.coins})),{xp:after.xp,coins:after.coins});
   console.log('QUICK_FINISH_LEDGER',JSON.stringify({trainer,recordId:correct.recordId,newlyGranted:after.newlyGranted,sessions:after.sessions}));
   console.log('PASS_STAGE2_QUICK',trainer);
  }catch(e){failures.push({trainer,error:String(e)});console.error('FAIL_STAGE2_QUICK',trainer,e.stack)}finally{await ctx.close()}
 }
 console.log('STAGE2_QUICK_SUMMARY',JSON.stringify({total:trainers.length,failures}));assert.equal(failures.length,0);
}).catch(e=>{console.error(e);process.exitCode=1});
