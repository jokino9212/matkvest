'use strict';
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {readFile}=require('node:fs/promises');
const {execFileSync}=require('node:child_process');
const oldRef='6eb9b1d12cc49d6c91fe444f531192855022ff3d';
const oldFile=name=>execFileSync('git',['show',oldRef+':'+name],{maxBuffer:32*1024*1024});
const oldHtml=oldFile('index.html'),oldWorker=oldFile('sw.js');
const digest=body=>require('node:crypto').createHash('sha256').update(body).digest('hex');
async function snapshot(page){
 return page.evaluate(()=>({profile:currentProfile,id:state.profileId,xp:state.xp,coins:state.coins,
  authority:JSON.parse(localStorage.getItem('mq4_v305_authority')).profiles[currentProfile]}));
}
withMatkvestBrowser(async(browser,url)=>{
 const freshHtml=await readFile('index.html'),freshHash=digest(freshHtml);
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:800},serviceWorkers:'allow',acceptDownloads:true});
  try{
   let prior=true;
   // Context routing also handles the worker's network requests, not only page navigation.
   await context.route(u=>u.pathname===new URL(url).pathname||u.pathname===new URL('index.html',url).pathname||u.pathname===new URL('sw.js',url).pathname,async route=>{
    if(!prior)return route.continue();
    const isWorker=new URL(route.request().url()).pathname.endsWith('/sw.js');
    return route.fulfill({status:200,contentType:isWorker?'application/javascript':'text/html; charset=utf-8',headers:{'Cache-Control':'no-store'},body:isWorker?oldWorker:oldHtml});
   });
   const page=await context.newPage();
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>navigator.serviceWorker.ready);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller&&mk854HistoryReady);
   assert.equal(await page.evaluate(()=>typeof mk306QuotaRescueData),'undefined','Not actual old runtime');
   await page.evaluate(async()=>{state.xp=612;state.coins=248;save();await mk305FlushWrites()});
   const before=await snapshot(page);
   const idbBefore=await page.evaluate(()=>indexedDB.databases());
   prior=false;
   await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});
   await page.waitForFunction(async expected=>{
    const names=await caches.keys();
    for(const name of names){const cache=await caches.open(name);if((await cache.keys()).some(k=>k.url.includes('/__matkvest_snapshot__/'+expected+'/index.html')))return true}
    return false;
   },freshHash,{timeout:60000});
   await page.waitForFunction(async()=>{const r=await navigator.serviceWorker.getRegistration();return r?.active&&!r.installing&&!r.waiting});
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof mk306QuotaRescueData==='function'&&mk854HistoryReady);
   assert.equal((await snapshot(page)).id,before.id);
   assert.equal((await snapshot(page)).coins,before.coins);
   assert.equal((await snapshot(page)).xp,before.xp);
   await context.setOffline(true);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof mk306QuotaRescueData==='function'&&mk854HistoryReady);
   assert.equal((await snapshot(page)).coins,before.coins);
   const idbAfter=await page.evaluate(()=>indexedDB.databases());
   for(const db of idbBefore)assert(idbAfter.some(x=>x.name===db.name&&x.version===db.version),'Existing IndexedDB database disappeared or changed schema');
   // Force an authority write failure, then exercise the actual download button offline.
   const failure=await page.evaluate(async()=>{
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){if(k==='mq4_v305_authority')throw new DOMException('test quota','QuotaExceededError');return original.call(this,k,v)};
    try{state.coins+=1;save();return await mk305FlushWrites()}
    finally{Storage.prototype.setItem=original}
   });
   assert.equal(failure,false);
   const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#mk306-quota-rescue').getByRole('button',{name:'Скачать аварийную копию'}).click()]);
   assert.equal(await download.failure(),null);
   const payload=JSON.parse(await readFile(await download.path(),'utf8'));
   assert.equal(payload.format,'matkvest_quota_rescue_v1');assert.equal(payload.automaticImport,false);
   assert.equal(payload.volatileState.coins,before.coins+1);
   const authority=JSON.parse(payload.snapshots.find(x=>x.key==='mq4_v305_authority').raw);
   assert.equal(authority.profiles[before.profile].coins,before.coins);
   await page.evaluate(async()=>{save();await mk305FlushWrites()});
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>mk854HistoryReady);
   const final=await snapshot(page);
   assert.equal(final.id,before.id);assert.equal(final.coins,before.coins+1);assert.equal(final.xp,before.xp);
   console.log('PASS actual v306 -> quota hotfix PWA, offline rescue file and retry',JSON.stringify({width,idbBefore,idbAfter,coins:final.coins,xp:final.xp}));
  }finally{await context.close()}
 }
}).catch(e=>{console.error(e);process.exitCode=1});
