from pathlib import Path
import hashlib, subprocess
p=Path("index.html")
s=p.read_bytes().decode("utf-8")
assert hashlib.sha256(p.read_bytes()).hexdigest()=="29d8208f44e866cb999848cdad4576c2452559d27abe2fba6aed8e139422e666"
def edit(old,new):
    global s
    assert s.count(old)==1, old[:120]
    s=s.replace(old,new)
edit('const MK305_LEGACY_QUARANTINE="mq4_v305_legacy_quarantine:";', '''const MK305_LEGACY_QUARANTINE="mq4_v305_legacy_quarantine:";
const mk306QuotaIssues=new Set();
const mk306FailedReserveRollbacks=new Map();''')
edit('''function mk306SetWithQuotaReserve(key,value){
 try{localStorage.setItem(key,value);return false}
 catch(error){
  if(!mk306IsQuotaError(error)||!mk306ReclaimCompatibilityHistory())throw error;
  localStorage.setItem(key,value);return true;
 }
}''','''// Reclaim only a byte-identical single-profile mirror, never unique data.
function mk306ReclaimRedundantSingleProfile(){
 const doc=mk305ReadAuthority(),raw=localStorage.getItem("mq4");
 if(!doc||raw===null||localStorage.getItem("mq4_profiles")!==mk305LegacyProjection(doc))return false;
 const name=localStorage.getItem("mq4_current_profile");
 if(!name||!Object.hasOwn(doc.profiles,name)||raw!==JSON.stringify(doc.profiles[name]))return false;
 localStorage.removeItem("mq4");return true;
}
function mk306RestoreReserveValue(key,before,after){
 if(before===after)return;
 try{
  if(localStorage.getItem(key)!==after)throw Error("Reserve changed during rollback");
  if(before===null)localStorage.removeItem(key);else localStorage.setItem(key,before);
  if(localStorage.getItem(key)!==before)throw Error("Reserve rollback readback mismatch");
 }catch(error){
  mk306FailedReserveRollbacks.set(crypto.randomUUID(),{key,before,after});
  mk306QuotaIssues.add("reserve");
  try{mk306ShowQuotaRescue()}catch(_){}
  try{console.error("МатКвест: не удалось восстановить резерв",error)}catch(_){}
 }
}
function mk306RollbackReserve(reserve){
 if(!reserve)return;
 if(reserve.history)mk306RestoreReserveValue(MK305_AUTHORITY_KEY,reserve.authorityBefore,reserve.authorityAfter);
 if(reserve.single)mk306RestoreReserveValue("mq4",reserve.singleBefore,null);
}
function mk306SetWithQuotaReserve(key,value){
 let last;
 try{localStorage.setItem(key,value);return null}
 catch(error){if(!mk306IsQuotaError(error))throw error;last=error}
 const reserve={history:false,single:false,authorityBefore:localStorage.getItem(MK305_AUTHORITY_KEY),
  authorityAfter:null,singleBefore:localStorage.getItem("mq4")};
 try{
  if(mk306ReclaimCompatibilityHistory()){
   reserve.history=true;reserve.authorityAfter=localStorage.getItem(MK305_AUTHORITY_KEY);
   try{localStorage.setItem(key,value);return reserve}
   catch(error){if(!mk306IsQuotaError(error))throw error;last=error}
  }
  if(mk306ReclaimRedundantSingleProfile()){
   reserve.single=true;
   localStorage.setItem(key,value);return reserve;
  }
  throw last;
 }catch(error){mk306RollbackReserve(reserve);throw error}
}''')
edit(''' if(!replacement&&mk306SetWithQuotaReserve("mq4_profiles",projected))doc.history=[];
 else if(replacement)localStorage.setItem("mq4_profiles",projected);
 try{mk306WriteAuthorityWithQuotaFallback(doc)}
 catch(e){
  if(localStorage.getItem("mq4_profiles")===projected){
   try{if(previous===null)localStorage.removeItem("mq4_profiles");else localStorage.setItem("mq4_profiles",previous)}catch(_){}
  }
  throw e;
 }''',''' const reserve=replacement?null:mk306SetWithQuotaReserve("mq4_profiles",projected);
 if(reserve?.history)doc.history=[];
 if(replacement)localStorage.setItem("mq4_profiles",projected);
 try{mk306WriteAuthorityWithQuotaFallback(doc)}
 catch(e){
  if(localStorage.getItem("mq4_profiles")===projected)mk306RestoreReserveValue("mq4_profiles",previous,projected);
  mk306RollbackReserve(reserve);
  throw e;
 }''')
edit('const mk306FailedProfileWrites=new Map();','''const mk306FailedProfileWrites=new Map();
const mk306FailedProfileBaselines=new Map();
function mk306SupersedeFailedProfileWrites(base,serial){
 for(const [id,meta] of mk306FailedProfileBaselines){
  if(meta.base===base&&meta.serial<=serial){
   mk306FailedProfileBaselines.delete(id);mk306FailedProfileWrites.delete(id);
  }
 }
}''')
edit('''  }catch(e){try{reportStorageError(e,false)}catch(_){}}
 }
 return remote;''','''  }catch(e){try{reportStorageError(e,false,"profiles")}catch(_){}}
 }
 return remote;''')
edit(''' try{localStorage.setItem(key,raw)}
 catch(error){
  if(!mk306IsQuotaError(error)||!navigator.locks?.request)throw error;
  needsReserve=true;
  mk306FailedProfileWrites.set(event.id,event);
  // Do not display a fatal rescue warning before the locked retry has failed.
 }''',''' try{localStorage.setItem(key,raw);mk306SupersedeFailedProfileWrites(base,serial)}
 catch(error){
  if(!mk306IsQuotaError(error))throw error;
  mk306FailedProfileWrites.set(event.id,event);
  mk306FailedProfileBaselines.set(event.id,{base,serial});
  if(!navigator.locks?.request)throw error;
  needsReserve=true;
 }''')
edit('''   mk306FailedProfileWrites.delete(event.id);
  }
  const merged=mk305DrainWrites();''','''   mk306SupersedeFailedProfileWrites(base,serial);
  }
  const merged=mk305DrainWrites();''')
edit('''  return true;
 }).catch(e=>{try{reportStorageError(e,true)}catch(_){};return false});
 return mk305LastWrite;
}''','''  if(serial===mk305WriteSerial)mk306ResolveProfileQuota();
  return true;
 }).catch(e=>{try{reportStorageError(e,true,"profiles")}catch(_){};return false});
 return mk305LastWrite;
}''')
edit('const mk306RescueClickTargets=new WeakSet();','''const mk306RescueClickTargets=new WeakSet();
function mk306HasUnresolvedStorage(){
 try{return mkV877CorruptProfiles||mk306QuotaIssues.size>0||mk306FailedProfileWrites.size>0||
  mk306FailedDrafts.size>0||mk306FailedReserveRollbacks.size>0||mk305PendingEvents().length>0}
 catch(_){return true}
}
function mk306MaybeDismissQuotaRescue(){
 if(!mk306HasUnresolvedStorage())document.getElementById("mk306-quota-rescue")?.remove();
}
function mk306ResolveProfileQuota(){
 if(!mk306QuotaIssues.has("profiles"))return;
 try{
  const doc=mk305ReadAuthority();
  if(mkV877CorruptProfiles||!doc||mk306FailedProfileWrites.size||mk305PendingEvents().length||
     !mk305Same(doc.profiles,profiles)||!mk305Same(doc.profiles,mk305LocalProfiles)||
     localStorage.getItem("mq4_profiles")!==mk305LegacyProjection(doc)||
     localStorage.getItem("mq4_current_profile")!==currentProfile||
     !Object.hasOwn(doc.profiles,currentProfile)||
     !mk305Same(state,{...EMPTY_STATE,...doc.profiles[currentProfile]}))return;
  mk306QuotaIssues.delete("profiles");mk306MaybeDismissQuotaRescue();
 }catch(_){}
}
async function mk306RetryQuotaRecovery(){
 if(mkV877CorruptProfiles)return false;
 if(mk306QuotaIssues.has("profiles")||mk306FailedProfileWrites.size){
  persistSilently();
  await mk305FlushWrites();
 }
 if(mk306QuotaIssues.has("settings"))saveTeacherSettings();
 if(mk306FailedDrafts.size&&typeof mk872HasActiveLearning==="function"&&mk872HasActiveLearning())mk872PersistDraft();
 mk306MaybeDismissQuotaRescue();
 return !document.getElementById("mk306-quota-rescue");
}''')
edit('snapshots,unsavedDrafts:Array.from(mk306FailedDrafts.values()),unsavedProfileWrites:Array.from(mk306FailedProfileWrites.values()),archiveEvidence:', 'snapshots,unsavedDrafts:Array.from(mk306FailedDrafts.values()),unsavedProfileWrites:Array.from(mk306FailedProfileWrites.values()),failedReserveRollbacks:Array.from(mk306FailedReserveRollbacks.values()),archiveEvidence:')
edit(' if(!document.body){document.addEventListener("DOMContentLoaded",mk306ShowQuotaRescue,{once:true});return}', ' if(!document.body){document.addEventListener("DOMContentLoaded",()=>{if(mk306QuotaIssues.size)mk306ShowQuotaRescue()},{once:true});return}')
edit(''' mk306RescueClickTargets.add(button);mk306RescueClickTargets.add(archive);
 // Keep the unresolved warning accessible without covering the lesson.''',''' const retry=document.createElement("button");retry.type="button";retry.className="btn";retry.textContent="Повторить сохранение";
 retry.onclick=async()=>{
  retry.disabled=true;
  try{
   if(!await mk306RetryQuotaRecovery())note.textContent="Не все операции сохранены. Скачайте аварийную копию и не закрывайте вкладку.";
  }catch(error){note.textContent="Сохранение пока недоступно. Скачайте аварийную копию."}
  finally{retry.disabled=false}
 };
 mk306RescueClickTargets.add(button);mk306RescueClickTargets.add(archive);mk306RescueClickTargets.add(retry);
 // Keep the unresolved warning accessible without covering the lesson.''')
edit(' details.append(message,button,note,archive);',' details.append(message,retry,button,note,archive);')
edit('''function reportStorageError(error,notify=false){
 if(mk306IsQuotaError(error)){try{mk306ShowQuotaRescue()}catch(_){}}''','''function reportStorageError(error,notify=false,source="other"){
 if(mk306IsQuotaError(error)){mk306QuotaIssues.add(source);try{mk306ShowQuotaRescue()}catch(_){}}''')
edit(''' }catch(e){reportStorageError(e,false)}
}
function attemptTitle(key){''',''' }catch(e){reportStorageError(e,false,"profiles")}
}
function attemptTitle(key){''')
edit('''  }catch(e){reportStorageError(e,true)}
  stats();
  showPendingAchievementToasts();''','''  }catch(e){reportStorageError(e,true,"profiles")}
  stats();
  showPendingAchievementToasts();''')
edit(''' try{localStorage.setItem(APP_SETTINGS_KEY,JSON.stringify(appSettings))}catch(e){reportStorageError(e,true)}
}
function teacherFallbackHash''',''' try{
  const raw=JSON.stringify(appSettings);localStorage.setItem(APP_SETTINGS_KEY,raw);
  if(localStorage.getItem(APP_SETTINGS_KEY)===raw&&mk306QuotaIssues.delete("settings"))mk306MaybeDismissQuotaRescue();
 }catch(e){reportStorageError(e,true,"settings")}
}
function teacherFallbackHash''')
edit('''     try{reportStorageError(error,true)}catch(_){}
    }
    throw error;
   }
   mk306FailedDrafts.delete(rescueKey);return true;''','''     try{reportStorageError(error,true,"draft")}catch(_){}
    }
    throw error;
   }
   mk306FailedDrafts.delete(rescueKey);
   if(!mk306FailedDrafts.size&&mk306QuotaIssues.delete("draft"))mk306MaybeDismissQuotaRescue();
   return true;''')
edit(''' function reloadOnUpdate(){
  if(!hadController){hadController=true;return}
  if(reloading)return;
  try{
   if(typeof mk872HasActiveLearning==='function'&&mk872HasActiveLearning()){
    if(typeof mk872PersistDraft!=='function'||!mk872PersistDraft()){
     reportFailure('Черновик не сохранён. Автообновление отложено, чтобы не потерять решение.');
     return;
    }
   }
   reloading=true;
   window.location.reload();
  }catch(err){reloading=false;reportFailure(err)}
 }''',''' async function reloadOnUpdate(){
  if(!hadController){hadController=true;return}
  if(reloading)return;
  reloading=true;let navigated=false;
  try{
   if((typeof mk305FlushWrites==='function'&&await mk305FlushWrites()===false)||
      (typeof mk306HasUnresolvedStorage==='function'&&mk306HasUnresolvedStorage())){
    reportFailure('Данные не сохранены. Автообновление отложено.');return;
   }
   if(typeof mk872HasActiveLearning==='function'&&mk872HasActiveLearning()){
    if(typeof mk872PersistDraft!=='function'||!mk872PersistDraft()){
     reportFailure('Черновик не сохранён. Автообновление отложено, чтобы не потерять решение.');
     return;
    }
   }
   if(typeof mk306HasUnresolvedStorage==='function'&&mk306HasUnresolvedStorage())return;
   window.location.reload();navigated=true;
  }catch(err){reportFailure(err)}
  finally{if(!navigated)reloading=false}
 }''')
p.write_bytes(s.encode("utf-8"))
subprocess.run(["python3","audits/g7_stage12_sync_pwa.py"],check=True)
print("PATCHED",hashlib.sha256(p.read_bytes()).hexdigest())
