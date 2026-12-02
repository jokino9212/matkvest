'use strict';
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {ready}=require('./v306_bootstrap_test_helpers.cjs');
withMatkvestBrowser(async(browser,url)=>{
 const ctx=await browser.newContext({serviceWorkers:'block'});
 try{
  const p=await ctx.newPage();await p.goto(url);await ready(p);
  const fixture=await p.evaluate(async()=>{
   state.coins=1000;state.xp=10000;save();await mk305FlushWrites();
   const name=currentProfile,x=ACHIEVEMENTS.find(x=>x.reward?.coins>0&&!state.achievementUnlocks?.[x.id]);
   const base=mk305Clone(profiles),local=mk305Clone(profiles);
   grantAchievementToProfile(local[name],x);local[name].coins+=7;
   const one=mk305EventSnapshot(base,local,name),two=mk305EventSnapshot(base,local,name);
   delete one.achievementRewards;delete two.achievementRewards;
   // Same pre-award baseline, deterministic order. One historical operation
   // remains valid; the duplicate cannot be safely split without evidence.
   one.at=1;two.at=2;
   await mk306Runtime.stage(view=>{for(const e of [one,two])view.setItem(MK305_PENDING_PREFIX+e.id,JSON.stringify(e))});
   await mk306Runtime.flush();
   return {name,coins:base[name].coins,xp:base[name].xp,reward:x.reward,id:x.id,raw:JSON.stringify(two)};
  });
  await p.reload({waitUntil:'domcontentloaded'});await ready(p);
  const read=()=>p.evaluate(async f=>{
   const live=await mk306Runtime.readVerifiedLive(),doc=JSON.parse(live.rows.find(r=>r.key==='mq4_v305_authority').raw);
   return {coins:doc.profiles[f.name].coins,xp:doc.profiles[f.name].xp,award:doc.profiles[f.name].achievementUnlocks[f.id],quarantine:live.rows.filter(r=>r.key.startsWith(MK305_LEGACY_QUARANTINE)).map(r=>r.raw),pending:live.rows.filter(r=>r.key.startsWith(MK305_PENDING_PREFIX)).length};
  },fixture);
  const after=await read();assert.equal(after.coins,fixture.coins+7+fixture.reward.coins);assert.equal(after.xp,fixture.xp+Number(fixture.reward.xp||0));assert(after.award.rewardGranted);assert(after.quarantine.includes(fixture.raw));assert.equal(after.pending,0);
  await p.reload();await ready(p);assert.deepEqual(await read(),after);
  console.log('PASS_STAGE4_LEGACY_PENDING_QUARANTINE');
 }finally{await ctx.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
