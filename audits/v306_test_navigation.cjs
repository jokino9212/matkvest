'use strict';
// Browser tests use an actual secure loopback origin, never file:// for IndexedDB/Web Locks.
const {applicationHtml,ready}=require('./v306_bootstrap_test_helpers.cjs');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
let origin;
function localOrigin(){
 if(origin)return origin;
 origin=new Promise((resolve,reject)=>{
  const root=path.resolve(__dirname,'..');
  const server=http.createServer((req,res)=>{
   const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   const name=pathname.replace(/^\/matkvest\//,'')||'index.html';
   const f=path.resolve(root,name);
   if(!pathname.startsWith('/matkvest/')||!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end()}
   const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.css':'text/css'};
   res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');fs.createReadStream(f).pipe(res);
  });
  server.once('error',reject);server.listen(0,'127.0.0.1',()=>{server.unref();resolve('http://127.0.0.1:'+server.address().port+'/matkvest/')});
 });
 return origin;
}
async function gotoApp(page,url,options){
 const actual=url.startsWith('file:')?await localOrigin():url;
 const response=await page.goto(actual,options);await ready(page);return response;
}
async function reloadApp(page,options){
 // Navigation must begin after the actual durable transaction completes, not a fixed sleep.
 const flushed=await page.evaluate(async()=>window.mk306Runtime?await mk305FlushWrites():true);
 assert.equal(flushed,true,'Unconfirmed save before navigation');
 const response=await page.reload(options);await ready(page);return response;
}
module.exports={gotoApp,reloadApp,applicationHtml};
