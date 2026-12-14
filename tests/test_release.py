"""Offline release checks. Run from the source tree before building the launcher."""
import re
import tempfile
from pathlib import Path
import unittest
from unittest.mock import patch

import build


class ReleaseTests(unittest.TestCase):
    def test_versions_match(self):
        version = build.VERSION
        for name in ["desktop.py", "city.html", "README.md", "START HERE.txt"]:
            contents = (build.HERE / name).read_text(encoding="utf8")
            self.assertIn("CODE CITY " + version, contents.upper(), name)
        launcher = (build.HERE / "Launcher.cs").read_text(encoding="utf8")
        self.assertIn(f'AssemblyVersion("{version}.0.0")', launcher)

    def test_only_reviewed_demo_content(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(build, "HERE", Path(tmp)):
            demo = Path(tmp) / "demo"
            demo.mkdir()
            (Path(tmp) / "release-files.txt").write_text("demo/example.py\n")
            (demo / "example.py").write_text("x = 5")
            self.assertEqual(build.demo_model()["files"][0]["source"], "x = 5")
            (demo / "local_only.py").write_text("x = 7")
            with self.assertRaisesRegex(ValueError, "local_only"):
                build.demo_model()

    def test_manifest_and_template(self):
        paths = build.manifest_paths()
        for name in paths:
            self.assertNotIn("..", Path(name).parts)
            self.assertFalse(Path(name).is_absolute())
            self.assertTrue((build.HERE / name).is_file(), name)
        template = (build.HERE / "city.html").read_text(encoding="utf8")
        assets = set(re.findall(r"/\*([\w/-]+\.(?:css|js|json))\*/", template))
        self.assertFalse(assets - paths)
        self.assertFalse({p for p in paths if p.startswith("web/")} - assets)
        self.assertNotIn("/*web/", build.page())
        self.assertNotIn("/*city-font*/", build.page())
        self.assertTrue(build.demo_model()["files"])
