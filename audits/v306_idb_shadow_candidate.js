/* Isolated synthetic-only IndexedDB authority prototype. NOT loaded by index.html.
 * No cutover, no legacy writes/deletion, no production data, no silent fallback.
 * All writers must participate in the same transaction protocol before any integration.
 */
(() => {
 'use strict';
 const DB='matkvest-v306-idb-synthetic-audit-v1', V=1;
 const fail=code=>Object.assign(new Error(code),{code});
 const validId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(x);
 const copy=x=>structuredClone(x);
 // The synthetic checkpoint uses JSON. Refuse values that JSON silently
 // coerces/drops rather than emitting an apparently complete lossy backup.
 function assertJsonLossless(value,stack=new Set(),path='$'){
   const invalid=reason=>Object.assign(fail('NON_JSON_VALUE'),{jsonPath:path,jsonReason:reason});
   if(value===null||typeof value==='string'||typeof value==='boolean')return;
   if(typeof value==='number'&&Number.isFinite(value)&&!Object.is(value,-0))return;
   if(!value||typeof value!=='object'||stack.has(value))throw invalid(Object.is(value,-0)?'negative-zero':stack.has(value)?'cycle':typeof value);
   stack.add(value);
   try{
     if(Array.isArray(value)){
       if(Object.keys(value).length!==value.length)throw invalid('sparse-or-extra-array-keys');
       for(let i=0;i<value.length;i++){if(!Object.hasOwn(value,i))throw invalid('array-hole');assertJsonLossless(value[i],stack,path+'['+i+']')}
     }else{
       if(Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null)throw invalid('non-plain-object');
       for(const key of Object.keys(value))assertJsonLossless(value[key],stack,path+'.'+key);
     }
   }finally{stack.delete(value)}
 }
 const checkProfile=p=>{
   if(!p||!validId(p.profileId)||!Number.isSafeInteger(p.coins)||p.coins<0||
       !Number.isSafeInteger(p.xp)||p.xp<0)throw fail('INVALID_PROFILE');
   return p;
 };
 const validRecoveryKey=k=>!!k&&k.kty==='EC'&&k.crv==='P-256'&&
   typeof k.x==='string'&&typeof k.y==='string'&&/^[A-Za-z0-9_-]{43}$/.test(k.x)&&/^[A-Za-z0-9_-]{43}$/.test(k.y)&&
   Object.keys(k).sort().join(',')==='crv,kty,x,y';
 const validateSeed=seed=>{
   if(!seed||seed.synthetic!==true||!validId(seed.sourceRevision)||!Array.isArray(seed.profiles)||!seed.profiles.length)throw fail('INVALID_SEED');
   if(seed.legacySourceSha256!==undefined&&(typeof seed.legacySourceSha256!=='string'||!/^[a-f0-9]{64}$/.test(seed.legacySourceSha256)))throw fail('INVALID_SOURCE_DIGEST');
   if(seed.recoveryIssuerJwk!==undefined&&!validRecoveryKey(seed.recoveryIssuerJwk))throw fail('INVALID_RECOVERY_KEY');
   const ids=new Set();
   for(const p of seed.profiles){checkProfile(p);if(ids.has(p.profileId))throw fail('DUPLICATE_PROFILE');ids.add(p.profileId)}
 };
 function open(){
   return new Promise((resolve,reject)=>{
     const req=indexedDB.open(DB,V);let blocked=false;
     req.onblocked=()=>{blocked=true;reject(fail('OPEN_BLOCKED'))};
     req.onerror=()=>reject(req.error);
     req.onupgradeneeded=e=>{
       if(e.oldVersion!==0){req.transaction.abort();return}
       for(const store of ['meta','profiles','receipts'])req.result.createObjectStore(store);
     };
     req.onsuccess=()=>{
       const db=req.result;
       if(blocked){db.close();return}
       db.onversionchange=()=>db.close();
       resolve(db);
     };
   });
 }
 function transact(db,stores,mode,body){
   return new Promise((resolve,reject)=>{
     let tx,result,problem;
     try{tx=db.transaction(stores,mode,mode==='readwrite'?{durability:'strict'}:undefined)}
     catch(e){reject(e);return}
     const abort=e=>{problem=e;try{tx.abort()}catch(_){}};
     const guarded=fn=>event=>{try{fn(event.target.result)}catch(e){abort(e)}};
     const get=(s,k,fn)=>{const r=tx.objectStore(s).get(k);r.onsuccess=guarded(fn)};
     const put=(s,k,v)=>tx.objectStore(s).put(v,k);
     tx.oncomplete=()=>resolve(result);
     tx.onabort=()=>reject(problem||tx.error||fail('TX_ABORT'));
     tx.onerror=()=>{}; // request error still bubbles and aborts transaction
     try{body({get,put,abort,done:x=>{result=x},tx})}catch(e){abort(e)}
   });
 }
 function seed(db,input){
   const data=copy(input);validateSeed(data);assertJsonLossless(data);
   return transact(db,['meta','profiles','receipts'],'readwrite',({get,put,done})=>{
     get('meta','authority',existing=>{
       if(existing)throw fail('ALREADY_INITIALIZED');
       for(const p of data.profiles)put('profiles',p.profileId,{revision:0,profile:p});
       put('meta','authority',{schema:V,sourceRevision:data.sourceRevision,mode:'synthetic-shadow',epoch:0,phase:'open',freezeId:null,...(data.legacySourceSha256?{legacySourceSha256:data.legacySourceSha256}:{}),...(data.recoveryIssuerJwk?{recoveryIssuerJwk:data.recoveryIssuerJwk}:{})});
       done({initialized:true,count:data.profiles.length});
     });
   });
 }
 function read(db,id){
   if(!validId(id))return Promise.reject(fail('INVALID_ID'));
   return transact(db,['meta','profiles'],'readonly',({get,done})=>{
     get('meta','authority',m=>{
       if(m?.schema!==V||m.mode!=='synthetic-shadow')throw fail('NOT_INITIALIZED');
       get('profiles',id,record=>{if(!record)throw fail('UNKNOWN_PROFILE');checkProfile(record.profile);if(record.profile.profileId!==id||!Number.isSafeInteger(record.revision)||record.revision<0)throw fail('INVALID_PROFILE_RECORD');done(record)});
     });
   });
 }
 // Gate and economic writers share the same IDB transaction scope.
 function checkGate(m){
   if(m?.schema!==V||m.mode!=='synthetic-shadow')throw fail('NOT_INITIALIZED');
   if(!Number.isSafeInteger(m.epoch)||m.epoch<0||!['open','frozen'].includes(m.phase)||
      (m.phase==='open'?m.freezeId!==null:!validId(m.freezeId)))throw fail('INVALID_GATE');
 }
 function gate(db){
   return transact(db,['meta'],'readonly',({get,done})=>get('meta','authority',m=>{checkGate(m);done({epoch:m.epoch,phase:m.phase,freezeId:m.freezeId})}));
 }
 function transition(db,input,{abortBeforeCommit=false}={}){
   const op=copy(input);
   if(!op||!validId(op.id)||!validId(op.freezeId)||!Number.isSafeInteger(op.expectedEpoch)||op.expectedEpoch<0||
     !['freeze','resume'].includes(op.action))return Promise.reject(fail('INVALID_TRANSITION'));
   const fingerprint=JSON.stringify([op.action,op.freezeId,op.expectedEpoch]);
   const key='gate:'+op.id; // distinct from economic receipt keys (validId excludes colon)
   return transact(db,['meta','profiles','receipts'],'readwrite',({get,put,done,abort})=>{
     get('meta','authority',m=>{
       checkGate(m);
       get('receipts',key,old=>{
         if(old){if(old.fingerprint!==fingerprint)throw fail('IDEMPOTENCY_CONFLICT');done({...old,replayed:true});return}
         if(m.epoch!==op.expectedEpoch)throw fail('EPOCH_CONFLICT');
         if(op.action==='freeze'&&m.phase!=='open')throw fail('ALREADY_FROZEN');
         if(op.action==='resume'&&(m.phase!=='frozen'||m.freezeId!==op.freezeId))throw fail('FREEZE_MISMATCH');
         if(!Number.isSafeInteger(m.epoch+1))throw fail('EPOCH_OVERFLOW');
         const next={...m,epoch:m.epoch+1,phase:op.action==='freeze'?'frozen':'open',freezeId:op.action==='freeze'?op.freezeId:null};
         const receipt={fingerprint,epoch:next.epoch,phase:next.phase,freezeId:next.freezeId,activationAllowed:false};
         put('meta','authority',next);put('receipts',key,receipt);
         if(abortBeforeCommit){abort(fail('INJECTED_ABORT'));return}
         done({...receipt,replayed:false});
       });
     });
   });
 }
 // Exact request replay is allowed; the same ID with different content is denied.
 // No receipt pruning: removing receipts without a verified replay fence is unsafe.
 function apply(db,input,{abortBeforeCommit=false}={}){
   const op=copy(input);
   if(!op||!validId(op.id)||!validId(op.profileId)||!Number.isSafeInteger(op.expectedRevision)||op.expectedRevision<0||
       !Number.isSafeInteger(op.expectedEpoch)||op.expectedEpoch<0||!Number.isSafeInteger(op.deltaCoins)||!Number.isSafeInteger(op.deltaXp))return Promise.reject(fail('INVALID_OPERATION'));
   const fingerprint=JSON.stringify([op.profileId,op.expectedRevision,op.expectedEpoch,op.deltaCoins,op.deltaXp]);
   return transact(db,['meta','profiles','receipts'],'readwrite',({get,put,done,abort})=>{
     get('meta','authority',m=>{
       checkGate(m);
       get('receipts',op.id,receipt=>{
         if(receipt){if(receipt.fingerprint!==fingerprint)throw fail('IDEMPOTENCY_CONFLICT');done({...receipt,replayed:true});return}
         if(m.phase!=='open')throw fail('WRITER_FROZEN');
         if(m.epoch!==op.expectedEpoch)throw fail('EPOCH_CONFLICT');
         get('profiles',op.profileId,record=>{
           if(!record)throw fail('UNKNOWN_PROFILE');
           if(record.profile?.profileId!==op.profileId||!Number.isSafeInteger(record.revision)||record.revision<0)throw fail('INVALID_PROFILE_RECORD');
           if(record.archivedAt!==undefined)throw fail('PROFILE_ARCHIVED');
             if(record.revision!==op.expectedRevision)throw fail('REVISION_CONFLICT');
           if(!Number.isSafeInteger(record.revision+1))throw fail('REVISION_OVERFLOW');
           const next=copy(record.profile);
           next.coins+=op.deltaCoins;next.xp+=op.deltaXp;checkProfile(next);
           const revision=record.revision+1;
           const receipt={fingerprint,operationId:op.id,profileId:op.profileId,revision,coins:next.coins,xp:next.xp};
           put('profiles',op.profileId,{...record,revision,profile:next});
           put('receipts',op.id,receipt);
           if(abortBeforeCommit){abort(fail('INJECTED_ABORT'));return}
           done({...receipt,replayed:false});
         });
       });
     });
   });
 }
 // Synthetic typed academic operations. The real v306 draft codec is not mounted here.
 // Draft state, completed-attempt fence and operation receipt share one transaction.
 function academic(db,input,{abortBeforeCommit=false}={}){
   const op=copy(input);
   if(!op||!validId(op.id)||!validId(op.profileId)||!validId(op.attemptId)||
      !Number.isSafeInteger(op.expectedEpoch)||op.expectedEpoch<0||
      !Number.isSafeInteger(op.expectedRevision)||op.expectedRevision<0||
      !['draft','complete'].includes(op.action))return Promise.reject(fail('INVALID_ACADEMIC_OPERATION'));
   if(op.action==='draft'&&(!op.draft||op.draft.schema!==2||op.draft.attemptId!==op.attemptId||
      !Array.isArray(op.draft.fields)||op.draft.fields.some(f=>!f||!validId(f.key)||typeof f.value!=='string')||
      new Set(op.draft.fields.map(f=>f.key)).size!==op.draft.fields.length))return Promise.reject(fail('INVALID_DRAFT'));
   if(op.action==='complete'&&(!Number.isSafeInteger(op.deltaXp)||op.deltaXp<0||
      !Number.isSafeInteger(op.deltaCoins)||op.deltaCoins<0))return Promise.reject(fail('INVALID_COMPLETION'));
   if(op.action==='draft'){try{assertJsonLossless(op.draft)}catch(e){return Promise.reject(e)}}
   const fingerprint=JSON.stringify([op.profileId,op.attemptId,op.action,op.expectedEpoch,op.expectedRevision,
     op.action==='draft'?op.draft:[op.deltaXp,op.deltaCoins]]);
   const key='academic:'+op.id, attemptKey='attempt:'+op.profileId+':'+op.attemptId;
   return transact(db,['meta','profiles','receipts'],'readwrite',({get,put,done,abort})=>{
     get('meta','authority',m=>{
       checkGate(m);
       get('receipts',key,old=>{
         if(old){if(old.fingerprint!==fingerprint)throw fail('IDEMPOTENCY_CONFLICT');done({...old,replayed:true});return}
         if(m.phase!=='open')throw fail('WRITER_FROZEN');
         if(m.epoch!==op.expectedEpoch)throw fail('EPOCH_CONFLICT');
         get('receipts',attemptKey,completed=>{
           if(completed)throw fail('ATTEMPT_ALREADY_COMPLETED');
           get('profiles',op.profileId,record=>{
             if(!record)throw fail('UNKNOWN_PROFILE');
             if(record.profile?.profileId!==op.profileId||!Number.isSafeInteger(record.revision)||record.revision<0)throw fail('INVALID_PROFILE_RECORD');
             if(record.archivedAt!==undefined)throw fail('PROFILE_ARCHIVED');
             if(record.revision!==op.expectedRevision)throw fail('REVISION_CONFLICT');
             if(!Number.isSafeInteger(record.revision+1))throw fail('REVISION_OVERFLOW');
             if(record.draft&&record.draft.attemptId!==op.attemptId)throw fail('ACTIVE_ATTEMPT_CONFLICT');
             const next=copy(record),revision=record.revision+1;
             next.revision=revision;
             if(op.action==='draft')next.draft=op.draft;
             else{
               if(!record.draft)throw fail('NO_ACTIVE_DRAFT');
               next.profile.coins+=op.deltaCoins;next.profile.xp+=op.deltaXp;checkProfile(next.profile);
               delete next.draft;
               put('receipts',attemptKey,{profileId:op.profileId,attemptId:op.attemptId,revision,operationId:op.id});
             }
             const receipt={fingerprint,profileId:op.profileId,attemptId:op.attemptId,revision,action:op.action,coins:next.profile.coins,xp:next.profile.xp};
             put('profiles',op.profileId,next);put('receipts',key,receipt);
             if(abortBeforeCommit){abort(fail('INJECTED_ABORT'));return}
             done({...receipt,replayed:false});
           });
         });
       });
     });
   });
 }
 // Synthetic settings writer: immutable raw JSON, CAS, same global epoch.
 // Raw text preserves unknown legacy settings without guessing their semantics.
 function settings(db,input,{abortBeforeCommit=false}={}){
   const op=copy(input);
   if(!op||!validId(op.id)||!Number.isSafeInteger(op.expectedEpoch)||op.expectedEpoch<0||
      !Number.isSafeInteger(op.expectedRevision)||op.expectedRevision<0||typeof op.raw!=='string')return Promise.reject(fail('INVALID_SETTINGS'));
   try{const parsed=JSON.parse(op.raw);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error()}catch(_){return Promise.reject(fail('INVALID_SETTINGS'))}
   const fingerprint=JSON.stringify([op.expectedEpoch,op.expectedRevision,op.raw]),key='settings:'+op.id;
   return transact(db,['meta','profiles','receipts'],'readwrite',({get,put,done,abort})=>{
     get('meta','authority',m=>{
       checkGate(m);
       get('receipts',key,old=>{
         if(old){if(old.fingerprint!==fingerprint)throw fail('IDEMPOTENCY_CONFLICT');done({...old,replayed:true});return}
         if(m.phase!=='open')throw fail('WRITER_FROZEN');
         if(m.epoch!==op.expectedEpoch)throw fail('EPOCH_CONFLICT');
         get('meta','settings',current=>{
           const rev=current?current.revision:0;
           if(!Number.isSafeInteger(rev)||rev<0||!Number.isSafeInteger(rev+1))throw fail('INVALID_SETTINGS_REVISION');
           if(rev!==op.expectedRevision)throw fail('REVISION_CONFLICT');
           const next={revision:rev+1,raw:op.raw},receipt={fingerprint,revision:next.revision};
           put('meta','settings',next);put('receipts',key,receipt);
           if(abortBeforeCommit){abort(fail('INJECTED_ABORT'));return}
           done({...receipt,replayed:false});
         });
       });
     });
   });
 }
 function readSettings(db){
   return transact(db,['meta'],'readonly',({get,done})=>get('meta','authority',m=>{
     checkGate(m);get('meta','settings',current=>done(current||{revision:0,raw:null}));
   }));
 }
 // Consistent read-only checkpoint of the entire synthetic database. No restore
 // endpoint: a full snapshot may contain stale balances and consumed receipts.
 async function checkpoint(db){
   const payload=await transact(db,['meta','profiles','receipts'],'readonly',({get,done,tx,abort})=>{
     get('meta','authority',m=>{
       checkGate(m);
       const records={meta:[],profiles:[],receipts:[]};
       let pending=3;
       for(const name of Object.keys(records)){
         const req=tx.objectStore(name).openCursor();
         req.onsuccess=()=>{
           try{
             const c=req.result;
             if(c){records[name].push([c.primaryKey,c.value]);c.continue();return}
             if(--pending===0)done({format:'mk306-synthetic-checkpoint-v1',activationAllowed:false,records});
           }catch(e){abort(e)}
         };
       }
     });
   });
   assertJsonLossless(payload);
   const raw=JSON.stringify(payload);
   const sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))].map(x=>x.toString(16).padStart(2,'0')).join('');
   return {raw,sha256};
 }
 async function inspectCheckpoint(input){
   const data=copy(input);
   if(!data||typeof data.raw!=='string'||typeof data.sha256!=='string'||!/^[a-f0-9]{64}$/.test(data.sha256))throw fail('INVALID_CHECKPOINT');
   const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data.raw)))].map(x=>x.toString(16).padStart(2,'0')).join('');
   if(hash!==data.sha256)throw fail('CHECKPOINT_DIGEST_MISMATCH');
   let p;try{p=JSON.parse(data.raw)}catch(_){throw fail('INVALID_CHECKPOINT')}
   if(p?.format!=='mk306-synthetic-checkpoint-v1'||p.activationAllowed!==false||!p.records||
      Object.keys(p.records).sort().join(',')!=='meta,profiles,receipts')throw fail('INVALID_CHECKPOINT');
   for(const name of ['meta','profiles','receipts']){
     const rows=p.records[name];
     if(!Array.isArray(rows)||rows.some(r=>!Array.isArray(r)||r.length!==2||typeof r[0]!=='string')||
        new Set(rows.map(r=>r[0])).size!==rows.length)throw fail('INVALID_CHECKPOINT');
   }
   const m=new Map(p.records.meta);checkGate(m.get('authority'));
   for(const [id,r] of p.records.profiles){
     if(!r||r.profile?.profileId!==id||!Number.isSafeInteger(r.revision)||r.revision<0)throw fail('INVALID_CHECKPOINT');
     checkProfile(r.profile);
   }
   // Integrity, not authenticity or compatibility with current state.
   return {activationAllowed:false,restoreAllowed:false,profiles:p.records.profiles.length,receipts:p.records.receipts.length,reason:'RECOVERY_RECONCILIATION_REQUIRED'};
 }
 // Recovery preview only: compare a validated incoming checkpoint against a
 // consistent current snapshot. Never replace balances, receipts or drafts.
 // Neither an unkeyed digest nor matching revisions proves authenticity.
 async function planRecovery(db,input){
   const incoming=copy(input);
   await inspectCheckpoint(incoming);
   const current=await checkpoint(db);
   const candidate=JSON.parse(incoming.raw).records,live=JSON.parse(current.raw).records;
   const difference=(left,right)=>{
     const l=new Map(left),r=new Map(right),onlyIncoming=[],onlyCurrent=[],changed=[],same=[];
     for(const [key,value] of l){
       if(!r.has(key))onlyIncoming.push(key);
       else if(JSON.stringify(value)!==JSON.stringify(r.get(key)))changed.push(key);
       else same.push(key);
     }
     for(const key of r.keys())if(!l.has(key))onlyCurrent.push(key);
     return {onlyIncoming,onlyCurrent,changed,same};
   };
   const meta=difference(candidate.meta,live.meta),profiles=difference(candidate.profiles,live.profiles),
     receipts=difference(candidate.receipts,live.receipts);
   const left=new Map(candidate.profiles),right=new Map(live.profiles);
   const revisionConflicts=profiles.changed.map(id=>{
     const incomingRevision=left.get(id).revision,currentRevision=right.get(id).revision;
     return {id,incomingRevision,currentRevision,relation:incomingRevision<currentRevision?'older':incomingRevision>currentRevision?'newer':'same_revision_different_content'};
   });
   const incomingGate=new Map(candidate.meta).get('authority'),currentGate=new Map(live.meta).get('authority');
   const exact=incoming.sha256===current.sha256;
   return {incomingDigest:incoming.sha256,currentDigest:current.sha256,exact,meta,profiles,receipts,revisionConflicts,
    epoch:{incoming:incomingGate.epoch,current:currentGate.epoch},
    restoreAllowed:false,activationAllowed:false,automaticMerge:false,
    reason:exact?'IDENTICAL_EVIDENCE_NO_MUTATION':'RECOVERY_RECONCILIATION_REQUIRED'};
 }
 // The isolated legacy UI binds its reviewed synchronous domain reducer once.
 // This is a trusted-code boundary, not protection against arbitrary same-origin JS.
 // No legacy storage calls, rendering, promises or acknowledgement inside the reducer.
 function bindRuntime(db,reduce){
   if(typeof reduce!=='function')throw fail('INVALID_RUNTIME_REDUCER');
   return function command(input,{abortBeforeCommit=false}={}){
     const op=copy(input);
     if(!op||!validId(op.id)||!validId(op.profileId)||!Number.isSafeInteger(op.expectedEpoch)||op.expectedEpoch<0||
       !Number.isSafeInteger(op.expectedRevision)||op.expectedRevision<0||
       !['chest.open','draft.capture','shop.buy','shop.equip','shop.sellChest','quest.claim','stage.complete','learning.start','learning.check','learning.next','learning.skip','quick.start','quick.check','quick.next','quick.finish'].includes(op.type))return Promise.reject(fail('INVALID_RUNTIME_COMMAND'));
     try{assertJsonLossless(op.payload)}catch(e){return Promise.reject(e)}
     const fingerprint=JSON.stringify([op.profileId,op.expectedEpoch,op.expectedRevision,op.type,op.payload]);
     const key='runtime:'+op.id;
     return transact(db,['meta','profiles','receipts'],'readwrite',({get,put,done,abort})=>{
       get('meta','authority',m=>{
         checkGate(m);
         get('receipts',key,old=>{
           if(old){if(old.fingerprint!==fingerprint)throw fail('IDEMPOTENCY_CONFLICT');done({...old,replayed:true});return}
           if(m.phase!=='open')throw fail('WRITER_FROZEN');
           if(m.epoch!==op.expectedEpoch)throw fail('EPOCH_CONFLICT');
           get('profiles',op.profileId,record=>{
             if(!record||record.profile?.profileId!==op.profileId||!Number.isSafeInteger(record.revision)||record.revision<0)throw fail('INVALID_PROFILE_RECORD');
             if(record.archivedAt!==undefined)throw fail('PROFILE_ARCHIVED');
             if(record.revision!==op.expectedRevision)throw fail('REVISION_CONFLICT');
             if(!Number.isSafeInteger(record.revision+1))throw fail('REVISION_OVERFLOW');
             const attemptId=op.type==='stage.complete'||op.type.startsWith('learning.')||op.type.startsWith('quick.')?op.payload.attemptId:op.type==='draft.capture'?op.payload.draft?.attemptId:null;
             if(attemptId!==null&&(typeof attemptId!=='string'||!attemptId||attemptId.length>128))throw fail('INVALID_ATTEMPT_ID');
             const attemptKey=attemptId===null?null:'attempt:'+op.profileId+':'+attemptId;
             const applyCommand=()=>{
             const candidate=reduce(copy(record),copy(op));
             if(!candidate||!candidate.record||!candidate.result||typeof candidate.then==='function')throw fail('INVALID_RUNTIME_RESULT');
             const next=candidate.record;next.revision=record.revision+1;
             if(next.profile?.profileId!==op.profileId)throw fail('IDENTITY_CHANGE');
             checkProfile(next.profile);
             try{assertJsonLossless(next,new Set(),'record');assertJsonLossless(candidate.result,new Set(),'result')}
             catch(e){if(e.code==='NON_JSON_VALUE')console.error('V306_JSON_REJECTION',JSON.stringify({type:op.type,path:e.jsonPath,reason:e.jsonReason}));throw e}
             const receipt={fingerprint,operationId:op.id,profileId:op.profileId,revision:next.revision,type:op.type,result:candidate.result};
             put('profiles',op.profileId,next);put('receipts',key,receipt);
             if(op.type==='stage.complete'||op.type==='quick.finish')put('receipts',attemptKey,{profileId:op.profileId,attemptId,revision:next.revision,operationId:op.id});
             if(abortBeforeCommit){abort(fail('INJECTED_ABORT'));return}
             done({...receipt,replayed:false});
             };
             if(attemptKey)get('receipts',attemptKey,completed=>{if(completed)throw fail('ATTEMPT_ALREADY_COMPLETED');applyCommand()});
             else applyCommand();
           });
         });
       });
     });
   };
 }
 // Synthetic, narrowly scoped recovery. A key pinned at explicit test
 // initialization is trusted; a checkpoint cannot supply its own issuer.
 // No restoration of balances, inventory, progress, metadata or existing drafts.
 async function recoverDraft(db,raw,signature,{abortBeforeCommit=false}={}){
   if(typeof raw!=='string'||raw.length>8*1024*1024||typeof signature!=='string'||!/^[a-f0-9]{128}$/.test(signature))throw fail('INVALID_RECOVERY_GRANT');
   let grant;try{grant=JSON.parse(raw)}catch(_){throw fail('INVALID_RECOVERY_GRANT')}
   if(!grant||grant.format!=='mk306-synthetic-draft-grant-v1'||!validId(grant.operationId)||!validId(grant.profileId)||!validId(grant.freezeId)||
      typeof grant.attemptId!=='string'||!grant.attemptId||grant.attemptId.length>128||
      !Number.isSafeInteger(grant.expectedEpoch)||grant.expectedEpoch<0||!Number.isSafeInteger(grant.expectedRevision)||grant.expectedRevision<0||
      !Number.isSafeInteger(grant.issuedAt)||!Number.isSafeInteger(grant.expiresAt)||grant.expiresAt<=grant.issuedAt||grant.expiresAt-grant.issuedAt>300000||
      Object.keys(grant).sort().join(',')!=='attemptId,draft,expectedEpoch,expectedRevision,expiresAt,format,freezeId,issuedAt,operationId,profileId')throw fail('INVALID_RECOVERY_GRANT');
   const d=grant.draft;
   if(!d||d.schema!==2||d.profileId!==grant.profileId||d.attemptId!==grant.attemptId||d.mode!=='block'||
      d.values?.block?.attemptId!==grant.attemptId||!Array.isArray(d.view?.fields))throw fail('INVALID_RECOVERY_DRAFT');
   assertJsonLossless(grant);
   const pinned=await transact(db,['meta'],'readonly',({get,done})=>get('meta','authority',m=>{
     checkGate(m);if(!validRecoveryKey(m.recoveryIssuerJwk))throw fail('RECOVERY_ISSUER_UNAVAILABLE');done(m.recoveryIssuerJwk);
   }));
   const key=await crypto.subtle.importKey('jwk',pinned,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
   const sig=Uint8Array.from(signature.match(/../g),x=>parseInt(x,16));
   if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,sig,new TextEncoder().encode(raw)))throw fail('RECOVERY_SIGNATURE_INVALID');
   const receiptKey='recovery:'+grant.operationId;
   return transact(db,['meta','profiles','receipts'],'readwrite',({get,put,done,abort})=>{
     get('meta','authority',m=>{
       checkGate(m);
       if(JSON.stringify(m.recoveryIssuerJwk)!==JSON.stringify(pinned))throw fail('RECOVERY_ISSUER_CHANGED');
       get('receipts',receiptKey,old=>{
         if(old){if(old.fingerprint!==raw)throw fail('IDEMPOTENCY_CONFLICT');done({...old,replayed:true});return}
         if(m.phase!=='frozen'||m.epoch!==grant.expectedEpoch||m.freezeId!==grant.freezeId)throw fail('RECOVERY_FENCE_MISMATCH');
         const now=Date.now();if(now<grant.issuedAt||now>=grant.expiresAt)throw fail('RECOVERY_GRANT_EXPIRED');
         get('profiles',grant.profileId,record=>{
           if(!record||record.profile?.profileId!==grant.profileId||!Number.isSafeInteger(record.revision)||record.revision<0)throw fail('INVALID_PROFILE_RECORD');
           if(record.archivedAt!==undefined)throw fail('PROFILE_ARCHIVED');
           if(record.revision!==grant.expectedRevision)throw fail('REVISION_CONFLICT');
           if(record.draft!==undefined)throw fail('RECOVERY_DRAFT_ALREADY_EXISTS');
           if(record.profile.activeAttempt?.id!==grant.attemptId||
              (record.profile.attemptHistory||[]).some(r=>String(r.id)===grant.attemptId&&['finished','abandoned'].includes(r.status)))throw fail('RECOVERY_ATTEMPT_NOT_ACTIVE');
           get('receipts','attempt:'+grant.profileId+':'+grant.attemptId,completed=>{
             if(completed)throw fail('ATTEMPT_ALREADY_COMPLETED');
             if(!Number.isSafeInteger(record.revision+1))throw fail('REVISION_OVERFLOW');
             const next={...record,revision:record.revision+1,draft:copy(d)};
             const receipt={fingerprint:raw,operationId:grant.operationId,profileId:grant.profileId,attemptId:grant.attemptId,revision:next.revision,type:'draft.recover',activationAllowed:false};
             put('profiles',grant.profileId,next);put('receipts',receiptKey,receipt);
             if(abortBeforeCommit){abort(fail('INJECTED_ABORT'));return}
             done({...receipt,replayed:false});
           });
         });
       });
     });
   });
 }
 // Synthetic runtime directory. Scan within the same transaction as the
 // write; neither stale UI names nor localStorage can reserve an identity.
 const validRuntimeName=name=>typeof name==='string'&&name.length>0&&name.length<=100&&name===name.trim()&&
   !Object.hasOwn(Object.prototype,name)&&name!=='prototype';
 function directoryRows(tx,abort,done){
   const rows=[],ids=new Set(),names=new Set(),req=tx.objectStore('profiles').openCursor();
   req.onsuccess=()=>{
     try{
       const cursor=req.result;
       if(!cursor){done(rows);return}
       const r=cursor.value,id=cursor.primaryKey,name=r?.profile?.mk306SyntheticName;
       if(!r||!validId(id)||r.profile?.profileId!==id||!Number.isSafeInteger(r.revision)||r.revision<0||
          !validRuntimeName(name)||ids.has(id)||names.has(name))throw fail('INVALID_RUNTIME_DIRECTORY');
       checkProfile(r.profile);ids.add(id);
       if(r.archivedAt!==undefined&&(!Number.isSafeInteger(r.archivedAt)||r.archivedAt<=0))throw fail('INVALID_ARCHIVE_MARKER');
       names.add(name);rows.push([id,r]);cursor.continue();
     }catch(e){abort(e)}
   };
 }
 function runtimeDirectory(db){
   return transact(db,['meta','profiles'],'readonly',({get,tx,done,abort})=>get('meta','authority',m=>{
     checkGate(m);directoryRows(tx,abort,done);
   }));
 }
 function bindProfileLifecycle(db,reduce){
   if(typeof reduce!=='function')throw fail('INVALID_RUNTIME_REDUCER');
   return function command(input,{abortBeforeCommit=false}={}){
     const op=copy(input);
     if(!op||!validId(op.id)||!validId(op.profileId)||!validRuntimeName(op.name)||!['create','rename','archive','unarchive'].includes(op.action)||
        !Number.isSafeInteger(op.expectedEpoch)||op.expectedEpoch<0||
        (op.action==='create'?op.expectedRevision!==null:!Number.isSafeInteger(op.expectedRevision)||op.expectedRevision<0)||
        typeof op.style!=='string')return Promise.reject(fail('INVALID_PROFILE_COMMAND'));
     const fingerprint=JSON.stringify([op.action,op.profileId,op.name,op.style,op.expectedEpoch,op.expectedRevision]),key='profile:'+op.id;
     return transact(db,['meta','profiles','receipts'],'readwrite',({get,put,done,abort,tx})=>get('meta','authority',m=>{
       checkGate(m);get('receipts',key,old=>{
         if(old){if(old.fingerprint!==fingerprint)throw fail('IDEMPOTENCY_CONFLICT');done({...old,replayed:true});return}
         if(m.phase!=='open')throw fail('WRITER_FROZEN');
         if(m.epoch!==op.expectedEpoch)throw fail('EPOCH_CONFLICT');
         directoryRows(tx,abort,rows=>{
           const old=rows.find(([id])=>id===op.profileId)?.[1];
           if(rows.some(([id,r])=>id!==op.profileId&&r.profile.mk306SyntheticName===op.name))throw fail('PROFILE_NAME_TAKEN');
           if(op.action==='create'&&old)throw fail('PROFILE_ID_TAKEN');
           if(op.action!=='create'&&(!old||old.revision!==op.expectedRevision))throw fail('REVISION_CONFLICT');
           if(op.action==='unarchive'){if(old?.archivedAt===undefined||old.profile.mk306SyntheticName!==op.name)throw fail('UNARCHIVE_NOT_ALLOWED')}
           else if(old?.archivedAt!==undefined)throw fail('PROFILE_ARCHIVED');
           if(op.action==='archive'&&(old.profile.mk306SyntheticName!==op.name||rows.filter(([,r])=>r.archivedAt===undefined).length<=1))throw fail('ARCHIVE_NOT_ALLOWED');
           if(old&&(old.draft||old.profile.activeAttempt))throw fail('ACTIVE_ATTEMPT_CONFLICT');
           const next=op.action==='archive'?{...copy(old),archivedAt:Date.now()}:op.action==='unarchive'?copy(old):reduce(old?copy(old):null,copy(op));
           if(op.action==='unarchive')delete next.archivedAt;
           if(!next||typeof next.then==='function'||next.profile?.profileId!==op.profileId||next.profile.mk306SyntheticName!==op.name)throw fail('INVALID_PROFILE_RESULT');
           checkProfile(next.profile);next.revision=old?old.revision+1:0;
           if(!Number.isSafeInteger(next.revision))throw fail('REVISION_OVERFLOW');
           assertJsonLossless(next);
           const receipt={fingerprint,operationId:op.id,profileId:op.profileId,revision:next.revision,type:'profile.'+op.action,name:op.name};
           put('profiles',op.profileId,next);put('receipts',key,receipt);
           if(abortBeforeCommit){abort(fail('INJECTED_ABORT'));return}
           done({...receipt,replayed:false});
         });
       });
     }));
   };
 }
 window.mk306SyntheticIdb=Object.freeze({open,seed,read,apply,gate,transition,academic,settings,readSettings,checkpoint,inspectCheckpoint,planRecovery,bindRuntime,recoverDraft,runtimeDirectory,bindProfileLifecycle});
})();
