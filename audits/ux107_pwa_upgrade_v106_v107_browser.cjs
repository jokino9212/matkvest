'use strict';
const {gotoApp,reloadApp}=require('./v306_test_navigation.cjs');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');

const stagingDir = process.cwd();
const baselineDir = path.resolve(stagingDir, 'baseline_v106');
const CACHE_OLD = 'matkvest-iphone-v106';
const currentWorker = fs.readFileSync(path.join(stagingDir, 'sw.js'), 'utf8');
const currentVersion = Number(currentWorker.match(/const CACHE_NAME = "matkvest-iphone-v(\d+)";/)?.[1]);
assert(Number.isInteger(currentVersion)&&currentVersion>=107,'Upgrade target must be an approved PWA v107+');
const CACHE_NEW = 'matkvest-iphone-v'+currentVersion;
const currentHash=currentWorker.match(/const APP_BUILD_HASH\s*=\s*"([a-f0-9]{64})"/)?.[1];
assert(currentHash,'Target build fingerprint missing');
let activeDir = baselineDir;
let server;

function hashOk(root, cache) {
  const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert(worker.includes('const CACHE_NAME = "' + cache + '";'), 'Expected PWA cache ' + cache);
  const fp = worker.match(/const APP_BUILD_HASH\s*=\s*"([a-f0-9]{64})"/)?.[1];
  const hash = crypto.createHash('sha256').update(fs.readFileSync(path.join(root, 'index.html'))).digest('hex');
  assert.equal(fp, hash, cache + ' PWA fingerprint mismatch');
}
function serve() {
  return http.createServer((req, res) => {
    let name;
    try { name = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname); }
    catch { res.writeHead(400); return res.end(); }
    const base = activeDir;
    const file = path.resolve(base, '.' + (name === '/' ? '/index.html' : name));
    if (!file.startsWith(base + path.sep)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end('Not found'); }
      const ext = path.extname(file);
      const type = ({'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8',
        '.svg':'image/svg+xml','.webmanifest':'application/manifest+json; charset=utf-8'})[ext] || 'application/octet-stream';
      res.writeHead(200, {'Content-Type':type, 'Cache-Control':'no-store, max-age=0'});
      res.end(data);
    });
  });
}
async function inspect(page) {
  return page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('mq4_profiles') || '{}');
    const draft = mk872ReadDraft();
    const names = Object.keys(saved);
    return {current:currentProfile, xp:state.xp, coins:state.coins,
      profileId:state.profileId, progress:progressFor('g7:rational_numbers_forms').best[0],
      a:saved['Релиз A']?.profileId, b:saved['Релиз B']?.profileId,
      balanceA:[saved['Релиз A']?.xp,saved['Релиз A']?.coins],
      balanceB:[saved['Релиз B']?.xp,saved['Релиз B']?.coins],
      draft:draft?.attemptId || null, draftUsable:draft?mk872DraftUsable(draft):false,
      names, petCount:SHOP_CATALOG.pets.length, oldPetIcon:SHOP_CATALOG.pets.find(x=>x.id==='pet_cat')?.icon||'', newPetIcon:SHOP_CATALOG.pets.find(x=>x.id==='pet_axolotl')?.icon||'', cacheController:!!navigator.serviceWorker.controller};
  });
}
// Cache creation precedes activation and the application's controllerchange reload.
 // Read-only observation can cross that navigation; never retry the upgrade or
 // seeded writes, and never retry a failed data assertion.
async function inspectActivatedBuild(page) {
 const deadline=Date.now()+90000;
 let interrupted=0;
 while(Date.now()<deadline){
  try{
   await page.waitForFunction(()=>window.mk306Runtime?.ready===true||window.mk306Runtime?.failed===true,null,{timeout:Math.max(1,deadline-Date.now())});
   const observed=await page.evaluate(async expected=>{
    if(window.mk306Runtime?.failed)throw Error('Target storage failed during upgrade');
    const controller=navigator.serviceWorker.controller;
    if(!controller||controller.state!=='activated')return false;
    const hash=await new Promise(resolve=>{
     const channel=new MessageChannel();
     const timer=setTimeout(()=>{channel.port1.close();resolve(null)},1500);
     channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data?.type==='MK306_QUOTA_BUILD'?e.data.hash:null)};
     controller.postMessage({type:'MK306_QUOTA_BUILD'},[channel.port2]);
    });
    return hash===expected&&navigator.serviceWorker.controller===controller;
   },currentHash);
   if(observed){
    const snapshot=await inspect(page);
    if(interrupted)console.log('UPGRADE_READ_NAVIGATION_INTERRUPTS',interrupted);
    return snapshot;
   }
  }catch(e){
   if(!/Execution context was destroyed|Cannot find context with specified id/.test(String(e)))throw e;
   interrupted++;
  }
  await new Promise(resolve=>setTimeout(resolve,100));
 }
 throw Error('Timed out waiting for activated exact build and ready storage');
}
async function scenario(browser, origin, width) {
  activeDir = baselineDir;
  const context = await browser.newContext({viewport:{width,height:780},
    isMobile:width<=430,hasTouch:width<=430,serviceWorkers:'allow'});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e)));
  try {
    await gotoApp(page,origin,{waitUntil:'domcontentloaded'});
    await page.evaluate(() => navigator.serviceWorker.ready);
    await reloadApp(page,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    const seeded = await page.evaluate(() => {
      const a=ensureProfileIdentity({...EMPTY_STATE,xp:321,coins:789,
        courseProgress:{'g7:rational_numbers_forms':{best:[2,0,0],bonus:[false,false,false]}}});
      const b=ensureProfileIdentity({...EMPTY_STATE,xp:654,coins:432});
      localStorage.setItem('mq4_profiles',JSON.stringify({'Релиз A':a,'Релиз B':b}));
      localStorage.setItem('mq4_current_profile','Релиз A');
      localStorage.setItem('mq4',JSON.stringify(a));
      return {a:a.profileId,b:b.profileId};
    });
    await reloadApp(page,{waitUntil:'domcontentloaded'});
    const beforeDraft = await inspect(page);
    assert.equal(beforeDraft.current,'Релиз A');
    assert.equal(beforeDraft.xp,321);
    assert.equal(beforeDraft.coins,789);
    assert.equal(beforeDraft.progress,2);
    assert.deepEqual(beforeDraft.balanceB,[654,432]);
    const started = await page.evaluate(() => {
      startG7QuizStage('g7:rational_numbers_forms',0);
      skipNormalQuiz();
      if (!mk872PersistDraft()) throw Error('Failed to persist v106 attempt');
      const draft=mk872ReadDraft();
      return {id:draft?.attemptId,valid:mk872DraftUsable(draft),done:blockSession.done};
    });
    assert(started.id&&started.valid, 'v106 training draft was not created');
    const oldCache=await page.evaluate(async()=>({keys:await caches.keys(),controller:!!navigator.serviceWorker.controller}));
    assert(oldCache.keys.includes(CACHE_OLD), 'v106 cache missing');

    // Simulate deployment at exactly the SAME origin, without touching user storage.
    activeDir = stagingDir;
    await page.evaluate(async () => {
      const registration=await navigator.serviceWorker.getRegistration();
      if(!registration)throw Error('Existing service worker not found');
      await registration.update();
    });
    await page.waitForFunction(async expected=> (await caches.keys()).includes(expected),CACHE_NEW,{timeout:90000});
    await page.waitForFunction(async()=> !(await caches.keys()).includes('matkvest-iphone-v106'),null,{timeout:90000});
    await reloadApp(page,{waitUntil:'domcontentloaded'});
    const online = await inspectActivatedBuild(page);
    assert.equal(online.current,'Релиз A');
    assert.equal(online.xp,321);
    assert.equal(online.coins,789);
    assert.equal(online.progress,2);
    assert.equal(online.profileId,seeded.a);
    assert.deepEqual(online.balanceB,[654,432]);
    assert.equal(online.a,seeded.a);
    assert.equal(online.b,seeded.b);
    assert.equal(online.draft,started.id);
    assert(online.draftUsable,'v106 training draft not usable in v107');
    assert(online.cacheController,'v107 worker does not control app');


    assert.equal(online.petCount,32,'Not 31 + default after the catalog upgrade');
    assert(online.oldPetIcon.includes('assets/source/pets/pet_cat.webp'), 'Purchased old pet reverted to emoji on upgrade');
    assert(online.newPetIcon.includes('assets/source/pets/pet_axolotl.webp'),'New pet missing on upgrade');
    // Repeated reloads at the same origin must not revert original pet artwork.
    for(let count=0;count<3;count++){
      await reloadApp(page,{waitUntil:'domcontentloaded'});
      const current=await inspectActivatedBuild(page);
      assert.equal(current.petCount,32,'Pet vanished on reload '+count);
      assert(current.oldPetIcon.includes('assets/source/pets/pet_cat.webp'),'Reload returned old art '+count);
      assert(current.newPetIcon.includes('assets/source/pets/pet_axolotl.webp'),'Reload returned stale shop '+count);
      assert.equal(current.profileId,seeded.a);
      assert(current.draftUsable,'Reload lost draft '+count);
      assert.equal(current.coins,789);
    }

    await context.setOffline(true);
    await reloadApp(page,{waitUntil:'domcontentloaded',timeout:20000});
    const offline = await inspectActivatedBuild(page);
    assert.equal(offline.current,online.current);
    assert.equal(offline.xp,online.xp);
    assert.equal(offline.coins,online.coins);
    assert.equal(offline.profileId,online.profileId);
    assert.equal(offline.draft,started.id);
    assert(offline.draftUsable,'Offline upgrade lost pending attempt');
    assert.equal(offline.progress,2);
    assert.equal(offline.petCount,32);
    assert(offline.oldPetIcon.includes('assets/source/pets/pet_cat.webp'));
    assert(offline.newPetIcon.includes('assets/source/pets/pet_axolotl.webp'));

    const offlineUI=await page.evaluate(()=>{
      openGrade(6);const grade=currentGrade;openShop('stickers','all');
      return {grade,shop:!!document.querySelector('.shop-tabs'),
       cache:navigator.serviceWorker.controller?.scriptURL,
       pageWidth:document.documentElement.clientWidth,
       scrollWidth:document.documentElement.scrollWidth};
    });
    assert.equal(offlineUI.grade,6);
    assert(offlineUI.shop,'Stickers shop unavailable offline');
    assert(offlineUI.scrollWidth<=offlineUI.pageWidth+2,'Offline layout overflow');
    assert.deepEqual(errors,[],'JavaScript page errors');
    console.log('PASS_UX107_UPGRADE', JSON.stringify({width,
      oldCache:oldCache.keys, newCache:CACHE_NEW,
      initial:{profiles:beforeDraft.names,coins:beforeDraft.coins,xp:beforeDraft.xp},
      pendingAttempt:{id:started.id,done:started.done},
      afterUpgrade:{coins:online.coins,xp:online.xp,draftUsable:online.draftUsable},
      offline:offlineUI}));
  } finally { await context.close(); }
}
async function main() {
  hashOk(baselineDir,CACHE_OLD);
  hashOk(stagingDir,CACHE_NEW);
  server=serve();
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const origin='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const failures=[];
  try {
    for(const width of [320,390]) {
      try { await scenario(browser,origin,width); }
      catch(e) { failures.push({width,error:String(e)}); console.error('FAIL_UX107_UPGRADE',width,e.stack||e); }
    }
  } finally { await browser.close(); await new Promise(ok=>server.close(ok)); }
  console.log('UX107_UPGRADE_SUMMARY', JSON.stringify({tested:[320,390],failures}));
  if(failures.length)process.exitCode=1;
}
main().catch(e=>{console.error('FATAL_UX107_UPGRADE',e.stack||e);process.exitCode=1});