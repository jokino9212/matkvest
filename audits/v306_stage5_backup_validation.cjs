'use strict';
// Pure validation of the real migration module. This is supplementary to,
// never a substitute for, the native IndexedDB/Service Worker browser gate.
const assert=require('node:assert/strict');
require('./v306_idb_migration_candidate.js');
const validate=globalThis.mk306IdbMigration.validateFullBackup;
const fixture={format:'matkvest-4-backup',version:4,scope:'all',currentProfile:'A',profiles:{A:{profileId:'a',coins:100,xp:30,attemptHistory:[]},B:{profileId:'b',coins:15,xp:5}}};
const clone=()=>JSON.parse(JSON.stringify(fixture));
const cases=[
 ['valid',()=>clone(),true],
 ['wrong-format',()=>({...clone(),format:'wrong'}),false],
 ['wrong-version',()=>({...clone(),version:3}),false],
 ['partial',()=>({...clone(),scope:'current'}),false],
 ['missing-current',()=>({...clone(),currentProfile:'C'}),false],
 ['empty-profiles',()=>({...clone(),profiles:{}}),false],
 ['array-profiles',()=>({...clone(),profiles:[]}),false],
 ['empty-id',()=>{const x=clone();x.profiles.A.profileId='';return x},false],
 ['duplicate-id',()=>{const x=clone();x.profiles.B.profileId='a';return x},false],
 ['negative-coins',()=>{const x=clone();x.profiles.A.coins=-1;return x},false],
 ['fractional-xp',()=>{const x=clone();x.profiles.A.xp=1.5;return x},false],
 ['unsafe-int',()=>{const x=clone();x.profiles.A.coins=Number.MAX_SAFE_INTEGER+1;return x},false],
 ['invalid-history',()=>{const x=clone();x.profiles.A.attemptHistory={};return x},false],
 ['invalid-settings',()=>({...clone(),teacherSettings:[]}),false],
 ['prototype-name',()=>{const x=clone();x.profiles.constructor={profileId:'c',coins:0,xp:0};return x},false]
];
for(const [name,build,expected] of cases){
 const data=build(),before=JSON.stringify(data);let ok;
 try{ok=validate(data)===true}catch(_){ok=false}
 assert.equal(ok,expected,name);assert.equal(JSON.stringify(data),before,name+' mutated input');
 console.log('PASS_STAGE5_BACKUP_VALIDATION',name);
}
console.log('STAGE5_BACKUP_VALIDATION_SUMMARY',cases.length);
