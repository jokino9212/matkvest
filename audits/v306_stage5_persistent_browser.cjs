'use strict';
// A fresh browser process, the same synthetic user-data directory and
// the same HTTP origin. Durable pending event must replay exactly once.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {ready}=require('./v306_bootstrap_test_helpers.cjs');
withMatkvestBrowser(async(_browser,url)=>{
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'matkvest-stage5-'));
 let context;
 const open=()=>chromium.launchPersistentContext(folder,{headless:true,args:['--no-sandbox'],viewport:{width:390,height:844},serviceWorkers:'allow'});
 try{
  context=await open();
  const p=context.pages()[0]||await context.newPage();
  await p.goto(url);await ready(p);
  await p.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',null,{timeout:90000});
  const fixture=await p.evaluate(async()=>{
   state.coins=1000;state.xp=10000;save();await mk305FlushWrites();
   startG7QuizStage('g7:rational_numbers_forms',0);
   if(!mk872PersistDraft()||!await mk305FlushWrites())throw Error('draft not committed');
   const name=currentProfile,base=mk305Clone(profiles),local=mk305Clone(profiles),draft=mk872ReadDraft();
   local[name].coins+=7;
   const event=mk305EventSnapshot(base,local,name),key=MK305_PENDING_PREFIX+event.id;
   // Deliberately commit the durable event without running the application drain.
   await mk306Runtime.stage(view=>view.setItem(key,JSON.stringify(event)));
   if(!await mk306Runtime.flush())throw Error('pending not durable');
   const live=await mk306Runtime.readVerifiedLive();
   if(!live.rows.some(r=>r.key===key))throw Error('pending not found');
   return {name,id:state.profileId,attempt:draft.attemptId,coins:base[name].coins+7,xp:base[name].xp,solved:base[name].solved,key,original:await mk306IdbMigration.readVerified(live.sourceHash)};
  });
  await context.close();context=null;
  context=await open();await context.setOffline(true);
  const resumed=context.pages()[0]||await context.newPage();
  await resumed.goto(url,{waitUntil:'domcontentloaded'});await ready(resumed);
  const read=()=>resumed.evaluate(async f=>{
   const live=await mk306Runtime.readVerifiedLive(),doc=JSON.parse(live.rows.find(r=>r.key==='mq4_v305_authority').raw),profile=doc.profiles[f.name],draft=mk872ReadDraft();
   return {id:profile.profileId,attempt:draft?.attemptId,coins:profile.coins,xp:profile.xp,solved:profile.solved,pending:live.rows.some(r=>r.key===f.key),original:await mk306IdbMigration.readVerified(live.sourceHash),worker:!!navigator.serviceWorker.controller,usable:mk872DraftUsable(draft)};
  },fixture);
  const after=await read();
  const {name,key,...expected}=fixture;
  assert.deepEqual(after,{...expected,pending:false,worker:true,usable:true});
  await resumed.reload({waitUntil:'domcontentloaded'});await ready(resumed);
  assert.deepEqual(await read(),after);
  console.log('PASS_STAGE5_PERSISTENT_BROWSER_RESTART',JSON.stringify({id:after.id,attempt:after.attempt,coins:after.coins,worker:after.worker}));
 }finally{if(context)await context.close();await fs.rm(folder,{recursive:true,force:true})}
}).catch(e=>{console.error(e);process.exitCode=1});
