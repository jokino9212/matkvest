'use strict';
// Read-only evidence collector. Intended only for isolated synthetic tests.
// Never creates a missing legacy database and never writes to the source.
// Cross-storage snapshots cannot prove writer exclusion, even if both reads match.
async function collectSource(){
 const readLocal=()=>Object.keys(localStorage).sort().map(key=>[key,localStorage.getItem(key)]);
 const readArchive=async()=>{
  const listing=await indexedDB.databases();
  const entry=listing.find(d=>d.name==='matkvest-archive-refunds');
  if(!entry||entry.version!==1)throw Error('ARCHIVE_DATABASE_UNAVAILABLE');
  const db=await new Promise((ok,bad)=>{
   const r=indexedDB.open(entry.name,entry.version);
   r.onupgradeneeded=()=>r.transaction.abort();
   r.onblocked=()=>bad(Error('ARCHIVE_OPEN_BLOCKED'));
   r.onerror=()=>bad(r.error);
   r.onsuccess=()=>ok(r.result);
  });
  try{
   if(Array.from(db.objectStoreNames).join(',')!=='refunds')throw Error('UNKNOWN_ARCHIVE_SCHEMA');
   return await new Promise((ok,bad)=>{
    const tx=db.transaction('refunds','readonly'),store=tx.objectStore('refunds'),rows=[];
    if(store.keyPath!=='receipt.transactionId'||store.autoIncrement||store.indexNames.length){tx.abort();bad(Error('UNKNOWN_ARCHIVE_SCHEMA'));return}
    const request=store.openCursor();
    request.onsuccess=()=>{
     const c=request.result;
     if(c){rows.push([c.primaryKey,c.value]);c.continue()}
    };
    tx.oncomplete=()=>ok({name:db.name,version:db.version,store:'refunds',keyPath:'receipt.transactionId',rows});
    tx.onabort=()=>bad(tx.error||Error('ARCHIVE_READ_ABORTED'));
   });
  }finally{db.close()}
 };
 const localBefore=readLocal(),archiveBefore=await readArchive(),archiveAfter=await readArchive(),localAfter=readLocal();
 const stable=JSON.stringify(localBefore)===JSON.stringify(localAfter)&&JSON.stringify(archiveBefore)===JSON.stringify(archiveAfter);
 // Keep the entire origin's localStorage only in the isolated synthetic test.
 // A production exporter must use a reviewed allowlist and explicit export approval.
 const payload={schema:1,synthetic:true,activationAllowed:false,observedStable:stable,
   localBefore,archiveBefore,localAfter,archiveAfter};
 const raw=JSON.stringify(payload);
 const sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))].map(x=>x.toString(16).padStart(2,'0')).join('');
 return {raw,sha256,observedStable:stable,activationAllowed:false};
}
module.exports={collectSource};
