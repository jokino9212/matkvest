#!/usr/bin/env python3
"""Conservative source census. Not a proof that every writer has been fenced."""
import hashlib
import json
import re
from collections import Counter
from pathlib import Path

root=Path(".")
sources=[root/"index.html",root/"sw.js"]
sources+=sorted(p for p in root.glob("*.js") if p.name!="sw.js")
sources+=sorted((root/"assets/ui").rglob("*.js"))
rules={
 "direct_storage": r"\b(?:localStorage|sessionStorage)\s*(?:\.\s*(?:setItem|removeItem|clear)\s*\(|\[\s*[^\]\n]+\s*\]\s*=|\.\s*[\w$]+\s*=(?!=))",
 "storage_reference": r"\b(?:localStorage|sessionStorage|Storage\.prototype)\b",
 "storage_wrappers": r"\b(?:mkV877ProtectedSet|mkV877ProtectedRemove|mk305PublishProfiles|mk305WithProfileTransaction|mk305FlushWrites|mk861CommitProfileState|mk861RestoreStorageSnapshot|persistSilently|save)\s*\(",
 "idb_reference": r"\b(?:indexedDB|IDBDatabase|IDBTransaction|IDBObjectStore)\b",
 "possible_idb_write": r"\.\s*(?:transaction|objectStore|createObjectStore|deleteObjectStore|put|add|delete|clear|abort)\s*\(",
 "dynamic_execution": r"\b(?:eval|Function|importScripts)\s*\(|\bimport\s*\(",
 "cross_context": r"\b(?:BroadcastChannel|SharedWorker|serviceWorker|navigator\.locks|postMessage|storage)\b",
 "profile_replacement": r"\b(?:profiles|state|currentProfile|pendingImport)\s*=(?!=|>)",
}
compiled={k:re.compile(v) for k,v in rules.items()}
report={"schema":1,"status":"UNREVIEWED_CANDIDATES_ONLY","files":[],"hits":[]}
for p in dict.fromkeys(sources):
    raw=p.read_bytes()
    source=raw.decode("utf-8")
    report["files"].append({"path":str(p),"sha256":hashlib.sha256(raw).hexdigest(),"bytes":len(raw)})
    for n,line in enumerate(source.splitlines(),1):
        for kind,rx in compiled.items():
            for m in rx.finditer(line):
                lo=max(0,m.start()-80);hi=min(len(line),m.end()+120)
                report["hits"].append({"path":str(p),"line":n,"column":m.start()+1,"kind":kind,
                                       "match":m.group()[:180],"excerpt":line[lo:hi]})
counts=Counter(x["kind"] for x in report["hits"])
report["counts"]=dict(sorted(counts.items()))
out=Path("v306-writer-census.json")
out.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
assert report["counts"].get("direct_storage",0)>0
assert report["counts"].get("storage_wrappers",0)>0
assert report["counts"].get("idb_reference",0)>0
print("V306_WRITER_CENSUS",json.dumps({"files":len(report["files"]),"counts":report["counts"],"sha256":hashlib.sha256(out.read_bytes()).hexdigest()}))
for hit in report["hits"]:
    if hit["kind"] in {"direct_storage","idb_reference"} and hit["path"]=="index.html":
        print("V306_WRITER_CANDIDATE",json.dumps(hit,ensure_ascii=False))
print("No static census can establish exclusion of uncoordinated legacy writers; activation remains disabled.")
