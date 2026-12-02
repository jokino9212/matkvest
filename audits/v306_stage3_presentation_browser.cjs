'use strict';
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {gotoApp}=require('./v306_test_navigation.cjs');
const {ready}=require('./v306_bootstrap_test_helpers.cjs');
withMatkvestBrowser(async(browser,url)=>{
 const ctx=await browser.newContext({serviceWorkers:'block',acceptDownloads:true});
 try{
  const p=await ctx.newPage();await gotoApp(p,url);
  await p.evaluate(async()=>{state.xp=10000;state.coins=1000;save();await mk305FlushWrites()});
  const snapshot=()=>p.evaluate(async()=>{
    const r=await mk306Runtime.readVerifiedLive(),a=JSON.parse(r.rows.find(x=>x.key==='mq4_v305_authority').raw);
    return {revision:r.revision,hash:r.hash,profile:a.profiles[currentProfile],original:mk306Runtime.original()};
  });
  const before=await snapshot();
  const result=await p.evaluate(async()=>{
   // Fault the actual presentation function reached only after the receipt
   // has been committed; do not replace mk861ShowReveal's defer boundary.
   mk861RollRarity=()=> 'rare';mk861PickArray=xs=>xs[0]||null;
   const old=show;
   show=html=>{if(typeof html==='string'&&html.includes('mk861-reveal'))throw Error('synthetic reveal failure');return old(html)};
   const receipt=await mk861OpenChestTransaction();
   return {receipt,failed:mk306Runtime.failed,presentation:mk306Runtime.presentationFailure};
  });
  assert(result.receipt?.transactionId);
  assert(result.failed);
  assert(result.presentation?.message.includes('synthetic reveal failure'));
  const after=await snapshot();
  assert.equal(after.profile.coins,before.profile.coins-200);
  assert.equal(after.profile.xp,before.profile.xp+60);
  assert.equal(after.profile.chestStats.totalOpened,before.profile.chestStats.totalOpened+1);
  assert(after.profile.chestHistory.some(x=>x.transactionId===result.receipt.transactionId));
  assert.equal(result.presentation.hash,after.hash);
  assert.deepEqual(after.original,before.original);
  assert.match(await p.locator('#mk306-idb-failure').innerText(),/Данные сохранены/);
  const retry=await p.evaluate(()=>mk861OpenChestTransaction());assert.equal(retry,null);
  assert.deepEqual(await snapshot(),after,'second debit after failed presentation');
  // Restart from the committed authority without replaying the debit.
  await p.reload({waitUntil:'domcontentloaded'});await ready(p);
  const restarted=await snapshot();
  assert.equal(restarted.profile.coins,after.profile.coins);
  assert.equal(restarted.profile.xp,after.profile.xp);
  assert.equal(restarted.profile.chestHistory.filter(x=>x.transactionId===result.receipt.transactionId).length,1);
  console.log('PASS_STAGE3_POSTCOMMIT_PRESENTATION',JSON.stringify({receipt:result.receipt.transactionId,coins:restarted.profile.coins,revision:after.revision}));
 }finally{await ctx.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
