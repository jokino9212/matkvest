#!/usr/bin/env python3
"""Read-only release preparation; produces a deterministic frontend overlay, never deploys."""
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import zipfile

BASE = "6ce06069116674f5a762e062df9b3d4ed04017b0"
ACCEPTED = "426a450559605910b929f35140bcf1ab30616f51"
FILES = ("g8-textbook.js", "index.html", "sw.js")
EXPECTED = {
    "g8-textbook.js": "a2f0fcb535ad692300442ede3b1d76d5120057ff790efbfcb5644f9c2dd3555c",
    "index.html": "20dee547e85788b809b0cb377ded1e189ca09d60e1a5e989116c75b48975f9bd",
    "sw.js": "f9ad59ee9e558d83e69282304005405f44443b79c6b9d0255d96931d0b02c4f8",
}
def git(*args):
    return subprocess.check_output(["git", *args])
def sha(data):
    return hashlib.sha256(data).hexdigest()
def require(condition, message):
    if not condition:
        raise SystemExit("FAIL: " + message)
def runtime_changes(left, right):
    changed = git("diff", "--name-only", "--no-renames", "-z", left, right).decode().split("\0")
    return sorted(p for p in changed if p and not p.startswith(("audits/", ".github/workflows/")))
def pack(entries):
    target = io.BytesIO()
    with zipfile.ZipFile(target, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, data in sorted(entries.items()):
            info = zipfile.ZipInfo(name, (1980,1,1,0,0,0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return target.getvalue()
def main():
    require(git("rev-parse","refs/remotes/origin/main").decode().strip() == BASE, "Main moved; re-evaluate overlay")
    require(runtime_changes(BASE, ACCEPTED) == sorted(FILES), "Unexpected accepted runtime paths")
    require(runtime_changes(ACCEPTED, "HEAD") == [], "Runtime differs from tested candidate")
    require(not git("status","--porcelain","--untracked-files=no"), "Tracked checkout modified")
    payload = {}
    manifest = {"format":"matkvest-v306-frontend-overlay-v1","base":BASE,
                "accepted":ACCEPTED,"publication_authorized":False,
                "regression_ci":[46960923950,46960943250,46960943438],
                "files":{}}
    for name in FILES:
        old = git("show",f"{BASE}:{name}")
        candidate = git("show",f"{ACCEPTED}:{name}")
        require(sha(candidate)==EXPECTED[name],f"{name}: accepted hash mismatch")
        require(Path(name).read_bytes()==candidate,f"{name}: checkout differs")
        manifest["files"][name]={"before_sha256":sha(old),"after_sha256":sha(candidate),"size":len(candidate)}
        payload[name]=candidate
    subprocess.run(["python3","audits/g7_stage12_sync_pwa.py","--check"],check=True)
    old_worker=git("show",f"{BASE}:sw.js").decode()
    new_worker=payload["sw.js"].decode()
    def cache_version(source):
        matches=re.findall(r'const CACHE_NAME = "matkvest-iphone-v(\d+)";',source)
        require(len(matches)==1,"Ambiguous cache version")
        return int(matches[0])
    require(cache_version(new_worker)>cache_version(old_worker),"Cache version did not advance")
    manifest["cache"]={"before":cache_version(old_worker),"after":cache_version(new_worker)}
    manifest["rollback"]="Do not downgrade IndexedDB or deploy older writer after migration; preserve originals and use verified forward recovery."
    raw_manifest=(json.dumps(manifest,ensure_ascii=False,sort_keys=True,indent=2)+"\n").encode()
    archive=pack(payload)
    require(archive==pack(payload),"Nonreproducible archive")
    with zipfile.ZipFile(io.BytesIO(archive)) as z:
        require(z.namelist()==sorted(FILES),"Unexpected ZIP entries")
        require(z.testzip() is None,"ZIP CRC failure")
        for name in FILES:
            require(sha(z.read(name))==EXPECTED[name],f"ZIP digest mismatch: {name}")
    out=Path("audits/out/stage6")
    out.mkdir(parents=True,exist_ok=True)
    (out/"matkvest-v306-frontend-overlay.zip").write_bytes(archive)
    (out/"manifest.json").write_bytes(raw_manifest)
    (out/"SHA256SUMS").write_text(f"{sha(archive)}  matkvest-v306-frontend-overlay.zip\n{sha(raw_manifest)}  manifest.json\n",encoding="utf-8")
    print("STAGE6_RELEASE_GATE PASS",json.dumps(manifest,ensure_ascii=False,sort_keys=True),"ZIP_SHA256",sha(archive))
if __name__=="__main__":
    main()
