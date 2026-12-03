'use strict';
// Browser fixture from the real pinned v30605 frontend; synthetic profiles only.
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs/promises');
const {chromium}=require('playwright');
const root=path.resolve('v306-fixture');
const reviewFiles=new Set(['backup_review.html','backup_review.mjs','backup_review.css','backup_preflight.mjs','legacy_hold.mjs'].map(n=>'/integrations/v307/'+n));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
(async()=>{
 const {bankSource}=require('./v307_bank_source.cjs');
 assert((await bankSource(root)).indexedDB,'current backup fixture must be the exact v30605 release');
 const {analyzeV306Backups:analyze}=await import('../integrations/v307/backup_preflight.mjs');
 const server=http.createServer(async(req,res)=>{
  try{const u=new URL(req.url,'http://127.0.0.1'),file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));
   if(!file.startsWith(root+path.sep))throw Error('outside fixture');
   const served=reviewFiles.has(u.pathname)?path.resolve('.'+u.pathname):file;
   const data=await fs.readFile(served);res.writeHead(200,{'Content-Type':mime[path.extname(served)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
  }catch{res.writeHead(404);res.end()}
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const origin='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  for(const width of [390,1280]){
   const ctx=await browser.newContext({viewport:{width,height:800},serviceWorkers:'block'});try{
    const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.mk306Runtime?.ready===true||window.mk306Runtime?.failed===true,null,{timeout:90000});
    const fixture=await page.evaluate(async()=>{
     if(mk306Runtime.failed||!await mk306Runtime.flush())throw Error('storage not ready');
     state.coins=777;state.xp=10000;save();if(!await mk305FlushWrites())throw Error('save failed');
     startG7QuizStage('g7:rational_numbers_forms',0);
     if(!mk872PersistDraft()||!await mk305FlushWrites())throw Error('draft save failed');
     const d=mk872ReadDraft(),backup=await mk306MakeVerifiedBackup('all');
     return {backup,id:d.profileId,attempt:d.attemptId};
    });
    const data=fixture.backup;
    assert.equal(data.format,'matkvest-4-backup');assert.equal(data.version,4);assert(data.drafts.some(x=>JSON.parse(x.raw).attemptId===fixture.attempt));
    const input=JSON.stringify(data),file={label:'synthetic',text:input};
    const same=analyze([file,file]);assert.equal(same.errors.length,0);assert.equal(same.hasConflicts,false);assert.equal(same.mayCommit,false);
    assert.equal(same.profiles.find(p=>p.id===fixture.id).variants[0].draftEvidence,'present');
    const changed=structuredClone(data);const row=changed.drafts.find(x=>JSON.parse(x.raw).attemptId===fixture.attempt);row.raw=JSON.stringify({...JSON.parse(row.raw),attemptId:'synthetic-conflict'});
    const conflict=analyze([file,{label:'other device',text:JSON.stringify(changed)}]);assert.equal(conflict.errors.length,0);assert.equal(conflict.hasConflicts,true);assert.equal(conflict.profiles.find(p=>p.id===fixture.id).variants.length,2);
    const invalid=structuredClone(data);invalid.drafts[0].raw=JSON.stringify({...JSON.parse(invalid.drafts[0].raw),profileId:'student_foreign'});
    const rejected=analyze([{text:JSON.stringify(invalid)}]);assert.equal(rejected.profiles.length,0);assert.equal(rejected.errors.length,1);
    assert.equal(file.text,input);assert.deepEqual(errors,[]);
    const reviewPage=await ctx.newPage(), writes=[],pageErrors=[];
    reviewPage.on('request',req=>{if(req.method()!=='GET'||!req.url().startsWith(origin))writes.push(req.url());});
    reviewPage.on('pageerror',err=>pageErrors.push(err.message));
    await reviewPage.goto(origin+'integrations/v307/backup_review.html');
    const fixtureFile=(name,buffer)=>({name,mimeType:'application/json',buffer});
    const expected=Buffer.from(input);
    await reviewPage.locator('#backups').setInputFiles(fixtureFile('verified.json',expected));
    const seal=reviewPage.getByRole('button',{name:'Скачать зашифрованную копию'});
    assert(await seal.isDisabled(),'encryption must require successful local review');
    await reviewPage.getByRole('button',{name:'Сверить профили'}).click();
    await reviewPage.getByText(/Есть отдельные черновики/).waitFor();
    assert.equal(await seal.isEnabled(),true);
    const pass='synthetic local draft passphrase';
    await reviewPage.locator('#hold-pass').fill(pass);
    await reviewPage.locator('#hold-repeat').fill('synthetic mismatch');
    await seal.click();
    await reviewPage.getByText('Парольные фразы не совпадают.',{exact:true}).waitFor();
    await reviewPage.locator('#hold-pass').fill(pass);await reviewPage.locator('#hold-repeat').fill(pass);
    const encryptedDownload=reviewPage.waitForEvent('download');await seal.click();
    const encrypted=await fs.readFile(await (await encryptedDownload).path());
    assert(!encrypted.toString().includes(fixture.attempt),'plaintext attempt leaked to copy');
    await reviewPage.reload();
    await reviewPage.locator('#hold-file').setInputFiles(fixtureFile('sealed.json',encrypted));
    const restore=reviewPage.getByRole('button',{name:'Восстановить отдельный файл'});
    await reviewPage.locator('#hold-pass').fill('wrong synthetic phrase');await restore.click();
    await reviewPage.getByText('Не удалось обработать файл. Ничего не сохранено.',{exact:true}).waitFor();
    await reviewPage.locator('#hold-pass').fill(pass);
    const restoredDownload=reviewPage.waitForEvent('download');await restore.click();
    assert.deepEqual(await fs.readFile(await (await restoredDownload).path()),expected,'recovered backup differs from original');
    // Identical-looking names must not authorize a transfer or block an exact
    // encrypted copy of a single valid file.
    const ambiguous=structuredClone(data);
    const name=Object.entries(ambiguous.profiles).find(([,p])=>p.profileId===fixture.id)[0];
    const otherName=name+' ';
    assert(!Object.hasOwn(ambiguous.profiles,otherName));
    ambiguous.profiles[otherName]={profileId:'student_synthetic_distinct',xp:0,coins:0};
    const ambiguousBytes=Buffer.from(JSON.stringify(ambiguous));
    await reviewPage.locator('#backups').setInputFiles(fixtureFile('ambiguous.json',ambiguousBytes));
    await reviewPage.getByRole('button',{name:'Сверить профили'}).click();
    await reviewPage.getByText('Совпадающие имена, разные профили',{exact:true}).waitFor();
    await reviewPage.getByText('Черновики доступны только локально',{exact:true}).waitFor();
    assert.equal(await seal.isEnabled(),true);
    await reviewPage.locator('#hold-pass').fill(pass);await reviewPage.locator('#hold-repeat').fill(pass);
    const secondSeal=reviewPage.waitForEvent('download');await seal.click();
    const heldAmbiguous=await fs.readFile(await (await secondSeal).path());
    const {openLegacyHold}=await import('../integrations/v307/legacy_hold.mjs');
    assert.deepEqual(Buffer.from(await openLegacyHold(heldAmbiguous.toString(),pass)),ambiguousBytes);
    await reviewPage.locator('#backups').setInputFiles(fixtureFile('unknown-coverage.json',Buffer.from(JSON.stringify({...data,drafts:undefined}))));
    await reviewPage.getByRole('button',{name:'Сверить профили'}).click();
    await reviewPage.getByText('Наличие черновиков неизвестно',{exact:true}).waitFor();
    assert(await seal.isDisabled());
    assert.deepEqual(writes,[]);assert.deepEqual(pageErrors,[]);
    console.log('PASS_V307_CURRENT_BACKUP',width,'synthetic verified backup, draft conflicts, local encrypted roundtrip, no upload');
   }finally{await ctx.close()}
  }
 }finally{await browser.close();await new Promise(ok=>server.close(ok))}
})().catch(e=>{console.error(e);process.exitCode=1});
