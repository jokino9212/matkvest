'use strict';
// Conservative syntactic writer reachability, not a sound JavaScript call graph.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),acorn=require('acorn');
const read=p=>fs.readFileSync(p,'utf8');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const sources=['index.html','sw.js',...fs.readdirSync('.').filter(p=>p.endsWith('.js')&&p!=='sw.js')];
function recurse(dir){if(!fs.existsSync(dir))return;for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())recurse(p);else if(p.endsWith('.js'))sources.push(p)}}
recurse('assets/ui');
const report={schema:1,status:'CONSERVATIVE_SYNTAX_CANDIDATES_NOT_VERIFIED_CALL_GRAPH',files:[],units:[],functions:[],calls:[],sinks:[],parseErrors:[],unresolvedDynamic:[]};
const roots=new Set(['save','persistSilently','mkV877ProtectedSet','mkV877ProtectedRemove','mkV877WriteReplacement','mk305PublishProfiles','mk305QueueProtectedWrite','mk305DrainWrites','mk305WithProfileTransaction','mk861CommitProfileState','mk861RestoreStorageSnapshot','mk872PersistDraft','mk872DeleteDraft','mk873RefundJournal','mk873RecordRefund','mk873ProjectRefunds']);
const ident=n=>n?.type==='Identifier'?n.name:null;
function property(n){if(!n||n.type!=='MemberExpression')return null;return n.computed?(n.property.type==='Literal'?String(n.property.value):null):ident(n.property)}
function callName(n){return ident(n)||property(n)}
function storageObject(n){
 if(!n)return null;
 if(n.type==='Identifier'&&['localStorage','sessionStorage','indexedDB'].includes(n.name))return n.name;
 if(n.type==='MemberExpression'&&['localStorage','sessionStorage','indexedDB'].includes(property(n)))return property(n);
 return null;
}
function fnName(n,parent){
 if(n.id?.name)return n.id.name;
 if(parent?.type==='VariableDeclarator')return ident(parent.id);
 if(parent?.type==='AssignmentExpression')return callName(parent.left);
 if(parent?.type==='Property'||parent?.type==='MethodDefinition')return parent.computed?null:(ident(parent.key)||String(parent.key?.value||''));
 return null;
}
function scan(file,code,base,unit,sourceType){
 let ast;
 try{ast=acorn.parse(code,{ecmaVersion:'latest',sourceType,locations:true,allowHashBang:true})}
 catch(error){report.parseErrors.push({file,unit,line:base+(error.loc?.line||1)-1,message:error.message});return}
 const loc=n=>({file,unit,line:base+n.loc.start.line-1,column:n.loc.start.column+1});
 const rootId=file+':'+unit+':root';
 report.functions.push({id:rootId,name:null,root:true,...loc(ast)});
 const stack=[{n:ast,parent:null,owner:rootId}];
 while(stack.length){
  const {n,parent,owner:outer}=stack.pop();
  if(!n||typeof n.type!=='string')continue;
  let owner=outer;
  if(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(n.type)){
   owner=file+':'+unit+':'+n.start;
   const name=fnName(n,parent);
   report.functions.push({id:owner,name,root:false,...loc(n)});
   // Callback creation is not execution; keep this as conservative containment.
   report.calls.push({from:outer,toId:owner,kind:'nested_function_candidate',...loc(n)});
  }
  if(n.type==='CallExpression'||n.type==='NewExpression'){
   const name=callName(n.callee),obj=storageObject(n.callee?.object);
   if(obj&&['setItem','removeItem','clear','open','deleteDatabase'].includes(name)){
    report.sinks.push({owner,kind:'direct_storage_or_idb',object:obj,method:name,...loc(n)});
   }else if(['put','add','delete','clear','createObjectStore','deleteObjectStore','transaction','abort'].includes(name)&&n.callee.type==='MemberExpression'){
    report.sinks.push({owner,kind:'unresolved_member_mutation',method:name,...loc(n)});
   }
   if(name)report.calls.push({from:owner,name,kind:n.callee.type==='Identifier'?'identifier_call':'member_call_candidate',...loc(n)});
   else report.unresolvedDynamic.push({owner,kind:'computed_or_indirect_call',...loc(n)});
   for(const arg of n.arguments||[]){const candidate=ident(arg);if(candidate)report.calls.push({from:owner,name:candidate,kind:'argument_reference_candidate',...loc(arg)})}
   if(['eval','Function','importScripts'].includes(name))report.unresolvedDynamic.push({owner,kind:name,...loc(n)});
  }
  if(n.type==='AssignmentExpression'||n.type==='UpdateExpression'){
   const left=n.left||n.argument,obj=storageObject(left?.object);
   if(obj)report.sinks.push({owner,kind:'storage_member_assignment',object:obj,...loc(n)});
   if(['state','profiles','currentProfile','pendingImport'].includes(ident(left)))report.sinks.push({owner,kind:'profile_replacement',method:ident(left),...loc(n)});
  }
  if(n.type==='ImportExpression')report.unresolvedDynamic.push({owner,kind:'dynamic_import',...loc(n)});
  for(const [key,value] of Object.entries(n)){
   if(['loc','start','end'].includes(key))continue;
   if(Array.isArray(value)){for(let i=value.length-1;i>=0;i--)if(value[i]?.type)stack.push({n:value[i],parent:n,owner})}
   else if(value?.type)stack.push({n:value,parent:n,owner});
  }
 }
}
for(const file of [...new Set(sources)]){
 const raw=read(file);report.files.push({path:file,sha256:sha(raw),bytes:Buffer.byteLength(raw)});
 if(file==='index.html'){
  const rx=/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  for(const m of raw.matchAll(rx)){
   const attr=m[1],type=(attr.match(/\btype\s*=\s*["']([^"']+)["']/i)||[])[1]||'';
   const src=(attr.match(/\bsrc\s*=\s*["']([^"']+)["']/i)||[])[1]||null;
   const base=raw.slice(0,m.index+m[0].indexOf('>')+1).split('\n').length;
   if(src){report.units.push({file,base,src,status:'external_reference_not_resolved_by_inline_scan'});continue}
   if(type&&!['module','text/javascript','application/javascript','text/ecmascript','application/ecmascript'].includes(type)){
    report.units.push({file,base,type,status:'non_executable_script_type'});continue;
   }
   const unit='inline_'+base;report.units.push({file,base,unit,status:'scan'});
   scan(file,m[2],base,unit,type==='module'?'module':'script');
  }
 }else{
  const module=/\b(?:import|export)\s+(?:[\w*{]|default\b)/.test(raw);
  report.units.push({file,base:1,unit:'file',status:'scan'});
  scan(file,raw,1,'file',module?'module':'script');
 }
}
const names=new Map();for(const f of report.functions){if(f.name){if(!names.has(f.name))names.set(f.name,[]);names.get(f.name).push(f.id)}}
const reverse=new Map();function edge(to,from){if(!reverse.has(to))reverse.set(to,new Set());reverse.get(to).add(from)}
for(const c of report.calls){
 if(c.toId){edge(c.toId,c.from);continue}
 const candidates=names.get(c.name)||[];
 for(const target of candidates)edge(target,c.from);
 if(candidates.length>1)c.ambiguous=true;
}
const targets=new Set(report.functions.filter(f=>roots.has(f.name)).map(f=>f.id));
for(const sink of report.sinks)if(sink.kind==='direct_storage_or_idb'||sink.kind==='storage_member_assignment')targets.add(sink.owner);
const reach=new Set(targets),queue=[...targets];
while(queue.length){const id=queue.pop();for(const from of reverse.get(id)||[])if(!reach.has(from)){reach.add(from);queue.push(from)}}
report.reachable=report.functions.filter(f=>reach.has(f.id));
report.rootNamesFound=[...roots].filter(n=>names.has(n));
report.rootNamesMissing=[...roots].filter(n=>!names.has(n));
// Smaller actionable slice: identifier calls to known v306 writers, with
// enclosing function identity, line and call location. Still not binding resolution.
const byId=new Map(report.functions.map(f=>[f.id,f]));
report.directRootCallers={};
for(const name of roots){
 const calls=report.calls.filter(c=>c.kind==='identifier_call'&&c.name===name);
 report.directRootCallers[name]=calls.map(c=>({caller:byId.get(c.from)?.name||'(anonymous/root)',callerId:c.from,file:c.file,line:c.line,column:c.column}));
}
report.directRootCallerCount=Object.values(report.directRootCallers).reduce((n,a)=>n+a.length,0);
report.limitations=['Names are not lexical binding resolution; overloaded names and member calls overapproximate.','Nested function containment and argument references are candidates, not execution.','Dynamic aliases, inline HTML handlers and external scripts require separate review.','Uncoordinated historical tabs are not fenced by static analysis.'];
const out=JSON.stringify(report);
fs.writeFileSync('v306-writer-ast.json',out);
console.log('V306_WRITER_AST',JSON.stringify({files:report.files.length,units:report.units.length,functions:report.functions.length,calls:report.calls.length,sinks:report.sinks.length,reachable:report.reachable.length,ambiguousCalls:report.calls.filter(c=>c.ambiguous).length,unresolvedDynamic:report.unresolvedDynamic.length,parseErrors:report.parseErrors,rootNamesFound:report.rootNamesFound,rootNamesMissing:report.rootNamesMissing,sha256:sha(out)}));
console.log('V306_DIRECT_WRITER_CALLERS',JSON.stringify(report.directRootCallers));
const known=report.reachable.filter(f=>f.file==='index.html'&&f.name&&!roots.has(f.name));
console.log('V306_WRITER_AST_NAMED_REACHABLE',JSON.stringify(known.map(f=>({name:f.name,line:f.line}))));
assertGate();
function assertGate(){if(report.parseErrors.length||!report.rootNamesFound.includes('mk305PublishProfiles')||!report.rootNamesFound.includes('mk872PersistDraft')||!report.rootNamesFound.includes('mk873RecordRefund')||!targets.size)process.exitCode=1}
