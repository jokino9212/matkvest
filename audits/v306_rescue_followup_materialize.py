#!/usr/bin/env python3
"""Materialize optional rescue follow-up over the exact accepted hotfix, in CI only."""
import hashlib
from pathlib import Path
p=Path("index.html")
raw=p.read_bytes()
expected="46c5b3c12d107768a304058fff90e2f2fb467eaffdc192a84c2703373e3b54d4"
if hashlib.sha256(raw).hexdigest()!=expected:
    raise SystemExit("Expected exact accepted isolated hotfix HTML")
s=raw.decode("utf-8")
def replace(old,new):
    global s
    if s.count(old)!=1:
        raise SystemExit("Missing or ambiguous rescue anchor: "+repr(old[:100]))
    s=s.replace(old,new,1)
replace("function mk306QuotaRescueData(){", """// Additional candidate only: retain exact failed draft bytes without writing storage.
const mk306FailedDrafts=new Map();
const mk306RescueClickTargets=new WeakSet();
function mk306QuotaRescueData(){""")
replace('key==="mk_v877_corrupt_profiles_rescue"||key===APP_SETTINGS_KEY','key==="mk_v877_corrupt_profiles_rescue"||key===APP_SETTINGS_KEY||key.startsWith("mk872_learning_draft_v1_")')
replace('snapshots,currentProfile,volatileProfiles:', '''snapshots,unsavedDrafts:Array.from(mk306FailedDrafts.values()),archiveEvidence:{status:"not_collected"},complete:false,currentProfile,volatileProfiles:''')
replace("localStorage.setItem(mk872DraftKey(profileId),JSON.stringify(d));return true;","""   const draftRaw=JSON.stringify(d),rescueKey=JSON.stringify([profileId,d.attemptId]);
   try{localStorage.setItem(mk872DraftKey(profileId),draftRaw)}
   catch(error){
    if(mk306IsQuotaError(error)){
     mk306FailedDrafts.set(rescueKey,{profileId,attemptId:d.attemptId,raw:draftRaw});
     try{reportStorageError(error,true)}catch(_){}
    }
    throw error;
   }
   mk306FailedDrafts.delete(rescueKey);return true;""")
replace(' host.append(message,button);document.body.appendChild(host);',""" const note=document.createElement("div");
 note.textContent="Обычная аварийная копия включает сохранённые и не записанные черновики, но не архивную базу возвратов.";
 const archive=document.createElement("button");archive.type="button";archive.className="btn";archive.textContent="Подготовить копию с архивными возвратами";
 let prepared=null;
 archive.onclick=async()=>{
  if(prepared){
   try{mk306DownloadRescue(prepared,"МатКвест - копия с архивными возвратами.json");prepared=null;archive.textContent="Подготовить копию с архивными возвратами";note.textContent="Копия была подготовлена и отправлена на скачивание. При необходимости подготовьте новый снимок."}
   catch(error){note.textContent="Не удалось скачать подготовленную копию. Не закрывайте вкладку."}
   return;
  }
  archive.disabled=true;
  try{
   const first=mk306QuotaRescueData(),evidence=await mk306ReadArchiveRescueEvidence(),last=mk306QuotaRescueData();
   prepared={...last,archiveEvidence:evidence,observedLocalStable:JSON.stringify(first.snapshots)===JSON.stringify(last.snapshots),
    firstCapturedAt:first.capturedAt,complete:false};
   note.textContent="Копия подготовлена. Это исходные данные для восстановления, а не проверенная миграция. Скачайте её отдельной кнопкой.";
   archive.textContent="Скачать копию с архивными возвратами";
  }catch(error){note.textContent="Архивная база недоступна. Скачайте обычную аварийную копию. Не закрывайте вкладку."}
  finally{archive.disabled=false}
 };
 mk306RescueClickTargets.add(button);mk306RescueClickTargets.add(archive);
 host.append(message,button,note,archive);document.body.appendChild(host);""")
replace(' if(event.target?.closest?.(\'#mk872AvatarViewer\'))return;',''' if(mk306RescueClickTargets.has(event.target))return;
 if(event.target?.closest?.('#mk872AvatarViewer'))return;''')
replace('downloadJsonObject(mk306QuotaRescueData(),"МатКвест - аварийная копия.json")','mk306DownloadRescue(mk306QuotaRescueData(),"МатКвест - аварийная копия.json")')
replace("function mk306ShowQuotaRescue(){","""// Only links created by this explicit rescue handler may bypass the lesson exit guard.
function mk306DownloadRescue(data,filename){
 const host=document.getElementById("mk306-quota-rescue");
 if(!host)throw Error("RESCUE_HOST_UNAVAILABLE");
 const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json;charset=utf-8"});
 const url=URL.createObjectURL(blob),link=document.createElement("a");
 link.href=url;link.download=filename;mk306RescueClickTargets.add(link);host.appendChild(link);
 try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
}
// Read-only existing IDB. Do not initialize a missing database during rescue.
async function mk306ReadArchiveRescueEvidence(){
 if(typeof indexedDB?.databases!=="function")throw Error("ARCHIVE_ENUMERATION_UNAVAILABLE");
 const entry=(await indexedDB.databases()).find(d=>d.name==="matkvest-archive-refunds");
 if(!entry||entry.version!==1)throw Error("ARCHIVE_DATABASE_UNAVAILABLE");
 const db=await new Promise((ok,bad)=>{
  const req=indexedDB.open(entry.name,entry.version);let rejected=false;
  const timer=setTimeout(()=>{rejected=true;bad(Error("ARCHIVE_OPEN_TIMEOUT"))},4000);
  req.onupgradeneeded=()=>req.transaction.abort();
  req.onblocked=()=>{clearTimeout(timer);rejected=true;bad(Error("ARCHIVE_OPEN_BLOCKED"))};
  req.onerror=()=>{clearTimeout(timer);bad(req.error)};
  req.onsuccess=()=>{clearTimeout(timer);if(rejected){req.result.close();return}ok(req.result)};
 });
 try{
  if(Array.from(db.objectStoreNames).join(",")!=="refunds")throw Error("UNKNOWN_ARCHIVE_SCHEMA");
  const rows=await new Promise((ok,bad)=>{
   const tx=db.transaction("refunds","readonly"),store=tx.objectStore("refunds"),out=[];
   if(store.keyPath!=="receipt.transactionId"||store.autoIncrement||store.indexNames.length){tx.abort();bad(Error("UNKNOWN_ARCHIVE_SCHEMA"));return}
   const req=store.openCursor();
   req.onsuccess=()=>{
    try{
     const c=req.result;if(!c)return;
     // The actual v306 record is plain JSON. Reject unsupported values instead
     // of silently converting them (Date, Map, undefined, nonfinite values).
     const verify=(v,stack=new Set())=>{
      if(v===null||typeof v==="string"||typeof v==="boolean"||typeof v==="number"&&Number.isFinite(v)&&!Object.is(v,-0))return;
      if(!v||typeof v!=="object"||stack.has(v))throw Error("UNSUPPORTED_ARCHIVE_VALUE");
      stack.add(v);
      try{
       if(Array.isArray(v)){
        if(Object.keys(v).length!==v.length)throw Error("UNSUPPORTED_ARCHIVE_VALUE");
        for(let i=0;i<v.length;i++){if(!Object.hasOwn(v,i))throw Error("UNSUPPORTED_ARCHIVE_VALUE");verify(v[i],stack)}
       }else{
        if(Object.getPrototypeOf(v)!==Object.prototype)throw Error("UNSUPPORTED_ARCHIVE_VALUE");
        for(const key of Object.keys(v))verify(v[key],stack);
       }
      }finally{stack.delete(v)}
     };
     verify(c.value);
     const json=JSON.stringify(c.value);
     if(typeof c.primaryKey!=="string"||c.value?.receipt?.transactionId!==c.primaryKey)throw Error("INVALID_ARCHIVE_KEY");
     out.push({key:c.primaryKey,raw:json});c.continue();
    }catch(error){try{tx.abort()}catch(_){}bad(error)}
   };
   tx.oncomplete=()=>ok(out);tx.onabort=()=>bad(tx.error||Error("ARCHIVE_READ_ABORTED"));
  });
  return {status:"captured_readonly",database:db.name,version:db.version,store:"refunds",keyPath:"receipt.transactionId",rows};
 }finally{db.close()}
}
function mk306ShowQuotaRescue(){""")
p.write_bytes(s.encode("utf-8"))
print("V306_RESCUE_FOLLOWUP_HTML_SHA256",hashlib.sha256(p.read_bytes()).hexdigest())
