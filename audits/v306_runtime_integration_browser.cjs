'use strict';
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const pass=x=>console.log('V306_RUNTIME_PASS '+x);
async function boot(ctx,address){
 const p=await ctx.newPage();p.on('pageerror',e=>console.log('V306_RUNTIME_PAGE_ERROR',String(e)));
 await p.addInitScript(()=>sessionStorage.setItem('mk306_runtime_fixture','synthetic'));
 await p.goto(address);await p.waitForFunction(()=>mk854HistoryReady&&typeof mk306Runtime?.start==='function');
 await p.waitForLoadState('load');await p.evaluate(()=>mk305FlushWrites());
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
}).catch(e=>{console.error(e);process.exitCode=1});
