#!/usr/bin/env python3
"""Materialize the bounded v306 quota-reserve candidate; never write real profiles."""
from pathlib import Path
import hashlib
import re

p=Path("index.html")
s=p.read_bytes().decode("utf-8")
def change(a,b):
    global s
    if s.count(a)!=1:
        raise RuntimeError("Unexpected source: "+a[:100])
    s=s.replace(a,b)

change('function mk306WriteAuthorityWithQuotaFallback(doc){', '''// Only compatibility checkpoints may be reclaimed, under the shared profile lock.
function mk306ReclaimCompatibilityHistory(){
 const doc=mk305ReadAuthority();
 if(!doc||!doc.history.length)return false;
 const raw=localStorage.getItem("mq4_profiles");
 if(raw!==null&&raw!==mk305LegacyProjection(doc))return false;
 doc.history=[];
 localStorage.setItem(MK305_AUTHORITY_KEY,JSON.stringify(doc));
 return true;
}
function mk306SetWithQuotaReserve(key,value){
 try{localStorage.setItem(key,value);return false}
 catch(error){
  if(!mk306IsQuotaError(error)||!mk306ReclaimCompatibilityHistory())throw error;
  localStorage.setItem(key,value);return true;
 }
}
function mk306WriteAuthorityWithQuotaFallback(doc){''')
change('while(history.length&&JSON.stringify(history).length>1024*1024)history.shift();',
       'while(history.length&&JSON.stringify(history).length>128*1024)history.shift();')
change(' localStorage.setItem("mq4_profiles",projected);\n try{mk306WriteAuthorityWithQuotaFallback(doc)}',
       ' if(!replacement&&mk306SetWithQuotaReserve("mq4_profiles",projected))doc.history=[];\n else if(replacement)localStorage.setItem("mq4_profiles",projected);\n try{mk306WriteAuthorityWithQuotaFallback(doc)}')
change('''  try{
   const name=Object.hasOwn(merged,event.name)?event.name:Object.keys(merged)[0];
   if(name){localStorage.setItem("mq4_current_profile",name);localStorage.setItem("mq4",JSON.stringify(merged[name]))}
   else{localStorage.removeItem("mq4_current_profile");localStorage.removeItem("mq4")}
  }catch(e){try{reportStorageError(e,false)}catch(_){}}
  localStorage.removeItem(key);''','''  // Commit and replay marker are durable; release the pending record before the mirror.
  localStorage.removeItem(key);
  try{
   const name=Object.hasOwn(merged,event.name)?event.name:Object.keys(merged)[0];
   if(name){
    localStorage.setItem("mq4_current_profile",name);
    try{localStorage.setItem("mq4",JSON.stringify(merged[name]))}
    catch(e){
     const authority=mk305ReadAuthority();
     if(!mk306IsQuotaError(e)||!authority||!mk305Same(authority.profiles,merged)||
        localStorage.getItem("mq4_profiles")!==mk305LegacyProjection(authority))throw e;
    }
   }else{localStorage.removeItem("mq4_current_profile");localStorage.removeItem("mq4")}
  }catch(e){try{reportStorageError(e,false)}catch(_){}}''')
change(''' localStorage.setItem(MK305_PENDING_PREFIX+event.id,JSON.stringify(event));
 mk305LocalProfiles=mk305Clone(local);
 if(!navigator.locks?.request){mk305LastWrite=Promise.resolve(true);return mk305LastWrite}
 mk305LastWrite=navigator.locks.request(MK305_PROFILE_LOCK,()=>{
  const merged=mk305DrainWrites();''',''' const key=MK305_PENDING_PREFIX+event.id,raw=JSON.stringify(event);
 let needsReserve=false;
 try{localStorage.setItem(key,raw)}
 catch(error){
  if(!mk306IsQuotaError(error)||!navigator.locks?.request)throw error;
  needsReserve=true;
  mk306FailedProfileWrites.set(event.id,event);
  try{reportStorageError(error,false)}catch(_){}
 }
 if(!needsReserve)mk305LocalProfiles=mk305Clone(local);
 if(!navigator.locks?.request){mk305LastWrite=Promise.resolve(true);return mk305LastWrite}
 mk305LastWrite=navigator.locks.request(MK305_PROFILE_LOCK,()=>{
  if(needsReserve){
   // A newer full profile snapshot uses the same unsaved baseline; never replay both.
   if(serial!==mk305WriteSerial)return false;
   try{mk306SetWithQuotaReserve(key,raw)}
   catch(error){
    if(!mk306IsQuotaError(error))throw error;
    mk305DrainWrites();
    mk306SetWithQuotaReserve(key,raw);
   }
   mk305LocalProfiles=mk305Clone(local);
   mk306FailedProfileWrites.delete(event.id);
  }
  const merged=mk305DrainWrites();''')
change('let mk305EventSeq=0,mk305EventTime=0;',
       'let mk305EventSeq=0,mk305EventTime=0;\nconst mk306FailedProfileWrites=new Map();')
change('snapshots,unsavedDrafts:Array.from(mk306FailedDrafts.values()),archiveEvidence:',
       'snapshots,unsavedDrafts:Array.from(mk306FailedDrafts.values()),unsavedProfileWrites:Array.from(mk306FailedProfileWrites.values()),archiveEvidence:')
p.write_bytes(s.encode("utf-8"))
sw=Path("sw.js")
w=sw.read_text()
w,n=re.subn(r'const APP_BUILD_HASH = "[0-9a-f]{64}";',
            'const APP_BUILD_HASH = "'+hashlib.sha256(p.read_bytes()).hexdigest()+'";',w)
assert n==1
sw.write_text(w)
print("Candidate index SHA256:",hashlib.sha256(p.read_bytes()).hexdigest())
