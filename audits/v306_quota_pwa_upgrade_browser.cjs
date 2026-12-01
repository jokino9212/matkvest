'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createServer}=require('node:http');
const {resolve,sep,extname}=require('node:path');
let prior=true;
const root=resolve(__dirname,'..'),prefix='/matkvest/';
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.css':'text/css'};
const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(!path.startsWith(prefix))return res.writeHead(404).end();
  const relative=path.slice(prefix.length)||'index.html',file=resolve(root,relative);
  if(!file.startsWith(root+sep))return res.writeHead(403).end();
  const body=prior&&relative==='index.html'?oldHtml:prior&&relative==='sw.js'?oldWorker:await readFile(file);
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(body);
 }catch(e){res.writeHead(e.code==='ENOENT'?404:500).end()}
});
async function withMatkvestBrowser(run){
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
 try{const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{await run(browser,'http://127.0.0.1:'+server.address().port+prefix)}finally{await browser.close()}}
 finally{await new Promise(ok=>server.close(ok))}
}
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
   prior=true;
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
   // Installation / cache completion is not the same as clients.claim().
   // Require the current controller itself to report the new exact fingerprint.
   await page.waitForFunction(expected=>new Promise(resolve=>{
    const worker=navigator.serviceWorker.controller;if(!worker){resolve(false);return}
    const channel=new MessageChannel();
    const timer=setTimeout(()=>{channel.port1.close();resolve(false)},350);
    channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data?.type==='MK306_QUOTA_BUILD'&&e.data.hash===expected)};
    try{worker.postMessage({type:'MK306_QUOTA_BUILD'},[channel.port2])}catch(e){clearTimeout(timer);channel.port1.close();resolve(false)}
   }),freshHash,{timeout:60000,polling:500});
   console.log('V306_PWA_CONTROLLER_MATCH',width,freshHash);
   // The app already reloads on controllerchange; a simultaneous manual reload
   // aborts one of the competing navigations. Require the original tab to update
   // automatically, and independently verify the exact bytes on a fresh navigation.
   await page.waitForFunction(()=>typeof mk306QuotaRescueData==='function'&&mk854HistoryReady,undefined,{timeout:60000});
   const probe=await context.newPage();
   try{
    const response=await probe.goto(url,{waitUntil:'domcontentloaded'});
    assert(response,'Missing navigation response');
    assert.equal(digest(await response.body()),freshHash,'Actual navigation served stale HTML');
    await probe.waitForFunction(()=>typeof mk306QuotaRescueData==='function'&&mk854HistoryReady);
   }finally{await probe.close()}
   console.log('V306_PWA_AUTO_RELOAD_AND_BYTES_PASS',width,freshHash);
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
