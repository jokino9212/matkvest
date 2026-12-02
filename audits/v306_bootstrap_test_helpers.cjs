'use strict';
// Decode only the anchored JSON string in the v306 bootstrap; do not evaluate it.
const assert=require('node:assert/strict');
function applicationHtml(bytes){
 const html=String(bytes),marker='\n const html=';
 if(!html.includes('mk306Runtime.boot(drain)'))return html;
 const start=html.indexOf(marker);
 assert(start>=0&&html.indexOf(marker,start+marker.length)<0,'Ambiguous bootstrap');
 const suffix=html.slice(start+marker.length);
 assert(suffix[0]==='"','Missing application document');
 let end=1;for(;end<suffix.length;end++){if(suffix[end]==='\\'){end++;continue}if(suffix[end]==='"')break}
 assert(end<suffix.length,'Unterminated application document');
 const inner=JSON.parse(suffix.slice(0,end+1));
 assert(/^<!doctype html/i.test(inner),'Invalid application document');
 return inner;
}
async function ready(page){
 await page.waitForFunction(()=>window.mk306Runtime?window.mk306Runtime.ready||window.mk306Runtime.failed:typeof window.openGrade==='function',{}, {timeout:90000});
 const state=await page.evaluate(async()=>window.mk306Runtime?{failed:mk306Runtime.failed,flushed:await mk306Runtime.flush()}:null);
 if(state)assert.deepEqual(state,{failed:false,flushed:true},'Application storage not ready');
}
module.exports={applicationHtml,ready};
