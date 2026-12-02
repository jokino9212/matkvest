#!/usr/bin/env python3
"""Materialize only the v306 frontend candidate in a clean CI checkout.

Every edit is anchored; an unexpected source/build hash aborts without output.
The original native-storage snapshot is never deleted by the generated app.
"""
from pathlib import Path
import hashlib
import json
import re

root = Path(__file__).resolve().parents[1]
html_path = root / "index.html"
sw_path = root / "sw.js"
original_bytes = html_path.read_bytes()
source = original_bytes.decode("utf-8")
sw = sw_path.read_text(encoding="utf-8")
module = (root / "audits/v306_idb_migration_candidate.js").read_text(encoding="utf-8")
runtime = (root / "audits/v306_idb_frontend_runtime.js").read_text(encoding="utf-8")

def once(s, old, new):
    count = s.count(old)
    if count != 1:
        raise RuntimeError(f"Expected one anchor, found {count}: {old[:120]}")
    return s.replace(old, new, 1)

def digest(b):
    return hashlib.sha256(b).hexdigest()

old_hash = re.search(r'const APP_BUILD_HASH = "([a-f0-9]{64})";', sw).group(1)
if digest(original_bytes) != old_hash:
    raise RuntimeError("Original index.html does not match the verified service-worker hash")

start = source.index("const MK305_PROFILE_LOCK=")
end = source.index("function mk305FlushWrites()", start)
core = source[start:end]
queue_start = source.index("function mk305QueueProtectedWrite(value){")
queue_end = source.index("async function mk305WithProfileTransaction(fn){", queue_start)
queue = """function mk305QueueProtectedWrite(value){
 const local=JSON.parse(value),base=mk305LocalProfiles,name=currentProfile,serial=++mk305WriteSerial;
 const event=mk305EventSnapshot(base,local,name),key=MK305_PENDING_PREFIX+event.id,raw=JSON.stringify(event);
 mk305LocalProfiles=mk305Clone(local);
 // The event becomes durable independently of the subsequent drain. A crash
 // after this transaction leaves a replayable event, not an ambiguous debit.
 mk305LastWrite=mk306Runtime.run(view=>{view.setItem(key,raw)}).then(()=>mk306Runtime.run(()=>{
  const merged=mk305DrainWrites();
  if(serial===mk305WriteSerial&&currentProfile===name&&mk305Same(state,local[name])&&mk305Same(profiles,local)&&merged[name]){
   profiles=mk305Clone(merged);state={...EMPTY_STATE,...mk305Clone(merged[name])};mk305LocalProfiles=mk305Clone(merged);
  }
  if(serial===mk305WriteSerial)mk306ResolveProfileQuota();
  return true;
 })).catch(e=>{mk306Runtime.recordFailure(event);try{reportStorageError(e,true,"profiles")}catch(_){};return false});
 return mk305LastWrite;
}
"""
source = source[:queue_start]+queue+source[queue_end:]
source = once(source,"function mk305FlushWrites(){return mk305LastWrite}","async function mk305FlushWrites(){const latest=await mk305LastWrite;return latest!==false&&await mk306Runtime.flush()}")
lock = "navigator.locks.request(MK305_PROFILE_LOCK,"
if source.count(lock)!=3:
    raise RuntimeError("Unexpected number of protected transaction entry points")
source = source.replace(lock,"mk306Runtime.runCritical(")
source = once(source,"try{return mkV877CorruptProfiles||mk306QuotaIssues.size>0", "try{return mk306Runtime.unresolved()||mkV877CorruptProfiles||mk306QuotaIssues.size>0")
source = once(source,"function rewardPop(text){","function rewardPop(text){\n if(mk306Runtime.defer(()=>rewardPop(text)))return;")
source = once(source,"function mk861ShowReveal(result){","function mk861ShowReveal(result){\n if(mk306Runtime.defer(()=>mk861ShowReveal(result)))return;")
# A swallowed error in save() must not result in a successful economic transaction.
source = once(source,'}catch(e){reportStorageError(e,true,"profiles")}\n  stats();',
              '}catch(e){reportStorageError(e,true,"profiles");if(mk305InsideWrite)throw e}\n  stats();')
# Do not reload before the asynchronously persisted learning draft is verified.
source = once(source,"   if(typeof mk306HasUnresolvedStorage==='function'&&mk306HasUnresolvedStorage())return;\n   window.location.reload();",
              "   if(!await mk306Runtime.flush())return;\n   if(typeof mk306HasUnresolvedStorage==='function'&&mk306HasUnresolvedStorage())return;\n   window.location.reload();")
source = once(source,"  if(!reg||inFlight||document.visibilityState==='hidden')return;",
              "  if(!reg||inFlight||document.visibilityState==='hidden'||reg.installing||reg.active?.state!=='activated')return;")
source = once(source,"  reg.update().catch(reportFailure).finally(()=>{inFlight=false});",
              "  Promise.resolve().then(()=>{if(reg&&!reg.installing&&reg.active?.state==='activated')return reg.update()})\n   .catch(err=>{if(err?.name==='InvalidStateError'){lastCheck=0;return}reportFailure(err)})\n   .finally(()=>{inFlight=false});")
# Restore parser-order classic scripts, DOMContentLoaded and onload semantics
# after the IndexedDB preflight. The outer document runs no application code.
source = once(source,'<meta charset="utf-8">','<meta charset="utf-8">\n<script>mk306Runtime.installGuards();</script>')
source = once(source,"mountHomeDashboard();\n</script>\n</body></html>","mountHomeDashboard();\nmk306Runtime.markAppReady();\n</script>\n</body></html>")
# Same product version, separate PWA build epoch. Keep previous v306 cache.
source = re.sub(r'\?v=306(?=["\'])', '?v=30601', source)
def js_string(value):
    return json.dumps(value,ensure_ascii=False).replace("<",r"\u003c").replace("\u2028",r"\u2028").replace("\u2029",r"\u2029")
if "</script" in module.lower() or "</script" in runtime.lower():
    raise RuntimeError("Unsafe inline script terminator")
bootstrap = """<!doctype html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive,nosnippet,noimageindex">
<title>МатКвест</title></head><body><p role="status" id="mk306-boot">Проверка сохранённых данных МатКвеста…</p>
<script>""" + module + "\n" + runtime + """
(async()=>{
 const html=APP_HTML;
 const drain=new Function("localStorage","let mkV877CorruptProfiles=false; function reportStorageError(e){throw e}\\n"+CORE+"\\nreturn mk305DrainWrites();");
 try{
  await mk306Runtime.boot(drain);
  document.open();document.write(html);document.close();
 }catch(error){mk306Runtime.fail(error)}
})();
</script></body></html>"""
bootstrap = bootstrap.replace("APP_HTML",js_string(source),1).replace("CORE",js_string(core),1)
output=bootstrap.encode("utf-8")
new_hash=digest(output)
sw=once(sw,'const APP_BUILD_HASH = "'+old_hash+'";','const APP_BUILD_HASH = "'+new_hash+'";')
sw=once(sw,'const CACHE_NAME = "matkvest-iphone-v306";','const CACHE_NAME = "matkvest-iphone-v30601";')
# Verify unchanged external script bytes against the worker's existing manifest.
manifest=json.loads(re.search(r"const SCRIPT_HASHES = (\{[^\n]+\});",sw).group(1))
for file, expected in manifest.items():
    if digest((root/file).read_bytes())!=expected:
        raise RuntimeError("External script mismatch: "+file)
html_path.write_bytes(output)
sw_path.write_text(sw,encoding="utf-8")
print("IDB frontend candidate",len(output),"bytes; SHA256",new_hash)
