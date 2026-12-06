'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {ready}=require('./v306_bootstrap_test_helpers.cjs');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');

const asset='assets/source/pets/pet_pickle.webp';
const readBuild=()=>new Promise(resolve=>{
 const controller=navigator.serviceWorker.controller;
 if(!controller)return resolve(null);
 const channel=new MessageChannel(),timeout=setTimeout(()=>resolve(null),500);
 channel.port1.onmessage=e=>{clearTimeout(timeout);resolve(e.data?.hash)};
 controller.postMessage({type:'MK306_QUOTA_BUILD'},[channel.port2]);
});
const snapshot=()=>({profileId:state.profileId,xp:state.xp,coins:state.coins,
 avatar:state.equipped.avatar,pet:state.equipped.pet,spent:state.shopStats.spent,
 progress:Object.fromEntries(Object.entries(state.courseProgress||{}).filter(([,p])=>p.best?.some(Boolean)||p.bonus?.some(Boolean))),
 owned:state.inventory.pets,avatars:state.inventory.avatars,
 chest:['rare','epic','legendary'].map(r=>mk861ChestEntries(r).map(x=>x.item.id))});

withMatkvestBrowser(async(browser,url,network)=>{
 const worker=fs.readFileSync('sw.js','utf8');
 const hash=worker.match(/const APP_BUILD_HASH = "([a-f0-9]{64})"/)[1];
 const cacheName=worker.match(/const CACHE_NAME = "([^"]+)"/)[1];
 if(process.env.MATKVEST_LIVE_URL){
  const page=await browser.newPage({viewport:{width:390,height:850}});
  try {
   await page.goto(process.env.MATKVEST_LIVE_URL);await ready(page);
   for(const [category,rarity,name,price] of [['avatars','legendary','Безумный учёный',520],['pets','rare','Огурчик',360]]){
    await page.evaluate(category=>openShop(category,'all'),category);
    await page.locator('#modal .shop-filter-btn').filter({hasText:rarity==='legendary'?'Легендарные':'Редкие'}).click();
    const card=page.locator('#modal .shop-card.rarity-card-'+rarity).filter({hasText:name});
    await card.locator('.shop-price').filter({hasText:String(price)}).waitFor();
    if(category==='pets')assert.equal(await card.locator('img[src="'+asset+'"]').evaluate(async i=>{await i.decode();return i.naturalWidth}),640);
   }
   assert.equal(await page.locator('meta[name=robots]').count(),1);
   assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/);
   console.log('LIVE COSMETICS VERIFIED');
  } finally {await page.close()}
  return;
 }
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:850}});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(url);await ready(page);
   assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/);
   await page.evaluate(async()=>{
    state.coins=2500;state.xp=18500;
    state.courseProgress={'g4:numbers':{best:[4,1,0],bonus:[true,false,false]}};
    save();if(!await mk305FlushWrites())throw Error('Synthetic progress not saved');
   });
   const first=await page.evaluate(snapshot);
   await page.evaluate(()=>openShop('avatars','all'));
   await page.locator('#modal .shop-filter-btn').filter({hasText:'Эпические'}).click();
   assert.equal(await page.locator('#modal .shop-card').filter({hasText:'Безумный учёный'}).count(),0);
   await page.locator('#modal .shop-filter-btn').filter({hasText:'Легендарные'}).click();
   const scientist=page.locator('#modal .shop-card.rarity-card-legendary').filter({hasText:'Безумный учёный'});
   await scientist.locator('.shop-price').filter({hasText:'520'}).waitFor();
   await scientist.getByRole('button',{name:/Купить/}).click();
   await page.waitForFunction(()=>state.equipped.avatar==='avatar_mad_scientist');
   await page.evaluate(()=>openShop('pets','all'));
   await page.locator('#modal .shop-filter-btn').filter({hasText:'Редкие'}).click();
   const pickle=page.locator('#modal .shop-card.rarity-card-rare').filter({hasText:'Огурчик'});
   await pickle.locator('.shop-price').filter({hasText:'360'}).waitFor();
   assert.equal(await pickle.locator('img[src="'+asset+'"]').evaluate(async i=>{await i.decode();return i.naturalWidth}),640);
   await pickle.getByRole('button',{name:/Купить/}).click();
   await page.waitForFunction(()=>state.equipped.pet==='pet_pickle');
   assert.equal(await page.evaluate(()=>mk305FlushWrites()),true);
   const second=await page.evaluate(snapshot);
   assert.equal(second.spent-first.spent,880);
   assert.equal(first.coins-second.coins,880);
   assert(!second.chest.flat().includes('pet_pickle')&&!second.chest.flat().includes('avatar_mad_scientist'));
   assert.deepEqual(second.chest,first.chest);
   await page.waitForFunction(async ({source,cacheName})=>{
    if(!navigator.serviceWorker.controller)return false;
    const c=await caches.open(cacheName);
    return Boolean(await c.match(new URL(source,location.href)));
   },{source:asset,cacheName});
   assert.equal(await page.evaluate(readBuild),hash);
   network.setAvailable(false);
   try {
    await page.reload();await ready(page);
    const third=await page.evaluate(snapshot);
    assert.deepEqual(third,second);
    await page.evaluate(()=>openShop('pets','rare'));
    assert.equal(await page.locator('#modal .shop-card').filter({hasText:'Огурчик'}).locator('img[src="'+asset+'"]').evaluate(async i=>{await i.decode();return i.naturalWidth}),640);
   } finally {network.setAvailable(true)}
   assert.deepEqual(errors,[]);
   console.log('COSMETICS PURCHASE AND OFFLINE RELOAD PASS', width);
  } finally {await context.close()}
 }
}).catch(e=>{console.error(e);process.exitCode=1});
