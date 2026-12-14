from pathlib import Path
import os, sys, tempfile, unittest, codecs
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from code_city import CitySession, HERE

class EditTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.base=Path(self.tmp.name)
        self.root=self.base/'Example مدينة'
        self.root.mkdir()
        self.p=self.root/'تجربة 1.py'
        self.p.write_bytes(b'def hello():\r\n    return 2\r\n')
        self.session=CitySession(self.root,persist=False)
        self.req={'path':self.p.name,'revision':0}
        self.open()
    def open(self):
        read=self.session.action('edit',self.req)
        self.req.update(token=read['token'])
        return read
    def save(self,text,**changes):
        return self.session.action('save_source',{**self.req,'text':text,**changes})
    def test_save_original(self):
        self.assertIn('syntax',self.save('def hello():\n    return + *\n')['issues'][0]['text'])
        self.assertEqual([],self.save('def hello():\n    return "محطة"\n')['issues'])
        self.assertEqual(self.p.read_bytes(),'def hello():\r\n    return "محطة"\r\n'.encode())
        self.assertFalse(self.session.action('compare',self.req)['changed'])
        self.assertEqual([self.p],list(self.root.iterdir()))
        self.save('')
        self.assertEqual(b'',self.p.read_bytes())
    def test_encoding(self):
        for raw in (codecs.BOM_UTF8+b'x=1\n',b'# coding: latin-1\nx="caf\xe9 1"'):
            self.p.write_bytes(raw)
            self.save(self.open()['text'].replace('1"','2"').replace('=1','=2'))
            self.assertEqual(self.p.read_bytes(),raw.replace(b'1"',b'2"').replace(b'=1',b'=2'))
        with self.assertRaises(ValueError):self.save('# coding: latin-1\nx="🚀"')
        with self.assertRaises(ValueError):self.save('# coding: utf-8\nx=1')
    def test_conflict_even_same_mtime(self):
        t=self.p.stat().st_mtime_ns
        raw=self.p.read_bytes().replace(b'2',b'3')
        self.p.write_bytes(raw)
        os.utime(self.p,ns=(t,t))
        self.assertTrue(self.session.action('compare',self.req)['changed'])
        with self.assertRaisesRegex(ValueError,'changed'):self.save('overwrite')
        self.assertEqual(self.p.read_bytes(),raw)
        self.p.unlink()
        with self.assertRaises(ValueError):self.save('recreate')
        self.assertFalse(self.p.exists())
    def test_scope_and_failure(self):
        raw=self.p.read_bytes()
        for args in [dict(token='no'),dict(path='../bad.py'),dict(revision=1),dict(text='x'*400001)]:
            with self.assertRaises(ValueError):
                self.session.action('save_source',{**self.req,'text':'overwrite',**args})
        with patch('editing.os.fsync',side_effect=OSError('full')):
            with self.assertRaises(OSError):self.save('x=3')
        self.assertEqual([self.p],list(self.root.iterdir()))
        self.assertEqual(self.p.read_bytes(),raw)
        self.session.switch(HERE/'demo')
        with self.assertRaises(ValueError):self.save('x=3')
        with self.assertRaisesRegex(ValueError,'read-only'):
            self.session.action('edit',dict(path='tools/broken.py',revision=1))
    def test_link(self):
        other=self.root/'linked.py'
        os.link(self.p,other)
        with self.assertRaisesRegex(ValueError,'links'):self.save('bad')
    def test_per_user_startup(self):
        with patch('code_city.state_dir',return_value=self.base/'local'):
            s=CitySession(None)
            self.assertEqual(HERE/'demo',s.project.root)
            with patch('code_city.dialog',return_value=''):
                self.assertTrue(s.action('choose_home',{})['cancelled'])
            with patch('code_city.dialog',return_value=str(self.root)):
                s.action('choose_home',{})
            self.assertEqual(CitySession(None).project.root,self.root)
            self.assertEqual(CitySession(self.p).project.only,[self.p.name])
            s.action('clear_home',{})
            self.assertEqual(CitySession(None).project.root,HERE/'demo')
            s.action('pin_home',{'revision':1})
            self.root.rename(self.base/'moved')
            fresh=CitySession(None)
            self.assertTrue(fresh.start_notice)
            self.assertEqual(fresh.project.root,HERE/'demo')
