import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from code_city import CitySession, HERE
from creation import python_name


class ConstructionTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        with patch.dict(os.environ, CODE_CITY_NO_IDE="1"):
            self.session = CitySession(self.root, persist=False)
        self.assertFalse(self.session.pycharm)

    def create(self, filename, folder="", revision=0):
        return self.session.action("create_file", dict(filename=filename, folder=folder, revision=revision))

    def test_create_and_follow_external_changes(self):
        (self.root / "ألعاب").mkdir()
        tag, model = self.session.changes(None)
        self.assertTrue(model["canCreate"])
        rel = self.create("first room", "ألعاب")["path"]
        tag, model = self.session.changes(tag)
        self.assertEqual(model["order"], [rel])
        file = self.root / rel
        self.assertEqual(file.read_bytes(), b"")
        file.write_text("class Point:\n    pass\n")
        tag, model = self.session.changes(tag)
        self.assertEqual(model["files"][0]["rooms"][1]["kind"], "class")
        file.rename(self.root / "other.py")
        tag, model = self.session.changes(tag)
        self.assertEqual(model["order"], ["other.py"])
        (self.root / "other.py").unlink()
        self.assertEqual(self.session.changes(tag)[1]["order"], [])

    def test_policy(self):
        for d in ["keep", "build", ".git", "venv", "skip"]:
            (self.root / d).mkdir()
        (self.root / "venv/pyvenv.cfg").touch()
        (self.root / ".gitignore").write_text("skip/\n")
        (self.root / "keep/.codecityignore").write_text("private*.py\n")
        self.assertEqual(self.session.action("folders", {"revision": 0})["folders"], ["", "keep"])
        for folder in ["..", str(self.root), "skip", "venv", "keep/..", "build", None]:
            with self.assertRaises(ValueError):
                self.create("hello", folder)
        with self.assertRaises(ValueError):
            self.create("private", "keep")
        with self.assertRaises(ValueError):
            self.create("hello", revision=1)
        with patch("pathlib.Path.open", side_effect=PermissionError()), self.assertRaisesRegex(ValueError, "permissions"):
            (self.root / ".gitignore").unlink()
            self.create("hello")

    def test_windows_zero_inode_fallback(self):
        path = self.root / "original.py"
        path.touch()
        project = self.session.project
        entry = project.index_file(path.name, (path.stat().st_mtime_ns, 0, 0))
        self.assertEqual(entry["identity"], str(path.stat().st_ino or ""))

    def test_changed_rules_and_limit_at_submission(self):
        self.assertIn("", self.session.action("folders", {"revision": 0})["folders"])
        (self.root / ".codecityignore").write_text("private.py\n")
        with self.assertRaisesRegex(ValueError, "excluded"):
            self.create("private")
        with patch("creation.LIMIT", 0), self.assertRaisesRegex(ValueError, "limit"):
            self.create("too_many")
        self.assertEqual(list(self.root.glob("*.py")), [])

    def test_filename(self):
        for name in [None, "", " ../z", "x/", "a\\b", "C:x", "a:foo", "x.txt", ".py",
                     ".hidden", "CON.py", "com1.PY", "LPT2", "a?.py", "x .py", "x" * 255]:
            with self.subTest(name=name), self.assertRaises(ValueError):
                python_name(name)
        self.assertEqual(python_name("__init__"), "__init__.py")

    def test_no_overwrite_or_scope_expansion(self):
        path = self.root / "keep.py"
        path.write_text("original")
        with self.assertRaisesRegex(ValueError, "already exists"):
            self.create("keep")
        self.assertEqual(path.read_text(), "original")
        for target in [[path], HERE / "demo"]:
            self.session.switch(target)
            self.assertFalse(self.session.build_model()["canCreate"])
            with self.assertRaises(ValueError):
                self.create("hello", revision=self.session.revision)
