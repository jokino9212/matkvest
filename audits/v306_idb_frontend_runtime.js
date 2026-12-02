/* v306 frontend integration candidate: native source remains read-only. */
(function(root){
"use strict";
const native=root.localStorage, api=root.mk306IdbMigration;
const relevant=k=>k==="mq4"||k.startsWith("mq4_")||k.startsWith("mk872_learning_draft_v1_")||k==="mk_v877_corrupt_profiles_rescue"||k==="mq5_full"||k==="mq_dev_mode_enabled_870";
let committed=new Map(), active=null, pending=0, critical=0, fatal=null, tail=Promise.resolve(), ready=false;
const overlays=new Map(), failedOperations=[];
let stagedBatch=null, presentationFailure=null, recoveryEpoch=null, bootFailed=false;
const fromView=view=>new Map(Object.keys(view).map(k=>[k,view.getItem(k)]));
const nativeRows=()=>Object.keys(native).sort().map(key=>({key,raw:native.getItem(key)}));
function renderFatal(){
 if(!fatal||!document.body||document.getElementById("mk306-idb-failure"))return;
 document.body.inert=false;
 const panel=document.createElement("section");panel.id="mk306-idb-failure";panel.setAttribute("role","alertdialog");
 panel.style.cssText="position:fixed;inset:0;z-index:2147483647;background:#fff8ee;color:#642b18;display:grid;place-content:center;padding:24px;font:16px/1.5 system-ui";
 const text=document.createElement("p");text.textContent=presentationFailure?"Данные сохранены, но не удалось показать результат операции. Не повторяйте операцию. Скачайте копию и перезапустите приложение.":"Не удалось подтвердить сохранение IndexedDB. Исходные данные не удалены. Не закрывайте страницу и скачайте аварийную копию.";
 const detail=document.createElement("p");detail.textContent=String(fatal.message||fatal);
 const download=document.createElement("button");download.textContent="Скачать аварийную копию";
 download.onclick=()=>{
  let app=null;try{if(typeof mk306QuotaRescueData==="function")app=mk306QuotaRescueData()}catch(_){}
  const data={format:"matkvest_idb_integration_rescue_v1",automaticImport:false,native:nativeRows(),lastVerified:[...committed],queued:[...overlays].map(([key,o])=>({key,raw:o.raw})),failedOperations,presentationFailure,app};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:"application/json"})),a=document.createElement("a");
  a.href=url;a.download="MatKvest-IDB-rescue.json";panel.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 panel.append(text,detail,download);document.body.append(panel);
 if(bootFailed)mountRecovery(panel);
}
function mountRecovery(panel){
 const title=document.createElement("h2");title.textContent="Восстановление МатКвеста";
 const message=document.createElement("p");message.setAttribute("role","status");message.textContent="Исходные данные не изменены. Выберите полную резервную копию (JSON) для восстановления.";
 const file=document.createElement("input");file.type="file";file.accept=".json,application/json";file.setAttribute("aria-label","Полная резервная копия");
 const confirm=document.createElement("button");confirm.textContent="Восстановить из полной копии";confirm.disabled=true;
 const evidence=document.createElement("button");evidence.textContent="Скачать исходные данные для восстановления";
 let selected=null,inspection=null;
 const inspect=async()=>api.inspectRecovery(native);
 evidence.onclick=async()=>{try{
  const snapshot=await inspect(),url=URL.createObjectURL(new Blob([JSON.stringify({format:"matkvest-recovery-evidence-v1",...snapshot})],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download="MatKvest-recovery-evidence.json";panel.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }catch(e){message.textContent=String(e.message||e)}};
 file.onchange=async()=>{confirm.disabled=true;selected=null;inspection=null;try{
  const f=file.files?.[0];if(!f)return;if(f.size>64*1024*1024)throw Error("Слишком большой файл");
  const data=JSON.parse(await f.text());api.validateFullBackup(data);
  const snapshot=await inspect();selected=data;inspection=snapshot;
  message.textContent="Будут восстановлены профили: "+Object.keys(data.profiles).join(", ")+". Повреждённые данные останутся в отдельной защитной копии.";
  confirm.disabled=false;
 }catch(e){message.textContent=String(e.message||e)}};
 confirm.onclick=async()=>{if(!selected||!inspection)return;confirm.disabled=true;file.disabled=true;try{
  const receipt=await api.restoreFull(selected,inspection.token,native);
  if(!receipt.committed)throw Error("RECOVERY_UNCONFIRMED");
  message.textContent="Восстановление подтверждено. Перезапуск приложения…";
  location.reload();
 }catch(e){message.textContent="Восстановление не подтверждено: "+String(e.message||e)+". Выберите файл заново.";file.disabled=false;file.value="";selected=null;inspection=null}};
 panel.prepend(title);panel.append(evidence,file,message,confirm);
}
function fail(error){if(!fatal)fatal=error instanceof Error?error:Error(String(error));console.error("MatKvest IDB: unconfirmed operation",error);renderFatal()}
function updateBusy(){if(document.body&&!fatal)document.body.inert=critical>0;}
function settle(){
 if(!pending&&!fatal){try{if(typeof mk306MaybeDismissQuotaRescue==="function")mk306MaybeDismissQuotaRescue()}catch(_){}}
}
function run(fn){
 // A non-batched operation is an ordering fence for synchronous learning writes.
 stagedBatch=null;
 pending++;
 const task=tail.then(async()=>{
  if(fatal)throw fatal;
  let next,after=[];
  const receipt=await api.mutate(view=>{
   active={view,after};
   try{
    const result=fn(view);
    if(result&&typeof result.then==="function")throw Error("ASYNC_PROFILE_CALLBACK");
    next=fromView(view);return result;
   }finally{active=null}
  },native,recoveryEpoch);
  if(!receipt.committed||!next)throw Error("UNCONFIRMED_PROFILE_WRITE");
  committed=next;
  for(const action of after){
   try{action()}catch(e){
    // Commit is already confirmed. Preserve the receipt and block further
    // debits in this tab, instead of treating a missing reveal as a retry.
    presentationFailure={revision:receipt.revision,hash:receipt.hash,message:String(e?.message||e)};
    fail(Error("COMMITTED_PRESENTATION_FAILED: "+presentationFailure.message));
    break;
   }
  }
  return receipt.result;
 });
 tail=task.catch(fail).finally(()=>{pending--;settle()});
 return task;
}
// A synchronous learner action may save its profile and draft separately.
// Put the replayable profile event and draft changes into one verified IDB
// commit, preserving invocation order; a failing callback aborts the whole batch.
// The subsequent profile drain remains replayable after an abrupt restart.
function stage(fn){
 if(!stagedBatch){
  const batch={jobs:[],task:null};
  batch.task=run(view=>{
   if(stagedBatch===batch)stagedBatch=null;
   return batch.jobs.map(job=>{
    const value=job(view);
    if(value&&typeof value.then==="function")throw Error("ASYNC_STAGED_CALLBACK");
    return value;
   });
  });
  stagedBatch=batch;
  batch.task.catch(()=>{if(stagedBatch===batch)stagedBatch=null});
 }
 const batch=stagedBatch,index=batch.jobs.length;
 batch.jobs.push(fn);
 return batch.task.then(results=>results[index]);
}
function runCritical(fn){
 critical++;updateBusy();
 return run(fn).finally(()=>{critical--;updateBusy()});
}
function defer(action){if(!active)return false;active.after.push(action);return true;}
function getItem(key){
 key=String(key);
 if(!relevant(key))return native.getItem(key);
 if(active)return active.view.getItem(key);
 if(overlays.has(key))return overlays.get(key).raw;
 return committed.get(key)??null;
}
function change(key,raw){
 key=String(key);if(!relevant(key)){if(raw===null)native.removeItem(key);else native.setItem(key,raw);return}
 if(fatal)throw fatal;
 if(active){if(raw===null)active.view.removeItem(key);else active.view.setItem(key,raw);return}
 const expected=getItem(key);if(expected===raw)return;
 const token={raw};overlays.set(key,token);
 stage(view=>{
  const actual=view.getItem(key);
  if(actual!==expected&&actual!==raw)throw Error("CONCURRENT_STORAGE_CHANGE:"+key);
  if(raw===null)view.removeItem(key);else view.setItem(key,raw);
 }).then(()=>{if(overlays.get(key)===token)overlays.delete(key)},()=>{});
}
function keys(){
 const result=new Set(Object.keys(native).filter(k=>!relevant(k)));
 if(active){for(const k of Object.keys(active.view))result.add(k)}
 else{for(const k of committed.keys())result.add(k);for(const [k,o] of overlays){if(o.raw===null)result.delete(k);else result.add(k)}}
 return [...result];
}
const facade=new Proxy(Object.create(null),{
 ownKeys:keys,
 getOwnPropertyDescriptor:(_,k)=>typeof k==="string"&&getItem(k)!==null?{configurable:true,enumerable:true,writable:true,value:getItem(k)}:undefined,
 get:(_,k)=>k==="getItem"?getItem:k==="setItem"?(k,v)=>change(k,String(v)):k==="removeItem"?k=>change(k,null):k==="key"?i=>keys()[i]??null:k==="length"?keys().length:k==="clear"?()=>{throw Error("PROFILE_STORAGE_CLEAR_FORBIDDEN")}:typeof k==="string"?getItem(k):undefined,
 set:(_,k,v)=>{change(k,String(v));return true},
 deleteProperty:(_,k)=>{change(k,null);return true}
});
async function flush(){
 for(;;){const seen=tail;await seen;if(seen===tail&&!pending)break}
 return !fatal;
}
function installGuards(){
 root.addEventListener("beforeunload",e=>{if(pending||fatal){e.preventDefault();e.returnValue=""}});
 document.addEventListener("click",e=>{if(fatal&&!e.target?.closest?.("#mk306-idb-failure")){e.preventDefault();e.stopImmediatePropagation()}},true);
 root.addEventListener("storage",e=>{if(e.storageArea===native&&(e.key===null||relevant(e.key)))fail(Error("LEGACY_SOURCE_CHANGED"))});
}
async function boot(drain){
 // Verify the source and recover durable v305 events in one locked transaction.
 const row=await api.activateAndDrain(native,view=>{if(view.getItem("mq4_profiles")!==null||view.getItem("mq4_v305_authority")!==null)drain(view)});
 if(!row.committed)throw Error("UNCONFIRMED_PROFILE_WRITE");
 recoveryEpoch=row.recoveryEpoch||null;
 committed=new Map(row.rows.map(r=>[r.key,r.raw]));
 Object.defineProperty(root,"localStorage",{configurable:true,get:()=>facade});
}
root.mk306Runtime=Object.freeze({
 boot,installGuards,run,stage,runCritical,defer,flush,fail,
 failBoot(error){bootFailed=true;fail(error)},
 inspectRecovery:()=>api.inspectRecovery(native),
 restoreFull:(data,token)=>api.restoreFull(data,token,native),
 unresolved:()=>!!fatal||pending>0,
 recordFailure:(event)=>{failedOperations.push(event)},
 original:nativeRows,
 readVerifiedLive:()=>api.readLive(native),
 markAppReady:()=>{ready=true;renderFatal()},
 get ready(){return ready},get pending(){return pending},get failed(){return !!fatal},
 get presentationFailure(){return presentationFailure?{...presentationFailure}:null}
});
})(globalThis);
