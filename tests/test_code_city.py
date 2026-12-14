import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from code_city import CitySession, inspect_file
from ide_link import extract_reports, launch_editor

class CityTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.base=Path(self.tmp.name).resolve()
        self.root=self.base/'Project with spaces'
        self.root.mkdir()
        (self.root/'pkg').mkdir()
        self.py=self.root/'pkg'/'engine.py'
        self.py.write_text('def launch():\n    return 7\n',encoding='utf8')
        self.session=CitySession(self.root,persist=False)

    def make_xml(self,description='Test inspection'):
        return '<problems><problem><file>file://$PROJECT_DIR$/pkg/engine.py</file><line>2</line><problem_class severity="WARNING">Demo inspection</problem_class><description>'+description+'</description></problem></problems>'

    def test_diagnostics_and_recovered_rooms(self):
        item=inspect_file('def clean():\n    return 2\n\ndef broken():\n    return 1 + *\n','file.py')
        rooms={r['name']:r['level'] for r in item['rooms']}
        self.assertEqual(rooms['clean'],'ok')
        self.assertEqual(rooms['broken'],'error')
        self.assertEqual(inspect_file('def h(x=[]):\n    return x\n','file.py')['level'],'warning')

    def test_xml_path_macro_and_unsafe_xml(self):
        out,summary=extract_reports([{'name':'inspection.xml','text':self.make_xml()}],self.root,['pkg/engine.py'])
        self.assertEqual(summary['issues'],1)
        self.assertEqual(out['pkg/engine.py'][0]['source'],'PyCharm')
        with self.assertRaises(ValueError):
            extract_reports([{'name':'unsafe.xml','text':'<!DOCTYPE x><problems/>'}],self.root,['pkg/engine.py'])

    def test_sarif_base_and_no_outside_files(self):
        sarif={'runs':[{'originalUriBaseIds':{'%SRCROOT%':{'uri':self.root.as_uri()+'/'}},'results':[
            {'level':'error','message':{'text':'Synthetic error'},'locations':[{'physicalLocation':
                {'artifactLocation':{'uri':'pkg/engine.py','uriBaseId':'%SRCROOT%'},'region':{'startLine':2}}}]},
            {'level':'error','locations':[{'physicalLocation':
                {'artifactLocation':{'uri':'../external.py','uriBaseId':'%SRCROOT%'},'region':{'startLine':2}}}]}
        ]}]}
        out,summary=extract_reports([{'name':'result.sarif','text':json.dumps(sarif)}],self.root,['pkg/engine.py'])
        self.assertEqual(summary['issues'],1)
        self.assertEqual(summary['unmapped'],1)
        self.assertEqual(out['pkg/engine.py'][0]['level'],'error')

    def test_report_watch_refresh_and_stale_status(self):
        report=self.base/'watched.xml'
        report.write_text(self.make_xml(),encoding='utf8')
        with patch('code_city.dialog',return_value=str(report)):
            self.session.action('watch_report',{})
        self.assertEqual(self.session.build_model()['report']['active'],1)
        self.py.write_text('def launch():\n    return 10000\n',encoding='utf8')
        self.assertEqual(self.session.build_model()['report']['stale'],1)
        report.write_text(self.make_xml('Refreshed inspection after save'),encoding='utf8')
        after=self.session.build_model()
        self.assertEqual(after['report']['stale'],0)
        self.assertEqual(after['files'][0]['rooms'][1]['issues'][0]['text'],'Refreshed inspection after save')
        self.session.action('clear_report',{})
        self.assertFalse(self.session.build_model()['report']['watched'])

    def test_model_lazy_preview_and_jump_protection(self):
        model=self.session.build_model()
        self.assertEqual(model['files'][0]['rooms'][1]['preview'],[])
        payload={'path':'pkg/engine.py','line':2,'revision':0}
        self.assertIn('    return 7',self.session.action('preview',payload)['lines'])
        with self.assertRaises(ValueError):
            self.session.action('preview',{**payload,'path':'../external.py'})
        with patch('ide_link.subprocess.Popen') as call:
            launcher='C:/Program Files/JetBrains/PyCharm/bin/pycharm64.exe'
            launch_editor(launcher,self.root,'pkg/engine.py',2)
            self.assertEqual(call.call_args.args[0],[launcher,'--line','2',str(self.py)])
            with self.assertRaises(ValueError):
                launch_editor(launcher,self.root,'../external.py',2)

if __name__=='__main__':
    unittest.main()
