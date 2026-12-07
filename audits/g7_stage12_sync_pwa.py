#!/usr/bin/env python3
"""Synchronize a tiny Service Worker build fingerprint with the deployed HTML.
The worker source must change on every frontend release so browser update checks
can detect and activate a new service worker without a hard refresh.
"""
from pathlib import Path
import hashlib
import json
import re
import sys

html=Path("index.html").read_bytes()
expected=hashlib.sha256(html).hexdigest()
worker=Path("sw.js")
source=worker.read_text(encoding="utf-8")
# Keep cache versions independent from the release number. A release may be
# v40, v55, or any later numeric PWA build, but must retain exactly one declaration.
cache_pattern=r'const CACHE_NAME = "matkvest-iphone-v[0-9]+";'
matches=re.findall(cache_pattern,source)
if len(matches)!=1:
    raise SystemExit("ERROR: expected exactly one MatKvest versioned CACHE_NAME")
cache_name=re.search(r'matkvest-iphone-v[0-9]+',matches[0]).group(0)
pattern=r'const APP_BUILD_HASH = "[a-f0-9]{64}";'
updated,count=re.subn(pattern,f'const APP_BUILD_HASH = "{expected}";',source)
if count!=1:
    raise SystemExit("ERROR: missing or duplicate PWA fingerprint")
if 'const SCRIPT_HASHES = ' in source:
    # The v306 IndexedDB bootstrap embeds the original parser-order document as a JSON string.
    # Fingerprint the actual outer bytes, but enumerate scripts from the decoded document.
    script_html = html
    if b"const html=" in html and b"mk306Runtime.boot(drain)" in html:
        outer = html.decode("utf-8")
        marker = "\n const html="
        if outer.count(marker) != 1:
            raise SystemExit("ERROR: ambiguous IndexedDB bootstrap document")
        inner, end = json.JSONDecoder().raw_decode(outer.split(marker, 1)[1])
        if not isinstance(inner, str) or not inner.lower().startswith("<!doctype html"):
            raise SystemExit("ERROR: invalid IndexedDB bootstrap document")
        script_html = inner.encode("utf-8")
    scripts = re.findall(rb'<script src="((?:g5-[\w-]+|g[123478]-textbook)\.js)\?v=(\d+)"></script>', script_html)
    if sum(name.startswith(b"g5-") for name, _ in scripts) != 19 or len({name for name, _ in scripts}) != len(scripts):
        raise SystemExit("ERROR: expected 19 Grade 5 scripts and distinct versioned textbook scripts")
    knowledge_map = re.findall(rb'const knowledgeMapUrl = "\./(assets/ui/knowledge-map\.js)\?v=(\d+)";', script_html)
    if b'const knowledgeMapUrl' in script_html and len(knowledge_map) != 1:
        raise SystemExit("ERROR: expected one versioned knowledge map module")
    scripts.extend(knowledge_map)
    grade9 = re.findall(rb'<script src="(g9-(?:bank|runtime)-review\.js)\?v=(\d+)"(?: [a-z0-9-]+="[a-f0-9]{64}")*></script>', script_html)
    if b'g9-bank-review.js' in script_html or b'g9-runtime-review.js' in script_html:
        if [name for name, _ in grade9] != [b'g9-bank-review.js', b'g9-runtime-review.js']:
            raise SystemExit("ERROR: expected both Grade 9 scripts, once and in parser order")
        scripts.extend(grade9)
    grade10 = re.findall(rb'<script src="(g10-(?:bank|runtime)-preview\.js)\?v=(\d+)"></script>', script_html)
    if b'g10-bank-preview.js' in script_html or b'g10-runtime-preview.js' in script_html:
        if [name for name, _ in grade10] != [b'g10-bank-preview.js', b'g10-runtime-preview.js']:
            raise SystemExit("ERROR: expected both Grade 10 preview scripts in parser order")
        scripts.extend(grade10)
    grade11 = re.findall(rb'<script src="(g11-(?:bank|runtime)-preview\.js)\?v=(\d+)"></script>', script_html)
    if b'g11-bank-preview.js' in script_html or b'g11-runtime-preview.js' in script_html:
        if [name for name, _ in grade11] != [b'g11-bank-preview.js', b'g11-runtime-preview.js']:
            raise SystemExit("ERROR: expected both Grade 11 preview scripts in parser order")
        scripts.extend(grade11)
    grade6 = re.findall(rb'<script src="(g6-quality-v\d+\.js)\?v=(\d+)"></script>', script_html)
    if b'g6-quality-v' in script_html:
        if len(grade6) != 1:
            raise SystemExit("ERROR: expected exactly one versioned Grade 6 quality script")
        scripts.extend(grade6)
    version = cache_name.rsplit('v', 1)[-1].encode()
    if any(stamp != version for _, stamp in scripts):
        raise SystemExit("ERROR: script versions differ from the worker cache")
    hashes = {name.decode(): hashlib.sha256(Path(name.decode()).read_bytes()).hexdigest()
              for name, _ in scripts}
    updated, count = re.subn(r'const SCRIPT_HASHES = \{[^\n]*\};',
                             'const SCRIPT_HASHES = ' + json.dumps(hashes) + ';', updated)
    if count != 1:
        raise SystemExit("ERROR: missing or duplicate script fingerprints")

if "--check" in sys.argv:
    if source != updated:
        raise SystemExit("ERROR: SW build fingerprint differs from HTML or scripts")
    print("PASS: SW fingerprints match the build, HTML SHA256",expected)
elif source != updated:
    worker.write_text(updated,encoding="utf-8")
    print("UPDATED: SW fingerprint",expected)
else:
    print("UNCHANGED: SW fingerprint",expected)
