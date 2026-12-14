import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import code_city

class DisplayTest(unittest.TestCase):
    def test_reopen(self):
        with tempfile.TemporaryDirectory() as d, patch('code_city.state_dir',return_value=Path(d)):
            project=code_city.HERE/'demo'
            session=code_city.CitySession(project)
            values=dict(theme='Glass',scale='125',meter=True,idle='0',height='Compact')
            session.action('display',values)
            self.assertEqual(values,code_city.CitySession(project).build_model()['display'])
            session.display_path.write_text('bad',encoding='utf8')
            self.assertEqual({},code_city.CitySession(project).display)
    def test_reject_invalid(self):
        session=code_city.CitySession(code_city.HERE/'demo',persist=False)
        for body in [dict(theme='Fake'),dict(fps=999),dict(meter=1),dict(path='Demo'),dict(traffic=[])]:
            with self.assertRaises(ValueError):
                session.action('display',body)
        self.assertEqual({},session.display)
