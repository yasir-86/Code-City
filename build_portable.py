"""Combine the small release and a verified stock CPython Windows embeddable ZIP."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import hashlib, sys
from build import build, CORE, ROOT, VERSION

SHA='52b9775fe08eb7344068fb2ea161482cd78fdccbbe921603271cd60aaaec5964'

def portable(dest,archive):
    if hashlib.sha256(archive.read_bytes()).hexdigest()!=SHA:
        raise ValueError('Expected the official python-3.14.11-embed-amd64.zip')
    build(dest)
    target=dest / f'Code-City-v{VERSION}-Complete-Windows-x64.zip'
    with ZipFile(dest / CORE) as core, ZipFile(archive) as runtime, ZipFile(target,'w') as out:
        def add(name,data):
            out.writestr(ZipInfo(name),data,compress_type=ZIP_DEFLATED,compresslevel=9)
        for n in core.namelist():
            add(n,core.read(n))
        for n in sorted(runtime.namelist()):
            data=runtime.read(n)
            if n=='python314._pth':
                data=b'python314.zip\r\n.\r\n..\r\n'
            add(ROOT+'runtime/'+n,data)
    print(target,target.stat().st_size)

if __name__=='__main__':
    portable(Path(sys.argv[1]),Path(sys.argv[2]))
