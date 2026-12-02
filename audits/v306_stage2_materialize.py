#!/usr/bin/env python3
"""Materialize bounded stage 2 changes against the exact published v30602."""
from pathlib import Path
import hashlib,json,re,subprocess
root=Path(__file__).resolve().parents[1]
p=root/"index.html"; sw=root/"sw.js"
base="6ce06069116674f5a762e062df9b3d4ed04017b0"
expected="3643edbc429724e8c0713f885e898dc3c8d03ab7d445711a5d1356b459478d6f"
def once(s,a,b):
    if s.count(a)!=1: raise RuntimeError("Unexpected anchor: "+repr(a[:100]))
    return s.replace(a,b,1)
raw=p.read_bytes()
if hashlib.sha256(raw).hexdigest()!=expected: raise RuntimeError("Unexpected input frontend")
outer=raw.decode()
old=subprocess.check_output(["git","show",base+":audits/v306_idb_frontend_runtime.js"],cwd=root).decode()
outer=once(outer,old,(root/"audits/v306_idb_frontend_runtime.js").read_text())
marker="\n const html="
if outer.count(marker)!=1: raise RuntimeError("Invalid bootstrap")
start=outer.index(marker)+len(marker)
s,n=json.JSONDecoder().raw_decode(outer[start:])
s=once(s,"mk305LastWrite=mk306Runtime.run(view=>{view.setItem(key,raw)}).then", "mk305LastWrite=mk306Runtime.stage(view=>{view.setItem(key,raw)}).then")
# Apply known scoped signature fixes from the previously isolated stage-2 candidate.
s=once(s,'if(sig!==mostRecent){registerSignature(sig);candidate._signature=sig;return candidate}', 'if(sig&&!wasUsedInBlock(sig)&&sig!==mostRecent){registerSignature(sig);candidate._signature=sig;return candidate}')
s=once(s,'candidate=generator();sig=signatureFn(candidate);registerSignature(sig);candidate._signature=sig;return candidate;', '''for(let i=0;i<Math.max(600,maxTries);i++){
 candidate=generator();sig=signatureFn(candidate);
 if(sig&&!wasUsedInBlock(sig)){registerSignature(sig);candidate._signature=sig;return candidate}
 }
 throw Error('Unique exercise pool exhausted');''')
s=once(s,"  v.__mk14master=true;\n  return v;", """  v.__mk14master=true;
  v.sig=JSON.stringify(['g8',raw,'mk14master',v.templateId,normalizePromptForCompare(v.text),correctChoicePlain(v)]);
  return v;""")
s=once(s,"freshQuiz=function(id){return upgrade(PRE_FRESH(id),rawCourseId(id),activeDifficulty());};", """freshQuiz=function(id){
 const b=blockSession,raw=rawCourseId(id),stage=activeDifficulty();
 if(!b||b.kind!=='g8quiz'||stage!==2)return upgrade(PRE_FRESH(id),raw,stage);
 const used=b.usedSignatures.slice(),history=historyList().slice();
 const original=PRE_FRESH(id);
 let result=upgrade(original,raw,stage);
 if(result===original)return result;
 b.usedSignatures.splice(0,b.usedSignatures.length,...used);
 const list=historyList();list.splice(0,list.length,...history);
 for(let i=0;i<120;i++){
  if(result.sig&&!used.includes(result.sig)){registerSignature(result.sig);result._signature=result.sig;return result;}
  result=upgrade(original,raw,stage);
 }
 throw Error('G8 master replacement exhausted '+raw);
};""")
# Serialize History API back navigation after durable profile/learning writes.
s=once(s,"let mk854HistoryReady=false;","let mk854HistoryReady=false;\nlet mk854BackPending=false;")
s=once(s,"function mk854BackOrHome(){",'''function mk854BackOnce(){
 if(mk854BackPending)return true;
 const route=mk854Route(),depth=mk854Depth();
 if(depth<=0)return false;
 mk854BackPending=true;
 Promise.resolve().then(async()=>{
  if(!await mk305FlushWrites()||depth!==mk854Depth()||!mk854SameRoute(route,mk854Route())){
   mk854BackPending=false;return;
  }
  history.back();
  setTimeout(()=>{mk854BackPending=false},2000);
 }).catch(error=>{mk854BackPending=false;console.error("MatKvest: navigation",error)});
 return true;
}
function mk854BackOrHome(){''')
s=once(s,' if(mk854Depth()>0){\n  try{history.back();return}catch(e){}\n }\n mk854HistoryWrite({screen:"home"},"replace");',' if(mk854BackOnce())return;\n mk854HistoryWrite({screen:"home"},"replace");')
s=once(s,' if(["topic","store","leaderboard","profiles","profileEdit"].includes(r.screen)&&mk854Depth()>0){\n  try{history.back();return}catch(e){}\n }',' if(["topic","store","leaderboard","profiles","profileEdit"].includes(r.screen)&&mk854BackOnce())return;')
s=once(s,'window.addEventListener("popstate",event=>{\n const st=event.state;','window.addEventListener("popstate",event=>{\n mk854BackPending=false;\n const st=event.state;')
s,count=re.subn(r'\?v=30602(?=["\'])','?v=30603',s)
if count<19: raise RuntimeError("Missing versioned scripts")
token=json.dumps(s,ensure_ascii=False).replace("<",r"\u003c").replace("\u2028",r"\u2028").replace("\u2029",r"\u2029")
p.write_bytes((outer[:start]+token+outer[start+n:]).encode())
g8=root/"g8-textbook.js"; g=g8.read_text()
g=once(g,"const sig=g8Sig(raw,stage,variant,visual?[item.text,JSON.stringify(visual)]:[item.text]);", """const signatureVisual=visual||(raw==='linear_function'&&stage===1&&variant==='graph'?item.graph:null);
 const sig=g8Sig(raw,stage,variant,signatureVisual?[item.text,JSON.stringify(signatureVisual)]:[item.text]);""")
g=once(g,"if(!plan.prompts.includes(prompt)){","if(candidate.sig&&!wasUsedInBlock(candidate.sig)&&!plan.prompts.includes(prompt)){")
g8.write_bytes(g.encode())
sw.write_text(once(sw.read_text(),'const CACHE_NAME = "matkvest-iphone-v30602";','const CACHE_NAME = "matkvest-iphone-v30603";'))
subprocess.check_call(["python3","audits/g7_stage12_sync_pwa.py"],cwd=root)
print("STAGE2_CANDIDATE_SHA256",hashlib.sha256(p.read_bytes()).hexdigest())
