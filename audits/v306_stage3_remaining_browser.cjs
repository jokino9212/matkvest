'use strict';
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {gotoApp}=require('./v306_test_navigation.cjs');
withMatkvestBrowser(async(browser,url)=>{
 const group=process.argv[2];assert(['reroll','purchase'].includes(group));
 const ctx=await browser.newContext({serviceWorkers:'block'});
 try{
  const fresh=async()=>{const p=await ctx.newPage();await gotoApp(p,url);return p};
  const a=await fresh();
  const snapshot=p=>p.evaluate(async()=>{const live=await mk306Runtime.readVerifiedLive();return JSON.parse(live.rows.find(r=>r.key==='mq4_v305_authority').raw).profiles[currentProfile]});
  if(group==='reroll'){
   const f=await a.evaluate(async()=>{ensureQuestBoard(state,{persist:false});const q=state.quests.active.find(q=>q.status==='active');save();await mk305FlushWrites();return {id:q.id,other:state.quests.active.filter(x=>x.id!==q.id).map(x=>x.id)}});
   const b=await fresh(),before=await snapshot(a);
   assert.equal(await b.evaluate(()=>state.quests.rerollUsed),false);
   const result=await Promise.all([a,b].map(p=>p.evaluate(id=>performQuestReroll(id),f.id)));
   assert.equal(result.filter(x=>x?.replacementId).length,1);
   const c=await fresh(),after=await snapshot(c);
   assert.equal(after.quests.rerollUsed,true);
   assert.equal(after.quests.active.filter(x=>x.id===f.id).length,0);
   assert.equal(after.quests.active.length,before.quests.active.length);
   for(const id of f.other)assert(after.quests.active.some(x=>x.id===id));
   assert.equal(after.coins,before.coins);assert.equal(after.xp,before.xp);
   console.log('PASS_STAGE3_QUEST_REROLL_RACE',JSON.stringify(result));
  }else{
   await a.evaluate(async()=>{state.xp=10000;state.coins=10000;save();await mk305FlushWrites()});
   const f=await a.evaluate(()=>{const x=SHOP_CATALOG.stickers.find(x=>!x.rewardOnly&&!isOwned('stickers',x.id)&&x.price>0&&levelFor(state.xp)>=x.level);return {id:x.id,price:x.price}});
   const before=await snapshot(a),b=await fresh();
   await Promise.all([a,b].map(p=>p.evaluate(id=>buyShopItem('stickers',id),f.id)));
   const c=await fresh(),after=await snapshot(c);
   const reward=await c.evaluate(ids=>ACHIEVEMENTS.filter(x=>!ids.includes(x.id)&&state.achievementUnlocks?.[x.id]?.rewardGranted).reduce((sum,x)=>sum+Number(x.reward?.coins||0),0),Object.keys(before.achievementUnlocks||{}));
   assert.equal(after.coins,before.coins-f.price+reward);
   assert.equal(after.inventory.stickers.filter(x=>x===f.id).length,1);
   assert.equal(after.shopStats.purchases,before.shopStats.purchases+1);
   assert.equal(after.shopStats.spent,before.shopStats.spent+f.price);
   assert(after.acquisitionMetadata['stickers:'+f.id]);
   console.log('PASS_STAGE3_STORE_PURCHASE_RACE',JSON.stringify({id:f.id,price:f.price,coins:after.coins,reward}));
  }
 }finally{await ctx.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
