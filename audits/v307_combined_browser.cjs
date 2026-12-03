'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('node:http'),{readFile}=require('node:fs/promises'),{resolve,sep,extname}=require('node:path');
const {createHash}=require('node:crypto');
const root=resolve(__dirname,'../dist-v307-review'),types={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
(async()=>{
 const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
 const current=hash(await readFile(resolve(root,'local/index.html')))==='20dee547e85788b809b0cb377ded1e189ca09d60e1a5e989116c75b48975f9bd';
 if(current){
  assert.equal(hash(await readFile(resolve(root,'local/sw.js'))),'f9ad59ee9e558d83e69282304005405f44443b79c6b9d0255d96931d0b02c4f8');
  assert.equal(hash(await readFile(resolve(root,'local/g8-textbook.js'))),'a2f0fcb535ad692300442ede3b1d76d5120057ff790efbfcb5644f9c2dd3555c');
 }
 const ready=async page=>{
  await page.waitForFunction(()=>typeof makeBackup==='function'&&typeof mk305FlushWrites==='function',{}, {timeout:30000});
  if(current)assert(await page.evaluate(async()=>window.mk306Runtime&&!mk306Runtime.failed&&await mk306Runtime.flush()));
 };
 const server=createServer(async(req,res)=>{try{const p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname));if(!p.startsWith(root+sep))return res.writeHead(404).end();const data=await readFile(p);res.writeHead(200,{'Content-Type':types[extname(p)]||'application/octet-stream','Cache-Control':'no-store'}).end(data)}catch(e){if(!res.headersSent)res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
 for(const width of [320,390,1280]){
  const context=await browser.newContext({viewport:{width,height:800},serviceWorkers:'allow'}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  if(current){
   await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
   await page.getByRole('link',{name:'Локальные профили — МатКвест v306'}).click();
  }else await page.goto(origin+'/local/index.html',{waitUntil:'domcontentloaded'});
  await ready(page);
  const before=await page.evaluate(async()=>{state.xp=271;state.coins=413;save();if(!await mk305FlushWrites())throw Error('Flush failed');return {name:currentProfile,id:state.profileId,coins:state.coins,xp:state.xp,authority:localStorage.getItem('mq4_v305_authority')}});
  assert.equal(before.coins,413);assert.equal(before.xp,271);
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null,{},{timeout:30000});
  assert((await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL)).endsWith('/local/sw.js'));
  if(current){
   // No bridge injected into the verified runtime. Navigate via the separate launcher.
   await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
   await page.getByRole('link',{name:'Серверный кабинет',exact:true}).click();
  }else await page.getByRole('link',{name:'Серверный кабинет (тест)'}).click();
  await page.getByRole('heading',{name:'Вход в МатКвест'}).waitFor();
  await page.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/integrations/v307/account-offline-sw.js'),{},{timeout:30000});
  if(!current)assert.equal(await page.evaluate(()=>localStorage.getItem('mq4_v305_authority')),before.authority);
  await page.getByRole('link',{name:'Вернуться к локальным профилям'}).click();await ready(page);
  const after=await page.evaluate(()=>({name:currentProfile,id:state.profileId,coins:state.coins,xp:state.xp}));
  assert.deepEqual(after,{name:before.name,id:before.id,coins:413,xp:271});
  await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await ready(page);assert.equal(await page.evaluate(()=>state.coins),413);
  assert.deepEqual(errors,[]);await context.close();console.log('PASS_V307_COMBINED_LOCAL_ISOLATION',width);
 }
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
