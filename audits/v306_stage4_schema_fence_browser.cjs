'use strict';
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {ready}=require('./v306_bootstrap_test_helpers.cjs');
const previous=execFileSync('git',['show','66c575c57a11a7d99dc2fa256c15b76dfc2cb740:index.html'],{maxBuffer:24*1024*1024});
withMatkvestBrowser(async(browser,url)=>{
 const ctx=await browser.newContext({serviceWorkers:'block'});
 try{
  const old=await ctx.newPage();await old.route(u=>u.href===url,r=>r.fulfill({contentType:'text/html; charset=utf-8',body:previous}));await old.goto(url);await ready(old);
  const oldState=await old.evaluate(async()=>{
   state.coins=777;state.xp=10000;save();await mk305FlushWrites();
   const row=await mk306Runtime.readVerifiedLive();
   return {row,source:await mk306IdbMigration.readVerified(row.sourceHash),name:currentProfile};
  });
  const p=await ctx.newPage();await p.goto(url);await ready(p);
  const get=()=>p.evaluate(async()=>{const row=await mk306Runtime.readVerifiedLive();return {row,source:await mk306IdbMigration.readVerified(row.sourceHash),name:currentProfile}});
  const migrated=await get();
  assert.deepEqual(migrated.source,oldState.source);
  const profile=x=>JSON.parse(x.row.rows.find(r=>r.key==='mq4_v305_authority').raw).profiles[x.name];
  assert.equal(profile(migrated).coins,profile(oldState).coins);assert.equal(profile(migrated).xp,profile(oldState).xp);assert.equal(profile(migrated).profileId,profile(oldState).profileId);
  // A real old runtime is unable to write after the schema upgrade even when
  // its legacy source remains identical (no reliance on cooperative JS).
  assert.equal(await old.evaluate(async()=>{state.coins+=100;save();return mk305FlushWrites()}),false);
  assert.deepEqual(await get(),migrated);
  await p.evaluate(async()=>{state.coins+=3;save();if(!await mk305FlushWrites())throw Error('new write failed')});
  await p.reload();await ready(p);
  assert.equal(profile(await get()).coins,profile(migrated).coins+3);
  console.log('PASS_STAGE4_NATIVE_SCHEMA_WRITER_FENCE');
 }finally{await ctx.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
