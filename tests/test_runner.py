import tempfile
import time
import unittest
import venv
from pathlib import Path

from code_city import CitySession, HERE


class RunnerTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "hello world \u0394.py"
        self.path.write_text("print(input('ready: '))")
        self.session = CitySession(self.path.parent, persist=False)
        self.addCleanup(self.session.runner.reset)
        self.session.project.scan()
        self.body = dict(path=self.path.name, revision=self.session.revision)

    def start(self):
        result = self.session.action("run", self.body)
        self.assertIsNone(self.session.runner.current)
        result = self.session.action("run", dict(self.body, approve=result["confirm"]))
        self.body["id"] = result["id"]

    def collect(self, prompt=False):
        text = ""
        for _ in range(300):
            result = self.session.action("run_status", self.body)
            text += result["text"]
            if result["code"] is not None or (prompt and "ready:" in text):
                return text, result
            time.sleep(.02)
        self.fail("Program timed out")

    def test_input(self):
        self.start()
        self.assertIn("ready:", self.collect(True)[0])
        self.session.action("run_input", dict(self.body, line="\u0394"))
        text, result = self.collect()
        self.assertEqual(text.strip(), "\u0394")
        self.assertEqual(result["code"], 0)

    def test_stop(self):
        self.start()
        self.collect(True)
        with self.assertRaises(ValueError):
            self.session.action("run", self.body)
        self.session.action("run_stop", self.body)
        self.assertTrue(self.collect()[1]["stopped"])

    def test_error(self):
        self.path.write_text("raise RuntimeError('failure')")
        self.start()
        text, result = self.collect()
        self.assertIn("RuntimeError: failure", text)
        self.assertNotEqual(result["code"], 0)

    def test_scope(self):
        for body in [dict(self.body, revision=-1), dict(self.body, path="../other.py")]:
            with self.assertRaises(ValueError):
                self.session.action("run", body)
        self.start()
        old = self.session.runner.current
        self.session.switch(HERE / "demo")
        self.assertIsNotNone(old.process.wait(timeout=4))
        self.assertIsNone(self.session.runner.trusted)

    def test_project_interpreter(self):
        env = self.path.parent / ".venv"
        venv.EnvBuilder(with_pip=False).create(env)
        self.path.write_text("import sys; print(sys.prefix)")
        self.start()
        text, result = self.collect()
        self.assertEqual(result["code"], 0)
        self.assertEqual(Path(text.strip()), env)

    def test_bounded_output(self):
        self.path.write_text("print('x' * 300000); print('end')")
        self.start()
        run = self.session.runner.current
        run.process.wait(timeout=5)
        text, result = self.collect()
        self.assertIn("Earlier output trimmed", text)
        self.assertLess(len(text), 66000)
        self.assertTrue(text.strip().endswith("end"))

    def test_demo_protected(self):
        self.session.switch(HERE / "demo")
        self.session.project.scan()
        with self.assertRaises(ValueError):
            self.session.action("run", dict(path=next(iter(self.session.project.cache)),
                                            revision=self.session.revision))
