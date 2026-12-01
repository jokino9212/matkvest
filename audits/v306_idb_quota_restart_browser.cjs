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
 return p;
};
const open=page=>page.evaluate(async()=>{window.db=await mk306SyntheticIdb.open()});
const seed=page=>page.evaluate(()=>mk306SyntheticIdb.seed(db,{synthetic:true,sourceRevision:'persistent_fixture',profiles:[{profileId:'student_a',coins:100,xp:20},{profileId:'student_b',coins:50,xp:10}]}));
const config={headless:true,serviceWorkers:'block',args:['--no-sandbox']};
async function nativeQuota(browser,address){
 const ctx=await browser.newContext({serviceWorkers:'block'});
 try{
  const a=await boot(ctx,address);
  const cdp=await ctx.newCDPSession(a),origin=new URL(address).origin;
  // Install the quota before opening the database, so its quota budget cannot
  // be cached from a prior unconstrained writer.
  await cdp.send('Storage.overrideQuotaForOrigin',{origin,quotaSize:65536});
  const estimate=await a.evaluate(()=>navigator.storage.estimate());
  assert.equal(estimate.quota,65536,'Native quota override did not take effect');
  await open(a);await seed(a);
  const before=await a.evaluate(()=>mk306SyntheticIdb.checkpoint(db));
  const failed=await a.evaluate(async()=>{
    // Incompressible synthetic bytes, not a repeated string that LevelDB
    // can compress. Keep test bounded to 6 MiB of random bytes.
    const bytes=new Uint8Array(6*1024*1024);
    for(let i=0;i<bytes.length;i+=65536)crypto.getRandomValues(bytes.subarray(i,i+65536));
    let binary='';
    for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    window.quotaOp={id:'large_draft',profileId:'student_a',attemptId:'attempt_a',expectedEpoch:0,expectedRevision:0,action:'draft',
     draft:{schema:2,attemptId:'attempt_a',fields:[{key:'input',value:btoa(binary)}]}};
    const result=await mk306SyntheticIdb.academic(db,quotaOp).then(value=>({accepted:true,revision:value.revision}),error=>({code:typeof error.code==='string'?error.code:error.name,message:error.message}));
    return {result,estimate:await navigator.storage.estimate(),bytes:quotaOp.draft.fields[0].value.length};
  });
  console.log('V306_IDB_NATIVE_QUOTA_RESULT',JSON.stringify(failed));
  assert.equal(failed.result.code,'QuotaExceededError','Browser did not enforce the quota on the write');
  const after=await a.evaluate(()=>mk306SyntheticIdb.checkpoint(db));
  assert.deepEqual(after,before,'Quota must not commit partial profile or receipt');
  await cdp.send('Storage.overrideQuotaForOrigin',{origin});
  const retry=await a.evaluate(async()=>{const r=await mk306SyntheticIdb.academic(db,quotaOp);return {replayed:r.replayed,revision:r.revision}});
  assert.equal(retry.replayed,false);assert.equal(retry.revision,1);
  console.log('V306_IDB_NATIVE_PASS actual Chromium IndexedDB quota rejection, atomic abort, exact checkpoint, retry');
 }finally{await ctx.close()}
}
async function restart(address){
 const dir=mkdtempSync(join(tmpdir(),'mk306-idb-restart-'));
 let ctx;
 try{
  ctx=await chromium.launchPersistentContext(dir,config);
  const a=await boot(ctx,address);await open(a);await seed(a);
  const op={id:'persistent_draft',profileId:'student_a',attemptId:'attempt_a',expectedEpoch:0,expectedRevision:0,action:'draft',
   draft:{schema:2,attemptId:'attempt_a',fields:[{key:'input',value:'007'}]}};
  await a.evaluate(op=>mk306SyntheticIdb.academic(db,op),op);
  const committed=await a.evaluate(()=>mk306SyntheticIdb.checkpoint(db));
  await ctx.close();ctx=null;
  ctx=await chromium.launchPersistentContext(dir,config);
  const b=await boot(ctx,address);await open(b);
  const restored=await b.evaluate(()=>mk306SyntheticIdb.checkpoint(db));
  assert.deepEqual(restored,committed);
  const replay=await b.evaluate(op=>mk306SyntheticIdb.academic(db,op),op);
  assert.equal(replay.replayed,true);assert.equal(replay.revision,1);
  const other=await b.evaluate(()=>mk306SyntheticIdb.read(db,'student_b'));
  assert.equal(other.profile.coins,50);assert.equal(other.revision,0);
  assert.deepEqual(await b.evaluate(()=>mk306SyntheticIdb.checkpoint(db)),committed);
  console.log('V306_IDB_NATIVE_PASS independent browser process restart, full checkpoint and exact receipt replay');
 }finally{if(ctx)await ctx.close();rmSync(dir,{recursive:true,force:true})}
}
withMatkvestBrowser(async(browser,url)=>{
 const address=new URL('__persistent_synthetic_authority__',url).href;
 const failures=[];
 for(const [name,fn] of [['quota',()=>nativeQuota(browser,address)],['restart',()=>restart(address)]]){
  try{await fn()}catch(e){failures.push(name);console.error('V306_IDB_NATIVE_FAIL',name,e.stack||e)}
 }
 assert.deepEqual(failures,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
