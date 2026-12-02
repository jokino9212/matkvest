'use strict';
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {gotoApp}=require('./v306_test_navigation.cjs');
withMatkvestBrowser(async(browser,url)=>{
 const ctx=await browser.newContext({serviceWorkers:'block'});
 try{
  const a=await ctx.newPage();await gotoApp(a,url);
  const fixture=await a.evaluate(async()=>{
   ensureQuestBoard(state,{persist:false});
   const q=state.quests.active.find(x=>x.templateId==='solve5')||state.quests.active[0];
   if(!q)throw Error('missing quest');
   q.progress=q.target;q.status='completed';q.completedAt=Date.now();
   save();if(!await mk305FlushWrites())throw Error('unconfirmed fixture');
   return {id:q.id,reward:q.reward,coins:state.coins,xp:state.xp,profileId:state.profileId};
  });
  const b=await ctx.newPage();await gotoApp(b,url);
  assert.equal(await b.evaluate(id=>state.quests.active.find(q=>q.id===id)?.status,fixture.id),'completed');
  const at=Date.now()+200;
  const claim=p=>p.evaluate(async({id,at})=>{await new Promise(r=>setTimeout(r,Math.max(0,at-Date.now())));return claimQuest(id)},{id:fixture.id,at});
  const result=await Promise.all([claim(a),claim(b)]);
  assert.equal(result.filter(x=>x?.instanceId===fixture.id).length,1,'duplicate quest receipt');
  const c=await ctx.newPage();await gotoApp(c,url);
  const saved=await c.evaluate(async id=>{
   const live=await mk306Runtime.readVerifiedLive(),p=JSON.parse(live.rows.find(x=>x.key==='mq4_v305_authority').raw).profiles[currentProfile];
   return {coins:p.coins,xp:p.xp,profileId:p.profileId,history:p.quests.history.filter(q=>q.id===id&&q.claimed),active:p.quests.active.filter(q=>q.id===id)};
  },fixture.id);
  assert.equal(saved.profileId,fixture.profileId);assert.equal(saved.history.length,1);assert.equal(saved.active.length,0);
  assert.equal(saved.coins,fixture.coins+Number(fixture.reward.coins||0));assert.equal(saved.xp,fixture.xp+Number(fixture.reward.xp||0));
  console.log('PASS_STAGE3_QUEST_RACE',JSON.stringify({result,coins:saved.coins,history:saved.history.length}));
 }finally{await ctx.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
