'use strict';
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'v306_idb_migration_shadow.js'),'utf8');
const pass=x=>console.log('V306_MIGRATION_PASS '+x);
const prefix='__mk306_synthetic_source:';
async function boot(page,address){
 await page.goto(address);await page.addScriptTag({content:source});
 await page.evaluate(async()=>{window.db=await mk306SyntheticMigration.open()});
}
const stage=(page,id,options)=>page.evaluate(({id,options})=>mk306SyntheticMigration.stage(db,id,options).then(value=>({value}),e=>({code:typeof e.code==='string'?e.code:e.name})),{id,options});
const inspect=(page,id)=>page.evaluate(id=>mk306SyntheticMigration.inspect(db,id),id);
withMatkvestBrowser(async(browser,url)=>{
 const context=await browser.newContext({serviceWorkers:'block'});
 const address=new URL('__migration_synthetic__',url).href;
 try{
  await context.route(address,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic migration</title>'}));
  const a=await context.newPage(),b=await context.newPage();await Promise.all([boot(a,address),boot(b,address)]);
  const initial=await a.evaluate(prefix=>{
    const authority={synthetic:true,schema:1,revision:'r1',profiles:{'Ученик А':{profileId:'student_a',coins:500,xp:70,courseProgress:{a:1},inventory:['pet_a']},'Ученик Б':{profileId:'student_b',coins:30,xp:9}},history:[{revision:'r0',profiles:{}}],consumed:['old_reward']};
    const values={authority:JSON.stringify(authority),projection:' {"legacy": true} ',pending_1:' {"operation":"pending"} ',quarantine_1:'[MALFORMED RAW]'};
    for(const [k,v] of Object.entries(values))localStorage.setItem(prefix+k,v);
    localStorage.setItem('mq4_profiles','SENTINEL_REAL_KEY_NOT_READ_OR_CHANGED');
    return Object.entries(values).map(([k,v])=>[prefix+k,v]).sort((a,b)=>a[0]<b[0]?-1:1);
  },prefix);
  const two=await Promise.all([stage(a,'stage1'),stage(b,'stage1')]);
  assert.equal(two.filter(x=>x.value&&!x.value.replayed).length,1);assert.equal(two.filter(x=>x.value?.replayed).length,1);
  assert.equal(two[0].value.sha256,two[1].value.sha256);
  const first=await inspect(a,'stage1');assert.deepEqual(first.record.evidence.entries,initial);assert.equal(first.sourceMatches,true);
  assert.equal(first.activationAllowed,false);assert.equal(first.reason,'WRITER_EXCLUSION_UNPROVEN');
  pass('concurrent immutable stage and byte-exact legacy evidence');
  assert.equal((await stage(a,'abort1',{abortBeforeCommit:true})).code,'INJECTED_ABORT');
  assert.equal(await a.evaluate(()=>mk306SyntheticMigration.read(db,'abort1').then(()=>false,e=>e.code==='STAGE_NOT_FOUND')),true);
  assert.equal((await stage(b,'abort1')).value.replayed,false);
  pass('atomic stage abort and retry');
  const drift=await a.evaluate(prefix=>mk306SyntheticMigration.stage(db,'drift1',{beforeWrite:()=>localStorage.setItem(prefix+'pending_1','late write')}).then(()=>null,e=>e.code),prefix);
  assert.equal(drift,'SOURCE_CHANGED');
  assert.equal(await a.evaluate(()=>mk306SyntheticMigration.read(db,'drift1').then(()=>false,e=>e.code==='STAGE_NOT_FOUND')),true);
  assert.equal((await stage(b,'stage1')).code,'STAGE_ID_CONFLICT');
  const afterDrift=await inspect(b,'stage1');assert.equal(afterDrift.sourceMatches,false);assert.equal(afterDrift.activationAllowed,false);
  assert.deepEqual(afterDrift.record.evidence.entries,initial);
  pass('drift rejects restaging and preserves original evidence');
  await b.evaluate(prefix=>localStorage.setItem(prefix+'new_legacy_writer','late uncoordinated write'),prefix);
  assert.equal((await inspect(a,'stage1')).reason,'SOURCE_CHANGED');
  pass('old uncoordinated writer cannot authorize cutover');
  await a.evaluate(()=>db.close());await a.reload();await a.addScriptTag({content:source});await a.evaluate(async()=>{window.db=await mk306SyntheticMigration.open()});
  assert.deepEqual((await inspect(a,'stage1')).record.evidence.entries,initial);
  assert.equal(await a.evaluate(()=>localStorage.getItem('mq4_profiles')),'SENTINEL_REAL_KEY_NOT_READ_OR_CHANGED');
  assert.equal(await a.evaluate(()=>typeof mk306SyntheticMigration.activate),'undefined');
  pass('reload preserves stage and live namespace untouched');
  await a.evaluate(prefix=>localStorage.setItem(prefix+'authority','[broken'),prefix);
  assert.equal((await stage(a,'bad')).code,'INVALID_AUTHORITY');
  assert.equal((await inspect(a,'stage1')).sourceMatches,false);
  pass('invalid source fails closed without deleting evidence');
  await a.evaluate(async()=>new Promise((ok,bad)=>{
    const tx=db.transaction('staging','readwrite'),s=tx.objectStore('staging'),r=s.get('stage1');
    r.onsuccess=()=>{const v=r.result;v.evidence.entries[0][1]+='tamper';s.put(v,'stage1')};
    tx.oncomplete=ok;tx.onabort=()=>bad(tx.error);
  }));
  assert.equal(await a.evaluate(()=>mk306SyntheticMigration.read(db,'stage1').then(()=>false,e=>e.code==='CORRUPT_STAGE')),true);
  pass('staged byte corruption detected by manifest digest');
 }finally{await context.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
