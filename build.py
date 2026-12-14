"""Regenerate the offline preview and portable Windows ZIP using the standard library."""
import json
import zipfile
import hashlib
from pathlib import Path
import sys
import os
import subprocess
from scanner import read_source, is_link
from code_city import HERE, Project, page

VERSION = "1.1"
ROOT = f"Code City {VERSION}/"
CORE = f"Code-City-v{VERSION}-Windows.zip"
GENERATED = {"Code City.exe", "Preview Demo.html"}


def manifest_paths():
    return set((HERE / "release-files.txt").read_text(encoding="utf8").splitlines())


def demo_model():
    """Keep personal scripts dropped into the demo out of the embedded preview."""
    root = HERE / "demo"
    model = Project(root, previews=False).scan()
    expected = {name for name in manifest_paths() if name.startswith("demo/") and name.endswith(".py")}
    actual = {"demo/" + item["path"] for item in model["files"]}
    if actual != expected:
        raise ValueError("Demo files differ from release-files.txt. Check " + ", ".join(sorted(actual ^ expected)))
    model["is_demo"] = True
    for item in model["files"]:
        item["source"] = read_source(root, item["path"])
        item.pop("identity", None)
        item.pop("stamp", None)
    return model


def release_files():
    """Ship only reviewed paths. Exclude workspaces, local profiles and build outputs."""
    for name in sorted(manifest_paths() | GENERATED):
        rel = Path(name)
        path = HERE / rel
        if rel.is_absolute() or ".." in rel.parts or not path.is_file():
            raise ValueError(f"Invalid or missing release file {name}")
        if path.resolve() != path or is_link(path.lstat()):
            raise ValueError(f"Linked release file {name}")
        yield rel


def source_archive(dest, archive):
    target = dest / f"Code-City-v{VERSION}-Source.zip"
    with zipfile.ZipFile(archive) as core, zipfile.ZipFile(target, "w") as out:
        for name in core.namelist():
            if name.removeprefix(ROOT) not in GENERATED:
                out.writestr(zipfile.ZipInfo(name), core.read(name),
                             compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    print(target, target.stat().st_size)


def build(dest):
    target=HERE/'Code City.exe'
    if not target.exists() or '--compile' in sys.argv:
        compiler=Path(os.environ['WINDIR'])/'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
        subprocess.run([str(compiler),'/nologo','/target:winexe','/optimize+',
                        '/out:Code City.exe','/win32icon:Code City.ico','Launcher.cs'],cwd=HERE,check=True)
    for row in (HERE/'wheels/SHA256SUMS.txt').read_text().splitlines():
        digest, name = row.split()
        if hashlib.sha256((HERE/'wheels'/name).read_bytes()).hexdigest() != digest:
            raise ValueError('Checksum mismatch: '+name)
    demo = demo_model()
    text = json.dumps(demo,separators=(',',':')).replace('<',r'\u003c')
    preview = page().replace('/*demo*/null',text)
    (HERE/'Preview Demo.html').write_bytes(preview.encode())
    dest.mkdir(exist_ok=True,parents=True)
    archive = dest / CORE
    with zipfile.ZipFile(archive,'w') as z:
        for rel in release_files():
            p = HERE / rel
            info = zipfile.ZipInfo(ROOT + rel.as_posix())
            z.writestr(info,p.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    print(archive,archive.stat().st_size)
    source_archive(dest, archive)

if __name__=='__main__':
    args=[x for x in sys.argv[1:] if x!='--compile']
    build(Path(args[0]) if args else HERE.parent)
