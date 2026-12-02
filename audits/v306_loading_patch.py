#!/usr/bin/env python3
"""Restyle the published v306 bootstrap and optimize its verified startup."""
from pathlib import Path
import hashlib, json, re, subprocess

root=Path(__file__).resolve().parents[1]
base="c6afabede77d01a1935c3377deec246f728b59e8"
expected="308c282a714d1f1e20d26d9cc91f73344599191a0ebe6c3320981f22674f2dbb"
p=root/"index.html"; worker=root/"sw.js"
def sha(raw): return hashlib.sha256(raw).hexdigest()
def once(s,a,b):
    if s.count(a)!=1: raise RuntimeError("Unexpected anchor: "+a[:80])
    return s.replace(a,b,1)
raw=p.read_bytes()
if sha(raw)!=expected: raise RuntimeError("Unexpected input build")
s=raw.decode("utf-8"); sw=worker.read_text(encoding="utf-8")
for file in ("audits/v306_idb_migration_candidate.js","audits/v306_idb_frontend_runtime.js"):
    old=subprocess.check_output(["git","show",base+":"+file],cwd=root).decode("utf-8")
    new=(root/file).read_text(encoding="utf-8")
    s=once(s,old,new)
style="""<style>
:root{color-scheme:light;--bg:#f3faf6;--ink:#17362c;--brand:#25845f;--muted:#526e61}
*{box-sizing:border-box}
html,body{margin:0;min-height:100%;background:var(--bg);color:var(--ink);font-family:Inter,system-ui,-apple-system,Segoe UI,Arial,sans-serif}
#mk306-boot{min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:24px;text-align:center}
.mk306-boot-inner{width:min(100%,360px);display:grid;justify-items:center;gap:12px}
.mk306-boot-logo{width:64px;height:64px;display:grid;place-items:center;border-radius:20px;background:linear-gradient(135deg,#25845f,#62bb92);color:white;font-size:38px;font-weight:800;line-height:1;box-shadow:0 12px 30px #25845f25}
.mk306-boot-title{font-size:clamp(26px,6vw,32px);font-weight:850;letter-spacing:-.04em;margin:0}
.mk306-boot-status{display:grid;justify-items:center;gap:12px;font-size:14px;line-height:1.5;color:var(--muted);animation:mk306-fade .2s .18s both}
.mk306-boot-status p{margin:0}
.mk306-boot-track{width:112px;height:4px;overflow:hidden;border-radius:99px;background:#dbe9e2}
.mk306-boot-track i{display:block;width:40%;height:100%;border-radius:99px;background:var(--brand);animation:mk306-sweep 1.15s ease-in-out infinite alternate}
@keyframes mk306-fade{from{opacity:0}to{opacity:1}}
@keyframes mk306-sweep{from{transform:translateX(-20%)}to{transform:translateX(165%)}}
@media(prefers-reduced-motion:reduce){.mk306-boot-status,.mk306-boot-track i{animation:none}.mk306-boot-track i{width:100%}}
</style>"""
s=once(s,'<title>МатКвест</title></head><body><p role="status" id="mk306-boot">Проверка сохранённых данных МатКвеста…</p>',
       '<title>МатКвест</title>'+style+'</head><body><main id="mk306-boot"><div class="mk306-boot-inner"><div class="mk306-boot-logo" aria-hidden="true">π</div><h1 class="mk306-boot-title">МатКвест</h1><div class="mk306-boot-status" role="status" aria-live="polite"><div class="mk306-boot-track" aria-hidden="true"><i></i></div><p>Загружаем приложение…</p></div></div></main>')
marker="\n const html="
if s.count(marker)!=1: raise RuntimeError("Ambiguous embedded document")
start=s.index(marker)+len(marker)
inner,n=json.JSONDecoder().raw_decode(s[start:])
if not isinstance(inner,str): raise RuntimeError("Invalid embedded document")
inner,count=re.subn(r'\?v=30601(?=["\'])','?v=30602',inner)
if count<19: raise RuntimeError("Missing versioned scripts")
token=json.dumps(inner,ensure_ascii=False).replace("<",r"\u003c").replace("\u2028",r"\u2028").replace("\u2029",r"\u2029")
s=s[:start]+token+s[start+n:]
output=s.encode("utf-8")
new_hash=sha(output)
sw=once(sw,'const APP_BUILD_HASH = "'+expected+'";','const APP_BUILD_HASH = "'+new_hash+'";')
sw=once(sw,'const CACHE_NAME = "matkvest-iphone-v30601";','const CACHE_NAME = "matkvest-iphone-v30602";')
p.write_bytes(output);worker.write_text(sw,encoding="utf-8")
print("LOADING_BUILD_SHA256",new_hash,len(output))
