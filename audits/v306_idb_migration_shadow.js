/* Synthetic shadow migration: immutable source evidence, no activation API.
 * A localStorage snapshot is not a cross-store transaction or a writer fence.
 * No live keys are read, no legacy writes, no automatic import.
 */
(() => {
 'use strict';
 const DB='matkvest-v306-migration-synthetic-v1', PREFIX='__mk306_synthetic_source:';
 const fail=code=>Object.assign(new Error(code),{code});
 const validId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(x);
 const copy=x=>structuredClone(x);
 function capture(){
   const entries=Object.keys(localStorage).filter(k=>k.startsWith(PREFIX)).sort().map(k=>[k,localStorage.getItem(k)]);
   if(!entries.length||entries.some(([,v])=>typeof v!=='string'))throw fail('MISSING_SOURCE');
   const map=new Map(entries);
   let authority;
   try{authority=JSON.parse(map.get(PREFIX+'authority'))}catch(_){throw fail('INVALID_AUTHORITY')}
   if(!authority||authority.synthetic!==true||authority.schema!==1||!validId(authority.revision)||
     !authority.profiles||Array.isArray(authority.profiles)||typeof authority.profiles!=='object'||
     !Array.isArray(authority.consumed)||!Array.isArray(authority.history))throw fail('INVALID_AUTHORITY');
   const ids=new Set();
   for(const p of Object.values(authority.profiles)){
     if(!p||!validId(p.profileId)||ids.has(p.profileId)||!Number.isSafeInteger(p.coins)||p.coins<0||
       !Number.isSafeInteger(p.xp)||p.xp<0)throw fail('INVALID_PROFILE');
     ids.add(p.profileId);
   }
   if(!ids.size)throw fail('EMPTY_SOURCE');
   // Projection, pending and quarantine are preserved as exact evidence, not merged.
   if(!map.has(PREFIX+'projection'))throw fail('MISSING_PROJECTION');
   return {schema:1,sourceRevision:authority.revision,entries};
 }
 async function digest(value){
   const raw=new TextEncoder().encode(JSON.stringify(value));
   const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',raw));
   return [...bytes].map(x=>x.toString(16).padStart(2,'0')).join('');
 }
 function open(){
   return new Promise((ok,bad)=>{
     const req=indexedDB.open(DB,1);let blocked=false;
     req.onblocked=()=>{blocked=true;bad(fail('OPEN_BLOCKED'))};
     req.onerror=()=>bad(req.error);
     req.onupgradeneeded=e=>{
       if(e.oldVersion!==0){req.transaction.abort();return}
       req.result.createObjectStore('staging');
     };
     req.onsuccess=()=>{const db=req.result;if(blocked){db.close();return}db.onversionchange=()=>db.close();ok(db)};
   });
 }
 function access(db,mode,body){
   return new Promise((ok,bad)=>{
     let tx,result,problem;
     try{tx=db.transaction('staging',mode,mode==='readwrite'?{durability:'strict'}:undefined)}catch(e){bad(e);return}
     const abort=e=>{problem=e;try{tx.abort()}catch(_){}};
     const store=tx.objectStore('staging');
     tx.oncomplete=()=>ok(result);
     tx.onabort=()=>bad(problem||tx.error||fail('TX_ABORT'));
     tx.onerror=()=>{};
     try{body(store,value=>{result=value},abort)}catch(e){abort(e)}
   });
 }
 async function stage(db,id,{beforeWrite,abortBeforeCommit=false}={}){
   if(!validId(id))throw fail('INVALID_STAGE_ID');
   const evidence=capture(),sha256=await digest(evidence);
   if(beforeWrite)await beforeWrite();
   // This is a conservative point-in-time comparison; it cannot fence an old tab.
   if(JSON.stringify(capture())!==JSON.stringify(evidence))throw fail('SOURCE_CHANGED');
   const record={id,schema:1,mode:'shadow-only',sourceRevision:evidence.sourceRevision,sha256,evidence};
   return access(db,'readwrite',(store,done,abort)=>{
     const get=store.get(id);
     get.onsuccess=()=>{
       try{
         if(JSON.stringify(capture())!==JSON.stringify(evidence))throw fail('SOURCE_CHANGED');
         const old=get.result;
         if(old){
           if(JSON.stringify(old)!==JSON.stringify(record))throw fail('STAGE_ID_CONFLICT');
           done({id,sha256,replayed:true,activationAllowed:false});return;
         }
         store.add(record,id);
         if(abortBeforeCommit){abort(fail('INJECTED_ABORT'));return}
         done({id,sha256,replayed:false,activationAllowed:false});
       }catch(e){abort(e)}
     };
   });
 }
 async function read(db,id){
   if(!validId(id))throw fail('INVALID_STAGE_ID');
   const record=await access(db,'readonly',(store,done)=>{
     const req=store.get(id);req.onsuccess=()=>done(req.result);
   });
   if(!record)throw fail('STAGE_NOT_FOUND');
   if(record.schema!==1||record.mode!=='shadow-only'||record.id!==id||
       record.sourceRevision!==record.evidence?.sourceRevision||
       await digest(record.evidence)!==record.sha256)throw fail('CORRUPT_STAGE');
   return copy(record);
 }
 async function inspect(db,id){
   const record=await read(db,id);
   let sourceMatches=false;
   try{sourceMatches=JSON.stringify(capture())===JSON.stringify(record.evidence)}catch(_){}
   return {record,sourceMatches,activationAllowed:false,reason:sourceMatches?'WRITER_EXCLUSION_UNPROVEN':'SOURCE_CHANGED'};
 }
 // Separate immutable import evidence namespace. No application of imported
 // profiles, balances, settings or receipts, even if a digest is valid.
 async function validateCheckpoint(input){
   const data=copy(input);
   if(!data||typeof data.raw!=='string'||data.raw.length>32*1024*1024||
      typeof data.sha256!=='string'||!/^[a-f0-9]{64}$/.test(data.sha256))throw fail('INVALID_IMPORT');
   if(typeof window.mk306SyntheticIdb?.inspectCheckpoint!=='function')throw fail('CHECKPOINT_VALIDATOR_UNAVAILABLE');
   const result=await window.mk306SyntheticIdb.inspectCheckpoint(data);
   if(result.activationAllowed!==false||result.restoreAllowed!==false)throw fail('UNSAFE_VALIDATOR_RESULT');
   return {raw:data.raw,sha256:data.sha256};
 }
 async function stageCheckpoint(db,id,input,{abortBeforeCommit=false}={}){
   if(!validId(id))throw fail('INVALID_STAGE_ID');
   const checkpoint=await validateCheckpoint(input),key='import:'+id;
   const record={id,schema:1,mode:'untrusted-checkpoint-evidence',checkpoint,activationAllowed:false,restoreAllowed:false};
   return access(db,'readwrite',(store,done,abort)=>{
     const req=store.get(key);
     req.onsuccess=()=>{
       try{
         const old=req.result;
         if(old){
           if(JSON.stringify(old)!==JSON.stringify(record))throw fail('IMPORT_ID_CONFLICT');
           done({id,sha256:checkpoint.sha256,replayed:true,restoreAllowed:false});return;
         }
         store.add(record,key);
         if(abortBeforeCommit){abort(fail('INJECTED_ABORT'));return}
         done({id,sha256:checkpoint.sha256,replayed:false,restoreAllowed:false});
       }catch(e){abort(e)}
     };
   });
 }
 async function readCheckpoint(db,id){
   if(!validId(id))throw fail('INVALID_STAGE_ID');
   const record=await access(db,'readonly',(store,done)=>{
     const req=store.get('import:'+id);req.onsuccess=()=>done(req.result);
   });
   if(!record)throw fail('IMPORT_NOT_FOUND');
   if(record.id!==id||record.schema!==1||record.mode!=='untrusted-checkpoint-evidence'||
      record.activationAllowed!==false||record.restoreAllowed!==false)throw fail('CORRUPT_IMPORT');
   await validateCheckpoint(record.checkpoint);
   return copy(record);
 }
 window.mk306SyntheticMigration=Object.freeze({open,stage,read,inspect,stageCheckpoint,readCheckpoint});
})();
