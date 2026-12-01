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
# Allow the existing quest reducer to operate on an explicit transaction profile.
replace("function recordQuestEvent(event){","function recordQuestEvent(event,profileData=state){")
replace('if(!state||typeof state!=="object")return false;normalizeQuestState(state);ensureQuestBoard(state,{persist:false});const qstate=state.quests;let changed=false;', 'if(!profileData||typeof profileData!=="object")return false;normalizeQuestState(profileData);ensureQuestBoard(profileData,{persist:false});const qstate=profileData.quests;let changed=false;')
replace("function mk872ReadDraft(id=mk872ProfileId()){","function mk872ReadDraft(id=mk872ProfileId()){\n  if(window.mk306RuntimeActive?.())return window.mk306RuntimeReadDraft(id);")
replace("function mk872DeleteDraft(id=mk872ProfileId()){","function mk872DeleteDraft(id=mk872ProfileId()){if(window.mk306RuntimeActive?.())return false;")
replace("const draftRaw=JSON.stringify(d),rescueKey=JSON.stringify([profileId,d.attemptId]);","if(window.mk306RuntimeActive?.())return window.mk306RuntimeCaptureDraft(d);\n   const draftRaw=JSON.stringify(d),rescueKey=JSON.stringify([profileId,d.attemptId]);")
replace("</body></html>",'<script src="audits/v306_idb_shadow_candidate.js"></script>\n<script src="audits/v306_question_codec.js"></script>\n<script src="audits/v306_runtime_bridge.js"></script>\n</body></html>')
p.write_bytes(s.encode("utf-8"))
print("V306_ISOLATED_RUNTIME_SHA256",hashlib.sha256(p.read_bytes()).hexdigest())
