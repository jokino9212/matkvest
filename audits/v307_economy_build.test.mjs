import test from 'node:test';
import assert from 'node:assert/strict';
import {economyBuild} from '../integrations/v307/economy_build.mjs';
const archived='7e6e2b8de44e1eb4888b34f012288c32e24643eafe9c350fe79e9881935cb318';
const current='20dee547e85788b809b0cb377ded1e189ca09d60e1a5e989116c75b48975f9bd';
const items=Array.from({length:262},(_,i)=>({id:'i'+i,category:'test'}));
const withBuild=b=>items.map(row=>({...row,source_build:b}));
test('keep the exact archived pin and accept only coherently labelled current artwork',()=>{
 assert.equal(economyBuild(items,{build:archived,items}),archived);
 assert.equal(economyBuild(withBuild(current),{build:current,items}),current);
 assert.throws(()=>economyBuild(items,{build:current,items}),/ECONOMY_POLICY_MISMATCH/);
 assert.throws(()=>economyBuild(withBuild(current),{build:archived,items}),/ECONOMY_POLICY_MISMATCH/);
});
test('unknown, mixed, duplicate and mismapped art/catalogue are refused',()=>{
 const mixed=withBuild(current);mixed[2].source_build=archived;
 const foreign=withBuild(current);foreign[2].category='foreign';
 const duplicate=withBuild(current);duplicate[2].id=duplicate[3].id;
 for(const rows of [withBuild('some-other-build'),mixed,foreign,duplicate])assert.throws(()=>economyBuild(rows,{build:current,items}),/ECONOMY_POLICY_MISMATCH/);
});
