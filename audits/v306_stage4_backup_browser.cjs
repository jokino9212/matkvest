'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {ready}=require('./v306_bootstrap_test_helpers.cjs');
withMatkvestBrowser(async(browser,url)=>{
 const group=process.argv[2];assert(['export','replace','merge','draft','single-draft'].includes(group));
 const ctx=await browser.newContext({serviceWorkers:'block',acceptDownloads:true});
 try{
  const fresh=async()=>{const p=await ctx.newPage();await p.goto(url);await ready(p);return p};
  const a=await fresh(),b=await fresh();
  await a.evaluate(async()=>{state.coins=777;state.xp=10000;save();await mk305FlushWrites()});
  const get=async p=>p.evaluate(()=>mk306MakeVerifiedBackup('all'));
  const before=await get(a);
  await b.evaluate(async()=>{state.coins+=23;save();await mk305FlushWrites()});
  const latest=await get(a);assert.equal(latest.profiles[latest.currentProfile].coins,before.profiles[before.currentProfile].coins+23);
  if(group==='export'){
   const download=a.waitForEvent('download');await a.evaluate(()=>exportBackup('all'));const d=await download;
   const file=JSON.parse(await fs.readFile(await d.path(),'utf8'));assert.deepEqual(file.profiles,latest.profiles);
   assert.deepEqual(file.drafts,latest.drafts);
   const one=await a.evaluate(()=>mk306MakeVerifiedBackup('current'));assert.equal(Object.keys(one.profiles).length,1);assert(!Object.hasOwn(one,'teacherSettings'));
   console.log('PASS_STAGE4_VERIFIED_EXPORT',file.currentProfile);
  }else if(group==='single-draft'){
   const source=await a.evaluate(async()=>{
    startG7QuizStage('g7:rational_numbers_forms',0);
    if(!mk872PersistDraft()||!await mk305FlushWrites())throw Error('draft not committed');
    const d=mk872ReadDraft(),backup=await mk306MakeVerifiedBackup('current');
    return {backup,id:d.profileId,attempt:d.attemptId,generation:state.mk305StorageGeneration};
   });
   const destination=await browser.newContext({serviceWorkers:'block'});
   try{
    const p=await destination.newPage();await p.goto(url);await ready(p);
    const existing=await p.evaluate(()=>state.profileId);
    // Distinct name for the imported student, retain ID and draft.
    const original=source.backup.currentProfile,copy=structuredClone(source.backup);
    copy.profiles={'Импортированный ученик':copy.profiles[original]};copy.currentProfile='Импортированный ученик';
    const invalid=structuredClone(copy);invalid.drafts[0].raw=JSON.stringify({...JSON.parse(invalid.drafts[0].raw),profileId:existing});
    assert.match(await p.evaluate(data=>validateBackupObject(data),invalid),/чужой черновик/);
    await p.evaluate(()=>openDataManager());
    const input=p.locator('input[type=file]').first();await input.setInputFiles({name:'student.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(copy))});
    await p.getByRole('heading',{name:/Предпросмотр умного импорта/}).waitFor();
    await p.getByRole('button',{name:'Умно объединить',exact:true}).click();
    await p.getByRole('heading',{name:/Импорт завершён/}).waitFor();await ready(p);
    const restored=await p.evaluate(()=>{const d=mk872ReadDraft();return {id:state.profileId,attempt:d?.attemptId,usable:mk872DraftUsable(d),generation:state.mk305StorageGeneration,ids:Object.values(profiles).map(p=>p.profileId)}});
    assert.equal(restored.id,source.id);assert.equal(restored.attempt,source.attempt);assert(restored.usable);assert.notEqual(restored.generation,source.generation);assert(restored.ids.includes(existing));
    await p.reload();await ready(p);assert.equal(await p.evaluate(()=>mk872ReadDraft()?.attemptId),source.attempt);
    console.log('PASS_STAGE4_SINGLE_STUDENT_DRAFT_IMPORT');
   }finally{await destination.close()}
  }else if(group==='draft'){
   const fixture=await a.evaluate(async()=>{
    startG7QuizStage('g7:rational_numbers_forms',0);
    if(!mk872PersistDraft()||!await mk305FlushWrites())throw Error('draft not committed');
    const d=mk872ReadDraft(),backup=await mk306MakeVerifiedBackup('all');
    if(!backup.drafts.some(r=>r.key===mk872DraftKey()&&JSON.parse(r.raw).attemptId===d.attemptId))throw Error('missing exported draft');
    return {backup,id:d.profileId,attempt:d.attemptId,key:d.key,coins:state.coins,xp:state.xp};
   });
   await a.reload({waitUntil:'domcontentloaded'});await ready(a);
   // Explicit full restore from the exported file, with matching draft identity.
   const old=await a.evaluate(()=>mk306Runtime.inspectRecovery());
   const navigation=a.waitForEvent('framenavigated',{predicate:f=>f===a.mainFrame()});navigation.catch(()=>{});
   await a.evaluate(async({data,token})=>{const r=await mk306Runtime.restoreFull(data,token);if(!r.committed)throw Error('restore failed');location.reload()},{data:fixture.backup,token:old.token}).catch(e=>{if(!String(e).includes('Execution context was destroyed'))throw e});
   await navigation;await ready(a);
   const saved=await a.evaluate(()=>{const d=mk872ReadDraft();return {id:d?.profileId,attempt:d?.attemptId,key:d?.key,usable:mk872DraftUsable(d),coins:state.coins,xp:state.xp}});
   assert.deepEqual(saved,{id:fixture.id,attempt:fixture.attempt,key:fixture.key,usable:true,coins:fixture.coins,xp:fixture.xp});
   console.log('PASS_STAGE4_EXPORTED_DRAFT_RESTORE',fixture.attempt);
  }else if(group==='replace'){
   await a.evaluate(async()=>{pendingImport=await mk306MakeVerifiedBackup('all');await confirmReplaceImport()});
   const old=await a.evaluate(()=>mk306Runtime.inspectRecovery());
   const navigation=a.waitForEvent('framenavigated',{predicate:f=>f===a.mainFrame()});navigation.catch(()=>{});
   const outcome=await a.evaluate(()=>replaceWithPendingImport()).catch(e=>{if(!String(e).includes('Execution context was destroyed'))throw e});assert(!outcome?.error,JSON.stringify(outcome));await navigation;await ready(a);
   const after=await get(a);assert.equal(after.profiles[after.currentProfile].profileId,latest.profiles[latest.currentProfile].profileId);
   assert.equal(after.profiles[after.currentProfile].coins,latest.profiles[latest.currentProfile].coins);
   assert.deepEqual(await a.evaluate(token=>mk306IdbMigration.readVerified(token),old.token),old.evidence);
   await a.evaluate(()=>openDataManager());const archiveDownload=a.waitForEvent('download');await a.getByRole('button',{name:'Скачать защитные исходники',exact:true}).click();const archive=JSON.parse(await fs.readFile(await (await archiveDownload).path(),'utf8'));assert.equal(archive.automaticImport,false);assert.deepEqual(archive.records.find(r=>r.hash===old.token).rows,old.evidence);
   // A tab alive before replacement cannot append a stale operation to the new epoch.
   const stale=await b.evaluate(async()=>{state.coins+=100;save();return mk305FlushWrites()});assert.equal(stale,false);
   const final=await get(a);assert.deepEqual(final.profiles,after.profiles);
   console.log('PASS_STAGE4_FULL_REPLACEMENT_EPOCH');
  }else{
   const incoming={format:'matkvest-4-backup',version:1,scope:'current',currentProfile:'Проба импорт',profiles:{'Проба импорт':{coins:17,xp:10,courseProgress:{},questionHistory:{}}}};
   const plan=await a.evaluate(data=>{pendingImport=data;pendingImportPlan=analyzeImport(data);return pendingImportPlan.map(r=>r.type)},incoming);assert.deepEqual(plan,['add']);
   await a.evaluate(()=>applySmartImport());await ready(a);
   const after=await get(a);assert(after.profiles['Проба импорт']?.profileId);
   const stable=await a.evaluate(async()=>{const copy=await mk306MakeVerifiedBackup('current');pendingImport=copy;pendingImportPlan=analyzeImport(copy);await applySmartImport();return mk306MakeVerifiedBackup('all')});
   assert.equal(Object.keys(stable.profiles).length,Object.keys(after.profiles).length);
   assert.equal(stable.profiles['Проба импорт'].profileId,after.profiles['Проба импорт'].profileId);
   console.log('PASS_STAGE4_LEGACY_IMPORT');
  }
 }finally{await ctx.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
