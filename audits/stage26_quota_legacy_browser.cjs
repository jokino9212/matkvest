'use strict';
const {ready}=require('./v306_bootstrap_test_helpers.cjs');
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {execFileSync}=require('node:child_process');
const oldHtml=execFileSync('git',['show','9f06afc8134e007c3e72eae231c8f9b519678fe5:index.html'],{maxBuffer:32*1024*1024});
async function seedLegacy(page,url,seed){
 const oldRoute=u=>u.href===url;
 await page.route(oldRoute,r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:oldHtml}));
 await page.goto(url,{waitUntil:'domcontentloaded'});
 assert.equal(await page.evaluate(()=>localStorage.getItem('mq4_v305_authority')),null);
 const result=await page.evaluate(seed);
 await page.unroute(oldRoute);
 await page.reload({waitUntil:'domcontentloaded'});
 await ready(page);
 await page.evaluate(()=>mk305FlushWrites());
 return result;
}
async function main(browser,url){
 let failures=0;
 try{
 for(const width of [320,390,768]){
  const context=await browser.newContext({viewport:{width,height:720},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
  const page=await context.newPage();
  try{
   const seed=await seedLegacy(page,url,()=>{
    const old={...EMPTY_STATE,xp:612,coins:248,courseProgress:{'numbers':{best:[4,1,0],bonus:[true,false,false]}}};
    delete old.profileId;
    localStorage.removeItem('mq4_profiles');
    localStorage.setItem('mq4_current_profile','Старый ученик');
    localStorage.setItem('mq4',JSON.stringify(old));
    let lo=0,hi=8*1024*1024;while(hi-lo>1){let n=(lo+hi)>>1;try{localStorage.setItem('test-native-quota','x'.repeat(n));lo=n}catch(e){if(e.name!=='QuotaExceededError')throw e;hi=n}}
    let full=false;try{localStorage.setItem('mq4_v305_authority','x'.repeat(2048))}catch(e){full=e.name==='QuotaExceededError'}
    if(!full)throw Error('Native quota not exercised');
    return old;
   });
   await page.evaluate(()=>{save();return mk305FlushWrites()});
   const migrated=await page.evaluate(()=>({
     profile:currentProfile,id:state.profileId,xp:state.xp,coins:state.coins,
     progress:state.courseProgress['g4:numbers']?.best,
     persisted:JSON.parse(localStorage.getItem('mq4_profiles')||'{}')['Старый ученик']?.xp
   }));
   assert.equal(migrated.profile,'Старый ученик');
   assert.equal(migrated.xp,612);
   assert.equal(migrated.coins,248);
   assert(migrated.id?.startsWith('student_'),'Missing migrated profile ID');
   assert.equal(migrated.progress?.[0],4,'Lost old stage progress');
   assert.equal(migrated.persisted,612,'Migration not persisted');
   const result=await page.evaluate(async()=>{
    const original=JSON.stringify(mk306Runtime.original()),before=await mk306Runtime.readVerifiedLive();
    state.coins+=1;save();const ok=await mk305FlushWrites();
    const after=await mk306Runtime.readVerifiedLive(),get=(row,key)=>row.rows.find(r=>r.key===key)?.raw;
    return {ok,originalIntact:JSON.stringify(mk306Runtime.original())===original,old:JSON.parse(get(before,'mq4_v305_authority')).profiles[currentProfile].coins,next:JSON.parse(get(after,'mq4_v305_authority')).profiles[currentProfile].coins,warning:!!document.getElementById('mk306-quota-rescue')||!!document.getElementById('mk306-idb-failure')};
   });
   assert.deepEqual(result,{ok:true,originalIntact:true,old:248,next:249,warning:false});
   await page.reload({waitUntil:'domcontentloaded'});
   await ready(page);
   const final=await page.evaluate(()=>({profile:currentProfile,xp:state.xp,coins:state.coins,
      progress:state.courseProgress['g4:numbers']?.best?.[0],id:state.profileId}));
   assert.equal(final.coins,249);
   assert.equal(final.progress,4);
   assert.equal(final.xp,612);
   assert.equal(final.id,migrated.id);
   console.log('PASS_STAGE26_QUOTA_LEGACY',JSON.stringify({width,migrated,quota:result,final}));
  }catch(e){failures++;console.error('FAIL_STAGE26_QUOTA_LEGACY',JSON.stringify({width,error:String(e),stack:String(e.stack||'').slice(0,1200)}))}
  await context.close();
 }
 }finally{}
 console.log('STAGE26_QUOTA_SUMMARY',JSON.stringify({expected:3,failures}));
 if(failures)process.exitCode=1;
}
withMatkvestBrowser(main).catch(e=>{console.error(e);process.exitCode=1});
