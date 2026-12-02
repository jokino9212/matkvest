'use strict';
const assert=require('node:assert/strict');
const http=require('node:http');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {ready}=require('./v306_bootstrap_test_helpers.cjs');
const engine=process.env.MATKVEST_BROWSER||'chromium';
// Independent node probe must fail while the origin is physically unavailable.
function assertOriginUnavailable(url){
 return new Promise((resolve,reject)=>{
  const req=http.get(new URL('__stage5_offline_probe__',url),res=>{res.resume();reject(Error('Origin still responded: '+res.statusCode))});
  req.setTimeout(3000,()=>req.destroy(Error('Origin probe timed out')));
  req.on('error',e=>e.code==='ECONNRESET'||e.code==='ECONNREFUSED'?resolve():reject(e));
 });
}
withMatkvestBrowser(async(browser,url,network)=>{
 for(const width of [320,390,1280]){
  const context=await browser.newContext({viewport:{width,height:width===320?568:844},hasTouch:width<600,...(engine==='firefox'?{}:{isMobile:width<600})});
  try{
   const a=await context.newPage(),errors=[];a.on('pageerror',e=>errors.push(e.message));
   await a.goto(url,{waitUntil:'domcontentloaded'});await ready(a);
   await a.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',null,{timeout:90000});
   const fixture=await a.evaluate(async()=>{
    openProfiles();document.getElementById('newProfileName').value='Проверка браузера';
    if(!await createProfile())throw Error('create failed');
    state.coins=10000;state.xp=10000;save();if(!await mk305FlushWrites())throw Error('seed failed');
    const x=SHOP_CATALOG.stickers.find(x=>!x.rewardOnly&&!isOwned('stickers',x.id)&&x.price>0&&levelFor(state.xp)>=x.level);
    return {name:currentProfile,id:state.profileId,item:x.id,price:x.price,coins:state.coins,awards:Object.keys(state.achievementUnlocks||{}),purchases:state.shopStats.purchases};
   });
   const b=await context.newPage();b.on('pageerror',e=>errors.push(e.message));await b.goto(url);await ready(b);
   await Promise.all([a,b].map(p=>p.evaluate(id=>buyShopItem('stickers',id),fixture.item)));
   const c=await context.newPage();c.on('pageerror',e=>errors.push(e.message));await c.goto(url);await ready(c);
   const receipt=await c.evaluate(f=>{
    const rewards=ACHIEVEMENTS.filter(x=>!f.awards.includes(x.id)&&state.achievementUnlocks?.[x.id]?.rewardGranted).reduce((s,x)=>s+Number(x.reward?.coins||0),0);
    return {id:state.profileId,coins:state.coins,rewards,purchases:state.shopStats.purchases,count:state.inventory.stickers.filter(x=>x===f.item).length};
   },fixture);
   assert.equal(receipt.id,fixture.id);assert.equal(receipt.coins,fixture.coins-fixture.price+receipt.rewards);assert.equal(receipt.purchases,fixture.purchases+1);assert.equal(receipt.count,1);
   const draft=await c.evaluate(async()=>{
    startG7QuizStage('g7:rational_numbers_forms',0);
    if(!mk872PersistDraft()||!await mk305FlushWrites())throw Error('draft failed');
    const d=mk872ReadDraft();return {id:d.attemptId,profile:d.profileId,coins:state.coins,xp:state.xp};
   });
   await a.close();await b.close();await c.close();
   // Block actual HTTP delivery in every engine. WebKit's setOffline can reject
   // a navigation before handing it to the worker; use a real origin outage
   // there instead, without allowing an online fallback or replacing SW checks.
   network.setAvailable(false);
   await assertOriginUnavailable(url);
   if(engine!=='webkit')await context.setOffline(true);
   const offline=await context.newPage();offline.on('pageerror',e=>errors.push(e.message));
   const response=await offline.goto(url,{waitUntil:'domcontentloaded'});
   assert.ok(response&&response.ok(),'offline navigation must return a successful document');
   await ready(offline);
   const restored=await offline.evaluate(()=>{
    const d=mk872ReadDraft();return {id:d?.attemptId,profile:d?.profileId,coins:state.coins,xp:state.xp,usable:mk872DraftUsable(d),worker:!!navigator.serviceWorker.controller,overflow:document.documentElement.scrollWidth>innerWidth+2};
   });
   assert.deepEqual(restored,{...draft,usable:true,worker:true,overflow:false});
   assert.deepEqual(errors,[]);
   console.log('PASS_STAGE5_ENGINE',engine,width,JSON.stringify(restored));
  }finally{network.setAvailable(true);await context.close()}
 }
}).catch(e=>{console.error(e);process.exitCode=1});
