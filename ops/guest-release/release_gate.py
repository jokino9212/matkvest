#!/usr/bin/env python3
"""Verify and rehearse a static MatKvest release. Never addresses a live site."""
import argparse, contextlib, hashlib, http.server, os, re, shutil
import stat, tempfile, threading, urllib.parse, urllib.request, xml.etree.ElementTree as ET
import zipfile
from pathlib import Path, PurePosixPath
HOST='matkvest.ru'
ALLOW=re.compile(r'temy/[a-zA-Z0-9_./-]+\Z')
SHA=re.compile(r'[a-f0-9]{64}\Z')
def demand(ok, reason):
    if not ok: raise ValueError(reason)
def inspect(package,digest,required_count):
    demand(bool(SHA.fullmatch(digest)), 'Expected SHA-256')
    demand(hashlib.sha256(package.read_bytes()).hexdigest()==digest,'Package checksum mismatch')
    with zipfile.ZipFile(package) as z:
        names=set()
        total=0
        for i in z.infolist():
            n=i.filename; p=PurePosixPath(n)
            demand('\x00' not in i.orig_filename and '\\' not in n and not p.is_absolute() and str(p)==n and no_hidden(p), 'Unsafe archive path')
            demand(n not in names and not i.is_dir() and stat.S_IFMT(i.external_attr>>16) in (0,stat.S_IFREG), 'Duplicate, nonregular, or symlink')
            demand(n in {'index.html','robots.txt','sitemap.xml'} or bool(ALLOW.fullmatch(n)), 'Unexpected non-guest path')
            demand(p.suffix.lower() in {'.html','.txt','.xml','.css','.js','.svg','.png','.webp','.ico'},'Nonstatic file')
            total+=i.file_size;demand(total<=32*1024*1024 and len(names)<1200, 'Archive exceeds limits')
            names.add(n)
        demand({'index.html','robots.txt','sitemap.xml','temy/index.html'}<=names,'Missing navigation or crawler files')
        robots=z.read('robots.txt').decode('utf-8')
        demand(f'Sitemap: https://{HOST}/sitemap.xml' in robots.splitlines(),'Unexpected sitemap declaration')
        xml=z.read('sitemap.xml')
        demand(len(xml)<1024*1024 and b'<!' not in xml,'Unsafe sitemap')
        doc=ET.fromstring(xml)
        urls=[]
        for a in doc.findall('./{*}url/{*}loc'):
            url=a.text or ''; u=urllib.parse.urlsplit(url)
            p=u.path
            demand(u.scheme=='https' and u.netloc==HOST and not u.query and not u.fragment and re.fullmatch(r'/(?:[a-z0-9_-]+/)*',p),
                'Unexpected public URL')
            demand(p in ('/','/temy/') or p.startswith('/temy/'),'Unexpected public section')
            demand(p.lstrip('/')+'index.html' in names,'URL target absent')
            urls.append(p)
        demand(len(urls)==required_count==len(set(urls)) and {'/','/temy/'}<=set(urls),'Wrong sitemap URL count or duplicates')
        demand(z.testzip() is None,'Damaged ZIP')
    return urls
def no_hidden(p):
    return all(part not in ('','.','..') and not part.startswith('.') for part in p.parts)
def switch(root,path):
    os.symlink(path,root/'next')
    os.replace(root/'next',root/'current')
def promote(root,candidate,previous,smoke):
    switch(root,candidate)
    try: smoke()
    except Exception:
        switch(root,previous)
        raise
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
def serve_test(root,urls,failure=False):
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),lambda *a,**k:Quiet(*a,directory=str(root/'current'),**k)) as srv:
        thread=threading.Thread(target=srv.serve_forever,daemon=True);thread.start()
        try:
            opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
            for page in urls+['/robots.txt','/sitemap.xml']:
                with opener.open(f'http://127.0.0.1:{srv.server_port}{page}',timeout=3) as r:
                    demand(r.status==200 and bool(r.read(16)), 'Smoke failed')
            if failure: raise RuntimeError('Simulated post-switch failure')
        finally: srv.shutdown();thread.join(3)
def rehearse(package,digest,count):
    urls=inspect(package,digest,count)
    with tempfile.TemporaryDirectory(prefix='matkvest-release-rehearsal-') as tmp:
        root=Path(tmp); old=root/'previous'; old.mkdir()
        (old/'index.html').write_text('known previous release')
        switch(root,old)
        fresh=root/digest; fresh.mkdir()
        with zipfile.ZipFile(package) as z:
            for i in z.infolist():
                p=fresh/i.filename;p.parent.mkdir(parents=True,exist_ok=True)
                with p.open('xb') as f, z.open(i) as src: shutil.copyfileobj(src,f)
        try: promote(root,fresh,old,lambda:serve_test(root,urls,True))
        except RuntimeError as e:
            demand(str(e)=='Simulated post-switch failure','Unexpected smoke failure')
        else: raise RuntimeError('Rollback was not exercised')
        demand((root/'current/index.html').read_text()=='known previous release','Rollback lost previous version')
        promote(root,fresh,old,lambda:serve_test(root,urls))
    return len(urls)
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('mode',choices=['verify','rehearse'])
    p.add_argument('package',type=Path); p.add_argument('sha256')
    p.add_argument('--urls',type=int,default=227)
    a=p.parse_args()
    print('PASS',a.mode,(rehearse(a.package,a.sha256,a.urls) if a.mode=='rehearse' else len(inspect(a.package,a.sha256,a.urls))), 'URL')
