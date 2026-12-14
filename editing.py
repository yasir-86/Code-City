"""Explicit, conflict-checked saves for a single indexed Python source."""
import codecs
import hashlib
import io
import os
import re
import secrets
import stat
import tempfile
import tokenize
from pathlib import Path
from scanner import checked_path, is_link, MAX_BYTES

APP=Path(__file__).resolve().parent
CONFLICT='The file changed on disk. Your draft is intact. Compare or reload before saving.'

def snapshot(project, rel):
    if not isinstance(rel,str) or rel not in project.cache or not rel.lower().endswith('.py'):
        raise ValueError('Select an indexed Python file first.')
    path=checked_path(project.root,rel)
    if path.is_relative_to(APP):
        raise ValueError('The bundled app and demo are read-only. Open your own Python project.')
    with path.open('rb') as f:
        info=os.fstat(f.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_nlink!=1 or is_link(info):
            raise ValueError('Only regular files without links can be edited.')
        raw=f.read(MAX_BYTES+1)
    if len(raw)>MAX_BYTES:
        raise ValueError(f'The source exceeds {MAX_BYTES / 1000:g} KB.')
    encoding=tokenize.detect_encoding(io.BytesIO(raw).readline)[0]
    text=raw.decode(encoding)
    if text.encode(encoding)!=raw or '\0' in text:
        raise ValueError('This file cannot be safely round-tripped with its declared encoding.')
    key=(info.st_dev,info.st_ino,info.st_mtime_ns,hashlib.sha256(raw).digest())
    return path,key,encoding,text

def encode_draft(text,original,encoding):
    if not isinstance(text,str) or '\0' in text or '\r' in text or len(text)>MAX_BYTES:
        raise ValueError(f'Use plain Python text up to {MAX_BYTES / 1000:g} KB.')
    breaks=re.findall(r'\r\n|\n|\r',original)
    default=max(('\r\n','\n','\r'),key=breaks.count) if breaks else '\n'
    if breaks and len(set(breaks))>1:
        parts=text.split('\n')
        text=parts[0]+''.join((breaks[i] if i<len(breaks) else default)+part for i,part in enumerate(parts[1:]))
    else:
        text=text.replace('\n',default)
    raw=text.encode(encoding)
    if len(raw)>MAX_BYTES:
        raise ValueError(f'Save exceeds the {MAX_BYTES / 1000:g} KB indexing limit.')
    declared=tokenize.detect_encoding(io.BytesIO(raw).readline)[0]
    if codecs.lookup(declared).name!=codecs.lookup(encoding).name or raw.decode(declared)!=text:
        raise ValueError('Encoding changed. Use an external editor for encoding conversions.')
    return raw

class Draft:
    def __init__(self,project,rel):
        self.project=project
        self.rel=rel
        self.token=secrets.token_urlsafe(24)
        self.path,self.key,self.encoding,self.original=snapshot(project,rel)

    def response(self):
        return dict(ok=True,token=self.token,text=self.original,encoding=self.encoding,location=str(self.path))

    def compare(self):
        _,key,_,text=snapshot(self.project,self.rel)
        return dict(ok=True,text=text,changed=key!=self.key)

    def save(self,text):
        raw=encode_draft(text,self.original,self.encoding)
        path=self.path
        if self.compare()['changed']:
            raise ValueError(CONFLICT)
        if not path.stat().st_mode & stat.S_IWUSR or not os.access(path,os.W_OK):
            raise PermissionError('The file is read-only. Check its permissions.')
        # Flush a sibling first so a short write cannot truncate the original.
        fd,name=tempfile.mkstemp(prefix='.code-city-',suffix='.tmp',dir=path.parent)
        tmp=Path(name)
        try:
            with os.fdopen(fd,'wb') as stream:
                stream.write(raw)
                stream.flush()
                os.fsync(stream.fileno())
            tmp.chmod(stat.S_IMODE(path.stat().st_mode))
            if self.compare()['changed']:
                raise ValueError(CONFLICT)
            if os.name=='nt':
                # ReplaceFile retains the target's NTFS permissions and alternate streams.
                import ctypes
                if not ctypes.windll.kernel32.ReplaceFileW(str(path),str(tmp),None,0,None,None):
                    raise ctypes.WinError()
            else:
                os.replace(tmp,path)
        finally:
            tmp.unlink(missing_ok=True)
        self.project.cache.pop(self.rel,None)
        self.project.scan()
        _,key,encoding,saved=snapshot(self.project,self.rel)
        if key[-1]!=hashlib.sha256(raw).digest():
            raise ValueError(CONFLICT)
        self.key,self.encoding,self.original=key,encoding,saved
        return {'ok':True,'issues':self.project.cache[self.rel][1]['issues'][:20]}
