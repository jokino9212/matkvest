'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {readFileSync,mkdtempSync,rmSync}=require('node:fs');
const {join}=require('node:path');
const {tmpdir}=require('node:os');
const source=readFileSync(join(__dirname,'v306_idb_shadow_candidate.js'),'utf8');
const boot=async(context,address)=>{
 await context.route(address,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic persistent authority</title>'}));
 const p=await context.newPage();await p.goto(address);await p.addScriptTag({content:source});
 await p.evaluate(async()=>{window.db=await mk306SyntheticIdb.open()});
 return p;
};
const config={headless:true,serviceWorkers:'block',args:['--no-sandbox']};
withMatkvestBrowser(async(_browser,url)=>{
 const dir=mkdtempSync(join(tmpdir(),'mk306-idb-restart-'));
 const address=new URL('__persistent_synthetic_authority__',url).href;
 let ctx;
 try{
  ctx=await chromium.launchPersistentContext(dir,config);
  const a=await boot(ctx,address);
  await a.evaluate(()=>mk306SyntheticIdb.seed(db,{synthetic:true,sourceRevision:'persistent_fixture',profiles:[{profileId:'student_a',coins:100,xp:20},{profileId:'student_b',coins:50,xp:10}]}));
  const before=await a.evaluate(()=>mk306SyntheticIdb.checkpoint(db));
  // Chromium CDP configures a real storage quota. No JS or IDB error injection.
  const cdp=await ctx.newCDPSession(a),origin=new URL(address).origin;
  await cdp.send('Storage.overrideQuotaForOrigin',{origin,quotaSize:65536});
  const estimate=await a.evaluate(()=>navigator.storage.estimate());
  assert.equal(estimate.quota,65536,'Native quota override did not take effect');
  const op={id:'large_draft',profileId:'student_a',attemptId:'attempt_a',expectedEpoch:0,expectedRevision:0,action:'draft',
   draft:{schema:2,attemptId:'attempt_a',fields:[{key:'input',value:'0123456789'.repeat(250000)}]}};
  const failed=await a.evaluate(op=>mk306SyntheticIdb.academic(db,op).then(value=>({value}),error=>({code:typeof error.code==='string'?error.code:error.name,message:error.message})),op);
  assert.equal(failed.code,'QuotaExceededError',JSON.stringify(failed).slice(0,200));
  const after=await a.evaluate(()=>mk306SyntheticIdb.checkpoint(db));
  assert.deepEqual(after,before,'Quota must not commit partial profile or receipt');
  await cdp.send('Storage.overrideQuotaForOrigin',{origin});
  const retry=await a.evaluate(op=>mk306SyntheticIdb.academic(db,op),op);
  assert.equal(retry.replayed,false);assert.equal(retry.revision,1);
  const committed=await a.evaluate(()=>mk306SyntheticIdb.checkpoint(db));
  console.log('V306_IDB_NATIVE_PASS actual Chromium IndexedDB quota rejection, atomic abort, exact checkpoint, retry');
  await ctx.close();ctx=null;
  // Close the browser process, then launch a new persistent context on the
  // same synthetic directory and origin. This is stronger than page.reload().
  ctx=await chromium.launchPersistentContext(dir,config);
  const b=await boot(ctx,address);
  const restored=await b.evaluate(()=>mk306SyntheticIdb.checkpoint(db));
  assert.deepEqual(restored,committed);
  const replay=await b.evaluate(op=>mk306SyntheticIdb.academic(db,op),op);
  assert.equal(replay.replayed,true);assert.equal(replay.revision,1);
  const other=await b.evaluate(()=>mk306SyntheticIdb.read(db,'student_b'));
  assert.equal(other.profile.coins,50);assert.equal(other.revision,0);
  assert.deepEqual(await b.evaluate(()=>mk306SyntheticIdb.checkpoint(db)),committed);
  console.log('V306_IDB_NATIVE_PASS independent browser process restart, full checkpoint and exact receipt replay');
 }finally{if(ctx)await ctx.close();rmSync(dir,{recursive:true,force:true})}
}).catch(e=>{console.error(e);process.exitCode=1});
