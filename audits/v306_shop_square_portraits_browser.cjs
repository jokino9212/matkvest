'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {ready}=require('./v306_bootstrap_test_helpers.cjs');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const updated=['av_mq_ivy_cartographer','av_mq_moss_gardener','av_mq_cloud_pilot','av_mq_dune_courier'];
const names=['Поп-кот','Ждун у доски','Шахматный сигма','Пиксельный строитель'];
const sw=fs.readFileSync('sw.js','utf8'), hash=sw.match(/const APP_BUILD_HASH = "([a-f0-9]{64})"/)[1];
const cacheName=sw.match(/const CACHE_NAME = "([^"]+)"/)[1];
const artwork=JSON.parse(sw.match(/const SQUARE_AVATAR_HASHES = (\{[^\n]+\});/)[1]);
assert.equal(Object.keys(artwork).length,4);
const liveURL=process.env.MATKVEST_LIVE_URL;
withMatkvestBrowser(async(browser,url,network)=>{
 for(const width of liveURL?[390]:[320,390,1280]){
  const context=await browser.newContext({viewport:{width,height:820},isMobile:width<500,hasTouch:width<500});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  try{
   await page.goto(liveURL||url);await ready(page);
   assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/);
   await page.evaluate(()=>openShop('avatars','all'));
   const cards=page.locator('#modal .mk868-final-hero-card .shop-icon img');
   await page.waitForFunction(()=>document.querySelectorAll('#modal .mk868-final-hero-card .shop-icon img').length===31);
   assert.equal(await cards.count(),31);
   const report=await cards.evaluateAll(async (images,updated)=>{
    const canvas=document.createElement('canvas'), size=512;
    canvas.width=size;canvas.height=size;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    const result=[];
    for(const img of images){
     if(img.loading==='lazy')img.loading='eager';
     await img.decode();const box=img.getBoundingClientRect();
     const src=img.getAttribute('src');
     let corners=null;
     if(updated.some(id=>src.includes(id))){
      c.clearRect(0,0,size,size);c.drawImage(img,0,0,size,size);
      corners=[[15,15],[490,15],[15,490],[490,490]].map(([x,y])=>Array.from(c.getImageData(x,y,1,1).data));
     }
     result.push({name:img.alt,src:src.startsWith('data:')?null:src,width:img.naturalWidth,height:img.naturalHeight,renderW:box.width,renderH:box.height,corners});
    }
    return result;
   },updated);
   assert(report.every(p=>p.width===p.height&&Math.abs(p.renderW-p.renderH)<1),JSON.stringify(report.filter(p=>p.width!==p.height||Math.abs(p.renderW-p.renderH)>=1)));
   const changed=report.filter(p=>p.corners);
   assert.equal(changed.length,4);
   for(const p of changed)assert(p.corners.every(c=>c[3]===255&&Math.min(...c.slice(0,3))<235),p.name+' still has a white corner');
   assert.equal(await page.locator('#modal .mk868-final-hero-card').filter({hasText:'Безумный учёный'}).locator('.rarity-legendary').count(),1);
   if(!liveURL){
    await page.waitForFunction(async ({cacheName,artwork})=>{
     if(!navigator.serviceWorker.controller)return false;
     const c=await caches.open(cacheName);
     for(const file of Object.keys(artwork))if(!await c.match(new URL(file,location.href)))return false;
     return true;
    },{cacheName,artwork});
    await page.evaluate(async ({cacheName,artwork})=>{
     const c=await caches.open(cacheName);
     for(const [file,expected] of Object.entries(artwork)){
      const res=await c.match(new URL(file,location.href));
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await res.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
      if(hash!==expected)throw Error('Stale portrait '+file);
     }
    },{cacheName,artwork});
    network.setAvailable(false);
    try {
     await page.reload();await ready(page);await page.evaluate(()=>openShop('avatars','all'));
     const replacements=page.locator('#modal .mk868-final-hero-card img'); 
     const offline=await replacements.evaluateAll(async (images,updated)=>{
      const matches=images.filter(i=>updated.some(id=>i.getAttribute('src').includes(id)));
      await Promise.all(matches.map(i=>i.decode()));
      return matches.map(i=>i.naturalWidth);
     },updated);
     assert.deepEqual(offline,[512,512,512,512]);
    } finally {network.setAvailable(true)}
   }
   assert.deepEqual(errors,[]);
   if(process.env.MATKVEST_SQUARE_SCREENSHOT&&width===390){
    const target=page.locator('#modal .mk868-final-hero-card').filter({hasText:names[2]});
    await target.screenshot({path:process.env.MATKVEST_SQUARE_SCREENSHOT});
   }
   console.log(liveURL?'LIVE SQUARE PORTRAITS PASS':'SQUARE PORTRAITS AND OFFLINE CACHE PASS',width,report.length,changed.map(x=>x.name).join(','));
  } finally {await context.close()}
 }
}).catch(e=>{console.error(e);process.exitCode=1});
