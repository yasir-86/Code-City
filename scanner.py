"""Read-only indexing. No project imports or persistent project-side caches."""
import fnmatch
import io
import json
import os
from pathlib import Path
import re
import stat
import threading
import tokenize

from python_index import inspect_file, level

LIMITS = json.loads(Path(__file__).with_name('limits.json').read_text(encoding='utf8'))
LIMIT = LIMITS['files']
MAX_BYTES = LIMITS['bytes']
SKIP = set('venv env virtualenv node_modules __pycache__ build dist site-packages generated _generated htmlcov __pypackages__ target vendor out'.split())


def is_link(st):
    return stat.S_ISLNK(st.st_mode) or getattr(st, 'st_file_attributes', 0) & 1024


def checked_path(root, rel):
    p = root
    if Path(rel).anchor or '..' in Path(rel).parts or ':' in rel:
        raise ValueError('Path outside project.')
    for part in Path(rel).parts:
        p = p / part
        if is_link(p.lstat()):
            raise ValueError('Links and junctions are excluded.')
    if not p.resolve().is_relative_to(root) or is_link(root.lstat()) or not p.is_file():
        raise ValueError('File is no longer in the project.')
    return p


def read_source(root, rel):
    path = checked_path(root, rel)
    with path.open('rb') as stream:
        raw = stream.read(MAX_BYTES+1)
    if len(raw) > MAX_BYTES:
        raise ValueError(f'File exceeds {MAX_BYTES / 1000:g} KB.')
    encoding, _ = tokenize.detect_encoding(io.BytesIO(raw).readline)
    return raw.decode(encoding)


def is_ignored(rel, directory, rules):
    result = False
    for prefix, pattern, dirs, negate in rules:
        if dirs and not directory:
            continue
        sub = rel[len(prefix):]
        if pattern.fullmatch(sub):
            result = not negate
    return result


def parse_ignore_rule(line, prefix):
    line = line.rstrip()
    if not line or line.startswith('#'):
        return
    negate = line.startswith('!')
    line = line.removeprefix('!')
    dirs = line.endswith('/')
    line = line.rstrip('/')
    anchored = '/' in line
    parts = line.lstrip('/').split('/')
    pattern = '' if anchored else '(?:.*/)?'
    for i, part in enumerate(parts):
        if part == '**':
            pattern += '.*' if i == len(parts)-1 else '(?:[^/]+/)*'
        else:
            pattern += fnmatch.translate(part)[4:-3].replace('.*', '[^/]*').replace('(?s:', '(?:')
            if i < len(parts)-1:
                pattern += '/'
    return prefix, re.compile(pattern, re.I if os.name=='nt' else 0), dirs, negate


class Project:
    def __init__(self, folder, previews=True):
        self.previews = previews
        self.only = []
        if isinstance(folder, list) or folder.is_file():
            files = folder if isinstance(folder, list) else [folder]
            if not 1 <= len(files) <= LIMIT:
                raise ValueError(f'Select 1 to {LIMIT} Python files.')
            folder = files[0].parent
            for f in files:
                if f.parent != folder or f.suffix.lower() != '.py' or not f.is_file() or is_link(f.lstat()):
                    raise ValueError('Choose existing .py files in one folder, without links.')
                self.only.append(f.name)
            self.only = sorted(set(self.only))
        if is_link(folder.lstat()):
            raise ValueError('Select the actual project folder, not a link or junction.')
        self.root = folder.resolve(strict=True)
        self.choice = [str(self.root/name) for name in self.only] or str(self.root)
        self.cache = {}
        self.rules = {}
        self.lock = threading.Lock()
        self.version = 0
        self.signature = None
        self.folders = {}

    def index_file(self, rel, stamp):
        cached = self.cache.get(rel)
        if cached and cached[0] == stamp:
            return cached[1]
        item = inspect_file(read_source(self.root, rel), rel, self.previews)
        item['stamp'] = ':'.join(map(str, stamp))
        # DirEntry.stat() reports inode zero on some Windows Python versions.
        # Fetch the real ID only on a cache miss, so renames preserve selection
        # without adding a system call per file on every idle poll.
        identity = stamp[2] or os.stat(self.root / rel, follow_symlinks=False).st_ino
        item['identity'] = str(identity or '')
        return item

    def folder_rules(self, items, prefix, inherited, rule_cache):
        # None prunes a virtual environment. An empty list is a valid ruleset.
        ignores = [e for e in items if e.name in ('.gitignore','.codecityignore')]
        if any(e.name.lower() == 'pyvenv.cfg' for e in items):
            return None
        rules = inherited.copy()
        for entry in reversed(ignores):
            st = entry.stat(follow_symlinks=False)
            if is_link(st) or st.st_size > 128000:
                raise ValueError()
            key = (entry.path, st.st_mtime_ns, st.st_size, st.st_ino)
            if key not in self.rules:
                path = checked_path(self.root, prefix+entry.name)
                with path.open('rb') as stream:
                    lines = stream.read(128000).decode('utf-8-sig').splitlines()
                self.rules[key] = [r for s in lines if (r:=parse_ignore_rule(s,prefix))]
            rule_cache[key] = self.rules[key]
            rules.extend(self.rules[key])
        return rules

    def scan(self):
        with self.lock:
            counts = dict(oversized=0, unreadable=0, ignored=0, links=0, truncated=False)
            rows, next_cache, rule_cache = [], {}, {}
            folders = {}
            def walk(folder, prefix, inherited):
                if len(rows) >= LIMIT:
                    counts['truncated'] = True
                    return
                try:
                    if is_link(folder.lstat()) or not folder.resolve().is_relative_to(self.root):
                        counts['links'] += 1
                        return
                    if self.only:
                        # Never enumerate siblings of explicitly chosen files.
                        items = [folder / name for name in self.only]
                    else:
                        with os.scandir(folder) as entries:
                            items = sorted(entries, key=lambda e:e.name)
                except OSError:
                    counts['unreadable'] += 1
                    return
                try:
                    rules = self.folder_rules(items, prefix, inherited, rule_cache)
                except (OSError, ValueError, re.error, RecursionError):
                    counts['unreadable'] += 1
                    return
                if rules is None:
                    counts['ignored'] += 1
                    return
                # Share the exact traversal policy with New building, including
                # empty directories. Never expose siblings in picked-file mode.
                if not self.only:
                    folders[prefix.rstrip('/')] = rules
                for e in items:
                    try:
                        st = e.stat(follow_symlinks=False)
                        if is_link(st):
                            counts['links'] += 1
                            continue
                        directory = stat.S_ISDIR(st.st_mode)
                        name = e.name
                        if not directory and not (stat.S_ISREG(st.st_mode) and name.lower().endswith('.py')):
                            continue
                        rel = prefix+name
                        if self.only and directory:
                            counts['unreadable'] += 1
                            continue
                        if not self.only and (name.startswith('.') or (directory and name.lower() in SKIP) or is_ignored(rel,directory,rules)):
                            counts['ignored'] += 1
                            continue
                        if directory:
                            walk(Path(e.path),rel+'/',rules)
                            if counts['truncated']:
                                break
                            continue
                        if len(rows) >= LIMIT:
                            counts['truncated'] = True
                            break
                        if st.st_size > MAX_BYTES:
                            counts['oversized'] += 1
                            continue
                        stamp = (st.st_mtime_ns, st.st_size, st.st_ino)
                        item = self.index_file(rel, stamp)
                        next_cache[rel] = (stamp,item)
                        rows.append(item)
                    except (OSError,ValueError,UnicodeError,SyntaxError,RecursionError,RuntimeError,LookupError):
                        counts['unreadable'] += 1
            walk(self.root,'',[])
            self.cache, self.rules = next_cache, rule_cache
            self.folders = folders
            signature = ([(k,v[0]) for k,v in next_cache.items()], counts)
            if self.signature != signature:
                self.version += 1
                self.signature = signature
            name = self.only[0] if len(self.only)==1 else self.root.name or self.root.anchor
            return dict(project=name, files=rows, limits=counts, picked=len(self.only))
