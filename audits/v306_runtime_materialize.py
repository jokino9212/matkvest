#!/usr/bin/env python3
"""CI-only materialization of partial actual v306 IndexedDB integration."""
from pathlib import Path
import hashlib
p=Path("index.html")
raw=p.read_bytes()
if hashlib.sha256(raw).hexdigest()!="3e21deaf9f0aa6b4ba926e4dbdd8b7d04075f2992b4db81dbd37d0e0b7b28f2d":
    raise SystemExit("Require exact accepted expanded hotfix")
s=raw.decode("utf-8")
def replace(old,new):
    global s
    if s.count(old)!=1: raise SystemExit("Ambiguous runtime integration anchor: "+repr(old[:100]))
    s=s.replace(old,new,1)
# Preserve the subsequently published title-only correction, without
# altering the retained accepted rescue artifact.
replace('<title>МатКвест — 1–2–3–4–5–6–7–8 класс</title>','<title>МатКвест</title>\n<meta property="og:title" content="МатКвест">\n<meta property="og:site_name" content="МатКвест">\n<meta name="twitter:title" content="МатКвест">')
assert hashlib.sha256(s.encode("utf-8")).hexdigest()=="56bb211db43bdf1cee1723f90e59707229729e151c72fb54f95947b7c58efca9"
# History reducer is used with the isolated transaction profile; legacy callers retain persistence.
replace("function recordTrainingSession(snapshot){","function recordTrainingSession(snapshot,persist=true){")
replace("a.lastSessionAt=endedAt;save();return true","a.lastSessionAt=endedAt;if(persist)save();return true")
# Allow the existing quest reducer to operate on an explicit transaction profile.
replace("function recordQuestEvent(event){","function recordQuestEvent(event,profileData=state){")
replace('if(!state||typeof state!=="object")return false;normalizeQuestState(state);ensureQuestBoard(state,{persist:false});const qstate=state.quests;let changed=false;', 'if(!profileData||typeof profileData!=="object")return false;normalizeQuestState(profileData);ensureQuestBoard(profileData,{persist:false});const qstate=profileData.quests;let changed=false;')
replace("function mk872ReadDraft(id=mk872ProfileId()){","function mk872ReadDraft(id=mk872ProfileId()){\n  if(window.mk306RuntimeActive?.())return window.mk306RuntimeReadDraft(id);")
replace("function mk872DeleteDraft(id=mk872ProfileId()){","function mk872DeleteDraft(id=mk872ProfileId()){if(window.mk306RuntimeActive?.())return false;")
replace("const draftRaw=JSON.stringify(d),rescueKey=JSON.stringify([profileId,d.attemptId]);","if(window.mk306RuntimeActive?.())return window.mk306RuntimeCaptureDraft(d);\n   const draftRaw=JSON.stringify(d),rescueKey=JSON.stringify([profileId,d.attemptId]);")
# The late master upgrade replaces a generated question after the older
# planner registers its signature. Reconcile only that known boundary.
replace("  v.__mk14master=true;\n  return v;", """  v.__mk14master=true;
  v.sig=JSON.stringify(['g8',raw,'mk14master',v.templateId,normalizePromptForCompare(v.text),correctChoicePlain(v)]);
  return v;""")
replace("freshQuiz=function(id){return upgrade(PRE_FRESH(id),rawCourseId(id),activeDifficulty());};", """freshQuiz=function(id){
 const b=blockSession,raw=rawCourseId(id),stage=activeDifficulty();
 if(!b||b.kind!=='g8quiz'||stage!==2)return upgrade(PRE_FRESH(id),raw,stage);
 const used=b.usedSignatures.slice(),history=historyList().slice();
 const original=PRE_FRESH(id);
 let result=upgrade(original,raw,stage);
 if(result===original)return result;
 b.usedSignatures.splice(0,b.usedSignatures.length,...used);
 const list=historyList();list.splice(0,list.length,...history);
 for(let i=0;i<120;i++){
  if(result.sig&&!used.includes(result.sig)){
   registerSignature(result.sig);result._signature=result.sig;return result;
  }
  result=upgrade(original,raw,stage);
 }
 throw Error('G8 master replacement exhausted '+raw);
};""")
# In the synthetic typed runtime, never return a known in-block duplicate
# from the legacy bounded fallback. Recent history may be relaxed, not
# current-block uniqueness. Exhaustion is explicit and leaves the transaction intact.
replace('if(sig!==mostRecent){registerSignature(sig);candidate._signature=sig;return candidate}', 'if(sig&&!wasUsedInBlock(sig)&&sig!==mostRecent){registerSignature(sig);candidate._signature=sig;return candidate}')
replace('candidate=generator();sig=signatureFn(candidate);registerSignature(sig);candidate._signature=sig;return candidate;', """for(let i=0;i<Math.max(600,maxTries);i++){
   candidate=generator();sig=signatureFn(candidate);
   if(sig&&!wasUsedInBlock(sig)){registerSignature(sig);candidate._signature=sig;return candidate}
 }
 throw Error('Unique exercise pool exhausted');""")
replace("if(attempt)mk872RequestExerciseSkip(host,newTask);","if(attempt)mk872RequestExerciseSkip(host,window.mk306RuntimeActive?.()?window.mk306RuntimeSkipExercise:newTask);")
replace("if(attempt)mk872RequestExerciseSkip(host,practice);","if(attempt)mk872RequestExerciseSkip(host,window.mk306RuntimeActive?.()?window.mk306RuntimeSkipExercise:practice);")
replace('feedback.innerHTML=format(reward,item.remediationOutcome);','feedback.innerHTML=item.skipped?skippedQuizFeedback(item.correctAnswerHtml||esc(item.correctAnswer),item.explanation):format(reward,item.remediationOutcome);')
replace("</body></html>",'<script src="audits/v306_idb_shadow_candidate.js"></script>\n<script src="audits/v306_question_codec.js"></script>\n<script src="audits/v306_runtime_bridge.js"></script>\n</body></html>')
# The textbook generator bypasses freshCandidate. Its stage-1 graph
# previously signed only the invariant question text, not the visible line.
g8=Path("g8-textbook.js")
g8s=g8.read_text(encoding="utf-8")
def g8replace(old,new):
    global g8s
    if g8s.count(old)!=1: raise SystemExit("Ambiguous textbook anchor: "+repr(old[:100]))
    g8s=g8s.replace(old,new,1)
g8replace("const sig=g8Sig(raw,stage,variant,visual?[item.text,JSON.stringify(visual)]:[item.text]);", """const signatureVisual=visual||(raw==='linear_function'&&stage===1&&variant==='graph'?item.graph:null);
 const sig=g8Sig(raw,stage,variant,signatureVisual?[item.text,JSON.stringify(signatureVisual)]:[item.text]);""")
g8replace("if(!plan.prompts.includes(prompt)){","if(candidate.sig&&!wasUsedInBlock(candidate.sig)&&!plan.prompts.includes(prompt)){")
g8.write_bytes(g8s.encode("utf-8"))
p.write_bytes(s.encode("utf-8"))
print("V306_ISOLATED_RUNTIME_SHA256",hashlib.sha256(p.read_bytes()).hexdigest())
