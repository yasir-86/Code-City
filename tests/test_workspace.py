import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from code_city import CitySession
from scanner import Project


class WorkspaceTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name).resolve() / 'Project Δ'
        self.folder.mkdir()
        self.file = self.folder/'ملف test.py'
        self.file.write_text('def go():\n    return 123\n', encoding='utf8')
        self.other = self.folder/'other.py'
        self.other.write_text('unrelated = 1\n')
        self.third = self.folder/'extra.py'
        self.third.touch()

    def test_single_file_isolation_and_restore(self):
        session = CitySession(self.file,persist=False)
        with patch('scanner.os.scandir',side_effect=AssertionError('enumerated sibling files')):
            self.assertEqual([r['path'] for r in session.build_model()['files']],[self.file.name])
            self.file.unlink()
            self.assertEqual(session.build_model()['files'],[])
            self.file.write_text('def updated(): pass\n')
            self.assertEqual(session.build_model()['files'][0]['rooms'][1]['name'],'updated')
        with self.assertRaises(ValueError):
            session.action('preview',dict(line=1,path=self.other.name,revision=0,full=True))

    def test_multiselect_history_and_cancel(self):
        session = CitySession(self.other,persist=False)
        with patch('code_city.dialog',return_value=[]):
            self.assertTrue(session.action('choose_files',{})['cancelled'])
        with patch('code_city.dialog',return_value=[str(self.file),str(self.third)]):
            session.action('choose_files',{})
        model=session.build_model()
        self.assertEqual(model['picked'],2)
        self.assertNotIn(self.other.name,[r['path'] for r in model['files']])
        session.action('demo',{})
        session.action('recent',{'id':0})
        self.assertEqual(session.build_model()['picked'],2)

    def test_current_file_focus_and_full_read(self):
        session=CitySession(self.folder,persist=False)
        self.file.write_bytes(('a'*500+'\r\n'+('x=1\n'*100)).encode())
        session.build_model()
        with patch('code_city.dialog',return_value=[str(self.file)]):
            answer=session.action('choose_files',{})
        self.assertEqual(answer['focus'],self.file.name)
        self.assertEqual(session.revision,0)
        full=session.action('preview',dict(line=99,path=self.file.name,revision=0,full=True))
        self.assertEqual(full['text'].encode(),self.file.read_bytes())

    def test_disallow_mixed_folders_and_other_extensions(self):
        other=self.folder.parent/'external.py'
        other.touch()
        text=self.folder/'not_python.txt'
        text.touch()
        for choice in [[other,self.file],text,[]]:
            with self.assertRaises(ValueError):
                Project(choice)
