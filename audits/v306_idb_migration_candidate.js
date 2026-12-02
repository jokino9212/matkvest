/* v306 staged migration: verified original-byte custody, no destructive cutover. */
(function(root){
"use strict";
const DB="matkvest-v306-profile-migration", STORE="snapshots", LIVE="live", LOCK="matkvest:mq4_profiles:v305";
const relevant=k=>k==="mq4"||k.startsWith("mq4_")||k.startsWith("mk872_learning_draft_v1_")||k==="mk_v877_corrupt_profiles_rescue"||k==="mq5_full"||k==="mq_dev_mode_enabled_870";
function rawCapture(storage){
 const rows=Object.keys(storage).filter(relevant).sort().map(key=>({key,raw:storage.getItem(key)}));
 if(rows.some(r=>typeof r.raw!=="string"))throw Error("SOURCE_CHANGED");
 return rows;
}
function capture(storage){
 const rows=rawCapture(storage);
 const authority=rows.find(r=>r.key==="mq4_v305_authority");
 const legacy=rows.find(r=>r.key==="mq4_profiles");
 const single=rows.find(r=>r.key==="mq4");
 if(!authority&&!legacy&&single){const p=JSON.parse(single.raw);if(!p||typeof p!=="object"||Array.isArray(p))throw Error("INVALID_SINGLE_PROFILE");}
 const valid=p=>p&&typeof p==="object"&&!Array.isArray(p)&&Object.values(p).every(v=>v&&typeof v==="object"&&!Array.isArray(v));
 if(authority){const d=JSON.parse(authority.raw);if(d.schema!==1||!valid(d.profiles)||!Array.isArray(d.history)||!Array.isArray(d.consumed))throw Error("INVALID_AUTHORITY")}
 if(legacy&&!valid(JSON.parse(legacy.raw)))throw Error("INVALID_LEGACY");
 return rows;
}
async function digest(rows){
 const bytes=new TextEncoder().encode(JSON.stringify(rows));
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
}
function open(){
 return new Promise((ok,bad)=>{
  // Version 3 is a storage-level writer fence: already-open v30601–04 tabs
  // cannot reopen this authority with their old version-2 runtime.
  const req=indexedDB.open(DB,3);let failed=false;
  req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:"hash"});if(!db.objectStoreNames.contains(LIVE))db.createObjectStore(LIVE);};
  req.onerror=()=>bad(req.error);
  req.onblocked=()=>{failed=true;bad(Error("IDB_BLOCKED"))};
  req.onsuccess=()=>{if(failed){req.result.close();return}req.result.onversionchange=()=>req.result.close();ok(req.result)};
 });
}
function transaction(db,mode,operation,store=STORE){
 return new Promise((ok,bad)=>{
  const tx=db.transaction(store,mode,mode==="readwrite"?{durability:"strict"}:undefined);
  let request;
  try{request=operation(tx.objectStore(store))}catch(e){tx.abort();bad(e);return}
  tx.oncomplete=()=>ok(request.result);
  tx.onabort=()=>bad(tx.error||Error("IDB_ABORTED"));
  tx.onerror=()=>{};
 });
}
async function readVerified(hash){
 const db=await open();
 try{
  const row=await transaction(db,"readonly",s=>s.get(hash));
  if(!row||row.hash!==hash||await digest(row.rows)!==hash)throw Error("IDB_READBACK_MISMATCH");
  return row.rows;
 }finally{db.close()}
}
async function stage(storage=localStorage){
 if(!navigator.locks?.request)throw Error("PROFILE_LOCK_UNAVAILABLE");
 return navigator.locks.request(LOCK,async()=>{
  const rows=capture(storage),hash=await digest(rows),db=await open();
  try{await transaction(db,"readwrite",s=>s.put({hash,rows,format:1}));}finally{db.close()}
  const verified=await readVerified(hash);
  if(JSON.stringify(verified)!==JSON.stringify(rows))throw Error("IDB_BYTE_MISMATCH");
  if(JSON.stringify(capture(storage))!==JSON.stringify(rows))throw Error("SOURCE_CHANGED");
  return {hash,count:rows.length,verified:true,cutover:false};
 });
}

/* Candidate live authority. Native source stays immutable: legacy divergence fails closed.
 * Acknowledgment occurs only after strict transaction completion and independent readback.
 * All writes use the same Web Lock as the v305 profile publisher. */
function rowsOf(map){return [...map].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([key,raw])=>({key,raw}))}
function mapOf(rows){
 if(!Array.isArray(rows))throw Error("INVALID_LIVE_ROWS");
 const map=new Map();
 for(const row of rows){
  if(!row||typeof row.key!=="string"||!relevant(row.key)||typeof row.raw!=="string"||map.has(row.key))throw Error("INVALID_LIVE_ROW");
  map.set(row.key,row.raw);
 }
 return map;
}
function checkedStorage(map){
 return new Proxy(Object.create(null),{
  ownKeys:()=>[...map.keys()],
  getOwnPropertyDescriptor:(_,key)=>map.has(key)?{configurable:true,enumerable:true,value:map.get(key),writable:true}:undefined,
  get:(_,key)=>key==="getItem"?k=>map.get(String(k))??null:key==="setItem"?(k,v)=>{k=String(k);if(!relevant(k))throw Error("OUTSIDE_PROFILE_STORAGE");map.set(k,String(v))}:key==="removeItem"?k=>{k=String(k);if(!relevant(k))throw Error("OUTSIDE_PROFILE_STORAGE");map.delete(k)}:key==="length"?map.size:key==="key"?i=>[...map.keys()][i]??null:map.get(key),
  set:()=>{throw Error("USE_STORAGE_METHODS")},deleteProperty:()=>{throw Error("USE_STORAGE_METHODS")}
 });
}
async function liveRead(){
 const db=await open();
 try{
  const row=await transaction(db,"readonly",s=>s.get("authority"),LIVE);
  if(!row)return null;
  if(row.format!==1||!Number.isSafeInteger(row.revision)||row.revision<0||
     typeof row.sourceHash!=="string"||typeof row.hash!=="string"||
     await digest(row.rows)!==row.hash)throw Error("LIVE_READBACK_MISMATCH");
  const map=mapOf(row.rows);capture(checkedStorage(map));
  return row;
 }finally{db.close()}
}
async function assertNativeSource(storage,hash){
 if(await digest(rawCapture(storage))!==hash)throw Error("LEGACY_SOURCE_CHANGED");
}
async function liveCAS(expected,row){
 const db=await open();
 try{
  await new Promise((ok,bad)=>{
   const tx=db.transaction(LIVE,"readwrite",{durability:"strict"}),store=tx.objectStore(LIVE);
   let conflict=false;
   const req=store.get("authority");
   req.onsuccess=()=>{
    const old=req.result;
    if(expected===null?old!==undefined:!old||old.revision!==expected.revision||old.hash!==expected.hash||old.sourceHash!==expected.sourceHash){conflict=true;tx.abort();return}
    store.put(row,"authority");
   };
   tx.oncomplete=ok;
   tx.onabort=()=>bad(conflict?Error("LIVE_CAS_CONFLICT"):tx.error||Error("LIVE_ABORTED"));
   tx.onerror=()=>{};
  });
 }finally{db.close()}
 const verified=await liveRead();
 if(!verified||verified.hash!==row.hash||verified.revision!==row.revision||verified.sourceHash!==row.sourceHash||
    JSON.stringify(verified.rows)!==JSON.stringify(row.rows))throw Error("LIVE_COMMIT_UNVERIFIED");
 return verified;
}
function locked(fn){
 if(!navigator.locks?.request)throw Error("PROFILE_LOCK_UNAVAILABLE");
 return navigator.locks.request(LOCK,fn);
}
async function activateLocked(storage){
  const existing=await liveRead();
  if(existing){await assertNativeSource(storage,existing.sourceHash);return existing}
  const rows=capture(storage),sourceHash=await digest(rows),db=await open();
  try{await transaction(db,"readwrite",s=>s.put({hash:sourceHash,rows,format:1}));}finally{db.close()}
  if(JSON.stringify(await readVerified(sourceHash))!==JSON.stringify(rows))throw Error("IDB_BYTE_MISMATCH");
  await assertNativeSource(storage,sourceHash);
  const next=await liveCAS(null,{format:1,revision:0,sourceHash,hash:sourceHash,rows});
  await assertNativeSource(storage,sourceHash);
  return next;
}
async function activate(storage=localStorage){return locked(()=>activateLocked(storage));}
async function readLive(storage=localStorage){
 return locked(async()=>{
  const row=await liveRead();if(!row)throw Error("LIVE_NOT_ACTIVATED");
  await assertNativeSource(storage,row.sourceHash);
  // A verified original remains available even after many commits.
  await readVerified(row.sourceHash);
  return row;
 });
}
async function mutateLocked(before,fn,storage,sourceChecked=false){
  if(!before)throw Error("LIVE_NOT_ACTIVATED");
  if(!sourceChecked)await assertNativeSource(storage,before.sourceHash);
  const map=mapOf(before.rows),view=checkedStorage(map);
  const result=fn(view);
  if(result&&typeof result.then==="function")throw Error("ASYNC_MUTATOR_NOT_ALLOWED");
  const rows=rowsOf(map);capture(view);
  const unchanged=rows.length===before.rows.length&&rows.every((row,i)=>row.key===before.rows[i].key&&row.raw===before.rows[i].raw);
  const hash=unchanged?before.hash:await digest(rows);
  await assertNativeSource(storage,before.sourceHash);
  if(hash===before.hash)return {result,revision:before.revision,hash,rows:before.rows,recoveryEpoch:before.recoveryEpoch||null,committed:true};
  const verified=await liveCAS(before,{...before,revision:before.revision+1,hash,rows});
  await assertNativeSource(storage,before.sourceHash);
  return {result,revision:verified.revision,hash:verified.hash,rows:verified.rows,recoveryEpoch:verified.recoveryEpoch||null,committed:true};
}
async function mutate(fn,storage=localStorage,epoch){
 return locked(async()=>{
  const row=await liveRead();
  if(epoch!==undefined&&(row?.recoveryEpoch||null)!==epoch)throw Error("RECOVERY_EPOCH_CHANGED");
  return mutateLocked(row,fn,storage);
 });
}
async function activateAndDrain(storage,drain){
 return locked(async()=>{
  const before=await activateLocked(storage);
  // Same lock, already verified snapshot; still check native source before acknowledging.
  return mutateLocked(before,drain,storage,true);
 });
}

// Recovery only accepts an explicit full v4 backup. No guessed merges or
// destructive clearing of the original. Store evidence and replacement in
// one strict transaction, with a stale-preview fence.
async function rawLive(){
 const db=await open();try{return (await transaction(db,"readonly",s=>s.get("authority"),LIVE))??null}finally{db.close()}
}
async function inspectLocked(storage){
 const native=rawCapture(storage),live=await rawLive();
 const evidence=[{key:"native",raw:JSON.stringify(native)},{key:"live",raw:JSON.stringify(live)}];
 return {native,live,token:await digest(evidence),evidence};
}
async function inspectRecovery(storage=localStorage){return locked(()=>inspectLocked(storage))}
function validateFullBackup(data){
 if(!data||data.format!=="matkvest-4-backup"||data.version!==4||data.scope!=="all")throw Error("Нужна полная резервная копия МатКвеста версии 4");
 const p=data.profiles,ids=new Set();
 if(!p||typeof p!=="object"||Array.isArray(p)||!Object.keys(p).length||!Object.hasOwn(p,data.currentProfile))throw Error("Некорректный список профилей");
 for(const [name,v] of Object.entries(p)){
  if(!name.trim()||Object.hasOwn(Object.prototype,name)||name==="prototype"||!v||typeof v!=="object"||Array.isArray(v)||typeof v.profileId!=="string"||!v.profileId||ids.has(v.profileId))throw Error("Некорректный или повторный ID профиля");
  ids.add(v.profileId);
  for(const k of ["coins","xp"])if(!Number.isSafeInteger(v[k])||v[k]<0)throw Error("Некорректный баланс профиля");
  if(v.attemptHistory!==undefined&&!Array.isArray(v.attemptHistory))throw Error("Некорректная история занятий");
 }
 if(data.teacherSettings!==undefined&&(!data.teacherSettings||typeof data.teacherSettings!=="object"||Array.isArray(data.teacherSettings)))throw Error("Некорректные настройки преподавателя");
 return true;
}
async function restoreFull(data,token,storage=localStorage){
 validateFullBackup(data);
 return locked(async()=>{
  const old=await inspectLocked(storage);
  if(old.token!==token)throw Error("RECOVERY_PREVIEW_STALE");
  const sourceHash=await digest(old.native);
  const profiles=JSON.parse(JSON.stringify(data.profiles)),rev=crypto.randomUUID();
  for(const p of Object.values(profiles)){p.mk305StorageGeneration=crypto.randomUUID();delete p.mk305AppliedSaves}
  const doc={schema:1,revision:rev,profiles,history:[],consumed:[]};
  const projection=Object.fromEntries(Object.entries(profiles).map(([name,p])=>[name,{...p,mk305LegacyRevision:rev}]));
  const map=new Map([["mq4_v305_authority",JSON.stringify(doc)],["mq4_profiles",JSON.stringify(projection)],["mq4_current_profile",data.currentProfile],["mq4",JSON.stringify(profiles[data.currentProfile])]]);
  if(data.appSettings!==undefined){if(!data.appSettings||typeof data.appSettings!=="object"||Array.isArray(data.appSettings))throw Error("INVALID_BACKUP_SETTINGS");map.set("mq4_app_settings",JSON.stringify({...data.appSettings,teacherSettings:data.teacherSettings||data.appSettings.teacherSettings||{}}))}
  else if(data.teacherSettings)map.set("mq4_app_settings",JSON.stringify({teacherSettings:data.teacherSettings}));
  // Keep only verified drafts belonging to this exact backup, if supplied.
  if(data.drafts!==undefined){
   if(!Array.isArray(data.drafts))throw Error("INVALID_BACKUP_DRAFTS");
   const ids=new Set(Object.values(profiles).map(p=>p.profileId)),seen=new Set();
   for(const d of data.drafts){
    if(!d||typeof d.key!=="string"||!d.key.startsWith("mk872_learning_draft_v1_")||typeof d.raw!=="string"||seen.has(d.key)||!ids.has(decodeURIComponent(d.key.slice("mk872_learning_draft_v1_".length))))throw Error("INVALID_BACKUP_DRAFT");
    const draft=JSON.parse(d.raw),id=decodeURIComponent(d.key.slice("mk872_learning_draft_v1_".length));
    if(!draft||![1,2].includes(draft.schema)||draft.profileId!==id||!["block","quick"].includes(draft.mode)||typeof draft.attemptId!=="string"||!draft.values||typeof draft.values!=="object")throw Error("INVALID_BACKUP_DRAFT");
    seen.add(d.key);map.set(d.key,d.raw);
   }
  }
  const rows=rowsOf(map);capture(checkedStorage(map));
  const row={format:1,revision:Number.isSafeInteger(old.live?.revision)&&old.live.revision>=0&&old.live.revision<Number.MAX_SAFE_INTEGER?old.live.revision+1:0,sourceHash,hash:await digest(rows),rows,recoveryEpoch:rev};
  await assertNativeSource(storage,sourceHash);
  const db=await open();
  try{await new Promise((ok,bad)=>{
   const tx=db.transaction([STORE,LIVE],"readwrite",{durability:"strict"}),live=tx.objectStore(LIVE),archive=tx.objectStore(STORE);
   const get=live.get("authority");let stale=false;
   get.onsuccess=()=>{
    if(JSON.stringify(get.result??null)!==JSON.stringify(old.live)){stale=true;tx.abort();return}
    archive.put({hash:sourceHash,rows:old.native,format:1});
    archive.put({hash:old.token,rows:old.evidence,format:1,recovery:true});
    live.put(row,"authority");
   };
   tx.oncomplete=ok;tx.onabort=()=>bad(stale?Error("RECOVERY_PREVIEW_STALE"):tx.error||Error("RECOVERY_ABORTED"));tx.onerror=()=>{};
  })}finally{db.close()}
  const verified=await liveRead();
  if(verified?.hash!==row.hash||verified?.recoveryEpoch!==rev)throw Error("RECOVERY_READBACK_MISMATCH");
  if(JSON.stringify(await readVerified(old.token))!==JSON.stringify(old.evidence))throw Error("RECOVERY_EVIDENCE_MISMATCH");
  if(JSON.stringify(await readVerified(sourceHash))!==JSON.stringify(old.native))throw Error("RECOVERY_SOURCE_MISMATCH");
  await assertNativeSource(storage,sourceHash);
  return {committed:true,hash:row.hash,archiveHash:old.token,sourceHash,recoveryEpoch:rev};
 });
}
async function exportArchives(){
 return locked(async()=>{
  const db=await open();let records;
  try{records=await transaction(db,"readonly",s=>s.getAll())}finally{db.close()}
  for(const record of records)if(typeof record.hash!=="string"||await digest(record.rows)!==record.hash)throw Error("ARCHIVE_READBACK_MISMATCH");
  return {format:"matkvest-protected-originals-v1",automaticImport:false,retention:"manual-review-only",records};
 });
}
root.mk306IdbMigration=Object.freeze({stage,readVerified,activate,readLive,mutate,activateAndDrain,inspectRecovery,validateFullBackup,restoreFull,exportArchives});
})(globalThis);
