'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs');
(async()=>{
 const server=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Migration test</title>')});
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
 const context=await browser.newContext(),page=await context.newPage();
 const url='http://127.0.0.1:'+server.address().port;
 const script=fs.readFileSync('audits/v306_idb_migration_candidate.js','utf8');
 await page.goto(url);await page.addScriptTag({content:script});
 const evidence=await page.evaluate(async()=>{
  const profiles={A:{profileId:'a',coins:127,xp:345,inventory:{stickers:['st_pi']},courseProgress:{g4:{best:[4,1,0]}},large:'x'.repeat(1500000)},B:{profileId:'b',coins:777}};
  localStorage.setItem('mq4_profiles',JSON.stringify(profiles));
  localStorage.setItem('mq4_current_profile','A');
  localStorage.setItem('mq4_v305_pending:pending-test',JSON.stringify({id:'pending-test',base:{A:{coins:127}},local:{A:{coins:130}}}));
  let low=0,high=8*1024*1024,failed=false;
  while(high-low>1){let mid=Math.floor((high+low)/2);try{localStorage.setItem('mq4_test_fill','y'.repeat(mid));low=mid}catch(e){if(e.name!=='QuotaExceededError')throw e;failed=true;high=mid}}
  if(!failed)throw Error('Native quota not exercised');
  const before=JSON.stringify(Object.entries(localStorage).sort());
  try{localStorage.setItem('mq4_v305_authority',JSON.stringify({schema:1,profiles,history:[],consumed:[]}));throw Error('Expected native quota')}catch(e){if(e.name!=='QuotaExceededError')throw e}
  const result=await mk306IdbMigration.stage();
  if(!result.verified||result.cutover||before!==JSON.stringify(Object.entries(localStorage).sort()))throw Error('Original bytes changed');
  return result;
 });
 await page.reload();await page.addScriptTag({content:script});
 const result=await page.evaluate(async hash=>{
  const rows=await mk306IdbMigration.readVerified(hash),p=JSON.parse(rows.find(r=>r.key==='mq4_profiles').raw);
  const event=JSON.parse(rows.find(r=>r.key==='mq4_v305_pending:pending-test').raw);
  return {coins:p.A.coins,xp:p.A.xp,purchase:p.A.inventory.stickers[0],progress:p.A.courseProgress.g4.best[0],other:p.B.coins,pending:event.local.A.coins,sourceIntact:localStorage.getItem('mq4_profiles')===rows.find(r=>r.key==='mq4_profiles').raw};
 },evidence.hash);
 assert.deepEqual(result,{coins:127,xp:345,purchase:'st_pi',progress:4,other:777,pending:130,sourceIntact:true});
 console.log('PASS native quota, original-byte verified IDB backup, pending event, two profiles, purchase, progress, reload',evidence);
 await page.evaluate(async()=>{localStorage.setItem('mq4_profiles','[broken');let rejected=false;try{await mk306IdbMigration.stage()}catch(e){rejected=true}if(!rejected||localStorage.getItem('mq4_profiles')!=='[broken')throw Error('Corrupt input accepted or overwritten')});
 console.log('PASS malformed source rejected without deletion');
 }finally{await browser.close();await new Promise(ok=>server.close(ok))}
})().catch(e=>{console.error(e);process.exitCode=1});
