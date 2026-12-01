'use strict';
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {readFileSync}=require('node:fs');
const source=readFileSync(require('node:path').join(__dirname,'v306_idb_shadow_candidate.js'),'utf8');
const pass=name=>console.log('V306_IDB_PASS '+name);
async function boot(page,url){
 await page.goto(url);
 await page.addScriptTag({content:source});
 await page.evaluate(async()=>{window.db=await mk306SyntheticIdb.open()});
}
const apply=(page,op,options)=>page.evaluate(({op,options})=>mk306SyntheticIdb.apply(db,op,options).then(value=>({value}),error=>({code:typeof error.code==='string'?error.code:error.name})),{op,options});
const read=(page,id)=>page.evaluate(id=>mk306SyntheticIdb.read(db,id),id);
withMatkvestBrowser(async(browser,url)=>{
 const context=await browser.newContext({serviceWorkers:'block'});
 const address=new URL('__idb_synthetic_audit__',url).href;
 try{
  await context.route(address,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic IDB test</title>'}));
  const a=await context.newPage(),b=await context.newPage();
  await Promise.all([boot(a,address),boot(b,address)]);
  const data={synthetic:true,sourceRevision:'synthetic_seed_1',profiles:[
   {profileId:'student_a',coins:1000,xp:500,history:['retain'],inventory:['pet_a']},
   {profileId:'student_b',coins:200,xp:20,history:['other']}
  ]};
  const seed=p=>p.evaluate(s=>mk306SyntheticIdb.seed(db,s).then(value=>({value}),error=>({code:typeof error.code==='string'?error.code:error.name})),data);
  const seeds=await Promise.all([seed(a),seed(b)]);
  assert.equal(seeds.filter(x=>x.value?.initialized).length,1);assert.equal(seeds.filter(x=>x.code==='ALREADY_INITIALIZED').length,1);
  pass('concurrent seed single initialization');
  const op={id:'op_a',profileId:'student_a',expectedEpoch:0,expectedRevision:0,deltaCoins:-200,deltaXp:40};
  const competing={...op,id:'op_b'};
  const outcomes=await Promise.all([apply(a,op),apply(b,competing)]);
  assert.equal(outcomes.filter(x=>x.value&&!x.value.replayed).length,1);assert.equal(outcomes.filter(x=>x.code==='REVISION_CONFLICT').length,1);
  const winner=outcomes[0].value?op:competing;
  assert.equal((await read(a,'student_a')).profile.coins,800);
  pass('two tabs competing CAS exactly one writer');
  const replay=await Promise.all([apply(a,winner),apply(b,winner)]);
  assert(replay.every(x=>x.value?.replayed===true&&x.value.revision===1&&x.value.coins===800));
  assert.equal((await apply(b,{...winner,deltaCoins:-201})).code,'IDEMPOTENCY_CONFLICT');
  assert.equal((await apply(b,{...winner,profileId:'student_b'})).code,'IDEMPOTENCY_CONFLICT');
  pass('duplicate receipt replay and changed-payload rejection');
  const abortOp={id:'abort_a',profileId:'student_a',expectedEpoch:0,expectedRevision:1,deltaCoins:17,deltaXp:3};
  assert.equal((await apply(a,abortOp,{abortBeforeCommit:true})).code,'INJECTED_ABORT');
  assert.equal((await read(b,'student_a')).revision,1);
  const recovered=await apply(b,abortOp);
  assert.equal(recovered.value.revision,2);assert.equal(recovered.value.replayed,false);
  assert.equal((await read(a,'student_a')).profile.coins,817);
  pass('abort rolls back profile and receipt together');
  assert.equal((await apply(a,{id:'negative',profileId:'student_a',expectedEpoch:0,expectedRevision:2,deltaCoins:-10000,deltaXp:0})).code,'INVALID_PROFILE');
  assert.equal((await apply(a,{id:'unknown',profileId:'student_missing',expectedEpoch:0,expectedRevision:0,deltaCoins:0,deltaXp:0})).code,'UNKNOWN_PROFILE');
  assert.deepEqual((await read(a,'student_b')).profile,data.profiles[1]);
  assert.deepEqual((await read(a,'student_a')).profile.history,['retain']);
  assert.deepEqual((await read(a,'student_a')).profile.inventory,['pet_a']);
  pass('profile isolation and preservation');
  await a.evaluate(()=>db.close());await b.evaluate(()=>db.close());
  await a.reload();await a.addScriptTag({content:source});await a.evaluate(async()=>{window.db=await mk306SyntheticIdb.open()});
  assert.equal((await read(a,'student_a')).revision,2);assert.equal((await apply(a,abortOp)).value.replayed,true);
  pass('reopen and reload durable receipt');
  await context.setOffline(true);
  assert.equal((await apply(a,{id:'offline',profileId:'student_a',expectedEpoch:0,expectedRevision:2,deltaCoins:1,deltaXp:0})).value.coins,818);
  await context.setOffline(false);
  pass('offline commit');
  const native=await a.evaluate(async()=>{
    let exhausted=false;
    for(let i=0;i<10000;i++){try{localStorage.setItem('__quota_synthetic_'+i,'x'.repeat(65536))}catch(e){if(e.name!=='QuotaExceededError')throw e;exhausted=true;break}}
    const result=await mk306SyntheticIdb.apply(db,{id:'quota_independent',profileId:'student_a',expectedEpoch:0,expectedRevision:3,deltaCoins:1,deltaXp:0});
    return {exhausted,coins:result.coins};
  });
  assert.deepEqual(native,{exhausted:true,coins:819});
  pass('native localStorage full while IDB transaction succeeds');
  // Freeze and resume are serialized with every cooperating economic writer.
  const transition=(page,op,options)=>page.evaluate(({op,options})=>mk306SyntheticIdb.transition(db,op,options).then(value=>({value}),error=>({code:typeof error.code==='string'?error.code:error.name})),{op,options});
  await boot(b,address);
  const freeze={id:'freeze1',freezeId:'maintenance1',action:'freeze',expectedEpoch:0};
  const competingFreeze={...freeze,id:'freeze2',freezeId:'maintenance2'};
  const freezes=await Promise.all([transition(a,freeze),transition(b,competingFreeze)]);
  assert.equal(freezes.filter(x=>x.value?.phase==='frozen').length,1);
  assert.equal(freezes.filter(x=>x.code==='EPOCH_CONFLICT').length,1);
  const chosen=freezes[0].value?freeze:competingFreeze;
  assert.equal((await transition(b,chosen)).value.replayed,true);
  assert.equal((await apply(a,{id:'frozen',profileId:'student_a',expectedEpoch:0,expectedRevision:4,deltaCoins:1,deltaXp:0})).code,'WRITER_FROZEN');
  assert.equal((await apply(b,abortOp)).value.replayed,true);
  pass('durable freeze rejects new cooperating writes, receipt replay survives');
  const resume={id:'resume1',freezeId:chosen.freezeId,action:'resume',expectedEpoch:1};
  assert.equal((await transition(b,{...resume,freezeId:'wrong'})).code,'FREEZE_MISMATCH');
  assert.equal((await transition(b,resume,{abortBeforeCommit:true})).code,'INJECTED_ABORT');
  assert.deepEqual(await a.evaluate(()=>mk306SyntheticIdb.gate(db)),{epoch:1,phase:'frozen',freezeId:chosen.freezeId});
  assert.equal((await transition(b,resume)).value.phase,'open');
  assert.equal((await apply(a,{id:'old_epoch',profileId:'student_a',expectedEpoch:0,expectedRevision:4,deltaCoins:1,deltaXp:0})).code,'EPOCH_CONFLICT');
  assert.equal((await apply(a,{id:'new_epoch',profileId:'student_a',expectedEpoch:2,expectedRevision:4,deltaCoins:1,deltaXp:0})).value.coins,820);
  assert.equal((await transition(b,resume)).value.replayed,true);
  pass('resume abort, freeze identity, epoch fence and replay');
  const academic=(page,op,options)=>page.evaluate(({op,options})=>mk306SyntheticIdb.academic(db,op,options).then(value=>({value}),error=>({code:typeof error.code==='string'?error.code:error.name})),{op,options});
  const draft={id:'draft1',profileId:'student_a',attemptId:'attempt_a',expectedEpoch:2,expectedRevision:5,action:'draft',draft:{schema:2,attemptId:'attempt_a',fields:[{key:'quizFracWhole',value:'-123'},{key:'quizFracNum',value:'007'}]}};
  assert.equal((await academic(a,draft)).value.revision,6);
  assert.deepEqual((await read(b,'student_a')).draft,draft.draft);
  assert.equal((await read(b,'student_b')).draft,undefined);
  assert.equal((await academic(b,{...draft,id:'wrongattempt',attemptId:'attempt_b',expectedRevision:6,draft:{...draft.draft,attemptId:'attempt_b'}})).code,'ACTIVE_ATTEMPT_CONFLICT');
  assert.equal((await apply(b,{id:'draft_economy',profileId:'student_a',expectedEpoch:2,expectedRevision:6,deltaCoins:1,deltaXp:0})).value.revision,7);
  assert.deepEqual((await read(a,'student_a')).draft,draft.draft);
  pass('draft exact fields and isolation survive unrelated economic write');
  const complete={id:'complete1',profileId:'student_a',attemptId:'attempt_a',expectedEpoch:2,expectedRevision:7,action:'complete',deltaCoins:2,deltaXp:4};
  assert.equal((await academic(a,complete,{abortBeforeCommit:true})).code,'INJECTED_ABORT');
  assert.deepEqual((await read(b,'student_a')).draft,draft.draft);
  const completed=await Promise.all([academic(a,complete),academic(b,{...complete,id:'complete2'})]);
  assert.equal(completed.filter(x=>x.value&&!x.value.replayed).length,1);
  assert.equal(completed.filter(x=>x.code==='ATTEMPT_ALREADY_COMPLETED').length,1);
  const completionWinner=completed[0].value?complete:{...complete,id:'complete2'};
  assert.equal((await academic(b,completionWinner)).value.replayed,true);
  assert.equal((await academic(b,{...draft,id:'late_draft',expectedRevision:8})).code,'ATTEMPT_ALREADY_COMPLETED');
  const finalAcademic=await read(a,'student_a');assert.equal(finalAcademic.draft,undefined);assert.equal(finalAcademic.profile.coins,823);
  pass('completion abort and retry, concurrent completion and stale draft rejection');
  const draft2={...draft,id:'draft2',attemptId:'attempt_next',expectedRevision:8,draft:{...draft.draft,attemptId:'attempt_next'}};
  assert.equal((await academic(a,draft2)).value.revision,9);
  const freeze2={id:'freeze_academic',freezeId:'maintenance_academic',action:'freeze',expectedEpoch:2};
  assert.equal((await transition(b,freeze2)).value.phase,'frozen');
  assert.equal((await academic(a,{...draft2,id:'frozen_draft',expectedRevision:9})).code,'WRITER_FROZEN');
  assert.equal((await transition(b,{id:'resume_academic',freezeId:freeze2.freezeId,action:'resume',expectedEpoch:3})).value.phase,'open');
  assert.equal((await academic(a,{...draft2,id:'stale_epoch_draft',expectedRevision:9})).code,'EPOCH_CONFLICT');
  await a.reload();await a.addScriptTag({content:source});await a.evaluate(async()=>{window.db=await mk306SyntheticIdb.open()});
  assert.deepEqual((await read(a,'student_a')).draft,draft2.draft);
  pass('academic writer shares freeze and epoch fence, draft survives reload');
  const settings=(page,op,options)=>page.evaluate(({op,options})=>mk306SyntheticIdb.settings(db,op,options).then(value=>({value}),error=>({code:typeof error.code==='string'?error.code:error.name})),{op,options});
  const config={id:'settings1',expectedEpoch:4,expectedRevision:0,raw:' {"teacherMode":true,"unknownFutureField":[1,2],"theme":"dark"} '};
  assert.equal((await settings(a,config,{abortBeforeCommit:true})).code,'INJECTED_ABORT');
  assert.deepEqual(await a.evaluate(()=>mk306SyntheticIdb.readSettings(db)),{revision:0,raw:null});
  const configs=await Promise.all([settings(a,config),settings(b,{...config,id:'settings2',raw:'{"theme":"light"}'})]);
  assert.equal(configs.filter(x=>x.value&&!x.value.replayed).length,1);assert.equal(configs.filter(x=>x.code==='REVISION_CONFLICT').length,1);
  const configWinner=configs[0].value?config:{...config,id:'settings2',raw:'{"theme":"light"}'};
  assert.equal((await settings(b,configWinner)).value.replayed,true);
  assert.deepEqual(await a.evaluate(()=>mk306SyntheticIdb.readSettings(db)),{revision:1,raw:configWinner.raw});
  assert.equal((await settings(a,{...config,id:'invalid_settings',expectedRevision:1,raw:'[1]'})).code,'INVALID_SETTINGS');
  assert.deepEqual((await read(a,'student_a')).draft,draft2.draft);
  pass('settings CAS raw preservation abort and replay');
  const checkpoint=await a.evaluate(()=>mk306SyntheticIdb.checkpoint(db));
  const checked=await b.evaluate(c=>mk306SyntheticIdb.inspectCheckpoint(c),checkpoint);
  assert.equal(checked.profiles,2);assert(checked.receipts>0);assert.equal(checked.restoreAllowed,false);assert.equal(checked.activationAllowed,false);
  const snapshot=JSON.parse(checkpoint.raw);
  assert.deepEqual(snapshot.records.profiles.find(([k])=>k==='student_a')[1].draft,draft2.draft);
  assert.equal(snapshot.records.meta.find(([k])=>k==='settings')[1].raw,configWinner.raw);
  assert.equal(await b.evaluate(c=>mk306SyntheticIdb.inspectCheckpoint({...c,raw:c.raw+' '}).then(()=>null,e=>e.code),checkpoint),'CHECKPOINT_DIGEST_MISMATCH');
  assert.equal(await b.evaluate(()=>typeof mk306SyntheticIdb.restore),'undefined');
  pass('consistent checkpoint covers settings profiles drafts and receipts without destructive restore');
  const lossless=await a.evaluate(async()=>{
    const bad={id:'non_json_draft',profileId:'student_a',attemptId:'attempt_next',expectedEpoch:4,expectedRevision:9,action:'draft',
     draft:{schema:2,attemptId:'attempt_next',fields:[{key:'quizFracNum',value:'007'}],unexpected:new Map([['lost',1]])}};
    const rejected=await mk306SyntheticIdb.academic(db,bad).then(()=>null,e=>e.code);
    const original=await mk306SyntheticIdb.read(db,'student_a');
    // Simulate an unsupported historical IDB value. A checkpoint must fail,
    // not silently serialize the Map as {}.
    await new Promise((ok,bad)=>{const tx=db.transaction('profiles','readwrite');tx.objectStore('profiles').put({...original,unexpected:new Map([['lost',1]])},'student_a');tx.oncomplete=ok;tx.onabort=()=>bad(tx.error)});
    const backupRejected=await mk306SyntheticIdb.checkpoint(db).then(()=>null,e=>e.code);
    await new Promise((ok,bad)=>{const tx=db.transaction('profiles','readwrite');tx.objectStore('profiles').put(original,'student_a');tx.oncomplete=ok;tx.onabort=()=>bad(tx.error)});
    return {rejected,backupRejected};
  });
  assert.deepEqual(lossless,{rejected:'NON_JSON_VALUE',backupRejected:'NON_JSON_VALUE'});
  assert.equal((await read(a,'student_a')).revision,9);
  pass('non-JSON values rejected instead of silently lost in backup');
  const beforeImport=await a.evaluate(()=>mk306SyntheticIdb.checkpoint(db));
  const identical=await b.evaluate(c=>mk306SyntheticIdb.planRecovery(db,c),beforeImport);
  assert.equal(identical.exact,true);assert.equal(identical.restoreAllowed,false);
  assert.equal(identical.reason,'IDENTICAL_EVIDENCE_NO_MUTATION');
  const later=await apply(b,{id:'after_backup',profileId:'student_a',expectedEpoch:4,expectedRevision:9,deltaCoins:3,deltaXp:1});
  assert.equal(later.value.revision,10);
  const oldPlan=await a.evaluate(c=>mk306SyntheticIdb.planRecovery(db,c),beforeImport);
  assert.equal(oldPlan.exact,false);assert.equal(oldPlan.automaticMerge,false);
  assert.deepEqual(oldPlan.revisionConflicts,[{id:'student_a',incomingRevision:9,currentRevision:10,relation:'older'}]);
  assert(oldPlan.receipts.onlyCurrent.includes('after_backup'));
  assert.equal((await read(a,'student_a')).profile.coins,826);
  assert.deepEqual((await read(a,'student_a')).draft,draft2.draft);
  // A rehashed, altered checkpoint is evidence only, not authority to restore.
  const forged=await a.evaluate(async c=>{
    const v=JSON.parse(c.raw);v.records.profiles.find(([k])=>k==='student_a')[1].profile.coins=99999;
    const raw=JSON.stringify(v),sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))].map(x=>x.toString(16).padStart(2,'0')).join('');
    return mk306SyntheticIdb.planRecovery(db,{raw,sha256});
  },beforeImport);
  assert.equal(forged.restoreAllowed,false);assert.equal(forged.activationAllowed,false);
  assert.equal((await read(b,'student_a')).profile.coins,826);
  pass('recovery preview detects stale balances and missing receipts without overwriting live authority');
  // Simulate upgrade from another tab: old handle must be closed, never silently reopen lower schema.
  await boot(b,address);
  const upgraded=await b.evaluate(()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('matkvest-v306-idb-synthetic-audit-v1',2);
    req.onblocked=()=>reject(Error('versionchange blocked'));
    req.onerror=()=>reject(req.error);req.onsuccess=()=>{req.result.close();resolve(true)};
  }));
  assert.equal(upgraded,true);
  assert.equal((await apply(a,{id:'closed',profileId:'student_a',expectedEpoch:0,expectedRevision:4,deltaCoins:1,deltaXp:0})).code,'InvalidStateError');
  assert.equal(await a.evaluate(()=>mk306SyntheticIdb.open().then(()=>false,e=>e.name==='VersionError')),true);
  pass('versionchange closes old handles and downgrade fails closed');
 }finally{await context.close()}
 const large=await browser.newContext({serviceWorkers:'block'});
 try{
  await large.route(address,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Large synthetic data</title>'}));
  const p=await large.newPage();await boot(p,address);
  const result=await p.evaluate(async()=>{
    const profiles=Array.from({length:100},(_,i)=>({profileId:'large_'+i,coins:i,xp:i,history:[crypto.randomUUID()+'x'.repeat(100000)]}));
    const bytes=JSON.stringify(profiles).length;
    const init=await mk306SyntheticIdb.seed(db,{synthetic:true,sourceRevision:'large_seed',profiles});
    const last=await mk306SyntheticIdb.read(db,'large_99');
    return {count:init.count,bytes,lastCoins:last.profile.coins,historyLength:last.profile.history[0].length};
  });
  assert.equal(result.count,100);assert(result.bytes>10000000);assert.equal(result.lastCoins,99);assert.equal(result.historyLength,100036);
  pass('100 profiles over 10 MB synthetic payload');
 }finally{await large.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
