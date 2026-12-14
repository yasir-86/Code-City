"""Map exported XML and SARIF inspection snapshots to indexed Python paths."""
import copy
import json
from python_index import level
import os
from pathlib import Path
import re
import urllib.parse
import xml.etree.ElementTree as ET

MAX_REPORTS = 30
MAX_ISSUES = 4000


def report_path(location, root, allowed):
    if not isinstance(location,str) or len(location)>4000:
        return None
    s=urllib.parse.unquote(location).replace('\\','/')
    has_project_macro='$PROJECT_DIR$' in s or '$PROJECT_ROOT$' in s
    if has_project_macro:
        s=s.replace('$PROJECT_DIR$',root.as_posix()).replace('$PROJECT_ROOT$',root.as_posix())
    if s.lower().startswith('file:'):
        parts=urllib.parse.urlsplit(s)
        if parts.netloc not in ('','localhost') and not re.fullmatch(r'[a-zA-Z]:',parts.netloc):
            return None
        s=(parts.netloc if re.fullmatch(r'[a-zA-Z]:',parts.netloc) else '')+parts.path
        if re.match(r'^/[a-zA-Z]:/',s):
            s=s[1:]
    elif '://' in s:
        return None
    try:
        p=Path(s)
        # Match only known names. Never probe an untrusted path from a report.
        if '..' in p.parts or s.startswith('//'):
            return None
        rel=(root/p).relative_to(root).as_posix()
    except (ValueError,OSError,RuntimeError):
        return None
    if rel in allowed:
        return allowed[rel]
    return allowed.get(rel.casefold()) if os.name=='nt' else None

def severity(value, default='warning'):
    s=str(value or '').strip().upper()
    if s in {'ERROR','FATAL','GENERIC_ERROR','SERVER PROBLEM'}:
        return 'error'
    if s in {'NOTE','INFO','INFORMATION','NONE'}:
        return 'info'
    return 'warning' if s or default=='warning' else default

def extract_reports(files,root,paths):
    allowed={p:p for p in paths}
    if os.name=='nt':
        allowed.update({p.casefold():p for p in paths})
    parsed=[]; invalid=[]; unmapped=0
    def add(location,line,msg,level):
        nonlocal unmapped
        rel=report_path(location,root,allowed)
        if not rel:
            unmapped+=1
            return
        try:
            ln=int(line)
        except (ValueError,TypeError,OverflowError):
            ln=1
        if len(parsed)<MAX_ISSUES:
            text=' '.join(str(msg or 'PyCharm inspection').split())[:700]
            parsed.append((rel,{'line':max(1,min(ln,1_000_000)),'text':text,'level':severity(level),'source':'PyCharm','severity':str(level or 'warning')[:48]}))
    for f in files[:MAX_REPORTS]:
        if not isinstance(f,dict):
            continue
        name=str(f.get('name','report'))[:170]
        content=f.get('text','')
        if not isinstance(content,str) or len(content)>5_000_000:
            invalid.append(name)
            continue
        try:
            if name.lower().endswith('.xml'):
                if re.search(r'<!\s*(DOCTYPE|ENTITY)',content,re.I):
                    raise ValueError('Unexpected XML declaration')
                tree=ET.fromstring(content)
                problems=([tree] if tree.tag=='problem' else tree.findall('.//problem'))
                if not problems and tree.tag not in {'problems','inspectionResults'}:
                    raise ValueError('Not a PyCharm inspection XML')
                for x in problems:
                    p=x.find('problem_class')
                    level=p.get('severity') if p is not None else None
                    add(x.findtext('file'),x.findtext('line'),x.findtext('description') or (p.text if p is not None else ''),level)
            elif name.lower().endswith(('.sarif','.json')):
                doc=json.loads(content)
                if not isinstance(doc,dict) or not isinstance(doc.get('runs'),list):
                    raise ValueError('Expected a SARIF inspection report')
                for run in doc['runs']:
                    bases=run.get('originalUriBaseIds',{})
                    artifacts=run.get('artifacts',[])
                    rules={r.get('id'):r for r in run.get('tool',{}).get('driver',{}).get('rules',[])}
                    def resolved(a,depth=0):
                        if depth>4:
                            return None
                        if not a.get('uri') and type(a.get('index')) is int and 0<=a['index']<len(artifacts):
                            return resolved(artifacts[a['index']].get('location',{}),depth+1)
                        uri=a.get('uri','')
                        if '://' not in uri and a.get('uriBaseId') in bases:
                            base=resolved(bases[a['uriBaseId']],depth+1)
                            if base:
                                return urllib.parse.urljoin(base.rstrip('/')+'/',uri)
                        return uri
                    for result in run.get('results',[]):
                        default=rules.get(result.get('ruleId'),{}).get('defaultConfiguration',{}).get('level')
                        message=result.get('message',{})
                        for loc in result.get('locations',[]):
                            pl=loc.get('physicalLocation',{})
                            add(resolved(pl.get('artifactLocation',{})),pl.get('region',{}).get('startLine'),
                                message.get('text') or message.get('markdown') or result.get('ruleId'),result.get('level') or default)
            else:
                raise ValueError('Unsupported format')
        except (ValueError,TypeError,AttributeError,ET.ParseError,RecursionError):
            invalid.append(name)
    out={}
    seen=set()
    for p,d in parsed:
        k=(p,d['line'],d['text'],d['level'])
        if k not in seen:
            out.setdefault(p,[]).append(d)
            seen.add(k)
    if invalid and len(invalid)==len(files):
        raise ValueError('None of the files was a supported PyCharm XML or SARIF report.')
    return out,{'issues':len(seen),'matched_files':len(out),'unmapped':unmapped,'skipped':len(invalid),'limited':len(parsed)>=MAX_ISSUES}


def merge_inspections(f,diagnostics):
    f=copy.deepcopy(f)
    for d in diagnostics:
        d=copy.deepcopy(d)
        f['issues'].append(d)
        eligible=[r for r in f['rooms'][1:] if r['line']<=d['line']<=r['end']]
        min(eligible,key=lambda r:r['end']-r['line'],default=f['rooms'][0])['issues'].append(d)
    for r in f['rooms']:
        r['issues'].sort(key=lambda d:(d['level']!='error',d['line']))
        r['level']=level(r['issues'])
    f['level']=level(f['issues'])
    return f
