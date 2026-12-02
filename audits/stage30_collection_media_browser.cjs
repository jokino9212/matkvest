'use strict';
const {gotoApp,reloadApp,applicationHtml}=require('./v306_test_navigation.cjs');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
const fs=require('node:fs');
async function main(){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const issues=[];
 for(const width of [320,390,900]){
  const context=await browser.newContext({viewport:{width,height:750},isMobile:width<500,hasTouch:width<500});
  const page=await context.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await gotoApp(page,'file://'+path.resolve('index.html'),{waitUntil:'domcontentloaded'});
   const setup=await page.evaluate(()=>{
    const normalAvatar=catalogItem('avatars','av_fox');
    const avatar=normalAvatar||SHOP_CATALOG.avatars.find(a=>a.price>0&&!a.mk868Raster);
    const pet=SHOP_CATALOG.pets.find(x=>x.id!=='pet_none'&&x.price>0);
    const badge=SHOP_CATALOG.badges.find(x=>x.price>0);
    if(!avatar||!pet||!badge)throw Error('Missing real catalog test items');
    const p=ensureProfileIdentity({...EMPTY_STATE,coins:114,xp:1500,inventory:{
      ...(EMPTY_STATE.inventory||{}),avatars:['av_default',avatar.id,avatar.id],pets:['pet_none',pet.id],badges:[badge.id]},
      equipped:{...(EMPTY_STATE.equipped||{}),avatar:avatar.id,pet:pet.id}
    });
    profiles={'Тестовый ученик':p};
    currentProfile='Тестовый ученик';state=p;
    const expected=[avatar,pet,badge].reduce((a,x)=>a+x.price,0);
    return {avatar:avatar.id,pet:pet.id,badge:badge.id,expected};
   });
   const worth=await page.evaluate(()=>{
    const p=profiles[currentProfile];
    return {value:mk30CollectionWorth(p),own:mk30CollectionWorth(state)};
   });
   assert.equal(worth.value,setup.expected);
   assert.equal(worth.own,setup.expected);
   await page.evaluate(()=>openLeaderboard());
   const board=await page.evaluate(()=>{
     const th=[...document.querySelectorAll('.leader-table thead th')].map(x=>x.textContent.trim());
     const row=document.querySelector('.leader-table tbody tr');
     const td=[...row.children].map(x=>x.textContent.trim());
     return {th,td,pet:!!row.querySelector('.pet-mini'),legacy:row.querySelector('.avatar-badge')?.innerHTML};
   });
   assert(board.th.includes('Коллекция'),'Missing worth column: '+JSON.stringify(board.th));
   assert.equal(board.td[board.th.indexOf('Коллекция')],String(setup.expected));
   assert(board.pet,'Pet not visible');
   const oldHtml=await page.locator('.leader-table .avatar-badge').first().evaluate(n=>n.innerHTML);
   await page.locator('.leader-table .avatar-core').first().click();
   const avatarView=await page.evaluate(()=>{
     const viewer=document.getElementById('mk872AvatarViewer');
     const clone=viewer.querySelector('.mk30-visual .avatar-badge');
     return {open:viewer.classList.contains('mk872-open'),hasClone:!!clone,
       html:clone?.innerHTML,title:document.getElementById('mk872ViewerTitle')?.textContent,
       visualText:viewer.querySelector('.mk30-visual')?.textContent?.slice(0,40)};
   });
   assert(avatarView.open&&avatarView.hasClone,'Avatar modal did not contain original artwork');
   const originalSrc=await page.locator('.leader-table .avatar-core img').first().getAttribute('src');
   const cloneSrc=await page.locator('#mk872AvatarViewer .mk30-visual .avatar-core img').first().getAttribute('src');
   assert.equal(cloneSrc,originalSrc,'Avatar zoom lost original rendered image source');
   assert(!/^\s*100\s*$/.test(avatarView.visualText||''),'Level badge opened instead of avatar');
   await page.keyboard.press('Escape');
   assert(!(await page.locator('#mk872AvatarViewer').evaluate(n=>n.classList.contains('mk872-open'))),'Escape did not close');
   await page.locator('.leader-table .pet-mini').first().click();
   const petView=await page.evaluate(()=>{
     const viewer=document.getElementById('mk872AvatarViewer');
     return {open:viewer.classList.contains('mk872-open'),pet:!!viewer.querySelector('.mk30-pet'),
       visual:viewer.querySelector('.mk30-visual')?.innerHTML?.slice(0,450)};
   });
   assert(petView.open&&petView.pet,'Pet did not open as full-screen artwork');
   await page.keyboard.press('Escape');
   await page.evaluate(()=>openCollection());
   assert((await page.locator('#modal').innerText()).includes('Стоимость коллекции'),'Collection worth missing: '+(await page.locator('#modal').innerText()).slice(0,850));
   assert((await page.locator('#modal').innerText()).includes(String(setup.expected)),'Collection worth wrong');
   await page.evaluate(()=>openShop('pets'));
   const shopIcons=page.locator('#modal .shop-grid .shop-card .shop-icon');
   assert((await shopIcons.count())>0,'Pet shop has no icon previews');
   await page.evaluate(()=>{
      window._mk30ClickTrace=null;
      window.addEventListener('click',e=>{
       window._mk30ClickTrace={tag:e.target.tagName,cls:String(e.target.className).slice(0,100),
        outer:e.target.outerHTML.slice(0,160),card:e.target.closest('.shop-card')?.querySelector('strong')?.textContent};
      },true);
   });
   await shopIcons.nth(1).click();
   const shopDiagnostic=await page.evaluate(()=>({active:document.querySelector('#modal')?.dataset.mk30Shop,
     icon:document.querySelector('#modal .shop-grid .shop-card:nth-child(2) .shop-icon')?.outerHTML?.slice(0,400),
     viewer:document.getElementById('mk872AvatarViewer')?.querySelector('.mk30-visual')?.outerHTML?.slice(0,250),
     title:document.querySelector('#modal .shop-grid .shop-card:nth-child(2) strong')?.textContent,
     selected:document.querySelector('#modal .shop-tabs .active')?.textContent?.slice(0,80),
     hook:openShop.toString().slice(0,130),clickTrace:window._mk30ClickTrace}));
   assert(await page.locator('#mk872AvatarViewer .mk30-pet').count(),'Pet shop icon did not open full-size preview '+JSON.stringify(shopDiagnostic));
   await page.keyboard.press('Escape');
   await page.evaluate(()=>openProfiles());
   const profilePet=page.locator('#modal .pet-mini').first();
   if(await profilePet.count()){
     await profilePet.click({force:true});
     const profileDiag=await page.evaluate(()=>{
       const badge=document.querySelector('#modal .pet-mini');
       const viewer=document.querySelector('#mk872AvatarViewer');
       const zoom=viewer?.querySelector('.mk30-visual');
       const rect=badge?.getBoundingClientRect();
       return {outer:badge?.outerHTML.slice(0,200),pointer:badge?getComputedStyle(badge).pointerEvents:null,
         location:rect?{x:rect.x,y:rect.y,width:rect.width,height:rect.height}:null,
         zoomClass:zoom?.className,viewerOpen:viewer?.classList.contains('mk872-open'),
         clickTrace:window._mk30ClickTrace};
     });
     assert(await page.locator('#mk872AvatarViewer .mk30-pet').count(),'Profile pet did not open full-size preview '+JSON.stringify(profileDiag));
     await page.keyboard.press('Escape');
   }
   const rasterId=await page.evaluate(()=>SHOP_CATALOG.avatars.find(x=>x.mk868Raster)?.id||null);
   if(rasterId){
     await page.evaluate(id=>{
       profiles[currentProfile].inventory.avatars=[...new Set([...(profiles[currentProfile].inventory.avatars||[]),id])];
       profiles[currentProfile].equipped.avatar=id;
       state=profiles[currentProfile];
       openLeaderboard();
     },rasterId);
     const hero=page.locator('.leader-table .avatar-core img.mk868-avatar-img').first();
     assert(await hero.count(),'Raster avatar missing in leaderboard');
     const heroSrc=await hero.getAttribute('src');
     await hero.click();
     const heroZoom=page.locator('#mk872AvatarViewer .mk30-visual .avatar-core img.mk868-avatar-img').first();
     assert.equal(await heroZoom.getAttribute('src'),heroSrc,'Raster hero zoom replaced with emoji or level');
     await page.keyboard.press('Escape');
   }
   if(errors.length)throw Error('JS page errors '+JSON.stringify(errors.slice(0,3)));
   console.log('STAGE30_PASS',JSON.stringify({width,setup,worth,
     board:{columns:board.th,worth:board.td[board.th.indexOf('Коллекция')]},
     avatar:{opened:avatarView.open,cloned:true,title:avatarView.title},
     pet:{opened:petView.open,cloned:petView.pet}}));
  }catch(e){issues.push({width,error:String(e)});console.error('STAGE30_FAIL',JSON.stringify({width,error:String(e),stack:String(e.stack||'').slice(0,1300)}))}
  await context.close();
 }
 await browser.close();
 console.log('STAGE30_SUMMARY',JSON.stringify({expected:3,failures:issues.length,issues}));
 if(issues.length)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1});
