import http.client
import json
import os
from pathlib import Path
import subprocess
import tempfile
import threading
import unittest
from unittest.mock import patch

from code_city import CitySession, make_server
from scanner import Project, inspect_file, MAX_BYTES
import desktop
import ide_link


class UpgradeTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()/'My city Δ'
        self.root.mkdir()
        self.file = self.root/'مثال.py'
        self.file.write_text('x = 5\n', encoding='utf8')
        self.s = CitySession(self.root, persist=False)

    def test_nested_async_duplicates(self):
        f = inspect_file('class خ:\n async def run(self):\n  def local(a=[]): pass\n  return local\nclass B:\n def run(self): pass\ndef run(): pass\ndef run(): pass','abc/def/街.py')
        self.assertEqual(f['district'], 'abc/def')
        self.assertEqual([r['name'] for r in f['rooms'][1:]], ['خ.run','خ.run.local','B.run','run','run'])
        self.assertEqual(f['rooms'][2]['issues'][0]['source'],'Local checks')
        self.assertTrue(f['rooms'][1]['async'])
        self.assertEqual(len(inspect_file('class Only: pass','empty.py')['classes']),1)
        self.assertEqual(len(inspect_file('','x.py')['rooms']),1)

    def test_ambiguous_is_building_only(self):
        for src in ['x = """\ndef fake():\n  return (\n','def f(:\n    return 1','def a():\n    return 1\nbad = + *']:
            f = inspect_file(src,'bad.py')
            self.assertTrue(f['issues'][0]['building'])
            self.assertEqual(f['issues'][0]['source'],'Python parser')
        f = inspect_file('def ok(): return 2\ndef bad():\n    return 1 + *\n','x.py')
        self.assertEqual([r['level'] for r in f['rooms']],['ok','ok','error'])

    def test_rules_limits_and_no_execution(self):
        (self.root/'.gitignore').write_text('*.tmp.py\n!yes.tmp.py\n/sub/ignored.py\n**/generated_*/\n')
        (self.root/'.codecityignore').write_text('extra.py\n')
        for name in ['extra.py','yes.tmp.py','no.tmp.py','sub/ignored.py','sub/generated_x/q.py','.git/q.py','dist/a.py','env/a.py','sub/cache/x.py','other/ok.py','virtual/test.py']:
            path = self.root/name
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_text('raise RuntimeError("never run")')
        (self.root/'virtual/pyvenv.cfg').touch()
        (self.root/'sub/.gitignore').write_text('cache/\n')
        (self.root/'big.py').write_bytes(b' '*(MAX_BYTES+1))
        doc = self.s.build_model()
        self.assertCountEqual([f['path'] for f in doc['files']],[self.file.name,'yes.tmp.py','other/ok.py'])
        self.assertEqual(doc['limits']['oversized'],1)
        self.assertGreater(doc['limits']['ignored'],4)

    def test_encoding_and_permission_failure(self):
        self.file.write_bytes(b'# coding: latin-1\nname="caf\xe9"')
        self.assertEqual(self.s.build_model()['files'][0]['level'],'ok')
        self.file.write_bytes(b'# coding: xyzzy\n')
        self.assertEqual(self.s.build_model()['limits']['unreadable'],1)
        with patch('scanner.os.scandir',side_effect=PermissionError('denied')):
            self.assertEqual(self.s.build_model()['limits']['unreadable'],1)

    @unittest.skipUnless(os.name=='nt','Windows junction')
    def test_junction(self):
        elsewhere = self.root.parent/'outside'
        elsewhere.mkdir()
        (elsewhere/'secret.py').touch()
        link = self.root/'jump'
        subprocess.run(['cmd.exe','/d','/c','mklink','/J',str(link),str(elsewhere)],check=True,stdout=subprocess.PIPE)
        self.addCleanup(link.rmdir)
        doc=self.s.build_model()
        self.assertEqual(doc['limits']['links'],1)
        with self.assertRaises(ValueError):
            self.s.action('create_file', dict(revision=self.s.revision, folder='jump', filename='blocked.py'))
        self.assertFalse((elsewhere / 'blocked.py').exists())
        self.assertEqual(len(doc['files']),1)

    def test_delta_cache_delete_readd(self):
        other = self.root/'untouched.py'
        other.touch()
        tag,doc = self.s.changes(None)
        self.assertEqual(len(doc['files']),2)
        with patch('scanner.read_source',side_effect=AssertionError('cache miss')):
            self.assertEqual(self.s.changes(tag),(tag,None))
        self.file.write_text('def func(x=[]): return x\n')
        tag,doc = self.s.changes(tag)
        self.assertEqual([r['level'] for r in doc['files']],['warning'])
        self.file.unlink()
        tag,doc = self.s.changes(tag)
        self.assertEqual(doc['order'],[other.name])
        self.file.write_text('x = 42')
        self.assertEqual(self.s.changes(tag)[1]['files'][0]['level'],'ok')

    def test_cancel_and_missing_ide(self):
        with patch('code_city.dialog',return_value=''):
            for name in ['choose_project','choose_ide','watch_report']:
                self.assertTrue(self.s.action(name,{})['cancelled'])
            self.assertEqual(self.s.revision,0)
        with self.assertRaisesRegex(ValueError,'PyCharm'):
            ide_link.launch_editor('', self.root,self.file.name,1)
        with patch('desktop.offline_webview',return_value=None),patch('desktop.browser_app',return_value=''):
            self.assertFalse(desktop.run_window('http://127.0.0.1/'))

    def test_token_origin_and_host(self):
        server,url = make_server(self.s)
        self.addCleanup(server.server_close)
        t=threading.Thread(target=server.serve_forever,daemon=True)
        t.start()
        self.addCleanup(server.shutdown)
        host,token=url[7:-1].split('/')
        self.assertEqual(server.server_address[0],'127.0.0.1')
        def status(path,headers,method='GET'):
            c=http.client.HTTPConnection(host,timeout=2)
            c.request(method,path,'{}',headers)
            r=c.getresponse()
            c.close()
            return r.status
        path='/'+token+'/'
        self.assertEqual(status(path+'model',{}),200)
        self.assertEqual(status('/wrong/model',{}),404)
        self.assertEqual(status(path,{'Host':'evil.test'}),403)
        self.assertEqual(status(path+'model',{'Origin':'null'}),403)
        self.assertEqual(status(path+'action/demo',{'Content-Type':'application/json','Origin':'http://evil.test'},'POST'),403)
        self.assertEqual(status(path+'action/demo',{'Content-Type':'application/json','Origin':'http://'+host},'POST'),200)
