'use strict';
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {gotoApp}=require('./v306_test_navigation.cjs');
const {ready}=require('./v306_bootstrap_test_helpers.cjs');
withMatkvestBrowser(async(browser,url)=>{
 const ctx=await browser.newContext({serviceWorkers:'block'});
 try{
  const p=await ctx.newPage();await gotoApp(p,url);
  await p.evaluate(async()=>{startG7QuizStage('g7:rational_numbers_forms',0);mk872PersistDraft();if(!await mk305FlushWrites())throw Error('unconfirmed seed')});
  const evidence=await p.evaluate(async()=>{
   const before=await mk306Runtime.readVerifiedLive(),key=mk872DraftKey(),draft=mk872ReadDraft();
   const name=currentProfile,base=mk305Clone(profiles),local=mk305Clone(profiles);
   local[name].coins+=3;
   const event=mk305EventSnapshot(base,local,name),pending='mq4_v305_pending:'+event.id;
   const modified=JSON.stringify({...draft,updatedAt:draft.updatedAt+1});
   const eventWrite=mk306Runtime.stage(view=>view.setItem(pending,JSON.stringify(event)));
   localStorage.setItem(key,modified);
   await eventWrite;await mk306Runtime.flush();
   const after=await mk306Runtime.readVerifiedLive();
   if(after.revision!==before.revision+1)throw Error('Profile event and draft were not one revision');
   if(after.rows.find(r=>r.key===key)?.raw!==modified||after.rows.find(r=>r.key===pending)?.raw!==JSON.stringify(event))throw Error('Incomplete staged write');
   return {name,key,pending,coins:local[name].coins,draft:JSON.parse(modified),before:before.revision,after:after.revision,original:mk306Runtime.original()};
  });
  await p.reload({waitUntil:'domcontentloaded'});await ready(p);
  const resumed=await p.evaluate(async e=>{
   const live=await mk306Runtime.readVerifiedLive();
   return {coins:JSON.parse(live.rows.find(r=>r.key==='mq4_v305_authority').raw).profiles[e.name].coins,draft:JSON.parse(live.rows.find(r=>r.key===e.key).raw),pending:live.rows.some(r=>r.key===e.pending),original:mk306Runtime.original()};
  },evidence);
  assert.equal(resumed.coins,evidence.coins);assert.equal(resumed.draft.attemptId,evidence.draft.attemptId);assert.equal(resumed.pending,false);assert.deepEqual(resumed.original,evidence.original);
  const aborted=await p.evaluate(async()=>{
   const before=await mk306Runtime.readVerifiedLive(),key=mk872DraftKey();
   const a=mk306Runtime.stage(view=>view.setItem('mq4_v305_pending:abort-probe','{"probe":true}'));
   const b=mk306Runtime.stage(view=>{view.removeItem(key);throw Error('synthetic atomic abort')});
   const results=await Promise.allSettled([a,b]);await mk306Runtime.flush();
   const after=await mk306Runtime.readVerifiedLive();
   return {before,after,results:results.map(r=>r.status),fatal:mk306Runtime.failed};
  });
  assert.deepEqual(aborted.after,aborted.before);assert.deepEqual(aborted.results,['rejected','rejected']);assert.equal(aborted.fatal,true);
  console.log('PASS_STAGE2_ATOMIC_BATCH',JSON.stringify({before:evidence.before,after:evidence.after,replayed:true,abortedWithoutMutation:true}));
 }finally{await ctx.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
