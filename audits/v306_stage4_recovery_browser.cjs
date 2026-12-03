'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {ready}=require('./v306_bootstrap_test_helpers.cjs');
withMatkvestBrowser(async(browser,url)=>{
 const group=process.argv[2];assert(['native','live','divergence','abort','stale'].includes(group));
 const width=Number(process.argv[3]||390);
 assert([320,390,768,1280].includes(width));
 const ctx=await browser.newContext({serviceWorkers:'block',acceptDownloads:true,viewport:{width,height:width===320?568:844}});
 try{
  const seed=await ctx.newPage();
  await seed.route(url+'seed',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>seed</title>'}));await seed.goto(url+'seed');
  const backup={format:'matkvest-4-backup',version:4,scope:'all',currentProfile:'Проба Б',profiles:{'Проба А':{profileId:'synthetic-a',coins:101,xp:492,attemptHistory:[],courseProgress:{'g4:table':{best:[3,0,0]}},questionHistory:{}},'Проба Б':{profileId:'synthetic-b',coins:509,xp:783,attemptHistory:[],courseProgress:{},questionHistory:{}}}};
  const corrupt='{"broken":';
  if(group==='native'||group==='abort'||group==='stale')await seed.evaluate(raw=>localStorage.setItem('mq4_profiles',raw),corrupt);
  else{
   const first=await ctx.newPage();await first.goto(url);await ready(first);await first.close();
   if(group==='divergence')await seed.evaluate(raw=>localStorage.setItem('mq4_profiles',raw),corrupt);
   else await seed.evaluate(()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('matkvest-v306-profile-migration',3);req.onsuccess=()=>{
     const db=req.result,tx=db.transaction('live','readwrite'),st=tx.objectStore('live'),get=st.get('authority');
     get.onsuccess=()=>{const row=get.result;row.rows.push({key:'mq4_profiles',raw:'CORRUPTED'});st.put(row,'authority')};tx.oncomplete=()=>{db.close();resolve()};tx.onabort=()=>reject(tx.error)
    };req.onerror=()=>reject(req.error)
   }));
  }
  const p=await ctx.newPage();await p.goto(url);
  const panel=p.locator('#mk306-idb-failure');await panel.waitFor();
  const before=await p.evaluate(()=>mk306Runtime.inspectRecovery());
  const dl=p.waitForEvent('download');await panel.getByRole('button',{name:'Скачать исходные данные для восстановления'}).click();const download=await dl;
  const evidence=JSON.parse(await fs.readFile(await download.path(),'utf8'));assert.deepEqual(evidence.native,before.native);assert.deepEqual(evidence.live,before.live);assert.equal(evidence.token,before.token);
  const input=panel.locator('input[type=file]'),confirm=panel.getByRole('button',{name:'Восстановить из полной копии'});
  await input.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});await p.waitForFunction(()=>document.querySelector('#mk306-idb-failure [role=status]').textContent.includes('Нужна полная'));assert(await confirm.isDisabled());
  const select=async()=>{await input.setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});await confirm.waitFor();await p.waitForFunction(()=>!Array.from(document.querySelectorAll('#mk306-idb-failure button')).find(b=>b.textContent==='Восстановить из полной копии').disabled)};
  await select();assert.deepEqual(await p.evaluate(()=>mk306Runtime.inspectRecovery()),before);
  if(group==='stale'){
   await seed.evaluate(()=>localStorage.setItem('mq4_current_profile','changed'));
   await confirm.click();await panel.getByRole('status').getByText(/RECOVERY_PREVIEW_STALE/).waitFor();
   assert.equal((await p.evaluate(()=>mk306Runtime.inspectRecovery())).live,before.live);
   await seed.evaluate(()=>localStorage.removeItem('mq4_current_profile'));await select();
  }
  if(group==='abort'){
   await p.evaluate(()=>{const orig=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const result=orig.apply(this,args);if(this.name==='live')this.transaction.abort();return result}});
   await confirm.click();await panel.getByRole('status').getByText(/RECOVERY_ABORTED|AbortError/).waitFor();
   assert.deepEqual(await p.evaluate(()=>mk306Runtime.inspectRecovery()),before);
   await p.reload();await panel.waitFor();await select();
  }
  await Promise.all([p.waitForEvent('framenavigated',{predicate:f=>f===p.mainFrame()}),confirm.click()]);await ready(p);
  assert.equal(await panel.count(),0);
  const result=await p.evaluate(async token=>{
   const live=await mk306Runtime.readVerifiedLive(),doc=JSON.parse(live.rows.find(r=>r.key==='mq4_v305_authority').raw);
   return {profiles:doc.profiles,rewards:Object.fromEntries(Object.entries(doc.profiles).map(([name,p])=>[name,ACHIEVEMENTS.filter(a=>p.achievementUnlocks?.[a.id]?.rewardGranted).reduce((sum,a)=>({coins:sum.coins+Number(a.reward?.coins||0),xp:sum.xp+Number(a.reward?.xp||0)}),{coins:0,xp:0})])),name:currentProfile,archive:await mk306IdbMigration.readVerified(token),source:await mk306IdbMigration.readVerified(live.sourceHash),epoch:live.recoveryEpoch};
  },before.token);
  assert.equal(result.name,backup.currentProfile);assert(result.epoch);assert.deepEqual(result.archive,before.evidence);assert.deepEqual(result.source,before.native);
  for(const [name,profile] of Object.entries(backup.profiles)){assert.equal(result.profiles[name].profileId,profile.profileId);assert.equal(result.profiles[name].xp,profile.xp+result.rewards[name].xp);assert.equal(result.profiles[name].coins,profile.coins+result.rewards[name].coins)}
  await p.reload();await ready(p);assert.equal(await panel.count(),0);
  console.log('PASS_STAGE4_EXPLICIT_RECOVERY',group,width,before.token,result.epoch);
 }finally{await ctx.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
