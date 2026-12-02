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
  localStorage.setItem('mq4_v305_pending:pending-test',JSON.stringify({id:'pending-test',writer:'test',seq:1,at:1,name:'A',base:{A:{profileId:'a',coins:127}},local:{A:{profileId:'a',coins:130}}}));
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

 // Exercise the real v305 publisher and pending-event drain against the candidate
 // storage transaction, not a second implementation of its economic merge.
 const html=fs.readFileSync('index.html','utf8');
 const start=html.indexOf('const MK305_PROFILE_LOCK='),end=html.indexOf('function mk305FlushWrites()',start);
 assert(start>=0&&end>start,'profile code anchors');
 const core=html.slice(start,end);
 const nativeBefore=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 const run=await page.evaluate(async core=>{
  const build=new Function('localStorage','let mkV877CorruptProfiles=false; function reportStorageError(e){throw e}\\n'+core+'\\nreturn {drain:mk305DrainWrites,publish:mk305PublishProfiles,read:mk305ReadAuthority};');
  const first=await mk306IdbMigration.activate();
  const drained=await mk306IdbMigration.mutate(view=>build(view).drain());
  const bought=await mk306IdbMigration.mutate(view=>{
   const api=build(view),p=api.read().profiles;
   p.A.coins-=20;p.A.inventory.stickers.push('st_star');p.A.courseProgress.g4.best[1]=5;
   api.publish(p);return true;
  });
  let rejected=false;try{await mk306IdbMigration.mutate(view=>{view.removeItem('mq4_profiles');throw Error('interrupted')})}catch(e){rejected=e.message==='interrupted'}
  const row=await mk306IdbMigration.readLive();
  return {first:first.revision,drained:drained.revision,bought:bought.revision,rejected,revision:row.revision};
 },core);
 assert.deepEqual(run,{first:0,drained:1,bought:2,rejected:true,revision:2});
 await page.reload();await page.addScriptTag({content:script});
 const second=await context.newPage();await second.goto(url);await second.addScriptTag({content:script});
 const increment=p=>p.evaluate(async()=>{
  return mk306IdbMigration.mutate(view=>{
   const raw=JSON.parse(view.getItem('mq4_v305_authority'));raw.profiles.A.coins++;
   view.setItem('mq4_v305_authority',JSON.stringify(raw));
   const mirror=JSON.parse(view.getItem('mq4_profiles'));mirror.A.coins++;
   view.setItem('mq4_profiles',JSON.stringify(mirror));
   return true;
  });
 });
 await Promise.all([increment(page),increment(second)]);
 const after=await page.evaluate(async core=>{
  const build=new Function('localStorage','let mkV877CorruptProfiles=false; function reportStorageError(e){throw e}\\n'+core+'\\nreturn {drain:mk305DrainWrites};');
  await mk306IdbMigration.mutate(view=>build(view).drain());
  const row=await mk306IdbMigration.readLive(),get=k=>row.rows.find(r=>r.key===k)?.raw;
  const p=JSON.parse(get('mq4_v305_authority')).profiles;
  return {coins:p.A.coins,other:p.B.coins,purchases:p.A.inventory.stickers,progress:p.A.courseProgress.g4.best,pending:get('mq4_v305_pending:pending-test')??null,native:JSON.stringify(Object.entries(localStorage).sort())};
 },core);
 assert.deepEqual(after,{coins:112,other:777,purchases:['st_pi','st_star'],progress:[4,5,0],pending:null,native:nativeBefore});
 // A legacy writer must not silently overwrite the new authority.
 await second.evaluate(()=>localStorage.setItem('mq4_current_profile','B'));
 await assert.rejects(page.evaluate(()=>mk306IdbMigration.readLive()),/LEGACY_SOURCE_CHANGED/);
 await second.evaluate(()=>localStorage.setItem('mq4_current_profile','A'));
 const restored=await page.evaluate(()=>mk306IdbMigration.readLive());
 assert(restored.revision>=4);
 await second.close();
 console.log('PASS real publisher/drain on live IDB, purchase state, restart, aborted write, cross-tab serialized updates, native source fence');

 await page.evaluate(async()=>{localStorage.setItem('mq4_profiles','[broken');let rejected=false;try{await mk306IdbMigration.stage()}catch(e){rejected=true}if(!rejected||localStorage.getItem('mq4_profiles')!=='[broken')throw Error('Corrupt input accepted or overwritten')});
 console.log('PASS malformed source rejected without deletion');
 }finally{await browser.close();await new Promise(ok=>server.close(ok))}
})().catch(e=>{console.error(e);process.exitCode=1});
