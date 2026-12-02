'use strict';
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {ready}=require('./v306_bootstrap_test_helpers.cjs');
withMatkvestBrowser(async(browser,url)=>{
 for(const width of [320,390,1280]){
  const ctx=await browser.newContext({viewport:{width,height:760},reducedMotion:width===320?'reduce':'no-preference',serviceWorkers:'block'});
  try{
   const seed=await ctx.newPage(),page=await ctx.newPage();
   await seed.route(url+'seed',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>seed</title>'}));
   await seed.goto(url+'seed');
   await seed.evaluate(()=>new Promise(resolve=>{navigator.locks.request('matkvest:mq4_profiles:v305',()=>new Promise(release=>{window.releaseBoot=release;resolve()}))}));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   const splash=page.locator('#mk306-boot');await splash.waitFor();
   const layout=await splash.evaluate(el=>{
    const inner=el.querySelector('.mk306-boot-inner'),r=inner.getBoundingClientRect(),cs=getComputedStyle(el),status=el.querySelector('[role=status]');
    return {cx:r.x+r.width/2,cy:r.y+r.height/2,w:innerWidth,h:innerHeight,font:cs.fontFamily,background:getComputedStyle(document.body).backgroundColor,overflow:document.documentElement.scrollWidth>innerWidth,status:status.textContent,animation:getComputedStyle(status).animationName};
   });
   assert(Math.abs(layout.cx-layout.w/2)<2&&Math.abs(layout.cy-layout.h/2)<2,'Splash not centered');
   assert.match(layout.font,/Inter|system-ui/);assert.equal(layout.background,'rgb(243, 250, 246)');assert.equal(layout.overflow,false);assert.match(layout.status,/Загружаем приложение/);
   if(width===320)assert.equal(layout.animation,'none');
   await seed.evaluate(()=>releaseBoot());await ready(page);assert.equal(await splash.count(),0);
   const times=[];
   for(let i=0;i<3;i++){await page.reload({waitUntil:'domcontentloaded'});await ready(page);times.push(Math.round(await page.evaluate(()=>performance.now())));assert.equal(await splash.count(),0)}
   console.log('PASS_LOADING_SCREEN',JSON.stringify({width,layout,warmReadyMs:times}));
  }finally{await ctx.close()}
 }
}).catch(e=>{console.error(e);process.exitCode=1});
