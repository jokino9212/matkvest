'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
(async()=>{
 const root=process.cwd(), types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.webp':'image/webp','.css':'text/css'};
 const legacyRef=process.env.MATKVEST_LEGACY_REF||'0f26a4911b1632a9f15ef2e84aacf2078dcb2948';
 const oldFile=file=>execFileSync('git',['show',legacyRef+':'+file],{maxBuffer:24*1024*1024});
 const legacy=Object.fromEntries(['index.html','sw.js'].map(file=>[file,oldFile(file)]));
 const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
 const manifest=JSON.parse(legacy['sw.js'].toString('utf8').match(/const SCRIPT_HASHES = (\{[^\n]+\});/)[1]);
 for(const [file,expected] of Object.entries(manifest)){
  if(sha(fs.readFileSync(path.join(root,file)))!==expected){legacy[file]=oldFile(file);assert.equal(sha(legacy[file]),expected,'Old asset fingerprint '+file);console.log('PINNED_LEGACY_SCRIPT',file)}
 }
 const expectedHash=sha(fs.readFileSync(path.join(root,'index.html'))),oldHash=sha(legacy['index.html']);
 assert.notEqual(expectedHash,oldHash,'CI must test materialized frontend against old worker');
 const live=process.env.MATKVEST_PAGES_URL;
 let serveLegacy=true;
 const server=http.createServer((req,res)=>{
  const p=new URL(req.url,'http://localhost').pathname;
  if(p==='/seed'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><title>seed</title>')}
  const filename=p==='/'?'index.html':p.slice(1);
  if(serveLegacy&&legacy[filename]){res.setHeader('Content-Type',types[path.extname(filename)]);return res.end(legacy[filename])}
  const f=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end()}
  res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const origin=live?live.replace(/\/$/,''):'http://127.0.0.1:'+server.address().port,ctx=await browser.newContext(),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const warnings=[];page.on('console',m=>{if(/InvalidStateError/.test(m.text()))warnings.push(m.text())});
  if(live)await page.route(origin+'/seed',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>synthetic seed</title>'}));
  await page.goto(origin+'/seed');
  async function controllerHash(){return page.evaluate(async()=>{const c=navigator.serviceWorker.controller;if(!c)return null;return new Promise((ok,bad)=>{const channel=new MessageChannel(),timer=setTimeout(()=>bad(Error('Worker hash response timeout')),5000);channel.port1.onmessage=e=>{clearTimeout(timer);ok(e.data.hash)};c.postMessage({type:'MK306_QUOTA_BUILD'},[channel.port2])})})}
  if(!live){
  await page.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});await Promise.race([navigator.serviceWorker.ready,new Promise((_,bad)=>setTimeout(()=>bad(Error('Initial worker installation timeout')),90000))])});
  await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',{},{timeout:90000});
  assert.equal(await controllerHash(),oldHash);
  serveLegacy=false;
  await page.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>r.update()));
  const deadline=Date.now()+90000;
  let actualHash=null;
  while(Date.now()<deadline){
   actualHash=await controllerHash().catch(()=>null);
   if(actualHash===expectedHash)break;
   await new Promise(ok=>setTimeout(ok,250));
  }
  assert.equal(actualHash,expectedHash,'updated worker must actually control the page');
  assert.equal(await controllerHash(),expectedHash);
  console.log('PASS real old-to-new Service Worker activation, verified controller build hash');
  }
  const native=await page.evaluate(()=>{
   const a={profileId:'synthetic-a',mk305StorageGeneration:'gen-a',coins:150000,xp:100000,solved:7,courseProgress:{},questionHistory:{},inventory:{stickers:['st_pi']},fixture:'x'.repeat(1500000)};
   const b={profileId:'synthetic-b',mk305StorageGeneration:'gen-b',coins:777,xp:20,solved:3};
   localStorage.setItem('mq4_profiles',JSON.stringify({A:a,B:b}));localStorage.setItem('mq4_current_profile','A');
   localStorage.setItem('mq4_v305_pending:pending-test',JSON.stringify({id:'pending-test',writer:'test',seq:1,at:1,name:'A',base:{A:{profileId:a.profileId,mk305StorageGeneration:a.mk305StorageGeneration,coins:a.coins}},local:{A:{profileId:a.profileId,mk305StorageGeneration:a.mk305StorageGeneration,coins:a.coins+3}}}));
   let lo=0,hi=8*1024*1024;while(hi-lo>1){let n=(lo+hi)>>1;try{localStorage.setItem('unrelated-quota-fill','y'.repeat(n));lo=n}catch(e){if(e.name!=='QuotaExceededError')throw e;hi=n}}
   let failed=false;try{localStorage.setItem('mq4_v305_authority',JSON.stringify({schema:1,profiles:{A:a,B:b},history:[],consumed:[]}))}catch(e){failed=e.name==='QuotaExceededError'}
   if(!failed)throw Error('Native quota not exercised');
   return JSON.stringify(Object.entries(localStorage).sort());
  });
  async function ready(){
   await page.waitForFunction(()=>window.mk306Runtime?.ready||window.mk306Runtime?.failed,{},{timeout:90000});
   assert.equal(await page.evaluate(()=>mk306Runtime.failed),false,await page.locator('#mk306-idb-failure').textContent({timeout:1000}).catch(()=>errors.join('\n')));
   assert.equal(await page.evaluate(()=>mk305FlushWrites()),true);
   assert.equal(await page.locator('#mk306-quota-rescue').count(),0);
   assert.equal(await page.locator('#mk306-idb-failure').count(),0);
  }
  await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});await ready();
  if(live){await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>null));await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',{},{timeout:90000});assert.equal(await controllerHash(),expectedHash);console.log('PASS deployed Service Worker hash')}
  let before=await page.evaluate(async()=>{
   const p=JSON.parse((await mk306Runtime.readVerifiedLive()).rows.find(x=>x.key==='mq4_v305_authority').raw).profiles;
   return {coins:p.A.coins,b:p.B.coins,solved:p.A.solved,achievementCoins:ACHIEVEMENTS.filter(a=>p.A.achievementUnlocks?.[a.id]?.rewardGranted).reduce((n,a)=>n+Number(a.reward?.coins||0),0),spent:p.A.shopStats.spent,purchases:p.A.shopStats.purchases,original:JSON.stringify(mk306Runtime.original().map(x=>[x.key,x.raw]).sort())};
  });
  assert.equal(before.coins,150003+before.achievementCoins,'legacy pending delta plus independently recorded achievement rewards');assert.equal(before.b,777);assert.equal(before.solved,7);assert.equal(before.original,native);
  const item=await page.evaluate(()=>{openShop('stickers');const item=SHOP_CATALOG.stickers.find(x=>!x.rewardOnly&&!isOwned('stickers',x.id)&&x.price>0&&levelFor(state.xp)>=x.level);if(!item)throw Error('No purchasable sticker');return {id:item.id,price:item.price}});
  // Real wrapped shop action, not an artificial edit of the authority.
  await page.evaluate(id=>buyShopItem('stickers',id),item.id);await ready();
  const after=await page.evaluate(async id=>{
   const row=await mk306Runtime.readVerifiedLive(),p=JSON.parse(row.rows.find(x=>x.key==='mq4_v305_authority').raw).profiles;
   return {coins:p.A.coins,owned:p.A.inventory.stickers.includes(id),old:p.A.inventory.stickers.includes('st_pi'),b:p.B.coins,solved:p.A.solved,achievementCoins:ACHIEVEMENTS.filter(a=>p.A.achievementUnlocks?.[a.id]?.rewardGranted).reduce((n,a)=>n+Number(a.reward?.coins||0),0),spent:p.A.shopStats.spent,purchases:p.A.shopStats.purchases,pending:row.rows.some(x=>x.key.startsWith('mq4_v305_pending:'))};
  },item.id);
  assert.equal(after.coins,before.coins-item.price+after.achievementCoins-before.achievementCoins,'shop debit plus recorded new rewards');
  assert.equal(after.spent,before.spent+item.price);assert.equal(after.purchases,before.purchases+1);
  assert.equal(after.owned,true);assert.equal(after.old,true);assert.equal(after.b,777);assert.equal(after.solved,7);assert.equal(after.pending,false);
  await page.evaluate(()=>{state.solved+=1;save()});await ready();
  const saved=await page.evaluate(async()=>{const p=JSON.parse((await mk306Runtime.readVerifiedLive()).rows.find(x=>x.key==='mq4_v305_authority').raw).profiles.A;return {coins:p.coins,solved:p.solved,achievementCoins:ACHIEVEMENTS.filter(a=>p.achievementUnlocks?.[a.id]?.rewardGranted).reduce((n,a)=>n+Number(a.reward?.coins||0),0)}});
  assert.equal(saved.solved,8);assert.equal(saved.coins,after.coins+saved.achievementCoins-after.achievementCoins);
  assert.equal(await controllerHash(),expectedHash);
  await ctx.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'});await ready();
  assert.equal(await controllerHash(),expectedHash);
  await ctx.setOffline(false);
  const restarted=await page.evaluate(async id=>{
   const p=JSON.parse((await mk306Runtime.readVerifiedLive()).rows.find(x=>x.key==='mq4_v305_authority').raw).profiles;
   return {coins:p.A.coins,owned:p.A.inventory.stickers.includes(id),b:p.B.coins,solved:p.A.solved,original:JSON.stringify(mk306Runtime.original().map(x=>[x.key,x.raw]).sort())};
  },item.id);
  assert.deepEqual(restarted,{coins:saved.coins,owned:true,b:777,solved:8,original:native});
  assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
  console.log('PASS offline restart under verified Service Worker, no InvalidStateError warning');
  console.log('PASS full generated index, exhausted native quota, boot replay, shop debit, inventory, progress, two profiles, restart, original bytes, absent warning');
  await ctx.close();
 }finally{await browser.close();await new Promise(ok=>server.close(ok))}
})().catch(e=>{console.error(e);process.exitCode=1});
