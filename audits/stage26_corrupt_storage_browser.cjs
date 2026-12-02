'use strict';
const {ready}=require('./v306_bootstrap_test_helpers.cjs');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const V304='9f06afc8134e007c3e72eae231c8f9b519678fe5';
const oldHtml=execFileSync('git',['show',V304+':index.html'],{maxBuffer:32*1024*1024});
async function main(browser,url){
 let failures=0;
 try{
 for(const width of [320,390,768]){
  const context=await browser.newContext({viewport:{width,height:760},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  // Seed the genuine v304 document before a protected authority exists.
  const oldRoute=u=>u.href===url;
  await page.route(oldRoute,r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:oldHtml}));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  assert.equal(await page.evaluate(()=>localStorage.getItem('mq4_v305_authority')),null,'legacy fixture already migrated');
  const seed=await page.evaluate(()=>{
   const prof=JSON.parse(localStorage.getItem('mq4_profiles')||'{}');
   const a=ensureProfileIdentity({...EMPTY_STATE,xp:271,coins:413,courseProgress:{'g7:rational_numbers_forms':{best:[4,0,0]}}});
   const b=ensureProfileIdentity({...EMPTY_STATE,xp:892,coins:124,courseProgress:{'g8:square_root_arithmetic':{best:[5,0,0]}}});
   localStorage.setItem('mq4_profiles',JSON.stringify({'Проба A':a,'Проба B':b}));
   localStorage.setItem('mq4_current_profile','Проба A');
   localStorage.setItem('mq4',JSON.stringify(a));
   localStorage.setItem('mk872_learning_draft_v1_'+encodeURIComponent(a.profileId),'THIS_IS_NOT_JSON');
   return {a:a.profileId,b:b.profileId,original:localStorage.getItem('mq4_profiles')};
  });
  await page.unroute(oldRoute);
  // Migrate on the same origin; never delete a real protected record to prepare a test.
  await page.reload({waitUntil:'domcontentloaded'});
  await ready(page);
 await page.evaluate(()=>mk305FlushWrites());
  const valid=await page.evaluate(({a,b})=>({
   current:currentProfile,xp:state.xp,coins:state.coins,
   profiles:Object.keys(profiles).sort(),
   backup:localStorage.getItem('mk872_learning_draft_v1_'+encodeURIComponent(a)),
  }),seed);
  if(valid.current!=='Проба A'||valid.xp!==271||valid.coins!==413||valid.profiles.length!==2||valid.backup!=='THIS_IS_NOT_JSON')
   throw Error('Valid profiles and corrupt draft not isolated '+JSON.stringify(valid));
  const clean=await page.evaluate(async()=>{save();await mk305FlushWrites();return {authority:localStorage.getItem('mq4_v305_authority'),legacy:localStorage.getItem('mq4_profiles'),last:localStorage.getItem('mq4')}});
  const authority=JSON.parse(clean.authority);
  assert.equal(authority.profiles['Проба A'].profileId,seed.a);
  assert.equal(authority.profiles['Проба B'].profileId,seed.b);
  assert.equal(authority.profiles['Проба A'].xp,271);assert.equal(authority.profiles['Проба A'].coins,413);
  assert.equal(authority.profiles['Проба B'].xp,892);assert.equal(authority.profiles['Проба B'].coins,124);
  console.log('PASS_STAGE26_REAL_V304_MIGRATION',width);
  // Malformed live mutations must be rejected, never installed as authority.
  const cases=[['mq4_profiles','[INVALID_PROFILE_JSON:DO_NOT_REPLACE]'],['mq4_profiles','[]'],['mq4_profiles','{"Проба A":42}'],['mq4_v305_authority','[INVALID_AUTHORITY_JSON'],['mq4_v305_authority','[]'],['mq4_v305_authority','{"schema":1,"profiles":[],"history":[],"consumed":[]}']];
  for(const [key,raw] of cases){
   const before=await page.evaluate(async()=>({live:await mk306Runtime.readVerifiedLive(),original:mk306Runtime.original()}));
   await page.evaluate(async({key,raw})=>{localStorage.setItem(key,raw);return mk306Runtime.flush()},{key,raw});
   assert.equal(await page.evaluate(()=>mk306Runtime.failed),true);
   assert.equal(await page.locator('#mk306-idb-failure').count(),1);
   const after=await page.evaluate(async()=>({live:await mk306Runtime.readVerifiedLive(),original:mk306Runtime.original()}));
   assert.deepEqual(after,before,'Invalid mutation changed verified authority');
   await page.reload({waitUntil:'domcontentloaded'});await ready(page);
   assert.equal(await page.evaluate(()=>state.profileId),seed.a);
   assert.equal(await page.evaluate(()=>state.coins),413);
   console.log('PASS_STAGE26_INVALID_LIVE_REJECTED',width,key,raw);
  }
  assert.deepEqual(errors,[]);
  await context.close();
 }
 }finally{}
 console.log('STAGE26_SUMMARY',JSON.stringify({failures}));
 if(failures)process.exitCode=1;
}
withMatkvestBrowser(main).catch(e=>{console.error(e);process.exitCode=1});
