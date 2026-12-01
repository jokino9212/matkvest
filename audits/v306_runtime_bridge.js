/* Materialized only into an isolated synthetic loopback copy of actual v306.
 * This is a partial integration, not a cutover. No live source import.
 * All unsupported legacy writes fail closed after explicit activation.
 */
(() => {
 'use strict';
 if(location.hostname!=='127.0.0.1'||location.protocol!=='http:'||
    new URLSearchParams(location.search).get('mk306_runtime')!=='synthetic'||
    sessionStorage.getItem('mk306_runtime_fixture')!=='synthetic')return;
 const api=window.mk306SyntheticIdb,clone=x=>structuredClone(x);
 const fail=code=>Object.assign(new Error(code),{code});
 let db,commit,profileCommit,active=false,blocked=false,epoch=null,selected=null,tail=Promise.resolve(),lastError=null,legacyAttempts=0,source=null,sequence=0,lastCommitted=null;
 const cache=new Map(),names=new Map(),pending=new Map();
 const rawSource=()=>JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]));
 const authorityName='matkvest-v306-idb-synthetic-audit-v1';
 const digest=async raw=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))].map(x=>x.toString(16).padStart(2,'0')).join('');
 const deny=()=>{legacyAttempts++;throw fail('LEGACY_WRITE_DISABLED_IN_SYNTHETIC_RUNTIME')};
 function assertSource(){
   if(!active||blocked)throw fail('RUNTIME_BLOCKED');
   if(rawSource()!==source){blocked=true;throw fail('HISTORICAL_SOURCE_CHANGED')}
 }
 function project(id){
   const rec=cache.get(id);if(!rec)throw fail('UNKNOWN_PROFILE');
   const next=Object.create(null);
   for(const [key,name] of names)next[name]=clone(cache.get(key).profile);
   profiles=next;currentProfile=names.get(id);state={...EMPTY_STATE,...clone(rec.profile)};
   mk305LocalProfiles=clone(next);selected=id;
 }
 // Use the real v306 chest rules and catalog helpers, without the legacy
 // synchronous save/reveal boundary. No UI effect until transaction complete.
 function reduce(record,op){
   const p=record.profile;
   if(op.type==='draft.capture'){
     const d=op.payload.draft;
     if(!d||d.schema!==2||d.profileId!==p.profileId||typeof d.attemptId!=='string'||!d.attemptId||
        !['block','quick'].includes(d.mode)||!d.values||typeof d.values!=='object')throw fail('INVALID_LEGACY_DRAFT');
     if(record.draft&&record.draft.attemptId!==d.attemptId)throw fail('ACTIVE_ATTEMPT_CONFLICT');
     if(Array.isArray(p.attemptHistory)&&p.attemptHistory.some(r=>String(r.id)===d.attemptId&&r.status==='finished'))throw fail('ATTEMPT_ALREADY_COMPLETED');
     record.draft=clone(d);return {record,result:{attemptId:d.attemptId,updatedAt:d.updatedAt}};
   }
   if(op.type==='stage.complete'){
     const a=p.activeAttempt,attemptId=op.payload.attemptId;
     if(Object.keys(op.payload).join(',')!=='attemptId'||!a||a.id!==attemptId||a.kind!=='g5quiz'||a.grade!==5||
       !['active','finishing'].includes(a.status)||!Number.isInteger(a.stageIndex)||a.stageIndex<0||a.stageIndex>2||
       !Number.isInteger(a.total)||a.total<=0||a.done!==a.total||!Array.isArray(a.items)||a.items.length!==a.total||a.currentItem)
       throw fail('STAGE_NOT_READY');
     const stage=STAGES[a.stageIndex];
     if(!stage||a.total!==stage.count||a.items.some(x=>!x.itemId||typeof x.finalCorrect!=='boolean'||typeof x.firstTry!=='boolean')||
       new Set(a.items.map(x=>x.itemId)).size!==a.total)throw fail('INVALID_STAGE_RESULTS');
     const correct=a.items.filter(x=>x.finalCorrect&&x.firstTry&&!x.skipped).length,corrected=a.items.filter(x=>x.finalCorrect&&!x.firstTry&&!x.skipped).length;
     if(a.correct!==correct)throw fail('INVALID_STAGE_SCORE');
     if(record.draft&&record.draft.attemptId!==attemptId)throw fail('ACTIVE_ATTEMPT_CONFLICT');
     if((p.attemptHistory||[]).some(x=>x.id===attemptId))throw fail('ATTEMPT_ALREADY_COMPLETED');
     const key=courseKey(a.key);
     p.courseProgress=p.courseProgress||{};
     const progress=p.courseProgress[key]||(p.courseProgress[key]={best:[0,0,0],bonus:[false,false,false]});
     if(!Array.isArray(progress.best)||!Array.isArray(progress.bonus))throw fail('INVALID_STAGE_PROGRESS');
     progress.best[a.stageIndex]=Math.max(Number(progress.best[a.stageIndex]||0),correct);
     const passedWithCorrection=stage.needWithCorrection!==undefined&&correct===stage.needWithCorrection&&corrected>0;
     const passed=correct>=stage.need||passedWithCorrection;
     if(passedWithCorrection)progress.masterPassedWithCorrection=true;
     let bonusXP=0,bonusCoins=0;
     if(passed&&!progress.bonus[a.stageIndex]){bonusXP=[10,20,30][a.stageIndex];bonusCoins=[5,8,12][a.stageIndex];progress.bonus[a.stageIndex]=true;p.xp+=bonusXP;p.coins+=bonusCoins}
     const ratio=correct/a.total,stars=ratio>=1?3:ratio>=.8?2:ratio>=.6?1:0;
     const {currentItem,...rest}=a,finished={...rest,endedAt:Date.now(),passed,stars,status:'finished'};
     p.attemptHistory=[finished,...(p.attemptHistory||[])].slice(0,50);p.activeAttempt=null;
     recordQuestEvent({type:'blockFinished',kind:a.kind,key:a.key,grade:a.grade,stageIndex:a.stageIndex,passed,stars,total:a.total,ordinaryStage:true,at:finished.endedAt},p);
     delete record.draft;ensureProfileIdentity(p,{touch:true});
     return {record,result:{attemptId,passed,stars,correct,total:a.total,bonusXP,bonusCoins,stageName:stage.name,firstTry:correct,corrected,skipped:a.items.filter(x=>x.skipped).length,wrong:a.items.filter(x=>!x.finalCorrect&&!x.skipped).length}};
   }
   if(op.type==='quest.claim'){
     const {instanceId}=op.payload;
     if(Object.keys(op.payload).join(',')!=='instanceId'||typeof instanceId!=='string'||!instanceId)throw fail('INVALID_QUEST');
     normalizeQuestState(p);
     const qs=p.quests,q=qs.active.find(x=>x.id===instanceId);
     if(!q||q.status!=='completed'||q.claimed||qs.history.some(x=>x.id===instanceId&&x.claimed))throw fail('QUEST_NOT_CLAIMABLE');
     const coins=Number(q.reward?.coins||0),xp=Number(q.reward?.xp||0);
     if(!Number.isSafeInteger(coins)||coins<0||!Number.isSafeInteger(xp)||xp<0)throw fail('INVALID_QUEST_REWARD');
     q.claimed=true;q.claimedAt=Date.now();p.coins+=coins;p.xp+=xp;
     questPushRecent(qs,q.templateId);qs.history.unshift({...clone(q),status:'completed',claimed:true});
     qs.history=qs.history.slice(0,QUEST_HISTORY_LIMIT);qs.active=qs.active.filter(x=>x.id!==instanceId);
     qs.claimsSinceReset=Number(qs.claimsSinceReset||0)+1;
     if(qs.claimsSinceReset>=3){qs.claimsSinceReset=0;qs.rerollUsed=false}
     const template=questTemplate(q.templateId),replacement=generateQuest(p,[q.templateId],template?.slot||null,[template?.family].filter(Boolean));
     if(replacement)qs.active.push(replacement);
     ensureProfileIdentity(p,{touch:true});return {record,result:{instanceId,coins,xp,coinsAfter:p.coins,xpAfter:p.xp}};
   }
   if(op.type.startsWith('shop.')){
     // Supported categories only; stickers/collector achievement and badge
     // toggling remain blocked until their additional lifecycle is integrated.
     const {type,id}=op.payload;
     const slots={avatars:'avatar',frames:'frame',pets:'pet',titles:'title',backgrounds:'background',accessories:'accessory',effects:'effect'};
     if(Object.keys(op.payload).sort().join(',')!=='id,type'||typeof type!=='string'||!Object.hasOwn(SHOP_CATALOG,type)||!Array.isArray(SHOP_CATALOG[type])||typeof id!=='string'||(op.type!=='shop.sellChest'&&!Object.hasOwn(slots,type)))throw fail('UNSUPPORTED_SHOP_ITEM');
     normalizeProfileShopData(p,{syncRewards:false});mk861NormalizeChestProfile(p);mk865NormalizeSaleProfile(p);
     const item=catalogItem(type,id),owned=p.inventory[type]?.includes(id);
     if(!item||item.retiredPet||type==='avatars'&&mk873IsArchivedAvatar(id))throw fail('UNAVAILABLE_ITEM');
     if(op.type==='shop.buy'){
       if(owned||item.rewardOnly||!Number.isSafeInteger(item.price)||item.price<=0)throw fail('ITEM_NOT_PURCHASABLE');
       if(levelFor(p.xp)<item.level)throw fail('LEVEL_REQUIRED');
       if(p.coins<item.price)throw fail('INSUFFICIENT_COINS');
       const ever=mk865WasEverOwned(p,type,id),old=mk865Acquisition(p,type,id);
       p.coins-=item.price;p.inventory[type]=[...(p.inventory[type]||[]),id];
       p.shopStats.spent+=item.price;if(!ever)p.shopStats.purchases++;
       mk865SetAcquisition(p,type,id,'store',item.price,Math.max(Date.now(),Number(old?.purchaseTimestamp||0)+1,Number(old?.soldTimestamp||0)+1),{soldTimestamp:null,lastRefundRate:null,lastRefundCoins:null});
       p.equipped[slots[type]]=id;
     }else if(op.type==='shop.equip'){
       if(!owned)throw fail('ITEM_NOT_OWNED');
       p.equipped[slots[type]]=id;
     }else if(op.type==='shop.sellChest'){
       if(!owned)throw fail('ITEM_NOT_OWNED');
       const e=mk865SellEligibility(type,id,p);
       if(!e.ok||!e.chest)throw fail('CHEST_SALE_NOT_ELIGIBLE');
       const key=mk865ItemKey(type,id),refund=e.refundNow,soldAt=Math.max(Date.now(),Number(e.acq.purchaseTimestamp||0));
       if(!Number.isSafeInteger(refund)||refund<0)throw fail('INVALID_REFUND');
       p.inventory[type]=p.inventory[type].filter(x=>x!==id);mk865FallbackAfterSale(type,id,p);
       p.coins+=refund;p.shopStats.sales=Number(p.shopStats.sales||0)+1;p.shopStats.refundedCoins=Number(p.shopStats.refundedCoins||0)+refund;
       const rec=p.acquisitionMetadata[key];rec.soldTimestamp=soldAt;rec.lastRefundRate=0.5;rec.lastRefundCoins=refund;
       const sale={transactionId:'chest-sale:'+key+':'+rec.purchaseTimestamp,type,id,itemName:e.item.name,source:'chest',paidPrice:0,referencePrice:e.referencePrice,purchaseTimestamp:rec.purchaseTimestamp,soldAt,refundRate:0.5,refundCoins:refund};
       p.saleHistory=[...(p.saleHistory||[]),sale].slice(-MK865_SALE_HISTORY_LIMIT);
       mk865RememberEverOwned(p,type,id);ensureProfileIdentity(p,{touch:true});
       return {record,result:{...sale,coinsAfter:p.coins}};
     }else throw fail('UNINTEGRATED_RUNTIME_COMMAND');
     ensureProfileIdentity(p,{touch:true});
     return {record,result:{type,id,coinsAfter:p.coins}};
   }
   if(op.type!=='chest.open')throw fail('UNINTEGRATED_RUNTIME_COMMAND');
   if(Object.keys(op.payload).length)throw fail('INVALID_CHEST_PAYLOAD');
   normalizeProfileShopData(p,{syncRewards:false});mk861NormalizeChestProfile(p);
   if(MK861_POOL_VALIDATION_ERRORS.length)throw fail('INVALID_CHEST_POOL');
   if(mk861ChestCollectionComplete(p))throw fail('CHEST_COLLECTION_COMPLETE');
   if(Number(p.coins||0)<MK861_CHEST_PRICE)throw fail('INSUFFICIENT_COINS');
   const rarity=mk861RollRarity(p.chestPity),picked=mk861PickArray(mk861UnownedEntries(p,rarity));
   const compensation=!picked,compensationCoins=compensation?MK861_CHEST_COMPENSATION[rarity]:0;
   const bonusXp=picked?MK305_CHEST_XP[rarity]:0;
   p.xp=Number(p.xp||0)+bonusXp;p.chestStats.bonusXp+=bonusXp;
   p.coins=Number(p.coins||0)-MK861_CHEST_PRICE+compensationCoins;
   if(picked){
     p.inventory[picked.type]=Array.isArray(p.inventory[picked.type])?p.inventory[picked.type]:[];
     if(!p.inventory[picked.type].includes(picked.item.id))p.inventory[picked.type].push(picked.item.id);
     if(!p.chestOwnedIds.includes(picked.item.id))p.chestOwnedIds.push(picked.item.id);
     mk865SetAcquisition(p,picked.type,picked.item.id,'chest',0,Date.now());
   }
   p.chestPity=mk861NextPity(p.chestPity,rarity);
   p.chestStats.totalOpened++;
   if(rarity==='rare')p.chestStats.rareCount++;else if(rarity==='epic')p.chestStats.epicCount++;else p.chestStats.legendaryCount++;
   p.chestStats.compensationCoins+=compensationCoins;p.chestStats.lastOpenedAt=Date.now();
   const h={transactionId:'chest:'+crypto.randomUUID(),rarity,rewardId:picked?.item?.id||null,type:picked?.type||null,timestamp:p.chestStats.lastOpenedAt,compensation,compensationCoins,bonusXp};
   p.chestHistory=[...(p.chestHistory||[]),h].slice(-MK861_CHEST_HISTORY_LIMIT);
   normalizeProfileShopData(p,{syncRewards:false});mk861NormalizeChestProfile(p);ensureProfileIdentity(p,{touch:true});
   return {record,result:{...h,coinsAfter:p.coins,pity:clone(p.chestPity)}};
 }
 function enqueue(id,type,payload){
   const captured=clone(payload),operationId='runtime_'+crypto.randomUUID(),n=++sequence;
   const promise=tail.then(async()=>{
     assertSource();
     const rec=cache.get(id);if(!rec)throw fail('UNKNOWN_PROFILE');
     const receipt=await commit({id:operationId,profileId:id,expectedEpoch:epoch,expectedRevision:rec.revision,type,payload:captured});
     // IDB transaction complete is the sole commit boundary. A subsequent
     // projection/renderer failure cannot turn this durable receipt into null.
     lastCommitted=clone(receipt);
     if(type==='draft.capture'&&pending.get(id)?.sequence===n)pending.delete(id);
     try{
       const latest=await api.read(db,id);cache.set(id,latest);
       if(selected===id&&type!=='draft.capture')project(id);
       if(rawSource()!==source){blocked=true;lastError='HISTORICAL_SOURCE_CHANGED'}
       else lastError=null;
     }catch(e){blocked=true;lastError='COMMITTED_PROJECTION_FAILED';}
     return receipt;
   });
   tail=promise.then(()=>true,e=>{lastError=e.code||e.name||String(e);return false});
   return {promise,n};
 }
 function captureDraft(d){
   if(!active)return false;
   if(d.profileId!==selected){lastError='DRAFT_PROFILE_MISMATCH';return false}
   const {promise,n}=enqueue(selected,'draft.capture',{draft:d});
   pending.set(selected,{sequence:n,draft:clone(d)});
   promise.catch(()=>{});
   // Legacy synchronous callers must not mistake a queued IDB write for durability.
   return false;
 }
 function readDraft(id){return cache.has(id)&&cache.get(id).draft?clone(cache.get(id).draft):null}
 async function openChest(){
   if(!active||MK861_CHEST_TRANSACTION_LOCK)return null;
   MK861_CHEST_TRANSACTION_LOCK=true;
   try{
     const id=selected,{promise}=enqueue(id,'chest.open',{}),receipt=await promise;
     const r=receipt.result;
     const result={...r,item:r.rewardId?catalogItem(r.type,r.rewardId):null,committed:true,operationId:receipt.operationId};
     if(selected!==id||blocked){MK861_CHEST_TRANSACTION_LOCK=false;return {...result,presentationPending:true}}
     try{
       MK861_PENDING_REVEAL=result;
       stats();if(typeof mk861ShowReveal==='function')mk861ShowReveal(result);else MK861_CHEST_TRANSACTION_LOCK=false;
       return result;
     }catch(e){
       blocked=true;lastError='COMMITTED_RENDER_FAILED';MK861_CHEST_TRANSACTION_LOCK=false;
       return {...result,presentationPending:true};
     }
   }catch(e){lastError=e.code||e.name||String(e);MK861_CHEST_TRANSACTION_LOCK=false;return null}
 }
 async function completeLearningStage(){
   if(!active||!blockSession||blockSession.kind!=='g5quiz'||blockSession.customStage)return null;
   const owner=selected,attemptId=blockSession.attemptId;
   try{
     if(blockSession.done!==blockSession.total)throw fail('STAGE_NOT_READY');
     const {promise}=enqueue(owner,'stage.complete',{attemptId}),receipt=await promise;
     const result={...receipt.result,committed:true,operationId:receipt.operationId};
     if(selected!==owner||blocked)return {...result,presentationPending:true};
     try{
       blockSession.reportId=attemptId;blockSession.finished=true;
       stats();renderTopics();
       // Starting another attempt remains disabled until its writer is integrated.
       showVueResult('mountStageResult',{title:result.stageName+' завершена',stars:result.stars,correct:result.correct,total:result.total,firstTry:result.firstTry,corrected:result.corrected,wrong:result.wrong,skipped:result.skipped,message:result.passed?'Этап пройден.':'Этап завершён.',bonusXP:result.bonusXP,bonusCoins:result.bonusCoins},attemptId,{repeat:null,next:null});
       return result;
     }catch(e){blocked=true;lastError='COMMITTED_RENDER_FAILED';return {...result,presentationPending:true}}
   }catch(e){lastError=e.code||e.name||String(e);return null}
 }
 async function claimLearningQuest(instanceId){
   if(!active)return null;const owner=selected;
   try{
     if(mk872HasActiveLearning())throw fail('ACTIVE_LESSON');
     const {promise}=enqueue(owner,'quest.claim',{instanceId}),receipt=await promise;
     const result={...receipt.result,committed:true,operationId:receipt.operationId};
     if(selected!==owner||blocked)return {...result,presentationPending:true};
     try{stats();rewardPop('Квест выполнен: +'+result.coins+' 🪙');openQuests();return result}
     catch(e){blocked=true;lastError='COMMITTED_RENDER_FAILED';return {...result,presentationPending:true}}
   }catch(e){lastError=e.code||e.name||String(e);return null}
 }
 async function shopCommand(command,type,id,options={}){
   if(!active)return null;
   const owner=selected;
   try{
     if(mk872HasActiveLearning())throw fail('ACTIVE_LESSON');
     const {promise}=enqueue(owner,command,{type,id}),receipt=await promise;
     const result={...receipt.result,committed:true,operationId:receipt.operationId};
     if(selected!==owner||blocked)return {...result,presentationPending:true};
     try{
       stats();
       if(command==='shop.sellChest'){mk865CloseSaleOverlay();if(modal.querySelector('.mk861-reveal'))mk861FinishReveal();rewardPop('Продано: +'+result.refundCoins+' 🪙');}
       else rewardPop(command==='shop.buy'?'Предмет куплен':'Оформление профиля изменено');
       if(options.fromCollection)openCollection();else openShop(type);
       return result;
     }catch(e){blocked=true;lastError='COMMITTED_RENDER_FAILED';return {...result,presentationPending:true}}
   }catch(e){lastError=e.code||e.name||String(e);return null}
 }
 function reduceProfile(old,op){
   const p=old?old.profile:clone(EMPTY_STATE);
   if(!old){
     p.profileId=op.profileId;p.nicknameStyleId='default';p.courseProgress={};p.questionHistory={};
     p.attemptHistory=[];p.activeAttempt=null;
     normalizeProfileShopData(p,{syncRewards:false});mk861NormalizeChestProfile(p);mk865NormalizeSaleProfile(p);
   }else{
     const premium=mk855PremiumNicknameItem(op.style);
     if(premium&&!p.inventory.nicknameStyles?.includes(premium.id))throw fail('STYLE_NOT_OWNED');
     p.nicknameStyleId=Object.hasOwn(NICKNAME_STYLES_854,op.style)?op.style:'default';
   }
   p.mk306SyntheticName=op.name;normalizeNicknameProfile854(p);ensureProfileIdentity(p,{touch:true});
   return {...(old||{}),profile:p};
 }
 async function refreshDirectory(){
   const rows=await api.runtimeDirectory(db);
   names.clear();cache.clear();
   for(const [id,r] of rows){if(r.archivedAt!==undefined)continue;names.set(id,r.profile.mk306SyntheticName);cache.set(id,r)}
 }
 function profileCommand(action,rawName,style){
   const checked=nicknameInput854(rawName||'');
   if(!checked.ok){lastError='INVALID_PROFILE_NAME';return Promise.resolve(null)}
   const owner=action==='create'?'synthetic_new_'+crypto.randomUUID():selected,opId='profile_'+crypto.randomUUID();
   const promise=tail.then(async()=>{
     assertSource();
     if(pending.size||mk872HasActiveLearning())throw fail('ACTIVE_LESSON');
     const record=cache.get(owner);
     const receipt=await profileCommit({id:opId,action,profileId:owner,name:checked.name,style,expectedEpoch:epoch,expectedRevision:action==='create'?null:record?.revision});
     lastCommitted=clone(receipt);
     try{await refreshDirectory();project(owner);if(rawSource()!==source)throw fail('HISTORICAL_SOURCE_CHANGED');stats();closeModal();lastError=null;}
     catch(e){blocked=true;lastError='COMMITTED_PROJECTION_FAILED';return {...receipt,committed:true,presentationPending:true}}
     return {...receipt,committed:true};
   });
   tail=promise.then(()=>true,e=>{lastError=e.code||e.name||String(e);return false});
   return promise.catch(()=>null);
 }
 function showArchiveConfirmation(id){
   if(!teacherUnlocked)return openTeacherEntry();
   const name=names.get(id);if(!name)return;
   // Actual teacher action: explicit reversible retention, not the legacy
   // misleading "permanent deletion" dialog. No raw-data deletion.
   show('<div class="mtop"><h2>Архивировать профиль?</h2></div><p>Данные сохранятся в архиве. Профиль исчезнет из списка. Введите точное имя: <b>'+esc(name)+'</b></p><input id="mk306ArchiveName" autocomplete="off"><div class="actions"><button class="btn" id="mk306ArchiveCancel">Отмена</button><button class="btn" id="mk306ArchiveConfirm" disabled>Архивировать</button></div><div id="mk306ArchiveError" role="alert"></div>');
   const input=document.getElementById('mk306ArchiveName'),button=document.getElementById('mk306ArchiveConfirm');
   input.addEventListener('input',()=>{button.disabled=input.value.trim()!==name});
   document.getElementById('mk306ArchiveCancel').onclick=()=>closeModal();
   button.onclick=async()=>{button.disabled=true;const result=await archiveProfile(id,input.value);if(!result?.committed){const error=document.getElementById('mk306ArchiveError');if(error)error.textContent='Архивирование не выполнено: '+lastError;button.disabled=input.value.trim()!==name}};
 }
 function archiveProfile(id,value){
   if(!teacherUnlocked||names.get(id)!==String(value||'').trim()){lastError='ARCHIVE_CONFIRMATION_REQUIRED';return Promise.resolve(null)}
   const name=names.get(id),revision=cache.get(id)?.revision,opId='profile_'+crypto.randomUUID();
   const promise=tail.then(async()=>{
     assertSource();
     if(!teacherUnlocked)throw fail('ARCHIVE_CONFIRMATION_REQUIRED');
     if(pending.size||mk872HasActiveLearning())throw fail('ACTIVE_LESSON');
     const receipt=await profileCommit({id:opId,action:'archive',profileId:id,name,style:'default',expectedEpoch:epoch,expectedRevision:revision});
     lastCommitted=clone(receipt);
     try{
       await refreshDirectory();project(names.has(selected)?selected:names.keys().next().value);
       if(teacherViewingProfileId===id)teacherViewingProfileId=null;
       if(rawSource()!==source)throw fail('HISTORICAL_SOURCE_CHANGED');
       closeModal();stats();lastError=null;
     }catch(e){blocked=true;lastError='COMMITTED_PROJECTION_FAILED';return {...receipt,committed:true,presentationPending:true}}
     return {...receipt,committed:true};
   });
   tail=promise.then(()=>true,e=>{lastError=e.code||e.name||String(e);return false});
   return promise.catch(()=>null);
 }
 async function showArchivedProfiles(){
   if(!teacherUnlocked)return openTeacherEntry();
   try{
     await tail;assertSource();
     const rows=(await api.runtimeDirectory(db)).filter(([,r])=>r.archivedAt!==undefined);
     show('<div class="mtop"><h2>Архив учеников</h2></div><div id="mk306ArchiveRows"></div><button class="btn" id="mk306ArchiveBack">Закрыть</button>');
     const host=document.getElementById('mk306ArchiveRows');
     for(const [id,r] of rows){
       const row=document.createElement('div'),label=document.createElement('label'),input=document.createElement('input'),button=document.createElement('button');
       label.textContent=r.profile.mk306SyntheticName;input.placeholder='Точное имя ученика';input.setAttribute('aria-label','Имя '+r.profile.mk306SyntheticName);
       button.textContent='Восстановить';button.className='btn';button.disabled=true;
       input.oninput=()=>{button.disabled=input.value.trim()!==r.profile.mk306SyntheticName};
       button.onclick=async()=>{button.disabled=true;const res=await unarchiveProfile(id,r,input.value);if(res?.committed){await showArchivedProfiles()}else{button.disabled=false;const msg=document.createElement('p');msg.textContent='Не восстановлено: '+lastError;row.append(msg)}};
       row.append(label,input,button);host.append(row);
     }
     if(!rows.length)host.textContent='Архив пуст';
     document.getElementById('mk306ArchiveBack').onclick=()=>closeModal();
   }catch(e){lastError=e.code||e.name||String(e);return null}
 }
 function unarchiveProfile(id,snapshot,value){
   if(!teacherUnlocked||snapshot.profile.mk306SyntheticName!==String(value||'').trim()){lastError='ARCHIVE_CONFIRMATION_REQUIRED';return Promise.resolve(null)}
   const promise=tail.then(async()=>{
     assertSource();
     if(!teacherUnlocked||pending.size||mk872HasActiveLearning())throw fail('ARCHIVE_CONFIRMATION_REQUIRED');
     const receipt=await profileCommit({id:'profile_'+crypto.randomUUID(),action:'unarchive',profileId:id,name:snapshot.profile.mk306SyntheticName,style:'default',expectedEpoch:epoch,expectedRevision:snapshot.revision});
     lastCommitted=clone(receipt);
     try{await refreshDirectory();project(selected);stats();if(rawSource()!==source)throw fail('HISTORICAL_SOURCE_CHANGED');lastError=null;}
     catch(e){blocked=true;lastError='COMMITTED_PROJECTION_FAILED';return {...receipt,committed:true,presentationPending:true}}
     return {...receipt,committed:true};
   });
   tail=promise.then(()=>true,e=>{lastError=e.code||e.name||String(e);return false});
   return promise.catch(()=>null);
 }
 async function select(i){
   await tail;assertSource();
   const name=window._profileNames?.[i],id=[...names].find(([,v])=>v===name)?.[0];
   if(!id)throw fail('UNKNOWN_PROFILE');
   if(pending.size)throw fail('PENDING_DRAFT');
   if(mk872HasActiveLearning())throw fail('ACTIVE_LESSON');
   await refreshDirectory();if(!cache.has(id))throw fail('UNKNOWN_PROFILE');project(id);stats();closeModal();return true;
 }
 function installGuard(){
   const set=Storage.prototype.setItem,remove=Storage.prototype.removeItem,clear=Storage.prototype.clear;
   Storage.prototype.setItem=function(k,v){if(this===localStorage)deny();return set.call(this,k,v)};
   Storage.prototype.removeItem=function(k){if(this===localStorage)deny();return remove.call(this,k)};
   Storage.prototype.clear=function(){if(this===localStorage)deny();return clear.call(this)};
   // Fail closed on the known separate legacy archive database too. This
   // only constrains cooperating code in this document, not another tab.
   const open=IDBFactory.prototype.open,tx=IDBDatabase.prototype.transaction;
   IDBFactory.prototype.open=function(name,...args){if(name!==authorityName)deny();return open.call(this,name,...args)};
   IDBFactory.prototype.deleteDatabase=deny;
   IDBDatabase.prototype.transaction=function(stores,mode,...args){if(this.name!==authorityName&&mode==='readwrite')deny();return tx.call(this,stores,mode,...args)};
   for(const method of ['put','add','delete','clear']){
     const original=IDBObjectStore.prototype[method];
     IDBObjectStore.prototype[method]=function(...args){if(this.transaction.db.name!==authorityName)deny();return original.apply(this,args)};
   }
   mkV877ProtectedSet=deny;mk305PublishProfiles=deny;mk305QueueProtectedWrite=deny;mk305DrainWrites=deny;
   mkV877WriteReplacement=deny;mk305WithProfileTransaction=async()=>{lastError='UNINTEGRATED_LEGACY_TRANSACTION';return null};
   save=deny;persistSilently=deny;
   mk861OpenChestTransaction=openChest;selectProfile=select;
   createProfile=()=>profileCommand('create',document.getElementById('newProfileName')?.value,'default');
   saveProfileEdit854=(name=document.getElementById('mk854NicknameInput')?.value,style=mk854EditStyleId)=>profileCommand('rename',name,style);
   // Keep the destructive synchronous legacy entry point disabled.
   deleteProfileById=deny;
   const previousTeacherDashboard=openTeacherDashboard;
   openTeacherDashboard=function(...args){const result=previousTeacherDashboard.apply(this,args);if(teacherUnlocked){const button=document.createElement('button');button.className='btn';button.id='mk306OpenArchive';button.textContent='Архив учеников';button.onclick=showArchivedProfiles;modal.append(button);}return result};
   requestTeacherDelete=showArchiveConfirmation;
   confirmTeacherDeleteFinal=(id,value)=>archiveProfile(id,value);
   claimQuest=claimLearningQuest;
   finishBlock=completeLearningStage;
   buyShopItem=(type,id)=>shopCommand('shop.buy',type,id);
   equipShopItem=(type,id,options)=>shopCommand('shop.equip',type,id,options);
   mk865SellItem=(type,id,rate)=>Number(rate)===0.5?shopCommand('shop.sellChest',type,id):null;
   window.addEventListener('storage',e=>{if(e.storageArea===localStorage&&rawSource()!==source)blocked=true});
 }
 async function start({initialize=false,recoveryIssuerJwk}={}){
   if(active)throw fail('ALREADY_ACTIVE');
   if(!mk854HistoryReady||mkV877CorruptProfiles)throw fail('LEGACY_BOOT_NOT_READY');
   if(await mk305FlushWrites()===false)throw fail('LEGACY_BOOT_WRITE_FAILED');
   const initialSource=rawSource(),initialDigest=await digest(initialSource);
   db=await api.open();
   if(initialize){
     // Fresh test fixture only, generated by the actual v306 boot in an empty
     // browser context. Never import an arbitrary user-supplied profile set.
     if(Object.keys(profiles).length!==1)throw fail('FIXTURE_NOT_FRESH');
     const a=clone(state);a.mk306SyntheticName=currentProfile;
     normalizeProfileShopData(a,{syncRewards:false});mk861NormalizeChestProfile(a);
     const b=clone(a);b.profileId='synthetic_other_'+crypto.randomUUID();b.mk306SyntheticName='Синтетический второй ученик';b.coins=50;b.xp=0;
     await api.seed(db,{synthetic:true,sourceRevision:'isolated_runtime_fixture',legacySourceSha256:initialDigest,...(recoveryIssuerJwk?{recoveryIssuerJwk}:{}),profiles:[a,b]});
   }
   const snap=JSON.parse((await api.checkpoint(db)).raw);
   const meta=new Map(snap.records.meta).get('authority');
   if(meta?.legacySourceSha256!==initialDigest||rawSource()!==initialSource)throw fail('HISTORICAL_SOURCE_CHANGED');
   for(const [id,rec] of snap.records.profiles){
     if(typeof rec.profile.mk306SyntheticName!=='string')throw fail('NOT_RUNTIME_FIXTURE');
     if(rec.archivedAt!==undefined)continue;
     names.set(id,rec.profile.mk306SyntheticName);cache.set(id,rec);
   }
   if(names.size<1||new Set(names.values()).size!==names.size)throw fail('NOT_RUNTIME_FIXTURE');
   const gate=await api.gate(db);if(gate.phase!=='open')throw fail('WRITER_FROZEN');
   epoch=gate.epoch;commit=api.bindRuntime(db,reduce);profileCommit=api.bindProfileLifecycle(db,reduceProfile);
   const id=cache.has(state.profileId)?state.profileId:([...names].find(([,n])=>n===currentProfile)?.[0]||names.keys().next().value);
   if(!id)throw fail('FIXTURE_IDENTITY_MISMATCH');
   if(rawSource()!==initialSource)throw fail('HISTORICAL_SOURCE_CHANGED');
   source=initialSource;active=true;project(id);installGuard();
   return {selected:id,profiles:[...names],epoch};
 }
 // Explicit signed recovery in the synthetic runtime only. The maintenance
 // operator must already have frozen the authority; the bridge does not
 // authorize the freeze or resume, nor does it accept unsigned imports.
 async function recoverSignedDraft(raw,signature,options){
   await tail;assertSource();if(pending.size)throw fail('PENDING_DRAFT');
   const receipt=await api.recoverDraft(db,raw,signature,options);
   lastCommitted=clone(receipt);
   try{cache.set(receipt.profileId,await api.read(db,receipt.profileId));lastError=null;}
   catch(e){blocked=true;lastError='COMMITTED_PROJECTION_FAILED'}
   if(rawSource()!==source)blocked=true;
   return receipt;
 }
 window.mk306RuntimeActive=()=>active;
 window.mk306RuntimeCaptureDraft=captureDraft;
 window.mk306RuntimeReadDraft=readDraft;
 window.mk306Runtime=Object.freeze({start,showArchivedProfiles,recoverSignedDraft,flush:()=>tail,read:id=>api.read(db,id),checkpoint:()=>api.checkpoint(db),
   status:()=>({active,blocked,lastError,legacyAttempts,selected,epoch,lastCommitted:clone(lastCommitted),pending:[...pending.values()].map(clone)})});
})();
