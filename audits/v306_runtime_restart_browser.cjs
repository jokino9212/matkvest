'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const config={headless:true,serviceWorkers:'block',args:['--no-sandbox']};
async function boot(ctx,address){
 const p=await ctx.newPage();
 p.on('pageerror',e=>console.error('V306_RESTART_PAGE_ERROR',String(e)));
 await p.addInitScript(()=>sessionStorage.setItem('mk306_runtime_fixture','synthetic'));
 await p.goto(address);await p.waitForFunction(()=>mk854HistoryReady&&typeof mk306Runtime?.start==='function');
 await p.waitForLoadState('load');await p.evaluate(()=>mk305FlushWrites());
 assert.equal(await p.title(),'МатКвест');
 return p;
}
const checkpoint=p=>p.evaluate(()=>mk306Runtime.checkpoint());
const source=p=>p.evaluate(()=>JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
const read=(p,id)=>p.evaluate(id=>mk306Runtime.read(id),id);
const status=p=>p.evaluate(()=>mk306Runtime.status());
async function fill(p,values){for(const [id,value] of Object.entries(values))await p.locator('#'+id).fill(value);await p.evaluate(()=>mk306Runtime.flush())}
withMatkvestBrowser(async(_,url)=>{
 const address=url+'?mk306_runtime=synthetic',dir=mkdtempSync(join(tmpdir(),'mk306-actual-restart-'));
 let ctx;
 try{
  ctx=await chromium.launchPersistentContext(dir,config);
  let p=await boot(ctx,address);
  const seeded=await p.evaluate(()=>mk306Runtime.start({initialize:true})),id=seeded.selected;
  await p.evaluate(()=>openGrade(5));
  const started=await p.evaluate(()=>startG5QuizStage('frac_to_mixed',0));
  assert.equal(started?.committed,true,JSON.stringify(await status(p)));
  await p.locator('#quizCheck').waitFor();
  const correct=await p.evaluate(()=>{const {n,d}=q.answerRat,den=Number(document.getElementById('quizFracDen').value),whole=Math.floor(n/d);return {quizFracWhole:String(whole),quizFracNum:String((n-whole*d)*den/d)}});
  const wrong={...correct,quizFracWhole:String(Number(correct.quizFracWhole)+10)};
  await fill(p,wrong);await p.locator('#quizCheck').click();
  await p.waitForFunction(()=>mk306Runtime.status().lastCommitted?.type==='learning.check');
  assert.equal(await p.evaluate(()=>mk306Runtime.flush()),true);
  const before=await read(p,id),snap=await checkpoint(p),legacy=await source(p);
  assert.equal(before.profile.activeAttempt.currentItem.rewardState.wrongAttempts,1);
  assert.equal(before.draft.values.answered,false);
  await ctx.close();ctx=null;
  ctx=await chromium.launchPersistentContext(dir,config);
  p=await boot(ctx,address);
  const observed=await source(p);
  console.log('V306_ACTUAL_RESTART_SOURCE',JSON.stringify({equal:observed===legacy,changedKeys:[...new Set([...JSON.parse(legacy).map(x=>x[0]),...JSON.parse(observed).map(x=>x[0])])].filter(k=>new Map(JSON.parse(legacy)).get(k)!==new Map(JSON.parse(observed)).get(k))}));
  assert.equal(observed,legacy,'Legacy source changed on ordinary restart; cannot silently rebind');
  const reopened=await p.evaluate(()=>mk306Runtime.start({initialize:false}).then(value=>({value}),e=>({code:e.code||e.name,message:e.message,status:mk306Runtime.status()})));
  assert.equal(reopened.value?.selected,id,JSON.stringify(reopened));
  await p.locator('#quizCheck').waitFor();
  assert.deepEqual(await checkpoint(p),snap);
  assert.deepEqual(await read(p,id),before);
  assert.equal(await p.locator('#quizFracWhole').inputValue(),wrong.quizFracWhole);
  assert.equal(await p.locator('#quizFracNum').inputValue(),wrong.quizFracNum);
  const duplicate=await p.evaluate(()=>checkQuizInput());assert.equal(duplicate,null);
  assert.equal((await status(p)).lastError,'DUPLICATE_ANSWER');
  assert.deepEqual(await read(p,id),before);
  await fill(p,correct);await p.locator('#quizCheck').click();await p.locator('#quizNext').waitFor();
  const repaired=await read(p,id);
  assert.equal(repaired.profile.activeAttempt.id,before.profile.activeAttempt.id);
  assert.equal(repaired.profile.activeAttempt.items[0].itemId,before.profile.activeAttempt.currentItem.itemId);
  assert.equal(repaired.profile.xp,before.profile.xp+5);
  assert.equal(repaired.profile.coins,before.profile.coins);
  assert.equal(await source(p),legacy);
  console.log('V306_ACTUAL_RESTART_PASS full mounted app survives independent Chromium process restart, exact attempt, wrong answer, input, receipt and corrected reward');
 }finally{if(ctx)await ctx.close();rmSync(dir,{recursive:true,force:true})}
}).catch(e=>{console.error(e);process.exitCode=1});
