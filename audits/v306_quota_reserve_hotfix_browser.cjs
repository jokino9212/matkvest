'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const context=await browser.newContext();
  const page=await context.newPage();
  const url='file://'+path.resolve('index.html');
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const result=await page.evaluate(async()=>{
   await mk305FlushWrites();
   if(!navigator.locks?.request)throw Error('Missing browser profile lock');
   let saved;
   await navigator.locks.request(MK305_PROFILE_LOCK,()=>{
    const initial=mk305DrainWrites(),name=currentProfile;
    if(!initial[name])throw Error('Missing synthetic profile');
    const base=mk305Clone(initial);
    base[name].coins=1234;base[name].xp=345;
    base[name].courseProgress={'g4:numbers':{best:[4,1,0],bonus:[true,false,false]}};
    const second=mk305Clone(base[name]);second.profileId='student_quota_second';second.coins=777;
    base['Synthetic second']=second;
    mk305PublishProfiles(base);
    const doc=mk305ReadAuthority();
    doc.history=[{revision:'synthetic-old',profiles:{'large':{blob:'x'.repeat(250000)}}}];
    localStorage.setItem(MK305_AUTHORITY_KEY,JSON.stringify(doc));
    profiles=mk305Clone(doc.profiles);state=mk305Clone(profiles[name]);mk305LocalProfiles=mk305Clone(profiles);
    saved={name,base:mk305Clone(profiles),consumed:mk305Clone(doc.consumed)};
   });
   const size=()=>Object.keys(localStorage).reduce((n,k)=>n+k.length+localStorage.getItem(k).length,0);
   const max=size()+20,original=Storage.prototype.setItem;
   let quotaFailures=0,eventRaw=null,eventKey=null;
   Storage.prototype.setItem=function(key,value){
    const old=this.getItem(key),next=size()+(old===null?String(key).length: -old.length)+String(value).length;
    if(this===localStorage&&next>max){quotaFailures++;throw new DOMException('Synthetic storage cap','QuotaExceededError')}
    if(String(key).startsWith(MK305_PENDING_PREFIX)){eventRaw=String(value);eventKey=String(key)}
    return original.call(this,key,value);
   };
   try{
    state.coins+=11;state.xp+=3;profiles[currentProfile]=mk305Clone(state);
    const ok=await mk305QueueProtectedWrite(JSON.stringify(profiles));
    const a=mk305ReadAuthority();
    if(!ok||a.profiles[saved.name].coins!==1245||a.profiles[saved.name].xp!==348)throw Error('Retry did not commit');
    if(JSON.stringify(a.profiles[saved.name].inventory)!==JSON.stringify(saved.base[saved.name].inventory))throw Error('Inventory changed');
    if(JSON.stringify(a.profiles['Synthetic second'])!==JSON.stringify(saved.base['Synthetic second']))throw Error('Other pupil changed');
    if(JSON.stringify(a.profiles[saved.name].courseProgress)!==JSON.stringify(saved.base[saved.name].courseProgress))throw Error('Progress changed');
    if(a.history.some(x=>x.revision==='synthetic-old')||!quotaFailures||!eventKey||!eventRaw)throw Error('Quota fallback was not exercised');
    if(localStorage.getItem(eventKey)!==null)throw Error('Pending event not released');
    // Simulate process interruption after commit but before deletion.
    original.call(localStorage,eventKey,eventRaw);
    await navigator.locks.request(MK305_PROFILE_LOCK,()=>mk305DrainWrites());
    if(mk305ReadAuthority().profiles[saved.name].coins!==1245)throw Error('Duplicate coins on replay');
    if(localStorage.getItem(eventKey)!==null)throw Error('Replay not drained');
    return {name:saved.name,coins:1245,xp:348,quotaFailures};
   }finally{Storage.prototype.setItem=original}
  });
  assert(result.quotaFailures>0);
  await page.reload({waitUntil:'domcontentloaded'});
  const restart=await page.evaluate(async(name)=>{
   await mk305FlushWrites();
   const a=mk305ReadAuthority();
   return {coins:a.profiles[name].coins,xp:a.profiles[name].xp,other:a.profiles['Synthetic second'].coins,progress:a.profiles[name].courseProgress['g4:numbers'].best[0]};
  },result.name);
  assert.deepEqual(restart,{coins:1245,xp:348,other:777,progress:4});
  console.log('PASS quota reserve, other pupil, inventory, progress, replay, reload',result);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
