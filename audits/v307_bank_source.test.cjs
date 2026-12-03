'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const {join,resolve,dirname}=require('node:path');
const {bankSource}=require('./v307_bank_source.cjs');
const source=resolve(process.env.V306_BANK_FIXTURE||'v306-fixture');
test('the exact v30605 browser source stays pinned',async()=>{
 const p=await bankSource(source);
 assert(p.indexedDB);
 assert.equal(p.build,'20dee547e85788b809b0cb377ded1e189ca09d60e1a5e989116c75b48975f9bd');
});
test('unknown build and wrong external scripts are rejected before browser launch',async()=>{
 const t=await fs.mkdtemp(join(os.tmpdir(),'mkv-bank-pin-'));
 try{
   await fs.writeFile(join(t,'index.html'),'unknown build');
   await assert.rejects(bankSource(t),/Unknown v306 bank source/);
   await fs.copyFile(join(source,'index.html'),join(t,'index.html'));
   const sw=await fs.readFile(join(source,'sw.js'),'utf8');
   await fs.writeFile(join(t,'sw.js'),sw);
   const p=JSON.parse(sw.match(/^const SCRIPT_HASHES = (\{[^\n]+\});$/m)[1]);
   for(const name of new Set([...Object.keys(p),'g8-textbook.js'])){
    await fs.mkdir(dirname(join(t,name)),{recursive:true});
    await fs.copyFile(join(source,name),join(t,name));
   }
   const name=Object.keys(p).find(x=>x!=='g8-textbook.js');
   await fs.appendFile(join(t,name),'\n// synthetic wrong bytes\n');
   await assert.rejects(bankSource(t),new RegExp('Mismatched v30605 script: '+name.replaceAll('.','\\.')));
 }finally{await fs.rm(t,{force:true,recursive:true});}
});
