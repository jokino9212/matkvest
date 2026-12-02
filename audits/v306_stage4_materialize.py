#!/usr/bin/env python3
"""Stage 4 candidate; preserve pinned stage 3 input."""
from pathlib import Path
import hashlib,json,re,subprocess
root=Path(__file__).resolve().parents[1]
p=root/'index.html';sw=root/'sw.js'
base='66c575c57a11a7d99dc2fa256c15b76dfc2cb740'
assert hashlib.sha256(p.read_bytes()).hexdigest()=='1609671191f3fd102c9b954aea8c94129c843b155f67aedb0934ad94bba5ffda'
def once(s,a,b):
    if s.count(a)!=1: raise RuntimeError('Unexpected anchor '+repr(a[:100]))
    return s.replace(a,b,1)
outer=p.read_text()
for file in ['audits/v306_idb_migration_candidate.js','audits/v306_idb_frontend_runtime.js']:
    old=subprocess.check_output(['git','show',base+':'+file],cwd=root).decode()
    outer=once(outer,old,(root/file).read_text())
outer=once(outer,'}catch(error){mk306Runtime.fail(error)}','}catch(error){mk306Runtime.failBoot(error)}')
marker='\n const html='
assert outer.count(marker)==1
start=outer.index(marker)+len(marker)
s,n=json.JSONDecoder().raw_decode(outer[start:])
s,count=re.subn(r'\?v=30604(?=["\'])','?v=30605',s)
assert count>=19
token=json.dumps(s,ensure_ascii=False).replace('<',r'\u003c').replace('\u2028',r'\u2028').replace('\u2029',r'\u2029')
p.write_bytes((outer[:start]+token+outer[start+n:]).encode())
sw.write_text(once(sw.read_text(),'const CACHE_NAME = "matkvest-iphone-v30604";','const CACHE_NAME = "matkvest-iphone-v30605";'))
subprocess.check_call(['python3','audits/g7_stage12_sync_pwa.py'],cwd=root)
print('STAGE4_CANDIDATE_SHA256',hashlib.sha256(p.read_bytes()).hexdigest())
