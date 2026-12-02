#!/usr/bin/env python3
"""Stage 3 candidate only. Require byte-exact accepted stage 2 input."""
from pathlib import Path
import hashlib,json,re,subprocess
root=Path(__file__).resolve().parents[1]
p=root/'index.html'; sw=root/'sw.js'
base='5de57f33b99a59bd2aebc7e67c0a42990b9ba7c6'
assert hashlib.sha256(p.read_bytes()).hexdigest()=='79dcf860381e156f11e9afa56932f1f83e3d8b35653b3d11e904d08ee6647ce5'
def once(s,a,b):
    if s.count(a)!=1: raise RuntimeError('Unexpected anchor '+repr(a[:100]))
    return s.replace(a,b,1)
outer=p.read_text()
old=subprocess.check_output(['git','show',base+':audits/v306_idb_frontend_runtime.js'],cwd=root).decode()
outer=once(outer,old,(root/'audits/v306_idb_frontend_runtime.js').read_text())
marker='\n const html='
assert outer.count(marker)==1
start=outer.index(marker)+len(marker)
s,n=json.JSONDecoder().raw_decode(outer[start:])
# Claiming the same completed quest in stale tabs must consult the fresh
# protected profile, not the two stale in-memory boards. The existing reward
# calculation is retained; only entry point and acknowledgement are changed.
s=once(s,'function claimQuest(instanceId){','function claimQuest(instanceId){return mk305WithProfileTransaction(()=>mk306ClaimQuestLocked(instanceId))}\nfunction mk306ClaimQuestLocked(instanceId){')
s=once(s,'save();rewardPop(\x60🎁 Квест выполнен: +\x24{coins} 🪙\x24{xp?\x60 • +\x24{xp} XP\x60:""}\x60);openQuests();','save();rewardPop(\x60🎁 Квест выполнен: +\x24{coins} 🪙\x24{xp?\x60 • +\x24{xp} XP\x60:""}\x60);if(!mk306Runtime.defer(()=>openQuests()))openQuests();return {instanceId,coins,xp};')
# Fresh-authority profile operations: rename is one transaction, not a
# delete plus stale full-profile creation. Do not acknowledge before commit.
def replace_region(s,begin,end,body):
    assert s.count(begin)==1 and s.count(end)==1,(begin,end)
    a=s.index(begin); b=s.index(end,a)
    return s[:a]+body+'\n'+s[b:]
s=replace_region(s,'function saveProfileEdit854(name=','const MK854_PRE_CREATE_PROFILE=createProfile;', '''async function mk306ProfileMutation(fn){
 try{
  return await mk306Runtime.runCritical(()=>{
   const selectedId=state?.profileId,selectedName=currentProfile;
   const fresh=mk305DrainWrites();
   profiles=mk305Clone(fresh);mk305LocalProfiles=mk305Clone(fresh);
   currentProfile=Object.keys(profiles).find(n=>profiles[n].profileId===selectedId)||Object.keys(profiles)[0]||"Ученик";
   state={...mk305Clone(EMPTY_STATE),...mk305Clone(profiles[currentProfile]||{})};
   mk305InsideWrite++;
   try{return fn(selectedId,selectedName)}finally{mk305InsideWrite--}
  });
 }catch(e){try{reportStorageError(e,true,"profiles")}catch(_){};return null}
}
function mk306ValidProfileName(name){return !Object.hasOwn(Object.prototype,name)&&name!=="prototype"}
async function saveProfileEdit854(name=document.getElementById("mk854NicknameInput")?.value,style=mk854EditStyleId){
 const checked=nicknameInput854(name),err=document.getElementById("mk854EditError"),id=state.profileId;
 if(!checked.ok||!mk306ValidProfileName(checked.name)){if(err)err.textContent=checked.error||"Недопустимое имя";return false}
 if(mk872HasActiveLearning())return false;
 const result=await mk306ProfileMutation(()=>{
  if(state.profileId!==id)return {error:"Профиль изменён в другой вкладке"};
  const oldName=currentProfile,newName=checked.name,premium=mk855PremiumNicknameItem(style);
  if(premium&&!isOwned("nicknameStyles",premium.id))return {error:"Сначала купи этот стиль в магазине."};
  if(newName!==oldName&&Object.hasOwn(profiles,newName))return {error:"Профиль с таким именем уже существует."};
  normalizeNicknameProfile854(state);state.nicknameStyleId=NICKNAME_STYLES_854[style]?style:"default";
  if(newName!==oldName){delete profiles[oldName];currentProfile=newName}
  save();return {ok:true,id};
 });
 if(!result?.ok){if(err)err.textContent=result?.error||"Не удалось подтвердить сохранение";return false}
 if(mk854BackOnce())return true;
 MK854_CORE_OPEN_PROFILES();mk854DecorateProfiles854();return true
}''')
s=replace_region(s,'createProfile=function(){\n const inp=document.getElementById("newProfileName"),checked=nicknameInput854','\nfor(const p of Object.values(profiles))normalizeNicknameProfile854(p);','''createProfile=async function(){
 const checked=nicknameInput854(document.getElementById("newProfileName")?.value||"");
 if(!checked.ok||!mk306ValidProfileName(checked.name)){rewardPop(checked.error||"Недопустимое имя");return false}
 if(mk872HasActiveLearning()){mk872RequestExit();return false}
 const name=checked.name;
 const result=await mk306ProfileMutation(()=>{
  const created=!Object.hasOwn(profiles,name);
  if(created)profiles[name]=ensureProfileIdentity({...mk305Clone(EMPTY_STATE),nicknameStyleId:"default"});
  currentProfile=name;state={...mk305Clone(EMPTY_STATE),...mk305Clone(profiles[name])};
  normalizeNicknameProfile854(state);save();return {ok:true,created,id:state.profileId};
 });
 if(!result?.ok)return false;
 closeModal();if(result.created)rewardPop("Профиль «"+name+"» создан");return true
};''')
s=replace_region(s,'function deleteProfileById(profileId){','function teacherActionFallback(model){','''async function deleteProfileById(profileId,confirmedName){
 if(!teacherUnlocked||mk872HasActiveLearning())return {ok:false};
 const result=await mk306ProfileMutation(()=>{
  const hit=findProfileById(profileId);
  if(!teacherUnlocked||!hit||hit.name!==confirmedName)return {ok:false};
  const name=hit.name,wasActive=state?.profileId===profileId;
  delete profiles[name];
  if(teacherViewingProfileId===profileId)teacherViewingProfileId=null;
  if(wasActive){
   currentProfile=Object.keys(profiles)[0]||"Ученик";
   state={...mk305Clone(EMPTY_STATE),...mk305Clone(profiles[currentProfile]||{})};
  }
  localStorage.removeItem(mk872DraftKey(profileId));
  mk305PublishProfiles(profiles);mk305LocalProfiles=mk305Clone(profiles);
  if(Object.hasOwn(profiles,currentProfile)){
   localStorage.setItem("mq4_current_profile",currentProfile);localStorage.setItem("mq4",JSON.stringify(state));
  }else{localStorage.removeItem("mq4_current_profile");localStorage.removeItem("mq4")}
  return {ok:true,name,wasActive,remaining:Object.keys(profiles).length};
 });
 return result||{ok:false};
}''')
s=once(s,'function confirmTeacherDeleteFinal(profileId,value){','async function confirmTeacherDeleteFinal(profileId,value){')
s=once(s,'const result=deleteProfileById(profileId);','const result=await deleteProfileById(profileId,String(value||"").trim());\n if(!result.ok){if(!mk306Runtime.failed)showTeacherDeleteFinal(profileId);return false}')
# Defer the successful save presentation while the transaction is active.
s=once(s,'  stats();\n  showPendingAchievementToasts();\n}', '  if(!mk306Runtime.defer(()=>{stats();showPendingAchievementToasts()})){stats();showPendingAchievementToasts()}\n}')
# PIN setup and reset are CAS operations on the latest settings row, without
# overwriting unrelated settings or showing a successful login before commit.
s=once(s,'async function setTeacherPinValue(pin){','''async function mk306CommitTeacherSettings(next,expected){
 try{
  const result=await mk306Runtime.runCritical(view=>{
   const latest=JSON.parse(view.getItem(APP_SETTINGS_KEY)||"{}");
   if(!latest||typeof latest!=="object"||Array.isArray(latest))throw Error("Invalid settings");
   if(!mk305Same(normalizeTeacherSettings(latest.teacherSettings),expected))return {ok:false,latest};
   const updated={...latest,teacherSettings:normalizeTeacherSettings(next)};
   view.setItem(APP_SETTINGS_KEY,JSON.stringify(updated));return {ok:true,latest:updated};
  });
  appSettings=result.latest;teacherSettings=normalizeTeacherSettings(appSettings.teacherSettings);
  if(!result.ok)teacherUnlocked=false;
  return result.ok;
 }catch(e){teacherUnlocked=false;return false}
}
async function setTeacherPinValue(pin){''')
s=once(s,' const salt=teacherRandomSalt(),fallback=teacherFallbackHash(\x60\x24{salt}|\x24{pin}\x60),sha=await teacherSha256(\x60\x24{salt}|\x24{pin}\x60);',' const expected=normalizeTeacherSettings(teacherSettings);\n const salt=teacherRandomSalt(),fallback=teacherFallbackHash(\x60\x24{salt}|\x24{pin}\x60),sha=await teacherSha256(\x60\x24{salt}|\x24{pin}\x60);')
s=once(s,' teacherSettings={enabled:true,pinHash:sha||fallback,pinFallbackHash:fallback,pinSalt:salt,pinAlgo:sha?"sha256":"fallback"};saveTeacherSettings();return true;',' return mk306CommitTeacherSettings({enabled:true,pinHash:sha||fallback,pinFallbackHash:fallback,pinSalt:salt,pinAlgo:sha?"sha256":"fallback"},expected);')
s=once(s,' await setTeacherPinValue(a);openTeacherAfterPin();',' if(!await setTeacherPinValue(a)){if(err)err.textContent="Настройки изменились или не сохранены. Повторите вход.";return}\n openTeacherAfterPin();')
s=once(s,'function resetTeacherPinConfirmed(){','async function resetTeacherPinConfirmed(){')
s=once(s,' teacherSettings=normalizeTeacherSettings(null);saveTeacherSettings();teacherUnlocked=false;teacherViewingProfileId=null;showTeacherPinSetup();',' if(!await mk306CommitTeacherSettings(normalizeTeacherSettings(null),normalizeTeacherSettings(teacherSettings))){if(err)err.textContent="Настройки изменились или не сохранены.";return}\n teacherUnlocked=false;teacherViewingProfileId=null;showTeacherPinSetup();')
s=once(s,' const t=normalizeTeacherSettings(teacherSettings);if(!t.enabled||!t.pinSalt)return false;',' const live=await mk306Runtime.readVerifiedLive();\n const raw=live.rows.find(r=>r.key===APP_SETTINGS_KEY)?.raw;\n appSettings=JSON.parse(raw||"{}");teacherSettings=normalizeTeacherSettings(appSettings.teacherSettings);\n const t=teacherSettings;if(!t.enabled||!t.pinSalt)return false;')
# Two ordinary saves may both award the same achievement in stale tabs.
# Persist reward evidence in the pending event and apply the same duplicate
# correction in the live drain and the minimal boot-time replay core.
def merge_patch(code):
    code=once(code,'function mk305MergeProfiles(base,local,remote,eventId,normalize=true){','function mk305MergeProfiles(base,local,remote,eventId,normalize=true,rewards={}){')
    code=once(code,'  const merged=mk305MergeValue(b,l,r,[name]);','''  const merged=mk305MergeValue(b,l,r,[name]);
  if(b&&l&&r&&merged){
   for(const [id,reward] of Object.entries(rewards[name]||{})){
    if(b.achievementUnlocks?.[id]||!l.achievementUnlocks?.[id]?.rewardGranted||!r.achievementUnlocks?.[id]?.rewardGranted)continue;
    for(const field of ["coins","xp"]){
     const n=Number(reward[field]||0);
     if(!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(Number(merged[field]||0)-n)||Number(merged[field]||0)<n)throw Error("Conflicting achievement reward");
     if(n)merged[field]=Number(merged[field]||0)-n;
    }
   }
  }''')
    code=once(code,'mk305MergeProfiles(event.base,event.local,p,event.id,false)','mk305MergeProfiles(event.base,event.local,p,event.id,false,event.achievementRewards)')
    code=once(code,'mk305MergeProfiles(event.base,event.local,remote,event.id)','mk305MergeProfiles(event.base,event.local,remote,event.id,true,event.achievementRewards)')
    return code
s=merge_patch(s)
s=once(s,' return {id:crypto.randomUUID(),writer:MK305_WRITER,seq,at,name,base:b,local:l};',''' const achievementRewards=Object.create(null);
 try{
  for(const [name,next] of Object.entries(l)){
   if(!b[name]||!next?.achievementUnlocks)continue;
   const rows=Object.create(null);
   for(const a of ACHIEVEMENTS){
    if(!b[name].achievementUnlocks?.[a.id]&&next.achievementUnlocks[a.id]?.rewardGranted&&(a.reward?.coins||a.reward?.xp))rows[a.id]={coins:Number(a.reward?.coins||0),xp:Number(a.reward?.xp||0)};
   }
   if(Object.keys(rows).length)achievementRewards[name]=rows;
  }
 }catch(e){if(!(e instanceof ReferenceError))throw e}
 return {id:crypto.randomUUID(),writer:MK305_WRITER,seq,at,name,base:b,local:l,achievementRewards};''')
# Reroll consumes the same profile-wide free entitlement under the lock.
s=once(s,'function performQuestReroll(instanceId){','function performQuestReroll(instanceId){return mk305WithProfileTransaction(()=>mk306QuestRerollLocked(instanceId))}\nfunction mk306QuestRerollLocked(instanceId){')
s=once(s,'if(!q||q.status!=="active"||qs.rerollUsed)return closeModal();','if(!q||q.status!=="active"||qs.rerollUsed){if(!mk306Runtime.defer(()=>closeModal()))closeModal();return null}')
s=once(s,'persistQuestsOnly({touch:true});closeModal();openQuests();rewardPop("Квест заменён")','persistQuestsOnly({touch:true});const present=()=>{closeModal();openQuests();rewardPop("Квест заменён")};if(!mk306Runtime.defer(present))present();return {instanceId,replacementId:replacement.id}')
# Select a profile by captured immutable ID, not by a stale name/index.
# The existing outer learning guard remains synchronous.
s=replace_region(s,'function selectProfile(i){','function createProfile(){','''async function selectProfile(i){
 const name=window._profileNames?.[i],id=profiles[name]?.profileId;if(!id)return false;
 const result=await mk306ProfileMutation(()=>{
  const hit=findProfileById(id);if(!hit)return false;
  currentProfile=hit.name;state={...mk305Clone(EMPTY_STATE),...mk305Clone(hit.profile)};
  save();return true;
 });
 if(result){closeModal();setTimeout(mk872OfferResume,0)}
 return !!result;
}''')
s=once(s,' const result=MK872_SELECT_PROFILE(i);setTimeout(mk872OfferResume,0);return result;',' return MK872_SELECT_PROFILE(i);')
# Avoid an async PIN read error leaving a previously unlocked teacher session active.
s=once(s,' const live=await mk306Runtime.readVerifiedLive();\n const raw=live.rows.find(r=>r.key===APP_SETTINGS_KEY)?.raw;\n appSettings=JSON.parse(raw||"{}");teacherSettings=normalizeTeacherSettings(appSettings.teacherSettings);',''' try{
  const live=await mk306Runtime.readVerifiedLive();
  const raw=live.rows.find(r=>r.key===APP_SETTINGS_KEY)?.raw;
  appSettings=JSON.parse(raw||"{}");teacherSettings=normalizeTeacherSettings(appSettings.teacherSettings);
 }catch(e){teacherUnlocked=false;mk306Runtime.fail(e);return false}''')
# The embedded drain is a separate JSON string built from the original core.
legacy=subprocess.check_output(['git','show','0f26a4911b1632a9f15ef2e84aacf2078dcb2948:index.html'],cwd=root).decode()
core=legacy[legacy.index('const MK305_PROFILE_LOCK='):legacy.index('function mk305FlushWrites()')]
def encode(value):
    return json.dumps(value,ensure_ascii=False).replace('<',r'\u003c').replace('\u2028',r'\u2028').replace('\u2029',r'\u2029')
# Patch the tail separately so the already computed document offsets stay valid.
tail=once(outer[start+n:],encode(core),encode(merge_patch(core)))
s,count=re.subn(r'\?v=30603(?=["\'])','?v=30604',s)
assert count>=19
token=json.dumps(s,ensure_ascii=False).replace('<',r'\u003c').replace('\u2028',r'\u2028').replace('\u2029',r'\u2029')
p.write_bytes((outer[:start]+token+tail).encode())
sw.write_text(once(sw.read_text(),'const CACHE_NAME = "matkvest-iphone-v30603";','const CACHE_NAME = "matkvest-iphone-v30604";'))
subprocess.check_call(['python3','audits/g7_stage12_sync_pwa.py'],cwd=root)
print('STAGE3_CANDIDATE_SHA256',hashlib.sha256(p.read_bytes()).hexdigest())
