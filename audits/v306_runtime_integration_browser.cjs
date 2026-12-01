'use strict';
const assert=require('node:assert/strict');
const {generateKeyPairSync,sign}=require('node:crypto');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const pass=x=>console.log('V306_RUNTIME_PASS '+x);
async function boot(ctx,address){
 const p=await ctx.newPage();p.on('pageerror',e=>console.log('V306_RUNTIME_PAGE_ERROR',String(e)));p.on('console',m=>{if(/^V306_(GENERATOR_REJECTED|JSON_REJECTION|OPTIONAL_AUDIT_FIELDS)/.test(m.text()))console.log(m.text())});
 await p.addInitScript(()=>sessionStorage.setItem('mk306_runtime_fixture','synthetic'));
 await p.goto(address);await p.waitForFunction(()=>mk854HistoryReady&&typeof mk306Runtime?.start==='function');
 await p.waitForLoadState('load');await p.evaluate(()=>mk305FlushWrites());
 assert.deepEqual(await p.evaluate(()=>({title:document.title,og:document.querySelector('meta[property="og:title"]')?.content,twitter:document.querySelector('meta[name="twitter:title"]')?.content})),{title:'МатКвест',og:'МатКвест',twitter:'МатКвест'});
 return p;
}
const init=(p,initialize)=>p.evaluate(initialize=>mk306Runtime.start({initialize}),initialize);
const checkpoint=p=>p.evaluate(()=>mk306Runtime.checkpoint());
const read=(p,id)=>p.evaluate(id=>mk306Runtime.read(id),id);
const status=p=>p.evaluate(()=>mk306Runtime.status());
const source=p=>p.evaluate(()=>JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
withMatkvestBrowser(async(browser,url)=>{
 const address=url+'?mk306_runtime=synthetic';
 const ctx=await browser.newContext({serviceWorkers:'block'});
 try{
  // Boot both real documents before activation; no legacy boot after authority
  // is mounted. A genuinely old late writer is tested separately below.
  const a=await boot(ctx,address);
  await a.evaluate(()=>{state.coins=1000;state.xp=10000;save();return mk305FlushWrites()});
  const b=await boot(ctx,address);
  await a.evaluate(()=>mk305FlushWrites());await b.evaluate(()=>mk305FlushWrites());
  const first=await init(a,true),second=await init(b,false);
  assert.equal(first.selected,second.selected);
  const id=first.selected,other=first.profiles.find(([x])=>x!==id)[0];
  const before=await read(a,id),untouched=await read(a,other),legacy=await source(a);
  await a.evaluate(()=>openShop('chests'));
  await a.getByRole('button',{name:/Открыть за 200/}).click();
  assert.equal(await a.evaluate(()=>mk306Runtime.flush()),true);
  await a.waitForFunction(()=>!!document.querySelector('.mk861-reveal'));
  const after=await read(a,id);
  assert.equal(after.revision,before.revision+1);
  assert.equal(after.profile.coins,before.profile.coins-200);
  assert.equal(after.profile.chestStats.totalOpened,before.profile.chestStats.totalOpened+1);
  const reward=after.profile.chestHistory.at(-1);assert(reward.rewardId);
  assert.equal(after.profile.xp,before.profile.xp+reward.bonusXp);
  assert(after.profile.inventory[reward.type].includes(reward.rewardId));
  assert.equal(await source(a),legacy);
  const receipts=JSON.parse((await checkpoint(a)).raw).records.receipts;
  assert.equal(receipts.filter(([k,v])=>k.startsWith('runtime:')&&v.type==='chest.open').length,1);
  pass('real chest button commits coins XP item pity and receipt before reveal; legacy bytes unchanged');
  const stale=await b.evaluate(()=>mk861OpenChestTransaction());
  assert.equal(stale,null);assert.equal((await status(b)).lastError,'REVISION_CONFLICT');
  assert.deepEqual(await read(a,id),after);assert.deepEqual(await read(b,other),untouched);
  pass('second actual runtime stale chest action rejected without extra debit');
  // Select another profile through the actual legacy entry point. Selection
  // remains tab-local; no profile mutation or localStorage mirror write.
  await b.evaluate(()=>{window._profileNames=[...Object.keys(profiles)];return selectProfile(window._profileNames.indexOf('Синтетический второй ученик'))});
  assert.equal((await status(b)).selected,other);
  assert.equal(await b.evaluate(()=>state.coins),50);
  assert.deepEqual(await read(b,other),untouched);
  assert.equal(await source(b),legacy);
  const denied=await b.evaluate(()=>{try{save();return null}catch(e){return e.code}});
  assert.equal(denied,'LEGACY_WRITE_DISABLED_IN_SYNTHETIC_RUNTIME');
  const archiveDenied=await b.evaluate(()=>{try{indexedDB.open('matkvest-archive-refunds',1);return null}catch(e){return e.code}});
  assert.equal(archiveDenied,'LEGACY_WRITE_DISABLED_IN_SYNTHETIC_RUNTIME');
  pass('actual profile selection reads isolated IDB identity; untyped save and legacy archive open denied');
  // Test actual uncoordinated historical writer, not a claimed exclusion.
  const old=await ctx.newPage();await old.goto(url+'?historical_uncoordinated=1');
  await old.evaluate(()=>localStorage.setItem('__historical_late_write','changed'));
  await a.waitForFunction(()=>mk306Runtime.status().blocked);
  const snapshot=await checkpoint(a);
  await a.evaluate(()=>{mk861FinishReveal();return mk861OpenChestTransaction()});
  assert.deepEqual(await checkpoint(a),snapshot);
  const reopened=await boot(ctx,address);
  const rejected=await reopened.evaluate(()=>mk306Runtime.start({initialize:false}).then(()=>null,e=>e.code));
  assert.equal(rejected,'HISTORICAL_SOURCE_CHANGED');
  assert.deepEqual(await checkpoint(a),snapshot);
  pass('historical same-origin localStorage drift blocks typed commits and persistent source binding rejects reactivation');
 }finally{await ctx.close()}
 // Actual shop callbacks, with catalog validation and durable purchase/sale receipts.
 const shop=await browser.newContext({serviceWorkers:'block'});
 try{
  const a=await boot(shop,address);a.on('framenavigated',frame=>{if(frame===a.mainFrame())console.log('V306_SHOP_UNEXPECTED_NAVIGATION',frame.url())});
  await a.evaluate(()=>{state.coins=10000;state.xp=10000;save();return mk305FlushWrites()});
  const seeded=await init(a,true),id=seeded.selected,other=seeded.profiles.find(([x])=>x!==id)[0];
  const before=await read(a,id),untouched=await read(a,other),legacy=await source(a);
  const items=await a.evaluate(()=>SHOP_CATALOG.avatars.filter(x=>!x.rewardOnly&&!mk873IsArchivedAvatar(x.id)&&x.price>0&&x.level<=levelFor(state.xp)&&!state.inventory.avatars.includes(x.id)).slice(0,2).map(x=>({id:x.id,price:x.price})));
  assert.equal(items.length,2);
  const bought=await a.evaluate(item=>buyShopItem('avatars',item.id),items[0]);
  assert.equal(bought.committed,true);
  const boughtState=await read(a,id);assert.equal(boughtState.profile.coins,before.profile.coins-items[0].price);
  assert(boughtState.profile.inventory.avatars.includes(items[0].id));assert.equal(boughtState.profile.equipped.avatar,items[0].id);
  assert.equal(await a.evaluate(item=>buyShopItem('avatars',item.id),items[0]),null);
  assert.deepEqual(await read(a,id),boughtState);
  const unowned=await a.evaluate(item=>equipShopItem('avatars',item.id),items[1]);assert.equal(unowned,null);
  assert.deepEqual(await read(a,id),boughtState);
  const second=await a.evaluate(item=>buyShopItem('avatars',item.id),items[1]);assert.equal(second.committed,true);
  const equip=await a.evaluate(item=>equipShopItem('avatars',item.id),items[0]);assert.equal(equip.committed,true);
  const equipped=await read(a,id);assert.equal(equipped.profile.equipped.avatar,items[0].id);
  assert.equal(equipped.profile.coins,before.profile.coins-items[0].price-items[1].price);
  assert.equal(await a.evaluate(item=>mk865SellItem('avatars',item.id,.5),items[0]),null,'Store item not eligible for chest sale');
  assert.deepEqual(await read(a,id),equipped);
  pass('real shop purchase and equip callbacks use catalog and receipts; duplicate buy, unowned equip and store chest-sale denied');
  const opened=await a.evaluate(()=>mk861OpenChestTransaction());assert(opened?.committed&&opened.rewardId);
  const reward=await a.evaluate(r=>{const e=mk865SellEligibility(r.type,r.rewardId,state);return {type:r.type,id:r.rewardId,refund:e.refundNow,ok:e.ok,chest:e.chest}},opened);
  assert.equal(reward.ok,true);assert.equal(reward.chest,true);
  const preSale=await read(a,id);
  const sold=await a.evaluate(r=>mk865SellItem(r.type,r.id,.5),reward);assert.equal(sold?.committed,true,JSON.stringify({reward,status:await status(a)}));
  const final=await read(a,id);assert.equal(final.profile.coins,preSale.profile.coins+reward.refund);
  assert(!final.profile.inventory[reward.type].includes(reward.id));
  assert.equal(final.profile.saleHistory.filter(x=>x.transactionId===sold.transactionId).length,1);
  assert.equal(await a.evaluate(r=>mk865SellItem(r.type,r.id,.5),reward),null);
  assert.deepEqual(await read(a,id),final);assert.deepEqual(await read(a,other),untouched);assert.equal(await source(a),legacy);
  pass('actual chest-sale callback preserves refund and acquisition receipt exactly once, profile isolation and legacy bytes');
 }finally{await shop.close()}
 // Actual profile creation/edit callbacks, atomic directory and stable ID.
 const lifecycle=await browser.newContext({serviceWorkers:'block'});
 try{
  const a=await boot(lifecycle,address),b=await boot(lifecycle,address);
  await a.evaluate(()=>mk305FlushWrites());await b.evaluate(()=>mk305FlushWrites());
  const first=await init(a,true),second=await init(b,false),original=await read(a,first.selected),legacy=await source(a);
  // Prepare both visible forms before racing their actual callbacks.
  // Vue may replace the initial fallback input while mounting.
  for(const p of [a,b]){
   await p.evaluate(()=>openProfiles());
   await p.locator('#newProfileName').waitFor({state:'visible'});
   await p.locator('#newProfileName').fill('Новый ученик');
  }
  const create=page=>page.evaluate(()=>{
   const input=document.getElementById('newProfileName');
   if(!input)throw Error('Actual profile input missing');
   input.value='Новый ученик';
   const checked=nicknameInput854(input.value);
   if(!checked.ok)throw Error('Fixture nickname rejected: '+JSON.stringify(checked));
   // Invoke the live handler in the same synchronous task as the input check.
   return createProfile();
  });
  const results=await Promise.all([create(a),create(b)]);
  console.log('V306_PROFILE_RACE',JSON.stringify({results:results.map(x=>x&&{id:x.profileId,committed:x.committed}),a:await status(a),b:await status(b)}));
  assert.equal(results.filter(x=>x?.committed).length,1);assert.equal(results.filter(x=>x===null).length,1);
  const owner=results[0]?a:b,loser=results[0]?b:a,created=results.find(x=>x?.committed),id=created.profileId;
  assert.equal((await status(loser)).lastError,'PROFILE_NAME_TAKEN');
  assert.equal((await status(owner)).selected,id);
  const fresh=await read(owner,id);assert.equal(fresh.profile.mk306SyntheticName,'Новый ученик');assert.equal(fresh.revision,0);
  assert.deepEqual(fresh.profile.courseProgress,{});assert.deepEqual(fresh.profile.attemptHistory,[]);
  assert.deepEqual(await read(owner,first.selected),original);
  const directory=JSON.parse((await checkpoint(owner)).raw).records.profiles;
  assert.equal(directory.length,3);assert.equal(directory.filter(([,r])=>r.profile.mk306SyntheticName==='Новый ученик').length,1);
  const renamed=await owner.evaluate(()=>saveProfileEdit854('Новое имя','default'));
  assert.equal(renamed?.committed,true);assert.equal(renamed.profileId,id);assert.equal(renamed.revision,1);
  const after=await read(owner,id);assert.equal(after.profile.mk306SyntheticName,'Новое имя');assert.equal(after.profile.coins,fresh.profile.coins);
  assert.equal(await owner.evaluate(name=>saveProfileEdit854(name,'default'),original.profile.mk306SyntheticName),null);
  assert.equal((await status(owner)).lastError,'PROFILE_NAME_TAKEN');
  assert.deepEqual(await read(owner,id),after);
  assert.equal(await owner.evaluate(id=>{try{deleteProfileById(id);return null}catch(e){return e.code}},id),'LEGACY_WRITE_DISABLED_IN_SYNTHETIC_RUNTIME');
  assert.equal(await source(owner),legacy);assert.deepEqual(await read(owner,first.selected),original);
  pass('actual create/edit callbacks enforce atomic unique names across tabs, stable identity, no deletion or legacy write');
  // The other tab selects the still-live new profile before archival.
  await loser.evaluate(async id=>{
   const d=await mk306SyntheticIdb.open(),rows=await mk306SyntheticIdb.runtimeDirectory(d);d.close();
   // Refresh via selecting its original profile first.
   window._profileNames=[...Object.keys(profiles)];await selectProfile(window._profileNames.indexOf(currentProfile));
   window._profileNames=[...Object.keys(profiles)];await selectProfile(window._profileNames.indexOf('Новое имя'));
  },id);
  assert.equal((await status(loser)).selected,id);
  assert.equal(await owner.evaluate(id=>confirmTeacherDeleteFinal(id,'Новое имя'),id),null);
  assert.equal((await status(owner)).lastError,'ARCHIVE_CONFIRMATION_REQUIRED');
  await owner.evaluate(id=>{teacherUnlocked=true;requestTeacherDelete(id)},id);
  await owner.locator('#mk306ArchiveName').fill('Неверное имя');
  assert.equal(await owner.locator('#mk306ArchiveConfirm').isDisabled(),true);
  await owner.locator('#mk306ArchiveName').fill('Новое имя');
  await owner.locator('#mk306ArchiveConfirm').click();
  await owner.waitForFunction(()=>mk306Runtime.status().lastCommitted?.type==='profile.archive');
  assert.equal(await owner.evaluate(()=>mk306Runtime.flush()),true);
  const archived=await read(owner,id);assert.deepEqual(archived.profile,after.profile);
  assert.equal(archived.revision,after.revision+1);assert(archived.archivedAt>0);
  assert.equal(await owner.evaluate(()=>Object.hasOwn(profiles,'Новое имя')),false);
  assert.notEqual((await status(owner)).selected,id);
  assert.equal(await loser.evaluate(()=>mk861OpenChestTransaction()),null);
  assert.equal((await status(loser)).lastError,'PROFILE_ARCHIVED');
  assert.deepEqual(await read(owner,id),archived);
  assert.equal(await source(owner),legacy);assert.deepEqual(await read(owner,first.selected),original);
  pass('actual teacher archive confirmation, preserved complete profile and receipt, stale tab cannot write');
  await owner.evaluate(()=>mk306Runtime.showArchivedProfiles());
  await owner.getByRole('textbox',{name:'Имя Новое имя'}).fill('Неправильно');
  assert.equal(await owner.getByRole('button',{name:'Восстановить',exact:true}).isDisabled(),true);
  await owner.getByRole('textbox',{name:'Имя Новое имя'}).fill('Новое имя');
  await owner.getByRole('button',{name:'Восстановить',exact:true}).click();
  await owner.waitForFunction(()=>mk306Runtime.status().lastCommitted?.type==='profile.unarchive');
  assert.equal(await owner.evaluate(()=>mk306Runtime.flush()),true);
  const restored=await read(owner,id);assert.deepEqual(restored.profile,archived.profile);assert.equal(restored.archivedAt,undefined);assert.equal(restored.revision,archived.revision+1);
  assert.equal(await owner.evaluate(()=>Object.hasOwn(profiles,'Новое имя')),true);
  assert.equal(await loser.evaluate(()=>mk861OpenChestTransaction()),null);
  assert.equal((await status(loser)).lastError,'REVISION_CONFLICT');
  assert.deepEqual(await read(owner,id),restored);assert.equal(await source(owner),legacy);
  pass('teacher archive restore uses exact confirmation, same identity and bytes, stale writer still fenced by revision');
 }finally{await lifecycle.close()}
 // A real legacy quest is completed in the fixture, then actual claim UI
 // callback is routed through IndexedDB. No arbitrary reward delta accepted.
 const quests=await browser.newContext({serviceWorkers:'block'});
 try{
  const a=await boot(quests,address);
  const fixture=await a.evaluate(async()=>{
    normalizeQuestState(state);ensureQuestBoard(state,{persist:false});
    const quest=state.quests.active.find(x=>x.status==='active');
    if(!quest)throw Error('No actual quest');
    quest.progress=quest.target;quest.status='completed';quest.completedAt=Date.now();
    save();await mk305FlushWrites();return {id:quest.id,coins:Number(quest.reward?.coins||0),xp:Number(quest.reward?.xp||0)};
  });
  const seeded=await init(a,true),id=seeded.selected,before=await read(a,id),legacy=await source(a);
  await a.evaluate(()=>openQuests());
  const reward=await a.evaluate(id=>claimQuest(id),fixture.id);
  assert.equal(reward?.committed,true);assert.equal(reward.coins,fixture.coins);assert.equal(reward.xp,fixture.xp);
  const after=await read(a,id);assert.equal(after.profile.coins,before.profile.coins+fixture.coins);
  assert.equal(after.profile.xp,before.profile.xp+fixture.xp);
  assert.equal(after.profile.quests.history.filter(x=>x.id===fixture.id&&x.claimed).length,1);
  assert(!after.profile.quests.active.some(x=>x.id===fixture.id));
  assert.equal(await a.evaluate(id=>claimQuest(id),fixture.id),null);
  assert.equal((await status(a)).lastError,'QUEST_NOT_CLAIMABLE');
  assert.deepEqual(await read(a,id),after);assert.equal(await source(a),legacy);
  pass('actual quest claim callback reads durable earned reward, updates quest history and balance atomically, rejects repeat');
 }finally{await quests.close()}
 // Complete a real ordinary G5 training in the legacy fixture, stop before
 // final result, then transfer ONLY completion/bonus into typed IDB.
 const stage=await browser.newContext({serviceWorkers:'block'});
 try{
  const a=await boot(stage,address);
  await a.evaluate(()=>{openGrade(5);startG5QuizStage('frac_to_mixed',0)});
  const total=await a.evaluate(()=>blockSession.total);
  assert(total>0&&total<=30);
  for(let i=0;i<total;i++){
   await a.locator('#quizCheck').waitFor();
   const solution=await a.evaluate(()=>{
    const {n,d}=q.answerRat;
    if(q.answerMode==='fraction'){
     const den=Number(document.getElementById('quizFracDen').value),whole=Math.floor(n/d);
     return {quizFracWhole:String(whole),quizFracNum:String((n-whole*d)*den/d)};
    }
    return {quizInput:d===1?String(n):n+'/'+d};
   });
   for(const [key,value] of Object.entries(solution))await a.locator('#'+key).fill(value);
   await a.locator('#quizCheck').click();
   await a.locator('#quizNext').waitFor();
   assert.equal(await a.evaluate(()=>blockSession.done),i+1);
   if(i+1<total)await a.locator('#quizNext').click();
  }
  await a.evaluate(()=>mk305FlushWrites());
  const seeded=await init(a,true),id=seeded.selected,legacy=await source(a);
  // Persist the actual settled draft before completion, so deletion is nonvacuous.
  await a.evaluate(()=>mk872PersistDraft());
  assert.equal(await a.evaluate(()=>mk306Runtime.flush()),true);
  const before=await read(a,id);
  assert(before.draft&&before.draft.attemptId===before.profile.activeAttempt.id);
  assert.equal(before.profile.activeAttempt.done,total);assert.equal(before.profile.activeAttempt.correct,total);
  const completed=await a.evaluate(()=>finishBlock());
  assert.equal(completed?.committed,true,JSON.stringify(await status(a)));
  assert.equal(completed.passed,true);assert.equal(completed.stars,3);
  assert.equal(completed.bonusXP,10);assert.equal(completed.bonusCoins,5);
  const after=await read(a,id);assert.equal(after.profile.xp,before.profile.xp+10);assert.equal(after.profile.coins,before.profile.coins+5);
  assert.equal(after.profile.activeAttempt,null);assert.equal(after.draft,undefined);
  assert.equal(after.profile.attemptHistory.filter(r=>r.id===completed.attemptId&&r.status==='finished').length,1);
  assert.equal(await a.evaluate(()=>finishBlock()),null);
  await a.evaluate(d=>mk306RuntimeCaptureDraft(d),before.draft);
  assert.equal(await a.evaluate(()=>mk306Runtime.flush()),false);
  assert.equal((await status(a)).lastError,'ATTEMPT_ALREADY_COMPLETED');
  assert.deepEqual(await read(a,id),after);assert.equal(await source(a),legacy);
  const progress=await a.evaluate(key=>state.courseProgress[courseKey(key)],before.profile.activeAttempt.key);
  assert.equal(progress.best[0],total);assert.equal(progress.bonus[0],true);
  const receipts=JSON.parse((await checkpoint(a)).raw).records.receipts;
  assert(receipts.some(([k,r])=>k==='attempt:'+id+':'+completed.attemptId&&r.operationId===completed.operationId));
  pass('actual G5 stage completion from durable real answers commits result, bonus, quest update and attempt fence once');
 }finally{await stage.close()}
 // Start the actual topic AFTER activation. All answers and next questions
 // go through the new durable reducer, not the preactivation legacy fixture.
 const full=await browser.newContext({serviceWorkers:'block'});
 try{
  const a=await boot(full,address),seeded=await init(a,true),id=seeded.selected,other=seeded.profiles.find(([x])=>x!==id)[0];
  const initial=await read(a,id),untouched=await read(a,other),legacy=await source(a);
  assert.equal(initial.profile.xp,0,'Fixture must exercise zero XP penalty without negative zero');
  await a.evaluate(()=>openGrade(5));
  const started=await a.evaluate(()=>startG5QuizStage('frac_to_mixed',0));
  assert.equal(started?.committed,true,JSON.stringify(await status(a)));
  await a.locator('#quizCheck').waitFor();
  const first=await read(a,id),attempt=first.profile.activeAttempt.id,total=first.profile.activeAttempt.total;
  assert.equal(first.draft.attemptId,attempt);assert.equal(first.profile.activeAttempt.currentItem.itemId,started.itemId);
  const solution=()=>a.evaluate(()=>{
   const {n,d}=q.answerRat;
   if(q.answerMode==='number')return {quizInput:d===1?String(n):String(n/d)};
   const den=q.stage18FixedDenominator||d,whole=Math.floor(n/d);
   if(q.stage18ConversionType==='improper'||q.stage18AnswerForm?.kind==='improper')return {quizFracNum:String(n*den/d),quizFracDen:String(den)};
   if(q.stage18AnswerForm?.kind==='exact')return {quizFracWhole:'',quizFracNum:String(q.stage18AnswerForm.n),quizFracDen:String(q.stage18AnswerForm.d)};
   if(d===1&&!q.stage18FixedDenominator)return {quizFracWhole:String(n),quizFracNum:'',quizFracDen:''};
   const fields={quizFracWhole:String(whole),quizFracNum:String((n-whole*d)*den/d)};
   if(!q.stage18FixedDenominator)fields.quizFracDen=String(den);
   return fields;
  });
  const fill=async values=>{for(const [key,value] of Object.entries(values)){const input=a.locator('#'+key);if(await input.getAttribute('readonly')!==null){assert.equal(await input.inputValue(),value);continue}await input.fill(value)}await a.evaluate(()=>mk306Runtime.flush());};
  const correct=await solution();
  assert(Object.hasOwn(correct,'quizFracWhole'),'First exercise must use mixed-number fields');
  await fill({...correct,quizFracWhole:String(Number(correct.quizFracWhole)+10)});
  await a.locator('#quizCheck').click();
  try{await a.waitForFunction(()=>mk306Runtime.status().lastCommitted?.type==='learning.check',{},{timeout:5000})}
  catch(e){console.error('V306_LEARNING_CHECK_DIAGNOSTICS',JSON.stringify(await a.evaluate(()=>({status:mk306Runtime.status(),q,raw:quizInputRaw(q),evaluation:quizInputEvaluation(q,quizInputRaw(q)),answered,blockSession,button:document.getElementById('quizCheck')?.outerHTML,feedback:document.getElementById('qfb')?.textContent,handler:checkQuizInput.toString().slice(0,2000)}))));throw e}
  assert.equal(await a.evaluate(()=>mk306Runtime.flush()),true);
  const wrong=await read(a,id);
  assert.equal((await status(a)).lastCommitted.result.xp,0);assert.equal(Object.is((await status(a)).lastCommitted.result.xp,-0),false);
  assert.equal(wrong.profile.xp,Math.max(0,initial.profile.xp-2));assert.equal(wrong.profile.coins,initial.profile.coins);
  assert.equal(wrong.profile.mistakes,(initial.profile.mistakes||0)+1);assert.equal(wrong.profile.activeAttempt.done,0);
  assert.equal(await a.evaluate(()=>checkQuizInput()),null);assert.equal((await status(a)).lastError,'DUPLICATE_ANSWER');
  assert.equal((await read(a,id)).profile.mistakes,wrong.profile.mistakes);
  const beforeResume=await read(a,id);
  const resumed=await a.evaluate(d=>mk872RestoreDraft(d),beforeResume.draft);
  assert.equal(resumed?.resumed,true,JSON.stringify(await status(a)));assert.equal(resumed.attemptId,attempt);
  assert.deepEqual(await read(a,id),beforeResume);
  assert.equal(await a.locator('#quizFracWhole').inputValue(),String(Number(correct.quizFracWhole)+10));
  assert.equal(await a.evaluate(()=>mk306Runtime.resumeOwnedLearning('unknown_attempt')),null);
  assert.deepEqual(await read(a,id),beforeResume);
  await fill(correct);await a.locator('#quizCheck').click();await a.locator('#quizNext').waitFor();
  const repaired=await read(a,id);assert.equal(repaired.profile.xp,wrong.profile.xp+5);assert.equal(repaired.profile.coins,wrong.profile.coins);
  assert.equal(repaired.profile.activeAttempt.done,1);assert.equal(repaired.profile.activeAttempt.correct,0);
  assert.equal(repaired.profile.activeAttempt.items[0].firstTry,false);
  assert.equal(await a.evaluate(()=>checkQuizInput()),null);
  const signatures=new Set([repaired.draft.values.q._signature]),modes=new Set([repaired.draft.values.q.answerMode]);
  for(let i=1;i<total;i++){
   await a.locator('#quizNext').click();
   try{await a.locator('#quizCheck').waitFor({timeout:5000})}
   catch(e){console.error('V306_LEARNING_NEXT_DIAGNOSTICS',JSON.stringify(await a.evaluate(()=>{const s=mk306Runtime.status();return {blocked:s.blocked,lastError:s.lastError,lastCommitted:s.lastCommitted&&{type:s.lastCommitted.type,result:s.lastCommitted.result},answered,finished:blockSession?.finished,done:blockSession?.done,currentItem:blockSession?.currentItem?.itemId,signature:q?._signature,feedback:document.getElementById('qfb')?.textContent,next:document.getElementById('quizNext')?.outerHTML,check:document.getElementById('quizCheck')?.outerHTML,handler:quizAdvanceResolved.toString().slice(0,500)}})));throw e}
   const next=await read(a,id);assert.equal(next.profile.activeAttempt.id,attempt);
   assert(!signatures.has(next.draft.values.q._signature));signatures.add(next.draft.values.q._signature);modes.add(next.draft.values.q.answerMode);
   console.log('V306_LEARNING_VARIANT',JSON.stringify({index:i+1,mode:next.draft.values.q.answerMode,signature:next.draft.values.q._signature}));
   await fill(await solution());await a.locator('#quizCheck').click();await a.locator('#quizNext').waitFor();
   const r=await read(a,id);assert.equal(r.profile.activeAttempt.done,i+1);assert.equal(r.profile.activeAttempt.correct,i);
  }
  const pre=await read(a,id);
  assert.equal(pre.profile.solved,(initial.profile.solved||0)+total);
  await a.locator('#quizNext').click();await a.waitForFunction(()=>mk306Runtime.status().lastCommitted?.type==='stage.complete');
  assert.equal(await a.evaluate(()=>mk306Runtime.flush()),true);
  const after=await read(a,id);
  assert.equal(after.profile.activeAttempt,null);assert.equal(after.draft,undefined);assert.equal(after.learningMode,undefined);
  assert.equal(after.profile.attemptHistory.filter(r=>r.id===attempt).length,1);assert.deepEqual(await read(a,other),untouched);assert.equal(await source(a),legacy);
  pass('full actual G5 start, wrong/repeated/corrected answers, durable next questions and final completion entirely after IDB activation');
 }finally{await full.close()}
 // Same approved conversion family: inverse and all three difficulty levels.
 // Earlier stage progress is a synthetic fixture only; no real user imported.
 for(const topic of ['frac_to_mixed','mixed_to_frac'])for(let level=0;level<3;level++){
  if(topic==='frac_to_mixed'&&level===0)continue; // already exercised above
  const ctx=await browser.newContext({serviceWorkers:'block'});
  try{
   const a=await boot(ctx,address);
   await a.evaluate(async({topic,level})=>{
    if(level>0){const progress=progressFor('g5:'+topic);for(let i=0;i<level;i++){progress.best[i]=STAGES[i].count;progress.bonus[i]=true}save();await mk305FlushWrites()}
   },{topic,level});
   const seeded=await init(a,true),id=seeded.selected,legacy=await source(a),initial=await read(a,id);
   await a.evaluate(()=>openGrade(5));
   const started=await a.evaluate(({topic,level})=>startG5QuizStage(topic,level),{topic,level});
   assert.equal(started?.committed,true,JSON.stringify({topic,level,status:await status(a)}));
   const total=(await read(a,id)).profile.activeAttempt.total,signatures=new Set();
   for(let pos=0;pos<total;pos++){
    await a.locator('#quizCheck').waitFor({timeout:8000});
    const rec=await read(a,id);
    assert.equal(rec.profile.activeAttempt.topicId,topic);assert.equal(rec.draft.key,'g5:'+topic);
    assert(!signatures.has(rec.draft.values.q._signature));signatures.add(rec.draft.values.q._signature);
    const values=await a.evaluate(()=>{
     const {n,d}=q.answerRat;
     if(q.answerMode==='number')return {quizInput:d===1?String(n):String(n/d)};
     const f=q.stage18AnswerForm,den=q.stage18FixedDenominator||d,whole=Math.floor(n/d);
     if(f?.kind==='exact')return {quizFracNum:String(f.n),quizFracDen:String(f.d)};
     if(q.stage18ConversionType==='improper'||f?.kind==='improper')return {quizFracNum:String(n*den/d),quizFracDen:String(den)};
     if(d===1&&!q.stage18FixedDenominator)return {quizFracWhole:String(n),quizFracNum:'',quizFracDen:''};
     return {quizFracWhole:String(whole),quizFracNum:String((n-whole*d)*den/d),quizFracDen:String(den)};
    });
    for(const [key,value] of Object.entries(values)){
     const input=a.locator('#'+key);
     if(await input.getAttribute('readonly')!==null){assert.equal(await input.inputValue(),value);continue}
     await input.fill(value);
    }
    await a.evaluate(()=>mk306Runtime.flush());
    const evaluation=await a.evaluate(()=>quizInputEvaluation(q,quizInputRaw(q)));
    assert(evaluation.valid&&evaluation.ok,JSON.stringify({topic,level,pos,evaluation}));
    await a.locator('#quizCheck').click();await a.locator('#quizNext').waitFor({timeout:8000});
    const answered=await read(a,id);assert.equal(answered.profile.activeAttempt.done,pos+1);assert.equal(answered.profile.activeAttempt.correct,pos+1);
    await a.locator('#quizNext').click();
   }
   await a.waitForFunction(()=>mk306Runtime.status().lastCommitted?.type==='stage.complete');
   assert.equal(await a.evaluate(()=>mk306Runtime.flush()),true);
   const completed=await read(a,id),receipt=(await status(a)).lastCommitted;
   assert.equal(receipt.result.passed,true);assert.equal(receipt.result.stars,3);
   assert.equal(receipt.result.bonusXP,[10,20,30][level]);assert.equal(receipt.result.bonusCoins,[5,8,12][level]);
   assert.equal(completed.profile.activeAttempt,null);assert.equal(completed.draft,undefined);
   assert.equal(completed.profile.solved,(initial.profile.solved||0)+total);
   assert.equal(completed.profile.attemptHistory.filter(r=>r.id===started.attemptId).length,1);
   assert.equal(await source(a),legacy);
   console.log('V306_CONVERSION_LEVEL_PASS',JSON.stringify({topic,level,total,unique:signatures.size}));
  }finally{await ctx.close()}
 }
 pass('actual two conversion topics all difficulty levels with exact persisted answers and one-time bonuses');
 // New ordinary topic families through actual choice and typed input UI.
 // No seeded progress or rewards: all five questions are completed after activation.
 for(const topic of ['division_remainder','expand_brackets','simplify_expressions']){
  const ctx=await browser.newContext({serviceWorkers:'block'});
  try{
   const a=await boot(ctx,address),seeded=await init(a,true),id=seeded.selected;
   const initial=await read(a,id),legacy=await source(a),other=seeded.profiles.find(([pid])=>pid!==id)[0],untouched=await read(a,other);
   await a.evaluate(()=>openGrade(5));
   const started=await a.evaluate(topic=>startG5QuizStage(topic,0),topic);
   assert.equal(started?.committed,true,JSON.stringify({topic,status:await status(a)}));
   const total=(await read(a,id)).profile.activeAttempt.total,signatures=new Set(),modes=new Set();
   let wrongExercised=false;
   for(let pos=0;pos<total;pos++){
    const rec=await read(a,id),question=rec.draft.values.q,mode=question.answerMode??'choice';
    assert(!signatures.has(question._signature));signatures.add(question._signature);modes.add(mode);
    if(mode==='choice'){
     const right=question.choices.findIndex(c=>String(c.key)===String(question.ans));
     await a.locator('.answers > .answer').first().waitFor({timeout:8000});
     if(!wrongExercised){
      const wrong=question.choices.findIndex((c,i)=>i!==right);
      await a.locator('.answers > .answer').nth(wrong).click();
      await a.waitForFunction(i=>document.querySelectorAll('.answers > .answer')[i]?.disabled===true,wrong);
      await a.evaluate(()=>mk306Runtime.flush());
      const rejected=await read(a,id);
      assert.equal(rejected.profile.activeAttempt.done,pos);
      assert.deepEqual(rejected.draft.view.wrongChoices,[wrong]);
      assert.equal(rejected.profile.activeAttempt.currentItem.rewardState.wrongAttempts,1);
      const repeat=await a.evaluate(i=>pick(i),wrong);
      assert.equal(repeat,null);assert.deepEqual(await read(a,id),rejected);
      wrongExercised=true;
     }
     await a.locator('.answers > .answer').nth(right).click();
    }else{
     const values=await a.evaluate(()=>{
      if(q.answerMode==='number'){const {n,d}=q.answerRat;return {quizInput:String(n/d)}}
      if(q.answerMode==='linear')return {quizInput:q.correctText};
      if(q.answerMode==='remainder')return {quizInputQ:String(q.answerQuotient),quizInputR:String(q.answerRemainder)};
      if(q.answerMode==='fraction'){const {n,d}=q.answerRat;return {quizFracNum:String(n),quizFracDen:String(d)}}
      throw Error('Unexpected representative mode: '+q.answerMode);
     });
     for(const [key,value] of Object.entries(values))await a.locator('#'+key).fill(value);
     await a.evaluate(()=>mk306Runtime.flush());
     const ev=await a.evaluate(()=>quizInputEvaluation(q,quizInputRaw(q)));assert(ev.valid&&ev.ok,JSON.stringify({topic,mode,ev}));
     await a.locator('#quizCheck').click();
    }
    await a.locator('#quizNext').waitFor({timeout:8000});
    const answered=await read(a,id);assert.equal(answered.profile.activeAttempt.done,pos+1);
    const previousItem=answered.profile.activeAttempt.items.at(-1).itemId;
    await a.locator('#quizNext').click();
    if(pos+1<total)await a.waitForFunction(old=>blockSession?.currentItem?.itemId&&blockSession.currentItem.itemId!==old,previousItem);
   }
   await a.waitForFunction(()=>mk306Runtime.status().lastCommitted?.type==='stage.complete');
   await a.evaluate(()=>mk306Runtime.flush());
   const completed=await read(a,id),receipt=(await status(a)).lastCommitted;
   assert.equal(completed.profile.activeAttempt,null);assert.equal(completed.draft,undefined);
   assert.equal(receipt.result.correct,total-(wrongExercised?1:0));
   assert.equal(completed.profile.solved,(initial.profile.solved||0)+total);
   assert.equal(completed.profile.attemptHistory.filter(r=>r.id===started.attemptId).length,1);
   assert.deepEqual(await read(a,other),untouched);assert.equal(await source(a),legacy);
   console.log('V306_STAGE2_TOPIC_PASS',JSON.stringify({topic,total,modes:[...modes],wrongExercised}));
  }finally{await ctx.close()}
 }
 pass('ordinary G5 remainder, brackets and simplification actual UI via common transaction lifecycle');
 // Cross-grade representative actual UI: each ordinary catalog uses the same
 // typed start/check/next/complete path, including real skip confirmation.
 const crossGradeCases=[[1,'numbers_1_9'],[2,'numbers_100'],[3,'time'],[4,'numbers'],[5,'fraction_mix'],[6,'parallel_perpendicular'],[7,'linear_equation_one_variable'],[8,'linear_system_graphical']];
 const catalogProbe=await browser.newContext({serviceWorkers:'block'});
 try{
  const p=await boot(catalogProbe,address);
  const representatives=await p.evaluate(()=>{
   const seen=new Set(['coordinate-svg']);
   return g8AllTopics().filter(t=>t.implemented!==false&&t.rendererType!=='pending'&&!seen.has(t.rendererType)&&seen.add(t.rendererType)).map(t=>[8,rawCourseId(t.id)]);
  });
  for(const entry of representatives)if(!crossGradeCases.some(x=>x[0]===entry[0]&&x[1]===entry[1]))crossGradeCases.push(entry);
 }finally{await catalogProbe.close()}
 const crossGradeFailures=[];
 for(const [grade,topic] of crossGradeCases){
  const ctx=await browser.newContext({serviceWorkers:'block'});
  try{
   const a=await boot(ctx,address),seeded=await init(a,true),id=seeded.selected;
   const initial=await read(a,id),legacy=await source(a),other=seeded.profiles.find(([pid])=>pid!==id)[0],untouched=await read(a,other);
   await a.evaluate(grade=>openGrade(grade),grade);
   const started=await a.evaluate(({grade,topic})=>{
    if(grade===5&&topic==='fraction_mix')return startG5FractionMix();
    const f={1:startG1QuizStage,2:startG2QuizStage,3:startG3QuizStage,4:startQuizStage,5:startG5QuizStage,6:startG6QuizStage,7:startG7QuizStage,8:startG8QuizStage}[grade];
    return f(grade===4||grade===5?topic:'g'+grade+':'+topic,0);
   },{grade,topic});
   assert.equal(started?.committed,true,JSON.stringify({grade,topic,status:await status(a),spec:await a.evaluate(({grade,topic})=>mk306Runtime.ordinaryTopicSpec(grade,topic),{grade,topic})}));
   const total=(await read(a,id)).profile.activeAttempt.total,modes=new Set(),signatures=new Set();
   let skipped=0;
   for(let pos=0;pos<total;pos++){
    const rec=await read(a,id),question=rec.draft.values.q,mode=question.answerMode??'choice';
    assert.equal(rec.profile.activeAttempt.grade,grade);assert.equal(rec.profile.activeAttempt.topicId,topic);
    assert.equal(rec.draft.key,grade===4?topic:'g'+grade+':'+topic);
    assert(!signatures.has(question._signature));signatures.add(question._signature);modes.add(mode);
    if(grade===6&&pos===0){
     await a.locator('#quizSkip').click();await a.getByText('Да, пропустить задание',{exact:true}).click();
     await a.locator('#quizNext').waitFor({timeout:8000});
     const after=await read(a,id);
     assert.equal(after.profile.xp,rec.profile.xp);assert.equal(after.profile.coins,rec.profile.coins);
     assert.equal(after.profile.activeAttempt.items.at(-1).skipped,true);
     assert.equal(after.profile.activeAttempt.done,pos+1);skipped++;
    }else if(mode==='choice'){
     const right=question.choices.findIndex(c=>String(c.key)===String(question.ans));
     await a.locator('.answers > .answer').nth(right).click();
    }else{
     const values=await a.evaluate(()=>{
      const rat=r=>r.d===1?String(r.n):r.n+'/'+r.d;
      if(q.answerMode==='number')return {quizInput:rat(q.answerRat)};
      if(q.answerMode==='time')return {quizInput:g3TimeText(q.answerMinutes)};
      if(q.answerMode==='linear')return {quizInput:q.correctText};
      if(q.answerMode==='multi')return {quizInput:q.answerList.join(' ')};
      if(q.answerMode==='ratio')return {quizInput:q.answerRatio.join(':')};
      if(q.answerMode==='coordinate')return {quizInputX:rat(q.answerPoint.x),quizInputY:rat(q.answerPoint.y)};
      if(q.answerMode==='remainder')return {quizInputQ:String(q.answerQuotient),quizInputR:String(q.answerRemainder)};
      if(q.answerMode==='fraction'){
       const {n,d}=q.answerRat;
       if(!stage18UsesFractionBoxes(q))return {quizInput:rat(q.answerRat)};
       const f=q.stage18AnswerForm,den=q.stage18FixedDenominator||d;
       if(f?.kind==='exact')return {quizFracNum:String(f.n),quizFracDen:String(f.d)};
       if(q.stage18ConversionType==='improper'||f?.kind==='improper')return {quizFracNum:String(n*den/d),quizFracDen:String(den)};
       if(f?.kind==='mixed'){const w=Math.trunc(n/d);return d===1?{quizFracWhole:String(w)}:{quizFracWhole:String(w),quizFracNum:String(Math.abs(n-w*d)),quizFracDen:String(d)}}
       return {quizFracNum:String(n),quizFracDen:String(d)};
      }
      throw Error('Unsupported test mode '+q.answerMode);
     });
     for(const [key,value] of Object.entries(values)){
      const field=a.locator('#'+key);
      if(await field.getAttribute('readonly')!==null){assert.equal(await field.inputValue(),value);continue}
      await field.fill(value);
     }
     await a.evaluate(()=>mk306Runtime.flush());
     const ev=await a.evaluate(()=>quizInputEvaluation(q,quizInputRaw(q)));assert(ev.valid&&ev.ok,JSON.stringify({grade,topic,mode,ev}));
     await a.locator('#quizCheck').click();
    }
    await a.locator('#quizNext').waitFor({timeout:8000});
    const answered=await read(a,id);assert.equal(answered.profile.activeAttempt.done,pos+1);
    const previousItem=answered.profile.activeAttempt.items.at(-1).itemId;
    await a.locator('#quizNext').click();
    if(pos+1<total)await a.waitForFunction(old=>blockSession?.currentItem?.itemId&&blockSession.currentItem.itemId!==old,previousItem);
   }
   await a.waitForFunction(()=>mk306Runtime.status().lastCommitted?.type==='stage.complete');
   await a.evaluate(()=>mk306Runtime.flush());
   const completed=await read(a,id),receipt=(await status(a)).lastCommitted;
   assert.equal(receipt.result.correct,total-skipped);assert.equal(receipt.result.skipped,skipped);
   if(topic==='fraction_mix'){assert.equal(total,12);assert.equal(receipt.result.bonusXP,20);assert.equal(receipt.result.bonusCoins,8)}
   assert.equal(completed.profile.activeAttempt,null);assert.equal(completed.draft,undefined);
   assert.equal(completed.profile.solved,(initial.profile.solved||0)+total-skipped);
   assert.equal(completed.profile.attemptHistory.filter(r=>r.id===started.attemptId).length,1);
   assert.deepEqual(await read(a,other),untouched);assert.equal(await source(a),legacy);
   console.log('V306_STAGE2_GRADE_PASS',JSON.stringify({grade,topic,total,skipped,modes:[...modes]}));
  }catch(e){const detail={grade,topic,error:String(e),stack:String(e.stack).slice(0,1400)};crossGradeFailures.push(detail);console.log('V306_STAGE2_GRADE_FAIL',JSON.stringify(detail))}
  finally{await ctx.close()}
 }
 if(!crossGradeFailures.length)pass('ordinary quiz catalog entry points grades 1–8, visual renderer representatives and confirmed transactional skip');
 else console.log('V306_STAGE2_GRADE_FAILURES',JSON.stringify(crossGradeFailures));
 const writtenFailures=[];
 for(const [grade,topic] of [[3,'written_add'],[3,'written_subtract'],[3,'written_multiply'],[3,'written_divide'],[4,'column:add'],[4,'column:sub'],[4,'column:mul'],[4,'column:div'],[4,'table']]){
  const ctx=await browser.newContext({serviceWorkers:'block'});
  try{
   const a=await boot(ctx,address);
   await a.evaluate(()=>{state.xp=10000;save();return mk305FlushWrites()});
   const seeded=await init(a,true),id=seeded.selected,other=seeded.profiles.find(([pid])=>pid!==id)[0],untouched=await read(a,other),legacy=await source(a);
   await a.evaluate(grade=>openGrade(grade),grade);
   const nav=[];
   const cdp=await ctx.newCDPSession(a);await cdp.send('Page.enable');
   cdp.on('Page.frameRequestedNavigation',e=>{nav.push({kind:'requested',reason:e.reason,url:e.url});console.log('V306_WRITTEN_NAV_REQUEST',JSON.stringify({grade,topic,reason:e.reason,url:e.url}))});
   cdp.on('Page.frameNavigated',e=>{if(!e.frame.parentId){nav.push({kind:'document',url:e.frame.url});console.log('V306_WRITTEN_NAV_DOCUMENT',JSON.stringify({grade,topic,url:e.frame.url}))}});
   if(grade===3){await a.evaluate(topic=>openG3Topic('g3:'+topic),topic);await a.waitForFunction(topic=>mk854Route().screen==='topic'&&rawCourseId(mk854Route().topicId)===topic,topic);}
   const started=await a.evaluate(({grade,topic})=>grade===3?startG3QuizStage('g3:'+topic,0):topic==='table'?startTableStage(0):startColumnStage(topic.split(':')[1],0),{grade,topic});
   assert.equal(started?.committed,true,JSON.stringify(await status(a)));
   const table=topic==='table',primary=table?'#tablePrimary':'#columnPrimary',skip=table?'#tableSkip':'#columnSkip',host=table?'#tstage':'#stage';
   const first=await read(a,id);assert.equal(first.learningMode,'school-written-v1');
   const total=first.profile.activeAttempt.total;
   await a.locator(primary).click();await a.evaluate(()=>mk306Runtime.flush());
   let blank=await read(a,id);assert.equal(blank.profile.xp,first.profile.xp);assert.equal(blank.profile.activeAttempt.currentItem.checks.length,0);
   async function fill(wrong){
    const inputs=table?await a.evaluate(()=>[{key:'fin',answer:String(ta*tb)}]):await a.locator(host+' input[data-row][data-col]').evaluateAll(els=>els.filter(e=>!e.classList.contains('mark-in')).map(e=>({key:e.dataset.row+':'+e.dataset.col,answer:e.dataset.exp})));
    assert(inputs.length>0);
    for(let i=0;i<inputs.length;i++){
     const {key,answer}=inputs[i],selector=table?'#fin':'#stage input[data-row="'+key.split(':')[0]+'"][data-col="'+key.split(':')[1]+'"]';
     await a.locator(selector).fill(wrong&&i===0?String((Number(answer)+1)%10):answer);
    }
    await a.evaluate(()=>mk306Runtime.flush());
   }
   await fill(true);await a.locator(primary).click();await a.waitForFunction(()=>mk306Runtime.status().lastCommitted?.type==='learning.check');
   await a.evaluate(()=>mk306Runtime.flush());const wrong=await read(a,id);assert.equal(wrong.profile.activeAttempt.currentItem.checks.length,1);assert.equal(wrong.profile.activeAttempt.currentItem.rewardState.wrongAttempts,1);assert(wrong.profile.xp<first.profile.xp);
   await a.locator(primary).click();await a.evaluate(()=>mk306Runtime.flush());
   const duplicate=await read(a,id);assert.equal(duplicate.profile.xp,wrong.profile.xp);assert.equal(duplicate.profile.activeAttempt.currentItem.checks.length,1);
   const resumed=await a.evaluate(id=>mk306Runtime.resumeOwnedLearning(id),started.attemptId);assert(resumed?.resumed);
   await fill(false);await a.locator(primary).click();await a.locator(primary+'.next-ready').waitFor();
   let done=await read(a,id);assert.equal(done.profile.activeAttempt.done,1);assert.equal(done.profile.activeAttempt.items[0].firstTry,false);
   assert.equal(done.profile.xp-wrong.profile.xp,grade===4&&!table?8:5);
   for(let pos=1;pos<total;pos++){
    const prev=done.profile.activeAttempt.items.at(-1).itemId;
    await a.locator(primary).click();await a.waitForFunction(old=>blockSession?.currentItem?.itemId&&blockSession.currentItem.itemId!==old,prev);
    if(pos===1){
     const before=await read(a,id);await a.locator(skip).click();await a.getByText('Да, пропустить задание',{exact:true}).click();
     await a.locator(primary+'.next-ready').waitFor();done=await read(a,id);assert.equal(done.profile.xp,before.profile.xp);assert.equal(done.profile.coins,before.profile.coins);assert.equal(done.profile.activeAttempt.items.at(-1).skipped,true);
    }else{
     await fill(false);await a.locator(primary).click();await a.locator(primary+'.next-ready').waitFor();done=await read(a,id);
    }
    assert.equal(done.profile.activeAttempt.done,pos+1);
   }
   await a.locator(primary).click();await a.waitForFunction(()=>mk306Runtime.status().lastCommitted?.type==='stage.complete');
   await a.evaluate(()=>mk306Runtime.flush());const final=await read(a,id);
   assert.equal(final.profile.activeAttempt,null);assert.equal(final.draft,undefined);assert.equal(final.profile.attemptHistory.filter(r=>r.id===started.attemptId).length,1);assert.deepEqual(await read(a,other),untouched);assert.equal(await source(a),legacy);
   assert(!nav.some(e=>e.kind==='document'),JSON.stringify(nav));await cdp.detach();
   console.log('V306_STAGE2_WRITTEN_PASS',JSON.stringify({grade,topic,total}));
  }catch(e){const detail={grade,topic,error:String(e),stack:String(e.stack).slice(0,1200)};writtenFailures.push(detail);console.log('V306_STAGE2_WRITTEN_FAIL',JSON.stringify(detail))}
  finally{await ctx.close()}
 }
 if(!writtenFailures.length)pass('all nine written/table entry points, wrong/replay/correction, resume, confirmed skip, full block and isolation');
 else console.log('V306_STAGE2_WRITTEN_FAILURES',JSON.stringify(writtenFailures));
 const quickFailures=[];
 const catalogCtx=await browser.newContext({serviceWorkers:'block'});
 let trainers;try{const a=await boot(catalogCtx,address);trainers=await a.evaluate(()=>Object.keys(QUICK_TRAINERS));assert(trainers.length>0)}finally{await catalogCtx.close()}
 for(const trainer of trainers){
   const ctx=await browser.newContext({serviceWorkers:'block'});
   try{
     const a=await boot(ctx,address);
     await a.evaluate(()=>{state.xp=10000;save();return mk305FlushWrites()});
     const seeded=await init(a,true),id=seeded.selected,other=seeded.profiles.find(([pid])=>pid!==id)[0],untouched=await read(a,other),legacy=await source(a);
     await a.evaluate(trainer=>openQuickTrainer(trainer),trainer);
     const started=await a.evaluate(()=>startQuickTraining());assert(started?.committed,JSON.stringify(await status(a)));
     const first=await read(a,id),q=first.draft.values.quickQuestion,wrong=q.options.find(x=>String(x)!==String(q.correct));
     const option=value=>a.locator('#quickStage .quick-answer[data-quick-option='+JSON.stringify(String(value))+']');
     await option(wrong).click();await a.waitForFunction(()=>mk306Runtime.status().lastCommitted?.type==='quick.check');
     const bad=await read(a,id);assert.equal(bad.profile.xp,first.profile.xp-2);assert.equal(bad.draft.values.quickQuestion.checks.length,1);
     assert.equal(await a.evaluate(raw=>quickAnswer(document.getElementById('quickStage'),raw),String(wrong)),null);
     assert.deepEqual(await read(a,id),bad);
     assert((await a.evaluate(id=>mk306Runtime.resumeOwnedQuick(id),started.attemptId))?.resumed);
     assert.deepEqual(await read(a,id),bad);
     await option(q.correct).click();await a.locator('#quickNextBtn').waitFor();
     const done=await read(a,id);assert.equal(done.profile.xp,bad.profile.xp+2);assert.equal(done.profile.coins,bad.profile.coins);assert.equal(done.draft.values.quickSession.answered,1);
     await a.locator('#quickNextBtn').click();await a.waitForFunction(old=>quickQuestion?.instanceId!==old,q.instanceId);
     const next=await read(a,id);assert.notEqual(next.draft.values.quickQuestion.instanceId,q.instanceId);
     await option(next.draft.values.quickQuestion.correct).click();await a.locator('#quickNextBtn').waitFor();
     const second=await read(a,id);assert.equal(second.profile.xp,done.profile.xp+3);assert.equal(second.profile.coins,done.profile.coins+1);
     await a.locator('.quick-end-btn').click();await a.waitForFunction(()=>mk306Runtime.status().lastCommitted?.type==='quick.finish');
     const final=await read(a,id);assert.equal(final.draft,undefined);assert.equal(final.learningMode,undefined);
     const history=final.profile.attemptHistory.find(x=>x.id===started.attemptId);
     assert.equal(history.status,'finished');assert.equal(history.items.length,2);assert.equal(history.correct,1);
     assert.deepEqual(await read(a,other),untouched);assert.equal(await source(a),legacy);
     console.log('V306_STAGE2_QUICK_PASS',trainer);
   }catch(e){quickFailures.push({trainer,error:String(e),stack:String(e.stack).slice(0,1200)});console.log('V306_STAGE2_QUICK_FAIL',JSON.stringify(quickFailures.at(-1)))}
   finally{await ctx.close()}
 }
 if(!quickFailures.length)pass('all actual quick trainer catalogs: durable wrong/correct, repeat rejection, exact resume, next, stats and finish');
 // Separate context: a renderer fault after commit must not permit a second debit.
 const presentation=await browser.newContext({serviceWorkers:'block'});
 try{
  const a=await boot(presentation,address);
  await a.evaluate(()=>{state.coins=1000;state.xp=10000;save();return mk305FlushWrites()});
  const seeded=await init(a,true),id=seeded.selected,before=await read(a,id);
  const legacy=await source(a);
  const result=await a.evaluate(()=>{
   mk861ShowReveal=()=>{throw Error('synthetic renderer failure')};
   return mk861OpenChestTransaction();
  });
  assert.equal(result.committed,true);assert.equal(result.presentationPending,true);assert(result.operationId);
  const after=await read(a,id);assert.equal(after.revision,before.revision+1);
  assert.equal(after.profile.coins,before.profile.coins-200);
  assert.equal((await status(a)).blocked,true);
  assert.equal((await status(a)).lastError,'COMMITTED_RENDER_FAILED');
  assert.equal((await status(a)).lastCommitted.operationId,result.operationId);
  assert.equal(await a.evaluate(()=>mk861OpenChestTransaction()),null);
  assert.deepEqual(await read(a,id),after);assert.equal(await source(a),legacy);
  pass('postcommit renderer failure retains receipt, returns committed result and blocks second debit');
 }finally{await presentation.close()}
 const lesson=await browser.newContext({serviceWorkers:'block'});
 try{
  const a=await boot(lesson,address);
  // Actual exercise starts before activation: unsupported new-attempt
  // profile mutation is not yet integrated.
  await a.evaluate(()=>{openGrade(5);startG5QuizStage('frac_to_mixed',0)});
  await a.locator('#quizFracWhole').fill('-123');
  await a.locator('#quizFracNum').fill('007');
  await a.waitForFunction(()=>mk872ReadDraft()?.view?.fields?.some(f=>f.key==='quizFracNum'&&f.value==='007'));
  await a.evaluate(()=>mk305FlushWrites());
  const seed=await init(a,true),id=seed.selected,legacy=await source(a);
  await a.locator('#quizFracNum').fill('987');
  await a.waitForFunction(()=>mk872ReadDraft()?.view?.fields?.some(f=>f.key==='quizFracNum'&&f.value==='987'));
  assert.equal(await a.evaluate(()=>mk306Runtime.flush()),true);
  const rec=await read(a,id),draft=rec.draft;
  assert.equal(draft.profileId,id);assert.equal(draft.schema,2);assert.equal(draft.mode,'block');
  assert(draft.values.block.currentItem);
  assert(draft.view.fields.some(f=>f.key==='quizFracWhole'&&f.value==='-123'));
  assert(draft.view.fields.some(f=>f.key==='quizFracNum'&&f.value==='987'));
  assert.equal(await source(a),legacy);
  const snap=await checkpoint(a);
  assert(JSON.parse(snap.raw).records.receipts.some(([k,v])=>k.startsWith('runtime:')&&v.type==='draft.capture'));
  assert.equal(await a.evaluate(()=>mk872DeleteDraft()),false);
  assert.deepEqual((await read(a,id)).draft,draft);
  pass('actual input event and full legacy draft codec commit to IDB; unsupported deletion denied');
 }finally{await lesson.close()}
 // External synthetic issuer: private key stays in Node, not browser storage.
 const recovery=await browser.newContext({serviceWorkers:'block'});
 try{
  const a=await boot(recovery,address);
  await a.evaluate(()=>{openGrade(5);startG5QuizStage('frac_to_mixed',0)});
  await a.locator('#quizFracWhole').fill('-123');
  await a.locator('#quizFracNum').fill('007');
  await a.waitForFunction(()=>mk872ReadDraft()?.view?.fields?.some(f=>f.key==='quizFracNum'&&f.value==='007'));
  await a.evaluate(()=>mk305FlushWrites());
  const draft=await a.evaluate(()=>mk872ReadDraft());
  const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),jwk=publicKey.export({format:'jwk'});
  const seeded=await a.evaluate(key=>mk306Runtime.start({initialize:true,recoveryIssuerJwk:key}),jwk),id=seeded.selected;
  const before=await read(a,id),legacy=await source(a);
  assert.equal(before.profile.activeAttempt.id,draft.attemptId);assert.equal(before.draft,undefined);
  await a.evaluate(async()=>{window.maintenanceDb=await mk306SyntheticIdb.open();await mk306SyntheticIdb.transition(maintenanceDb,{id:'freeze_recover',freezeId:'recovery_window',expectedEpoch:0,action:'freeze'})});
  const now=Date.now(),grant={format:'mk306-synthetic-draft-grant-v1',operationId:'restore_draft1',profileId:id,attemptId:draft.attemptId,expectedEpoch:1,expectedRevision:before.revision,freezeId:'recovery_window',issuedAt:now-1000,expiresAt:now+120000,draft};
  const signed=x=>{const raw=JSON.stringify(x);return {raw,signature:sign('sha256',Buffer.from(raw),{key:privateKey,dsaEncoding:'ieee-p1363'}).toString('hex')}};
  const submit=(g,options)=>a.evaluate(({g,options})=>mk306Runtime.recoverSignedDraft(g.raw,g.signature,options).then(value=>({value}),e=>({code:e.code||e.name})),{g,options});
  const envelope=signed(grant);
  assert.equal((await submit({...envelope,raw:JSON.stringify({...grant,expectedRevision:99})})).code,'RECOVERY_SIGNATURE_INVALID');
  assert.equal((await submit(signed({...grant,expectedRevision:99}))).code,'REVISION_CONFLICT');
  assert.equal((await submit(signed({...grant,freezeId:'wrong_window'}))).code,'RECOVERY_FENCE_MISMATCH');
  assert.equal((await submit(signed({...grant,issuedAt:now-120000,expiresAt:now-1000}))).code,'RECOVERY_GRANT_EXPIRED');
  assert.equal((await submit(envelope,{abortBeforeCommit:true})).code,'INJECTED_ABORT');
  assert.deepEqual(await read(a,id),before);
  const accepted=await submit(envelope);assert.equal(accepted.value.replayed,false);
  const after=await read(a,id);assert.deepEqual(after.profile,before.profile);
  assert.deepEqual(after.draft,draft);assert.equal(after.revision,before.revision+1);
  assert.deepEqual(await a.evaluate(()=>mk872ReadDraft()),draft);
  assert.equal((await submit(envelope)).value.replayed,true);
  assert.equal((await submit(signed({...grant,expiresAt:now+100000}))).code,'IDEMPOTENCY_CONFLICT');
  assert.equal((await submit(signed({...grant,operationId:'restore_draft2',expectedRevision:after.revision}))).code,'RECOVERY_DRAFT_ALREADY_EXISTS');
  assert.deepEqual(await read(a,id),after);assert.equal(await source(a),legacy);
  pass('externally signed frozen draft recovery only, exact legacy codec, invalid signature/fence/revision/expiry rejected, atomic abort and replay');
 }finally{await recovery.close()}
 assert.equal(crossGradeFailures.length+writtenFailures.length+quickFailures.length,0,JSON.stringify({crossGradeFailures,writtenFailures,quickFailures}));
}).catch(e=>{console.error(e);process.exitCode=1});
