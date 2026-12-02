/* v306 staged migration: verified original-byte custody, no destructive cutover. */
(function(root){
"use strict";
const DB="matkvest-v306-profile-migration", STORE="snapshots";
const relevant=k=>k==="mq4"||k.startsWith("mq4_")||k.startsWith("mk872_learning_draft_v1_")||k==="mk_v877_corrupt_profiles_rescue";
function capture(storage){
 const rows=Object.keys(storage).filter(relevant).sort().map(key=>({key,raw:storage.getItem(key)}));
 if(rows.some(r=>typeof r.raw!=="string"))throw Error("SOURCE_CHANGED");
 const authority=rows.find(r=>r.key==="mq4_v305_authority");
 const legacy=rows.find(r=>r.key==="mq4_profiles");
 if(!authority&&!legacy)throw Error("NO_PROFILE_SOURCE");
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
  const req=indexedDB.open(DB,1);let failed=false;
  req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:"hash"});
  req.onerror=()=>bad(req.error);
  req.onblocked=()=>{failed=true;bad(Error("IDB_BLOCKED"))};
  req.onsuccess=()=>{if(failed){req.result.close();return}ok(req.result)};
 });
}
function transaction(db,mode,operation){
 return new Promise((ok,bad)=>{
  const tx=db.transaction(STORE,mode,mode==="readwrite"?{durability:"strict"}:undefined);
  let request;
  try{request=operation(tx.objectStore(STORE))}catch(e){tx.abort();bad(e);return}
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
 return navigator.locks.request("matkvest:mq4_profiles:v305",async()=>{
  const rows=capture(storage),hash=await digest(rows),db=await open();
  try{await transaction(db,"readwrite",s=>s.put({hash,rows,format:1}));}finally{db.close()}
  const verified=await readVerified(hash);
  if(JSON.stringify(verified)!==JSON.stringify(rows))throw Error("IDB_BYTE_MISMATCH");
  if(JSON.stringify(capture(storage))!==JSON.stringify(rows))throw Error("SOURCE_CHANGED");
  return {hash,count:rows.length,verified:true,cutover:false};
 });
}
root.mk306IdbMigration=Object.freeze({stage,readVerified});
})(globalThis);
