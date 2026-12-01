#!/usr/bin/env python3
"""Read-only, heuristic call-site index for manual review; not a parser or proof."""
import json,re,hashlib
from pathlib import Path
src=Path("index.html").read_text(encoding="utf-8")
lines=src.splitlines()
report=json.loads(Path("v306-writer-census.json").read_text())
kinds={"storage_wrappers","profile_replacement","possible_idb_write","idb_reference","dynamic_execution","cross_context"}
decl=re.compile(r"\b(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(")
anchors=[]
for i,line in enumerate(lines,1):
    for m in decl.finditer(line): anchors.append((i,m.start()+1,m.group(1)))
groups={}
for row in report["hits"]:
    if row["kind"] not in kinds:continue
    where=(row["line"],row["column"])
    prior=[a for a in anchors if a[:2]<=where] if row["path"]=="index.html" else []
    name=prior[-1][2] if prior else "(unresolved)"
    key=(row["path"],name,row["kind"])
    groups.setdefault(key,[]).append({"line":row["line"],"column":row["column"],"excerpt":row["excerpt"]})
result={"status":"HEURISTIC_NEAREST_PRECEDING_DECLARATION_NOT_CALL_GRAPH","sourceSHA256":hashlib.sha256(src.encode()).hexdigest(),"groups":[{"path":p,"nearestDeclaration":n,"kind":k,"matches":v} for (p,n,k),v in sorted(groups.items())]}
Path("v306-indirect-writer-index.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
print("V306_INDIRECT_WRITER_INDEX",json.dumps({"groups":len(groups),"matches":sum(map(len,groups.values()))}))
for line in [10195,10228,10259,28236,28291,28725]:
    lo=max(0,line-12);hi=min(len(lines),line+28)
    print("V306_SOURCE_WINDOW",line)
    for i in range(lo,hi):print(f"{i+1}: {lines[i][:500]}")
