'use strict';
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {collectSource}=require('./v306_full_source_evidence.cjs');
const {createHash}=require('node:crypto');
const {writeFileSync}=require('node:fs');
const {execFileSync}=require('node:child_process');
const oldHtml=execFileSync('git',['show','6eb9b1d12cc49d6c91fe444f531192855022ff3d:index.html'],{maxBuffer:32*1024*1024});
withMatkvestBrowser(async(browser,url)=>{
 const ctx=await browser.newContext({serviceWorkers:'block'});
 try{
  const a=await ctx.newPage();await a.goto(url);
  await a.waitForFunction(()=>mk854HistoryReady&&typeof mk872ReadDraft==='function'&&typeof mk873RecordRefund==='function');
  const fixture=await a.evaluate(async()=>{
   state.coins=3000;
   const avatar=SHOP_CATALOG.avatars.find(i=>mk873IsArchivedAvatar(i.id)&&!i.rewardOnly&&i.price>0).id;
   state.inventory.avatars.push(avatar);state.equipped.avatar=avatar;
   mk865SetAcquisition(state,'avatars',avatar,'store',400,Date.now()-900000);save();await mk305FlushWrites();
   const eligibility=mk873Eligibility(state,avatar);if(!eligibility.ok)throw Error(eligibility.reason);
   const {record}=await mk873RecordRefund(state,avatar,eligibility);
   await mk873ProjectRefunds([record]);await mk305FlushWrites();
   return {id:state.profileId,receipt:record.receipt.transactionId};
  });
  await a.evaluate(()=>{openGrade(5);startG5QuizStage('frac_to_mixed',0)});
  await a.locator('#quizFracWhole').fill('-123');
  await a.locator('#quizFracNum').fill('007');
  await a.waitForFunction(()=>mk872ReadDraft()?.view?.fields?.some(f=>f.key==='quizFracNum'&&f.value==='007'));
  const before=await a.evaluate(collectSource);
  const payload=JSON.parse(before.raw);
  assert.equal(before.activationAllowed,false);assert.equal(before.observedStable,true);
  assert.equal(createHash('sha256').update(before.raw).digest('hex'),before.sha256);
  const draftKey='mk872_learning_draft_v1_'+fixture.id;
  const draft=JSON.parse(new Map(payload.localBefore).get(draftKey));
  assert.equal(draft.profileId,fixture.id);assert.equal(draft.schema,2);assert(draft.view.fields.some(f=>f.key==='quizFracNum'&&f.value==='007'));
  assert(payload.archiveBefore.rows.some(([key])=>key===fixture.receipt));
  assert(new Map(payload.localBefore).has('mq4_v305_authority'));
  assert.deepEqual(payload.localBefore,payload.localAfter);
  assert.deepEqual(payload.archiveBefore,payload.archiveAfter);
  console.log('V306_FULL_SOURCE_PASS actual legacy draft, authority and archive rows retained');
  // A genuinely pinned historical document shares the origin and can still
  // write without participating in a future experimental IDB gate.
  const old=await ctx.newPage();
  await old.route(u=>u.href===url,r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:oldHtml}));
  await old.goto(url);await old.waitForFunction(()=>mk854HistoryReady);
  const changed=await old.evaluate(async()=>{state.coins+=23;save();return await mk305FlushWrites()});
  assert.equal(changed,true);
  const after=await a.evaluate(collectSource);
  const later=JSON.parse(after.raw);
  assert.notEqual(after.sha256,before.sha256);
  assert.notEqual(new Map(later.localBefore).get('mq4_v305_authority'),new Map(payload.localBefore).get('mq4_v305_authority'));
  assert.equal(after.activationAllowed,false);
  assert.deepEqual(later.archiveBefore,payload.archiveBefore);
  console.log('V306_FULL_SOURCE_PASS actual old runtime invalidates captured authority; no activation');
  writeFileSync('v306-synthetic-full-source-evidence.json',JSON.stringify({before,after}));
 }finally{await ctx.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
