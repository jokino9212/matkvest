'use strict';
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {gotoApp,reloadApp}=require('./v306_test_navigation.cjs');
withMatkvestBrowser(async(browser,url)=>{
 const group=process.argv[2];assert(['profiles','pin','achievement','achievement-replay'].includes(group));
 const ctx=await browser.newContext({serviceWorkers:'block'});
 try{
  const fresh=async()=>{const p=await ctx.newPage();await gotoApp(p,url);return p};
  const a=await fresh();
  const authority=p=>p.evaluate(async()=>{const row=await mk306Runtime.readVerifiedLive();return JSON.parse(row.rows.find(r=>r.key==='mq4_v305_authority').raw).profiles});
  const create=(p,name)=>p.evaluate(async name=>{openProfiles();document.getElementById('newProfileName').value=name;return createProfile()},name);
  if(group==='profiles'){
   assert(await create(a,'Проверка А'));await reloadApp(a);
   await a.evaluate(async()=>{state.coins=777;state.xp=10000;save();await mk305FlushWrites()});
   const before=await authority(a),id=before['Проверка А'].profileId;
   const b=await fresh();
   // An independent tab earns coins just before rename.
   await b.evaluate(async()=>{state.coins+=23;save();return mk305FlushWrites()});
   assert(await a.evaluate(()=>saveProfileEdit854('Проверка А новая','default')));
   let saved=await authority(a);
   assert(!saved['Проверка А']);assert.equal(saved['Проверка А новая'].profileId,id);assert.equal(saved['Проверка А новая'].coins,before['Проверка А'].coins+23);
   assert(await create(a,'Проверка Б'));await reloadApp(a);
   const other=(await authority(a))['Проверка Б'];assert.notEqual(other.profileId,id);assert.equal(other.solved,0);assert.equal(other.attemptHistory.length,0);
   // Two stale tabs create the same name: the existing profile is selected,
   // not replaced by a newly generated identity.
   const c=await fresh(),d=await fresh();
   assert.deepEqual(await Promise.all([create(c,'Проверка В'),create(d,'Проверка В')]),[true,true]);
   saved=await authority(c);const third=saved['Проверка В'];assert(third.profileId);
   assert.equal(await d.evaluate(()=>state.profileId),third.profileId);
   const stale=await fresh();assert(await create(stale,'Проверка А новая'));assert.equal(await stale.evaluate(()=>state.profileId),id);
   await a.evaluate(()=>{teacherUnlocked=true});
   const denied=await a.evaluate(id=>deleteProfileById(id,'неверное имя'),id);assert(!denied.ok);
   const deleted=await a.evaluate(id=>deleteProfileById(id,'Проверка А новая'),id);assert(deleted.ok);
   // Stale tab cannot resurrect the deleted student's data.
   await stale.evaluate(async()=>{state.coins+=1;save();return mk305FlushWrites()});
   saved=await authority(a);assert(!Object.values(saved).some(p=>p.profileId===id));
   assert.deepEqual(saved['Проверка Б'],other);
   assert.equal(saved['Проверка В'].profileId,third.profileId);
   console.log('PASS_STAGE3_PROFILE_MUTATIONS',Object.keys(saved));
  }else if(group==='pin'){
   const b=await fresh();
   const before=await authority(a);
   assert(await a.evaluate(()=>setTeacherPinValue('1234')));
   assert.equal(await b.evaluate(()=>setTeacherPinValue('5678')),false);
   assert(await b.evaluate(()=>verifyTeacherPinValue('1234')));
   assert.equal(await b.evaluate(()=>verifyTeacherPinValue('5678')),false);
   await reloadApp(a);
   assert(await a.evaluate(()=>verifyTeacherPinValue('1234')));
   await a.evaluate(()=>showTeacherPinReset());
   await a.locator('#modal [data-v-app] #teacherResetWord').waitFor();
   await a.locator('#teacherResetWord').fill('СБРОСИТЬ');
   await a.getByRole('button',{name:'Сбросить только PIN',exact:true}).click();
   await a.waitForFunction(()=>!teacherSettings.enabled&&!!document.getElementById('teacherPinNew'));
   assert.equal(await a.evaluate(()=>mk305FlushWrites()),true);
   await reloadApp(a);
   assert.equal(await a.evaluate(()=>verifyTeacherPinValue('1234')),false);
   assert.deepEqual(await authority(a),before);
   console.log('PASS_STAGE3_PIN_CAS_AND_RESET');
  }else if(group==='achievement-replay'){
   await a.evaluate(async()=>{state.xp=10000;state.coins=1000;save();return mk305FlushWrites()});
   const before=await authority(a);
   const fixture=await a.evaluate(async()=>{
    const name=currentProfile,x=ACHIEVEMENTS.find(x=>x.reward?.coins>0&&!state.achievementUnlocks?.[x.id]);
    const base=mk305Clone(profiles),local=mk305Clone(profiles);
    if(!grantAchievementToProfile(local[name],x))throw Error('fixture already granted');local[name].coins+=7;
    const first=mk305EventSnapshot(base,local,name),second=mk305EventSnapshot(base,local,name);
    if(!first.achievementRewards[name]?.[x.id]||!second.achievementRewards[name]?.[x.id])throw Error('missing reward evidence');
    await mk306Runtime.stage(view=>{for(const e of [first,second])view.setItem(MK305_PENDING_PREFIX+e.id,JSON.stringify(e))});
    await mk306Runtime.flush();
    const live=await mk306Runtime.readVerifiedLive();if(![first,second].every(e=>live.rows.some(r=>r.key===MK305_PENDING_PREFIX+e.id)))throw Error('missing durable event');
    return {name,id:x.id,reward:x.reward};
   });
   // No application drain before reload: exercise the independent bootstrap core.
   await a.reload({waitUntil:'domcontentloaded'});await require('./v306_bootstrap_test_helpers.cjs').ready(a);
   const after=await authority(a),p=after[fixture.name];
   assert.equal(p.coins,before[fixture.name].coins+14+Number(fixture.reward.coins||0));
   assert.equal(p.xp,before[fixture.name].xp+Number(fixture.reward.xp||0));
   assert(p.achievementUnlocks[fixture.id]?.rewardGranted);
   assert.equal(await a.evaluate(async()=> (await mk306Runtime.readVerifiedLive()).rows.filter(r=>r.key.startsWith(MK305_PENDING_PREFIX)).length),0);
   await reloadApp(a);assert.deepEqual(await authority(a),after);
   console.log('PASS_STAGE3_ACHIEVEMENT_BOOT_REPLAY',fixture.id);
  }else{
   await a.evaluate(async()=>{state.xp=10000;state.coins=1000;save();return mk305FlushWrites()});
   const b=await fresh(),before=await authority(a);
   const fixture=await a.evaluate(()=>{const x=ACHIEVEMENTS.find(x=>x.reward?.coins>0&&!state.achievementUnlocks?.[x.id]);return {id:x.id,reward:x.reward,name:currentProfile}});
   // Both tabs operate on the same initial achievement baseline. Exercise the
   // real grant and normal save path, with separate legitimate learning credit.
   const grant=p=>p.evaluate(async f=>{const x=ACHIEVEMENTS.find(x=>x.id===f.id);if(!grantAchievementToProfile(state,x))throw Error('fixture already granted');state.coins+=7;save();return mk305FlushWrites()},fixture);
   assert.deepEqual(await Promise.all([grant(a),grant(b)]),[true,true]);
   const c=await fresh(),after=await authority(c),p=after[fixture.name];
   assert.equal(p.coins,before[fixture.name].coins+14+Number(fixture.reward.coins||0));
   assert.equal(p.xp,before[fixture.name].xp+Number(fixture.reward.xp||0));
   assert(p.achievementUnlocks[fixture.id]?.rewardGranted);
   console.log('PASS_STAGE3_ACHIEVEMENT_RACE',fixture.id,p.coins,p.xp);
  }
 }finally{await ctx.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
