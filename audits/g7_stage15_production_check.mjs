import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright';
import helpers from './v306_bootstrap_test_helpers.cjs';

const expected=createHash('sha256').update(fs.readFileSync('index.html')).digest('hex');
const localWorker=fs.readFileSync('sw.js','utf8');
const expectedCache=localWorker.match(/^const CACHE_NAME = "(matkvest-iphone-v[0-9]+)";/m)?.[1];
assert(expectedCache&&localWorker.includes('const APP_BUILD_HASH = "'+expected+'"'),'Local release fingerprint mismatch');
const configured=process.env.MATKVEST_PAGES_URL||process.argv[2];
assert(configured&&/^https:\/\//.test(configured),'Official HTTPS Pages URL required');
const base=new URL(configured.endsWith('/')?configured:configured+'/');
const report={checkedAt:new Date().toISOString(),pages:base.href,expected,expectedCache,attempts:[],browser:[],pageErrors:[],status:'FAIL'};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
async function getBytes(url){
 const r=await fetch(url,{headers:{'Cache-Control':'no-cache','Pragma':'no-cache'},signal:AbortSignal.timeout(25000),cache:'no-store'});
 return {status:r.status,bytes:Buffer.from(await r.arrayBuffer())};
}
async function deployed(){
 for(let i=0;i<42;i++){
  try{
   const [root,html,worker]=await Promise.all([getBytes(base),getBytes(new URL('index.html',base)),getBytes(new URL('sw.js',base))]);
   const entry={attempt:i+1,rootStatus:root.status,htmlStatus:html.status,swStatus:worker.status,rootSha256:hash(root.bytes),htmlSha256:hash(html.bytes),workerSha256:hash(worker.bytes)};
   entry.pass=root.status===200&&html.status===200&&worker.status===200&&entry.rootSha256===expected&&entry.htmlSha256===expected&&worker.bytes.toString('utf8')===localWorker;
   report.attempts.push(entry);console.log('PRODUCTION CHECK',JSON.stringify(entry));
   if(entry.pass)return;
  }catch(e){report.attempts.push({attempt:i+1,error:String(e)});}
  if(i<41)await delay(10000);
 }
 throw Error('Pages never served the exact tested root, HTML and worker');
}
async function navigate(page,reload=false){
 // Do not wait for Puppeteer's document lifecycle signal: the IndexedDB bootstrap
 // replaces the initial document. Require a real HTTP response and app readiness.
 const response=reload?await page.reload({waitUntil:'commit',timeout:30000}):await page.goto(base.href,{waitUntil:'commit',timeout:30000});
 assert(response?.ok(),'Production navigation HTTP '+response?.status());
 await helpers.ready(page);
}
async function controllingBuild(page){
 await page.waitForFunction(async expected=>{
  const sw=navigator.serviceWorker.controller;
  if(!sw||sw.state!=='activated')return false;
  const h=await new Promise(resolve=>{
   const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();resolve(null)},1500);
   channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data?.type==='MK306_QUOTA_BUILD'?e.data.hash:null)};
   sw.postMessage({type:'MK306_QUOTA_BUILD'},[channel.port2]);
  });
  return h===expected&&navigator.serviceWorker.controller===sw;
 },expected,{timeout:90000});
 await helpers.ready(page);
}
async function browserTest(browser,mode){
 const ctx=await browser.newContext({viewport:{width:mode.width,height:mode.height},isMobile:mode.mobile,hasTouch:mode.mobile,serviceWorkers:'allow'});
 const page=await ctx.newPage();
 let phase='initial-navigation';
 const note=p=>{phase=p;console.log('PRODUCTION PHASE',mode.name,p)};
 page.on('pageerror',err=>report.pageErrors.push({mode:mode.name,error:String(err)}));
 try{
  note('initial-navigation');await navigate(page);
  note('worker-install');await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.active,{},{timeout:90000});
  note('controlled-reload');await navigate(page,true);await controllingBuild(page);
  note('save-G7-draft');
  const state=await page.evaluate(async()=>{
   startG7QuizStage('g7:geo_primitives',0);
   if(!mk872PersistDraft()||!await mk305FlushWrites())throw Error('Unconfirmed G7 draft');
   const d=mk872ReadDraft();
   return {title:document.title,cachesNow:await caches.keys(),id:blockSession.attemptId,sig:q.sig,draft:d?.attemptId,usable:d?mk872DraftUsable(d):false};
  });
  assert(state.id&&state.usable&&state.draft===state.id,'Draft was not durably saved');
  assert(state.cachesNow.includes(expectedCache),'Expected production cache missing');
  note('resume-after-reload');await navigate(page,true);await controllingBuild(page);
  const dialog=page.locator('.mk872-training-dialog');
  await dialog.waitFor({state:'visible',timeout:15000});
  await dialog.getByRole('button',{name:'Продолжить',exact:true}).click();
  const resumed=await page.evaluate(()=>({id:blockSession?.attemptId,sig:q?.sig}));
  assert.deepEqual(resumed,{id:state.id,sig:state.sig},'Production recovery changed G7 state');
  await page.screenshot({path:'audits/g7_stage15_prod_'+mode.name+'.png',fullPage:false,timeout:15000});
  report.browser.push({mode:mode.name,result:'PASS',title:state.title,swCache:expectedCache,exactResume:true});
  console.log('PASS PRODUCTION BROWSER',mode.name);
 }catch(e){
  report.browser.push({mode:mode.name,result:'FAIL',phase,error:String(e)});
  console.error('PRODUCTION BROWSER FAILURE',mode.name,phase,e.stack||e);
 }finally{await ctx.close();}
}
try{
 await deployed();
 const browser=await chromium.launch({headless:true,executablePath:process.env.MATKVEST_CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  for(const mode of [{name:'desktop',width:1440,height:900,mobile:false},{name:'mobile',width:390,height:844,mobile:true}])await browserTest(browser,mode);
 }finally{await browser.close();}
 assert.equal(report.browser.length,2);
 assert(report.browser.every(x=>x.result==='PASS'),'Production browser check failed');
 assert.deepEqual(report.pageErrors,[]);
 report.status='PASS';
}catch(e){report.error=String(e);process.exitCode=1;console.error('PRODUCTION RELEASE VALIDATION FAILED',e.stack||e);}
finally{
 fs.writeFileSync('audits/g7_stage15_production_report.json',JSON.stringify(report,null,2)+'\n');
 console.log('STAGE15 PRODUCTION RESULT',JSON.stringify({status:report.status,attempts:report.attempts.length,browsers:report.browser,pageErrors:report.pageErrors.length}));
}
