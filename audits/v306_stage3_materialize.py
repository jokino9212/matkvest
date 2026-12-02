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
# Claiming the same completed quest in stale tabs must consult the fresh
# protected profile, not the two stale in-memory boards. The existing reward
# calculation is retained; only entry point and acknowledgement are changed.
s=once(s,'function claimQuest(instanceId){','function claimQuest(instanceId){return mk305WithProfileTransaction(()=>mk306ClaimQuestLocked(instanceId))}\nfunction mk306ClaimQuestLocked(instanceId){')
s=once(s,'save();rewardPop(\x60🎁 Квест выполнен: +\x24{coins} 🪙\x24{xp?\x60 • +\x24{xp} XP\x60:""}\x60);openQuests();','save();rewardPop(\x60🎁 Квест выполнен: +\x24{coins} 🪙\x24{xp?\x60 • +\x24{xp} XP\x60:""}\x60);if(!mk306Runtime.defer(()=>openQuests()))openQuests();return {instanceId,coins,xp};')
s,count=re.subn(r'\?v=30603(?=["\'])','?v=30604',s)
assert count>=19
token=json.dumps(s,ensure_ascii=False).replace('<',r'\u003c').replace('\u2028',r'\u2028').replace('\u2029',r'\u2029')
p.write_bytes((outer[:start]+token+outer[start+n:]).encode())
sw.write_text(once(sw.read_text(),'const CACHE_NAME = "matkvest-iphone-v30603";','const CACHE_NAME = "matkvest-iphone-v30604";'))
subprocess.check_call(['python3','audits/g7_stage12_sync_pwa.py'],cwd=root)
print('STAGE3_CANDIDATE_SHA256',hashlib.sha256(p.read_bytes()).hexdigest())
