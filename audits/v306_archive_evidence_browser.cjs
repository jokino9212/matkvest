'use strict';
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {createHash}=require('node:crypto');
const {writeFileSync}=require('node:fs');
async function snapshot(page){
 return page.evaluate(async()=>{
  const entry=(await indexedDB.databases()).find(d=>d.name==='matkvest-archive-refunds');
  if(!entry)throw Error('Missing existing archive database');
  const db=await new Promise((ok,bad)=>{
   const r=indexedDB.open(entry.name,entry.version);
   r.onupgradeneeded=()=>r.transaction.abort();
   r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error);
  });
  try{
   const stores=Array.from(db.objectStoreNames).sort();
   return await new Promise((ok,bad)=>{
    const tx=db.transaction(stores,'readonly'),rows=[];
    for(const name of stores){
     const s=tx.objectStore(name),entry={name,keyPath:s.keyPath,autoIncrement:s.autoIncrement,indexes:Array.from(s.indexNames).sort().map(n=>{const i=s.index(n);return {name:n,keyPath:i.keyPath,unique:i.unique,multiEntry:i.multiEntry}}),records:[]};
     rows.push(entry);
     const req=s.openCursor();
     req.onsuccess=()=>{const cursor=req.result;if(cursor){entry.records.push({key:cursor.primaryKey,value:cursor.value});cursor.continue()}};
    }
    tx.oncomplete=()=>ok({name:db.name,version:db.version,stores:rows});
    tx.onabort=()=>bad(tx.error||Error('read aborted'));
   });
  }finally{db.close()}
 });
}
withMatkvestBrowser(async(browser,url)=>{
 const context=await browser.newContext({serviceWorkers:'block'});
 try{
  const a=await context.newPage();await a.goto(url);
  await a.waitForFunction(()=>typeof mk873RecordRefund==='function'&&mk854HistoryReady);
  const fixture=await a.evaluate(async()=>{
   state.coins=3000;
   const avatar=SHOP_CATALOG.avatars.find(item=>mk873IsArchivedAvatar(item.id)&&!item.rewardOnly&&item.price>0).id;
   state.inventory.avatars.push(avatar);state.equipped.avatar=avatar;
   mk865SetAcquisition(state,'avatars',avatar,'store',400,Date.now()-900000);save();await mk305FlushWrites();
   const eligibility=mk873Eligibility(state,avatar);if(!eligibility.ok)throw Error(eligibility.reason);
   const {record}=await mk873RecordRefund(state,avatar,eligibility);
   // Deliberately capture between durable archive receipt and profile projection.
   return {record,avatar,profileId:state.profileId};
  });
  const first=await snapshot(a),again=await snapshot(a);
  assert.deepEqual(first,again,'Read-only evidence changed archive records');
  assert.equal(first.version,1);assert(first.stores.some(s=>s.records.length>0),'Empty archive snapshot');
  const all=first.stores.flatMap(s=>s.records);
  assert(all.some(r=>JSON.stringify(r.value).includes(fixture.record.receipt.transactionId)),'Missing durable refund receipt');
  await a.evaluate(async record=>{await mk873ProjectRefunds([record]);await mk305FlushWrites()},fixture.record);
  const b=await context.newPage();await b.goto(url);await b.waitForFunction(()=>mk854HistoryReady);
  const after=await b.evaluate(()=>({id:state.profileId,coins:state.coins,sales:state.saleHistory,avatars:state.inventory.avatars}));
  assert.equal(after.id,fixture.profileId);
  assert.equal(after.sales.filter(x=>x.transactionId===fixture.record.receipt.transactionId).length,1);
  assert(!after.avatars.includes(fixture.avatar));
  await b.evaluate(async record=>{await mk873ProjectRefunds([record]);await mk305FlushWrites()},fixture.record);
  const replay=await b.evaluate(()=>({coins:state.coins,sales:state.saleHistory}));
  assert.equal(replay.coins,after.coins);
  assert.equal(replay.sales.filter(x=>x.transactionId===fixture.record.receipt.transactionId).length,1);
  const final=await snapshot(b);
  assert(final.stores.some(s=>s.records.length>0));
  const evidence={schema:1,synthetic:true,activationAllowed:false,beforeProjection:first,afterProjection:final};
  const json=JSON.stringify(evidence);
  writeFileSync('v306-synthetic-archive-evidence.json',json);
  console.log('V306_ARCHIVE_EVIDENCE_PASS',JSON.stringify({stores:first.stores.map(s=>({name:s.name,keyPath:s.keyPath,rows:s.records.length})),receipt:fixture.record.receipt.transactionId,sha256:createHash('sha256').update(json).digest('hex')}));
 }finally{await context.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
