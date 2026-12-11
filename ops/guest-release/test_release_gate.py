import hashlib,stat,tempfile,unittest,zipfile
from pathlib import Path
from release_gate import inspect,rehearse
class GateTest(unittest.TestCase):
    def package(self, directory, extra=None, duplicate=False):
        f=Path(directory)/'candidate.zip'
        urls=['/','/temy/','/temy/sample/']
        if duplicate: urls[2]=urls[1]
        with zipfile.ZipFile(f,'w') as z:
            for page in ['/','/temy/','/temy/sample/']:
                z.writestr(page.strip('/')+'/'+'index.html' if page!='/' else 'index.html','<h1>Example</h1>')
            z.writestr('robots.txt','Sitemap: https://matkvest.ru/sitemap.xml\n')
            z.writestr('sitemap.xml','<urlset>'+''.join(f'<url><loc>https://matkvest.ru{u}</loc></url>' for u in urls)+'</urlset>')
            if extra: z.writestr(extra,'sample')
        return f,hashlib.sha256(f.read_bytes()).hexdigest()
    def test_rehearse(self):
        with tempfile.TemporaryDirectory() as d:
            self.assertEqual(rehearse(*self.package(d),3),3)
    def test_checksum(self):
        with tempfile.TemporaryDirectory() as d:
            f,_=self.package(d)
            with self.assertRaisesRegex(ValueError,'checksum'):
                inspect(f,'0'*64,3)
    def test_archive_boundary(self):
        link=zipfile.ZipInfo('temy/link.html')
        link.create_system=3
        link.external_attr=(stat.S_IFLNK|0o777)<<16
        for name in ('temy/../escape.html','api/private.html','temy/.secret.html',link):
            with self.subTest(name=name),tempfile.TemporaryDirectory() as d:
                with self.assertRaises(ValueError):
                    inspect(*self.package(d,name),3)
    def test_duplicate_sitemap(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaisesRegex(ValueError,'duplicates'):
                inspect(*self.package(d,duplicate=True),3)
