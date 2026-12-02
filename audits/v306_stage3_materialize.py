#!/usr/bin/env python3
"""Stage 3 candidate only. Require byte-exact accepted stage 2 input."""
from pathlib import Path
import hashlib,json,re,subprocess
root=Path(__file__).resolve().parents[1]
p=root/'index.html'; sw=root/'sw.js'
base='5de57f33b99a59bd2aebc7e67c0a42990b9ba7c6'
assert hashlib.sha256(p.read_bytes()).hexdigest()=='79dcf860381e156f11e9afa56932f1f83e3d8b35653b3d11e904d08ee6647ce5'
def once(s,a,b):
    if s.count(a)!=1: raise RuntimeError('Unexpected anchor '+repr(a[:100]))
    return s.replace(a,b,1)
outer=p.read_text()
old=subprocess.check_output(['git','show',base+':audits/v306_idb_frontend_runtime.js'],cwd=root).decode()
outer=once(outer,old,(root/'audits/v306_idb_frontend_runtime.js').read_text())
marker='\n const html='
assert outer.count(marker)==1
start=outer.index(marker)+len(marker)
s,n=json.JSONDecoder().raw_decode(outer[start:])
s,count=re.subn(r'\?v=30603(?=["\'])','?v=30604',s)
assert count>=19
token=json.dumps(s,ensure_ascii=False).replace('<',r'\u003c').replace('\u2028',r'\u2028').replace('\u2029',r'\u2029')
p.write_bytes((outer[:start]+token+outer[start+n:]).encode())
sw.write_text(once(sw.read_text(),'const CACHE_NAME = "matkvest-iphone-v30603";','const CACHE_NAME = "matkvest-iphone-v30604";'))
subprocess.check_call(['python3','audits/g7_stage12_sync_pwa.py'],cwd=root)
print('STAGE3_CANDIDATE_SHA256',hashlib.sha256(p.read_bytes()).hexdigest())
