'use strict';
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {readFile}=require('node:fs/promises');
async function download(page,name){
 const button=page.locator('#mk306-quota-rescue').getByRole('button',{name,exact:true});
 const event=page.waitForEvent('download',{timeout:10000}).then(d=>({d}),error=>({error}));
 await button.click();
 const {d,error}=await event;
 if(error){
  console.error('V306_DOWNLOAD_DIAGNOSTICS',JSON.stringify(await page.evaluate(()=>({
   host:document.getElementById('mk306-quota-rescue')?.innerText,
   trace:window.mk306TestClickTrace,dialog:document.querySelector('.mk872-training-dialog')?.innerText,
   fn:downloadJsonObject.toString().slice(0,2000),
   rescue:(()=>{try{return {keys:Object.keys(mk306QuotaRescueData()),size:JSON.stringify(mk306QuotaRescueData()).length}}catch(e){return {error:String(e),stack:e.stack}}})()
  }))));
  throw error;
 }
 assert.equal(await d.failure(),null);return JSON.parse(await readFile(await d.path(),'utf8'));
}
withMatkvestBrowser(async(browser,url)=>{
 const ctx=await browser.newContext({serviceWorkers:'block',acceptDownloads:true});
 try{
  const a=await ctx.newPage();a.on('pageerror',e=>console.error('V306_PAGE_ERROR',String(e)));a.on('console',m=>{if(['error','warning'].includes(m.type()))console.log('V306_BROWSER',m.type(),m.text().slice(0,500))});await a.goto(url);
  await a.waitForFunction(()=>mk854HistoryReady&&typeof mk306ReadArchiveRescueEvidence==='function');
  const fixture=await a.evaluate(async()=>{
   state.coins=3000;
   const avatar=SHOP_CATALOG.avatars.find(i=>mk873IsArchivedAvatar(i.id)&&!i.rewardOnly&&i.price>0).id;
   state.inventory.avatars.push(avatar);state.equipped.avatar=avatar;
   mk865SetAcquisition(state,'avatars',avatar,'store',400,Date.now()-900000);save();await mk305FlushWrites();
   const eligibility=mk873Eligibility(state,avatar);if(!eligibility.ok)throw Error(eligibility.reason);
   const {record}=await mk873RecordRefund(state,avatar,eligibility);
   await mk873ProjectRefunds([record]);await mk305FlushWrites();
   return {id:state.profileId,receipt:record.receipt.transactionId};
  });
  await a.evaluate(()=>{openGrade(5);startG5QuizStage('frac_to_mixed',0)});
  await a.locator('#quizFracWhole').fill('-123');
  await a.locator('#quizFracNum').fill('007');
  await a.waitForFunction(()=>mk872ReadDraft()?.view?.fields?.some(f=>f.key==='quizFracNum'&&f.value==='007'));
  const failed=await a.evaluate(()=>{
   const key=mk872DraftKey(),old=localStorage.getItem(key),original=Storage.prototype.setItem;
   const field=document.getElementById('quizFracNum');field.value='987';
   Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('test quota','QuotaExceededError');return original.call(this,k,v)};
   try{return {ok:mk872PersistDraft(),key,old,after:localStorage.getItem(key)}}finally{Storage.prototype.setItem=original}
  });
  assert.equal(failed.ok,false);assert.equal(failed.old,failed.after);
  await a.locator('#mk306-quota-rescue').waitFor();
  await a.evaluate(()=>{
   window.mk306TestClickTrace=[];
   const log=where=>event=>{const target=event.target;window.mk306TestClickTrace.push({where,tag:target?.tagName,text:target?.textContent?.slice(0,80),prevented:event.defaultPrevented})};
   window.addEventListener('click',log('window_capture'),true);
   document.addEventListener('click',log('document_capture'),true);
   document.getElementById('mk306-quota-rescue').addEventListener('click',log('rescue_capture'),true);
   document.getElementById('mk306-quota-rescue').addEventListener('click',log('rescue_bubble'));
  });
  await ctx.setOffline(true);
  const primary=await download(a,'Скачать аварийную копию');
  assert.equal(await a.evaluate(()=>!!mk872Dialog),false,'Rescue must not open exit confirmation');
  assert.equal(await a.evaluate(()=>mk872HasActiveLearning()),true,'Rescue must not abandon lesson');
  assert.equal(primary.complete,false);assert.equal(primary.automaticImport,false);
  assert.equal(primary.archiveEvidence.status,'not_collected');
  assert.equal(primary.snapshots.find(x=>x.key===failed.key).raw,failed.old);
  const unsaved=primary.unsavedDrafts.find(x=>x.profileId===fixture.id);
  assert(unsaved);assert(JSON.parse(unsaved.raw).view.fields.some(f=>f.key==='quizFracNum'&&f.value==='987'));
  console.log('V306_RESCUE_FOLLOWUP_PASS saved and failed draft bytes, offline real download');
  const pre=await a.evaluate(()=>mk306ReadArchiveRescueEvidence());
  await a.locator('#mk306-quota-rescue').getByRole('button',{name:'Подготовить копию с архивными возвратами',exact:true}).click();
  const full=await download(a,'Скачать копию с архивными возвратами');
  assert.equal(await a.evaluate(()=>!!mk872Dialog),false,'Archive download must not open exit confirmation');
  assert.equal(await a.evaluate(()=>mk872HasActiveLearning()),true);
  assert.equal(full.complete,false);assert.equal(full.automaticImport,false);
  assert.equal(full.archiveEvidence.status,'captured_readonly');assert(full.archiveEvidence.rows.some(x=>x.key===fixture.receipt));
  assert.deepEqual(full.archiveEvidence,pre);
  assert.deepEqual(await a.evaluate(()=>mk306ReadArchiveRescueEvidence()),pre);
  assert.equal(full.snapshots.find(x=>x.key===failed.key).raw,failed.old);
  console.log('V306_RESCUE_FOLLOWUP_PASS archive read-only exact receipt and explicit second download');
  const recovered=await a.evaluate(()=>({ok:mk872PersistDraft(),data:mk306QuotaRescueData(),draft:mk872ReadDraft()}));
  assert.equal(recovered.ok,true);
  assert(!recovered.data.unsavedDrafts.some(x=>x.profileId===fixture.id));
  assert(recovered.draft.view.fields.some(f=>f.key==='quizFracNum'&&f.value==='987'));
  console.log('V306_RESCUE_FOLLOWUP_PASS successful retry clears only corresponding volatile draft');
 }finally{await ctx.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
