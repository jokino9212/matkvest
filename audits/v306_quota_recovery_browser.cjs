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
    if(document.getElementById('mk306-quota-rescue'))throw Error('Recovered quota falsely raised fatal rescue');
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
  const real=await page.evaluate(async(name)=>{
    await mk305FlushWrites();
    const check=(v,m)=>{if(!v)throw Error(m)};
    const type='stickers',item=SHOP_CATALOG[type].find(x=>!x.rewardOnly&&x.price>0&&x.price<state.coins&&x.level<=levelFor(state.xp)&&!isOwned(type,x.id));
    check(item,'No eligible synthetic purchase');
    await buyShopItem(type,item.id);
    await mk305FlushWrites();
    const purchased=mk305ReadAuthority().profiles[name];
    check(purchased.inventory[type].includes(item.id),'Purchase not persisted');
    const balance=purchased.coins;
    await buyShopItem(type,item.id);
    check(mk305ReadAuthority().profiles[name].coins===balance,'Repeated purchase charged twice');
    await navigator.locks.request(MK305_PROFILE_LOCK,()=>{
      const doc=mk305ReadAuthority();
      doc.history=[{revision:'real-quota-old',profiles:{large:{blob:'x'.repeat(250000)}}}];
      localStorage.setItem(MK305_AUTHORITY_KEY,JSON.stringify(doc));
    });
    const fill='__mk306_test_fill__';let lo=0,hi=8*1024*1024,failed=false;
    while(hi-lo>1){
      const mid=Math.floor((hi+lo)/2);
      try{localStorage.setItem(fill,'x'.repeat(mid));lo=mid}
      catch(e){if(!mk306IsQuotaError(e))throw e;failed=true;hi=mid}
    }
    check(failed,'Native quota not reached');
    try{
      state.coins+=7;profiles[currentProfile]=mk305Clone(state);
      check(await mk305QueueProtectedWrite(JSON.stringify(profiles)),'Native quota retry failed');
      const a=mk305ReadAuthority();
      check(a.profiles[name].coins===balance+7,'Native quota balance mismatch');
      check(a.profiles[name].inventory[type].includes(item.id),'Native quota lost purchase');
      check(a.profiles['Synthetic second'].coins===777,'Native quota lost second student');
      check(!a.history.some(x=>x.revision==='real-quota-old'),'Native reserve not reclaimed');
      check(!document.getElementById('mk306-quota-rescue'),'Native recovered quota raised fatal rescue');
      return {name,id:item.id,coins:balance+7};
    }finally{localStorage.removeItem(fill)}
  },result.name);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(async(real)=>{
    await mk305FlushWrites();
    const a=mk305ReadAuthority();
    if(a.profiles[real.name].coins!==real.coins||!a.profiles[real.name].inventory.stickers.includes(real.id)||a.profiles['Synthetic second'].coins!==777||a.profiles[real.name].courseProgress['g4:numbers'].best[0]!==4)throw Error('Native quota purchase/restart regression');
  },real);
  console.log('PASS native quota, repeated purchase, purchased inventory, repeated save and reload, no false rescue',real);
  const exhausted=await page.evaluate(async(name)=>{
    await mk305FlushWrites();
    await navigator.locks.request(MK305_PROFILE_LOCK,()=>{
      const doc=mk305ReadAuthority();
      doc.history=[];
      localStorage.setItem(MK305_AUTHORITY_KEY,JSON.stringify(doc));
      // Synthetic test only: no redundant mirror or history remains to reclaim.
      localStorage.removeItem("mq4");
    });
    const before=localStorage.getItem(MK305_AUTHORITY_KEY);
    const beforeProjection=localStorage.getItem("mq4_profiles");
    const balance=mk305ReadAuthority().profiles[name].coins;
    const fill='__mk306_test_fill2__';let lo=0,hi=8*1024*1024,failed=false;
    while(hi-lo>1){
      const mid=Math.floor((hi+lo)/2);
      try{localStorage.setItem(fill,'x'.repeat(mid));lo=mid}
      catch(e){if(!mk306IsQuotaError(e))throw e;failed=true;hi=mid}
    }
    try{
      if(!failed)throw Error('Native limit not reached');
      state.coins+=9;profiles[currentProfile]=mk305Clone(state);
      if(await mk305QueueProtectedWrite(JSON.stringify(profiles)))throw Error('False success without reserve');
      if(localStorage.getItem(MK305_AUTHORITY_KEY)!==before||localStorage.getItem("mq4_profiles")!==beforeProjection)throw Error('Hard failure changed saved data');
      if(!mk306FailedProfileWrites.size||!document.getElementById('mk306-quota-rescue'))throw Error('Missing unsaved evidence or warning');
      return {name,coins:balance+9};
    }finally{localStorage.removeItem(fill)}
  },result.name);
  await page.getByRole('button',{name:'Повторить сохранение',exact:true}).click();
  await page.locator('#mk306-quota-rescue').waitFor({state:'detached'});
  await page.evaluate(async(exhausted)=>{
    const a=mk305ReadAuthority();
    if(mk306HasUnresolvedStorage()||a.profiles[exhausted.name].coins!==exhausted.coins||a.profiles['Synthetic second'].coins!==777)throw Error('Retry did not recover exactly once');
  },exhausted);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(async({exhausted,real})=>{
    await mk305FlushWrites();
    const a=mk305ReadAuthority();
    if(a.profiles[exhausted.name].coins!==exhausted.coins||!a.profiles[exhausted.name].inventory.stickers.includes(real.id)||a.profiles[exhausted.name].courseProgress['g4:numbers'].best[0]!==4||a.profiles['Synthetic second'].coins!==777)throw Error('Exhausted quota restart lost data');
  },{exhausted,real});
  console.log('PASS exhausted native quota, warning, explicit retry, purchased inventory, restart',exhausted);


 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
