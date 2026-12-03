'use strict';
// Export code may read only the archived public build or exact v30605 release.
const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {resolve}=require('node:path');
const {createHash}=require('node:crypto');
const archived='7e6e2b8de44e1eb4888b34f012288c32e24643eafe9c350fe79e9881935cb318';
const pinned='20dee547e85788b809b0cb377ded1e189ca09d60e1a5e989116c75b48975f9bd';
const hash=x=>createHash('sha256').update(x).digest('hex');
async function bankSource(root){
 const build=hash(await readFile(resolve(root,'index.html')));
 assert([archived,pinned].includes(build),'Unknown v306 bank source; verify release bytes before export');
 if(build===pinned){
  const sw=await readFile(resolve(root,'sw.js'));
  assert.equal(hash(sw),'f9ad59ee9e558d83e69282304005405f44443b79c6b9d0255d96931d0b02c4f8','Mismatched v30605 worker');
  assert.equal(hash(await readFile(resolve(root,'g8-textbook.js'))),'a2f0fcb535ad692300442ede3b1d76d5120057ff790efbfcb5644f9c2dd3555c','Mismatched v30605 g8 module');
  const expected=sw.toString('utf8').match(/APP_BUILD_HASH\s*=\s*"([a-f0-9]{64})"/)?.[1];
  assert.equal(expected,build,'Mismatched v30605 build fingerprint');
  const manifest=JSON.parse(sw.toString('utf8').match(/^const SCRIPT_HASHES = (\{[^\n]+\});$/m)?.[1]||'null');
  assert(manifest&&Object.keys(manifest).length>0,'Missing v30605 script manifest');
  for(const [name,digest] of Object.entries(manifest)){
   assert(/^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.js$/.test(name),'Invalid script manifest path');
   assert.equal(hash(await readFile(resolve(root,name))),digest,'Mismatched v30605 script: '+name);
  }
 }
 return {build,indexedDB:build===pinned};
}
async function waitForBankRuntime(page,indexedDB){
 await page.waitForFunction(()=>typeof makeG5Question==='function'&&typeof mk305FlushWrites==='function',null,{timeout:90000});
 if(indexedDB){
  await page.waitForFunction(()=>window.mk306Runtime?.ready===true||window.mk306Runtime?.failed===true,null,{timeout:90000});
  const ready=await page.evaluate(()=>window.mk306Runtime?.ready===true&&!window.mk306Runtime?.failed);
  assert(ready,'v30605 runtime unavailable; bank not exported');
 }
}
module.exports={bankSource,waitForBankRuntime};
