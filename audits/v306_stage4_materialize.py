#!/usr/bin/env python3
"""Stage 4 candidate; preserve pinned stage 3 input."""
from pathlib import Path
import hashlib,json,re,subprocess
root=Path(__file__).resolve().parents[1]
p=root/'index.html';sw=root/'sw.js'
base='66c575c57a11a7d99dc2fa256c15b76dfc2cb740'
assert hashlib.sha256(p.read_bytes()).hexdigest()=='1609671191f3fd102c9b954aea8c94129c843b155f67aedb0934ad94bba5ffda'
def once(s,a,b):
    if s.count(a)!=1: raise RuntimeError('Unexpected anchor '+repr(a[:100]))
    return s.replace(a,b,1)
outer=p.read_text()
for file in ['audits/v306_idb_migration_candidate.js','audits/v306_idb_frontend_runtime.js']:
    old=subprocess.check_output(['git','show',base+':'+file],cwd=root).decode()
    outer=once(outer,old,(root/file).read_text())
outer=once(outer,'}catch(error){mk306Runtime.fail(error)}','}catch(error){mk306Runtime.failBoot(error)}')
marker='\n const html='
assert outer.count(marker)==1
start=outer.index(marker)+len(marker)
s,n=json.JSONDecoder().raw_decode(outer[start:])
# Export is a read of one independently verified authority, not a save from a
# stale tab. Full copies include settings and the per-profile learning drafts.
def region(s,begin,end,body):
    assert s.count(begin)==1 and s.count(end)==1,(begin,end)
    a=s.index(begin);b=s.index(end,a)
    return s[:a]+body+'\n'+s[b:]
s=region(s,'function exportBackup(scope="all"){','function lastBackupText(){','''async function mk306MakeVerifiedBackup(scope="all"){
 if(!["all","current"].includes(scope)||!await mk305FlushWrites())throw Error("BACKUP_UNCONFIRMED");
 const row=await mk306Runtime.readVerifiedLive(),map=new Map(row.rows.map(r=>[r.key,r.raw]));
 const doc=JSON.parse(map.get("mq4_v305_authority")),selectedName=Object.keys(doc.profiles).find(n=>doc.profiles[n].profileId===state.profileId);
 if(scope==="current"&&!selectedName)throw Error("BACKUP_PROFILE_CHANGED");
 const selected=scope==="current"?{[selectedName]:doc.profiles[selectedName]}:doc.profiles;
 const current=selectedName||Object.keys(selected)[0];
 if(!current)throw Error("BACKUP_EMPTY");
 const settings=JSON.parse(map.get(APP_SETTINGS_KEY)||"{}"),ids=new Set(Object.values(selected).map(p=>p.profileId));
 const drafts=row.rows.filter(r=>r.key.startsWith(MK872_DRAFT_PREFIX)&&ids.has(decodeURIComponent(r.key.slice(MK872_DRAFT_PREFIX.length))));
 return {format:BACKUP_FORMAT,version:BACKUP_VERSION,app:"МатКвест",exportedAt:new Date().toISOString(),scope,currentProfile:current,profiles:selected,drafts,
  ...(scope==="all"?{teacherSettings:normalizeTeacherSettings(settings.teacherSettings),appSettings:settings}:{})};
}
async function exportBackup(scope="all"){
 try{
  const data=await mk306MakeVerifiedBackup(scope),date=isoDateForFile();
  const filename=scope==="current"?"МатКвест - "+safeFilePart(data.currentProfile)+" - резервная копия - "+date+".json":"МатКвест - полная резервная копия - "+date+".json";
  downloadJsonObject(data,filename);
  localStorage.setItem("mq4_last_backup",new Date().toISOString());
  if(await mk306Runtime.flush())rewardPop(scope==="current"?"Профиль сохранён в файл":"Резервная копия сохранена");
  openDataManager();
 }catch(e){rewardPop("Не удалось подтвердить резервную копию");console.error(e)}
}''')
s=once(s,'function openDataManager(){\n syncCurrentForBackup();','function openDataManager(){')
s=once(s,'function analyzeImport(data){\n syncCurrentForBackup();','function analyzeImport(data){')
s=once(s,' if(!data.profiles||typeof data.profiles!=="object"||Array.isArray(data.profiles))',' if(!["all","current",undefined].includes(data.scope))return "Некорректный объём копии.";\n if(!data.profiles||typeof data.profiles!=="object"||Array.isArray(data.profiles))')
s=once(s,' for(const name of names){\n   if(!name||!data.profiles[name]',' const ids=new Set();\n for(const name of names){\n   if(!name.trim()||!mk306ValidProfileName(name)||!data.profiles[name]')
s=once(s,'return "В копии повреждён один из профилей.";\n }\n return "";','''return "В копии повреждён один из профилей.";
   const p=data.profiles[name];
   if(p.profileId!==undefined&&p.profileId!==null){if(typeof p.profileId!=="string"||!p.profileId||ids.has(p.profileId))return "Повторный или некорректный ID ученика.";ids.add(p.profileId)}
   for(const k of ["coins","xp"])if(p[k]!==undefined&&(!Number.isSafeInteger(p[k])||p[k]<0))return "Некорректный баланс ученика.";
 }
 return "";''')
s=once(s,' reader.onload=()=>{\n   try{\n     const data=JSON.parse(String(reader.result||""));',' reader.onload=async()=>{\n   try{\n     const data=JSON.parse(String(reader.result||""));')
s=once(s,'     pendingImport=data;pendingImportFilename=file.name||"";pendingConflictResolutions={};','     if(!await mk306ProfileMutation(()=>true))throw Error("IMPORT_READ_UNCONFIRMED");\n     pendingImport=data;pendingImportFilename=file.name||"";pendingConflictResolutions={};')
# Confirmed full replacement uses atomic recovery and archives old authority.
s=once(s,'function confirmReplaceImport(recoveryError=null){','let mk306ReplaceToken=null;\nasync function confirmReplaceImport(recoveryError=null){')
s=once(s,' if(!pendingImport)return openDataManager();\n const title="⚠️ Заменить все данные?";',' if(!pendingImport)return openDataManager();\n if(pendingImport.scope==="current")return showImportError("Для замены всех данных нужна полная копия. Используйте умное объединение.");\n if(!await mk305FlushWrites())return;\n mk306ReplaceToken=(await mk306Runtime.inspectRecovery()).token;\n const title="⚠️ Заменить все данные?";')
s=region(s,'function replaceWithPendingImport(){','function save(){','''async function replaceWithPendingImport(){
 const data=pendingImport,token=mk306ReplaceToken;
 if(!data||!token||data.scope==="current")return;
 try{
  if(!await mk305FlushWrites())throw Error("IMPORT_UNCONFIRMED");
  const inspection=await mk306Runtime.inspectRecovery();
  if(inspection.token!==token)throw Error("RECOVERY_PREVIEW_STALE");
  const live=await mk306Runtime.readVerifiedLive(),latest=JSON.parse(live.rows.find(r=>r.key===MK305_AUTHORITY_KEY).raw).profiles;
  const imported=Object.create(null);
  for(const [name,p] of Object.entries(data.profiles)){
   const prof=normalizeImportedProfile(p),old=Object.values(latest).find(x=>x.profileId===prof.profileId);
   if(old)mk305PreserveChestOnReplacement(deepCopy(old),prof);
   if(Object.values(imported).some(x=>x.profileId===prof.profileId))throw Error("DUPLICATE_PROFILE_ID");
   imported[name]=prof;
  }
  const nextName=Object.hasOwn(imported,data.currentProfile)?data.currentProfile:Object.keys(imported)[0];
  const latestSettings=JSON.parse(live.rows.find(r=>r.key===APP_SETTINGS_KEY)?.raw||"{}");
  const settings=data.appSettings||{...latestSettings,...(data.teacherSettings?{teacherSettings:data.teacherSettings}:{})};
  const receipt=await mk306Runtime.restoreFull({...data,appSettings:settings,version:4,scope:"all",currentProfile:nextName,profiles:imported},token);
  if(!receipt.committed)throw Error("IMPORT_UNCONFIRMED");
  location.reload();
 }catch(e){console.error("MatKvest restore",e);showImportError("Восстановление не подтверждено: "+String(e.message||e)+". Выберите файл заново.");return {ok:false,error:String(e.message||e)}}
}''')
# The preview is read-only. Recompute plan from fresh profiles inside the
# transaction and require confirmation again if it has changed.
s=once(s,'function applySmartImport(){','async function applySmartImport(){')
s=once(s,' if(!pendingImportPlan)return openDataManager();\n syncCurrentForBackup();\n let added=0,merged=0,unchanged=0,skipped=0;',''' if(!pendingImportPlan||!pendingImport)return openDataManager();
 const originalPlan=pendingImportPlan,data=pendingImport;
 const result=await mk306ProfileMutation(()=>{
 const fresh=analyzeImport(data);
 const summary=rows=>rows.map(r=>[r.type,r.importName,r.localName||null,r.local?.profileId||null,r.local||null]);
 if(!mk305Same(summary(fresh),summary(originalPlan)))return {stale:true};
 pendingImportPlan=fresh;
 let added=0,merged=0,unchanged=0,skipped=0;''')
s=once(s,' normalizeReports();normalizeShop();save();\n const result={added,merged,unchanged,skipped};\n pendingImport=null;pendingImportPlan=null;pendingConflictResolutions={};\n showSmartImportResult(result);',''' if(added||merged){normalizeReports();normalizeShop();save()}
 return {added,merged,unchanged,skipped};
 });
 if(!result)return;
 if(result.stale){pendingConflictResolutions={};return showImportPreview(data,pendingImportFilename)}
 pendingImport=null;pendingImportPlan=null;pendingConflictResolutions={};
 showSmartImportResult(result);''')
# Importing a single pupil must not replace teacher settings. Full smart merge
# only copies teacher settings when explicitly supplied by the full backup.
s=once(s,'if(pendingImport?.scope==="all"&&pendingImport?.teacherSettings){teacherSettings=normalizeTeacherSettings(pendingImport.teacherSettings);saveTeacherSettings();teacherUnlocked=false}','''if(pendingImport?.scope==="all"&&pendingImport?.teacherSettings){
 const latest=JSON.parse(localStorage.getItem(APP_SETTINGS_KEY)||"{}");
 teacherSettings=normalizeTeacherSettings(pendingImport.teacherSettings);appSettings={...latest,teacherSettings};
 localStorage.setItem(APP_SETTINGS_KEY,JSON.stringify(appSettings));teacherUnlocked=false;
}''')
# The previous chest wrapper performed a second stale save before replacement.
# Its protection now lives inside replaceWithPendingImport, using live authority.
s=region(s,'const MK861_PRE_REPLACE_WITH_PENDING_IMPORT=replaceWithPendingImport;','/* Нормализуем текущие профили один раз;', '')
# The old v305 lock wrapper is synchronous and must not nest an async restore
# under runCritical. restoreFull already acquires the same origin-wide lock.
s=region(s,'// Explicit replacement and store debit must use the same origin-wide lock.','const MK305_BUY_LOCKED=buyShopItem;', '')
# Older durable pending events have no achievement reward evidence. A
# duplicate cannot be split reliably: preserve the entire event in quarantine.
# Apply identical logic at bootstrap and in the in-app drain, before merging.
old=' for(const {key,event} of mk305PendingEvents()){\n  const merged=mk305MergeProfiles(event.base,event.local,remote,event.id,true,event.achievementRewards);'
new=''' for(const {key,event} of mk305PendingEvents()){
  if(event.achievementRewards===undefined){
   const ambiguous=Object.entries(event.local).some(([name,p])=>{
    const b=event.base[name],r=remote[name];
    if(!b||!r||b.profileId!==r.profileId||b.mk305StorageGeneration!==r.mk305StorageGeneration||r.mk305AppliedSaves?.includes(event.id))return false;
    return Object.entries(p.achievementUnlocks||{}).some(([id,unlock])=>unlock?.rewardGranted&&!b.achievementUnlocks?.[id]&&r.achievementUnlocks?.[id]?.rewardGranted);
   });
   if(ambiguous){mk305QuarantineLegacy(localStorage.getItem(key));localStorage.removeItem(key);continue}
  }
  const merged=mk305MergeProfiles(event.base,event.local,remote,event.id,true,event.achievementRewards);'''
s=once(s,old,new)
def frag(value):
    return json.dumps(value,ensure_ascii=False).replace('<',r'\u003c').replace('\u2028',r'\u2028').replace('\u2029',r'\u2029')[1:-1]
tail=once(outer[start+n:],frag(old),frag(new))
# Original-byte archives are explicitly exportable after recovery. No
# automatic purge or deletion of native source is performed in this stage.
s=once(s,'function showBackupDialog(screen,model,actions,fallback){\n showVueReport("mountBackupDialog",{screen,...model},{close:()=>closeModal(),...actions},fallback);\n}', '''function showBackupDialog(screen,model,actions,fallback){
 showVueReport("mountBackupDialog",{screen,...model},{close:()=>closeModal(),...actions},fallback);
 if(screen==="manager"){
  const host=document.createElement("section");host.className="backup-box";host.id="mk306-retained-source";
  const text=document.createElement("p");text.textContent="Защитные исходники миграции и восстановления хранятся отдельно. Они не импортируются автоматически и не удаляются вместе с действующим профилем.";
  const button=document.createElement("button");button.className="btn soft";button.textContent="Скачать защитные исходники";
  button.onclick=async()=>{button.disabled=true;try{
   const data=await mk306IdbMigration.exportArchives();
   downloadJsonObject(data,"MatKvest-protected-originals.json");
  }catch(e){rewardPop("Не удалось подтвердить защитную копию");console.error(e)}finally{button.disabled=false}};
  host.append(text,button);modal.append(host);
 }
}''')
# An imported profile has a new local generation; a merge retains the
# existing local generation and replay markers. Do not copy stale authority
# metadata from another device.
s=once(s,'function normalizeImportedProfile(p,{assignId=true}={}){','''function mk306ImportedNewProfile(p){
 const profile=normalizeImportedProfile(p);
 profile.mk305StorageGeneration=crypto.randomUUID();delete profile.mk305AppliedSaves;return profile;
}
function mk306ImportedMerge(local,incoming,forcedId){
 const result=mergeSameStudent(local,incoming,forcedId);
 result.mk305StorageGeneration=local.mk305StorageGeneration||crypto.randomUUID();
 result.mk305AppliedSaves=Array.isArray(local.mk305AppliedSaves)?deepCopy(local.mk305AppliedSaves):[];
 return result;
}
function mk306ValidateBackupDrafts(data){
 if(data.drafts===undefined)return "";
 if(!Array.isArray(data.drafts))return "Некорректный список черновиков.";
 const ids=new Set(Object.values(data.profiles).map(p=>p.profileId)),seen=new Set();
 try{
  for(const row of data.drafts){
   const key=row?.key;
   if(typeof key!=="string"||!key.startsWith(MK872_DRAFT_PREFIX)||seen.has(key)||typeof row.raw!=="string")throw Error();
   const id=decodeURIComponent(key.slice(MK872_DRAFT_PREFIX.length)),d=JSON.parse(row.raw);
   if(!ids.has(id)||d.profileId!==id||![1,2].includes(d.schema)||!["block","quick"].includes(d.mode)||typeof d.attemptId!=="string"||!d.values||typeof d.values!=="object")throw Error();
   seen.add(key);
  }
 }catch(e){return "Некорректный или чужой черновик занятия."}
 return "";
}
function mk306ImportDraft(data,source,profile){
 if(!source.profileId||source.profileId!==profile.profileId)return false;
 const key=mk872DraftKey(profile.profileId),row=data.drafts?.find(r=>r.key===key);
 if(!row||localStorage.getItem(key)!==null)return false;
 const d=JSON.parse(row.raw);
 if(profile.activeAttempt?.id!==d.attemptId||profile.attemptHistory?.some(r=>r.id===d.attemptId&&r.status==="finished"))return false;
 localStorage.setItem(key,row.raw);return true;
}
function normalizeImportedProfile(p,{assignId=true}={}){''')
s=once(s,' return "";\n}\nfunction readBackupFile(file){',' return mk306ValidateBackupDrafts(data);\n}\nfunction readBackupFile(file){')
# Only mutate the actual smart import body; other import helpers are unchanged.
a=s.index('async function applySmartImport(){');b=s.index('function showSmartImportResult(',a)
body=s[a:b]
body=once(body,' if(!pendingImportPlan||!pendingImport)return openDataManager();',' if(!pendingImportPlan||!pendingImport)return openDataManager();\n const invalid=validateBackupObject(pendingImport);if(invalid)return showImportError(invalid);')
body=once(body,' let firstAffected=null;',' let firstAffected=null;')
body=once(body,'   if(r.type==="same"){unchanged++;continue}','   if(r.type==="same"){mk306ImportDraft(data,r.incoming,profiles[r.localName]);unchanged++;continue}')
body=once(body,'     const p=normalizeImportedProfile(r.incoming);\n     let name=r.importName;','     const p=mk306ImportedNewProfile(r.incoming);\n     let name=r.importName;')
body=once(body,'     profiles[name]=p;added++;firstAffected=firstAffected||name;continue;','     profiles[name]=p;mk306ImportDraft(data,r.incoming,p);added++;firstAffected=firstAffected||name;continue;')
body=once(body,'     profiles[r.localName]=mergeSameStudent(profiles[r.localName],r.incoming,profiles[r.localName].profileId);','     profiles[r.localName]=mk306ImportedMerge(profiles[r.localName],r.incoming,profiles[r.localName].profileId);\n     mk306ImportDraft(data,r.incoming,profiles[r.localName]);')
body=once(body,'     profiles[r.localName]=mergeSameStudent(profiles[r.localName],r.incoming,forced);','     profiles[r.localName]=mk306ImportedMerge(profiles[r.localName],r.incoming,forced);\n     mk306ImportDraft(data,r.incoming,profiles[r.localName]);')
body=once(body,'     const p=normalizeImportedProfile(r.incoming);\n     // Если у импортируемого','     const p=mk306ImportedNewProfile(r.incoming);\n     // Если у импортируемого')
body=once(body,'     profiles[name]=p;added++;firstAffected=firstAffected||name;','     profiles[name]=p;mk306ImportDraft(data,r.incoming,p);added++;firstAffected=firstAffected||name;')
s=s[:a]+body+s[b:]
s,count=re.subn(r'\?v=30604(?=["\'])','?v=30605',s)
assert count>=19
token=json.dumps(s,ensure_ascii=False).replace('<',r'\u003c').replace('\u2028',r'\u2028').replace('\u2029',r'\u2029')
p.write_bytes((outer[:start]+token+tail).encode())
sw.write_text(once(sw.read_text(),'const CACHE_NAME = "matkvest-iphone-v30604";','const CACHE_NAME = "matkvest-iphone-v30605";'))
subprocess.check_call(['python3','audits/g7_stage12_sync_pwa.py'],cwd=root)
print('STAGE4_CANDIDATE_SHA256',hashlib.sha256(p.read_bytes()).hexdigest())
