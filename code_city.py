"""Local Python project explorer and editor. Python 3.10+."""
import argparse
from contextlib import ExitStack
import hashlib
import json
from pathlib import Path
import sys
import threading
import webbrowser
import time
from local_server import make_server, page
from desktop import run_window, show_error, state_dir
from ide_link import command_file, discover_pycharm, launch_editor
from reports import extract_reports, merge_inspections, MAX_REPORTS
from preferences import checked_display, read_display, read_json, read_preferences, write_json
from pickers import dialog, picker

from creation import can_create, handle_creation
from editing import Draft
from runner import Runner
from scanner import LIMITS, Project, inspect_file, checked_path, is_link, read_source

HERE = Path(__file__).resolve().parent


class CitySession:
    def __init__(self,path,ide='',desktop=False,persist=True):
        self.edit=None
        self.runner=Runner()
        self.home_file=state_dir()/'v08'/'startup.json'
        self.home=''
        self.start_notice=''
        stored = read_json(self.home_file, '') if persist else ''
        if isinstance(stored, str) and stored and Path(stored).is_absolute():
            self.home = stored
        if path is None and self.home:
            try:
                root=Path(self.home)
                if root.is_dir() and not is_link(root.lstat()) and root.resolve(strict=True)==root:
                    path=root
                else:
                    raise ValueError()
            except (OSError,ValueError,RuntimeError):
                self.start_notice='Default folder unavailable. Choose another folder in Settings → Project.'
        self.project=Project(path or HERE/'demo',previews=False)
        self.report_version=0
        self.previous=None
        self.is_desktop=desktop
        self.persist=persist
        self.lock=threading.RLock()
        self.picker_lock=threading.Lock()
        self.config_path=state_dir()/'v05'/'preferences.json'
        self.config = read_preferences(self.config_path) if persist else {}
        self.display_path = state_dir() / 'v07/display.json'
        self.display = read_display(self.display_path) if persist else {}
        self.pycharm=discover_pycharm(ide or self.config.get('pycharm',''))
        self.revision=0
        self.clear_report()
        self.recent=self.config.get('recent',[])
        if not isinstance(self.recent,list):
            self.recent=[]
        self.recent=[x for x in self.recent[:8] if isinstance(x,str) or (isinstance(x,list) and x and all(isinstance(i,str) for i in x))]
        if persist:
            self.remember(self.project.root)

    def save(self):
        if not self.persist:
            return
        try:
            self.config.update(recent=self.recent, pycharm=self.pycharm or self.config.get('pycharm', ''))
            write_json(self.config_path, self.config)
        except OSError:
            pass

    def remember(self,path):
        if path==HERE/'demo' and not self.project.only:
            return
        value=self.project.choice
        self.recent=[value,*[p for p in self.recent if p!=value]][:8]
        self.save()

    def set_home(self,folder):
        if self.persist:
            write_json(self.home_file, folder)
        self.home=folder
        self.start_notice=''

    def switch(self,path):
        if not isinstance(path,list) and not (path.is_file() or path.is_dir()):
            raise ValueError('That project folder no longer exists.')
        with self.lock:
            self.project=Project(path,previews=False)
            self.runner.reset()
            self.edit=None
            self.revision+=1
            self.clear_report()
            self.remember(self.project.root)

    def clear_report(self):
        self.watch = self.watch_sig = None
        self.watch_status = ''
        self.report = {}
        self.report_stamp = {}
        self.report_version += 1

    def attach_report(self, diagnostics):
        self.report = diagnostics
        self.report_stamp = {p: self.project.cache[p][0] for p in diagnostics}
        self.report_version += 1

    def import_report(self, body):
        reports = body.get('files')
        if not isinstance(reports, list) or not 1 <= len(reports) <= MAX_REPORTS:
            raise ValueError(f'Select between one and {MAX_REPORTS} inspection files.')
        if body.get('revision') != self.revision:
            raise ValueError('The project changed. Select its report again.')
        self.project.scan()
        diagnostics, summary = extract_reports(reports, self.project.root, self.project.cache)
        if not diagnostics and summary['unmapped']:
            raise ValueError('The report did not match any Python files in this project.')
        self.watch = self.watch_sig = None
        self.watch_status = ''
        self.attach_report(diagnostics)
        return {'ok': True, **summary}

    def refresh_watch(self):
        if self.watch is None:
            return
        try:
            if self.watch.resolve() != self.watch or is_link(self.watch.lstat()):
                raise ValueError('Report path changed. Select it again.')
            st=self.watch.stat()
            sig=(st.st_mtime_ns,st.st_size)
            if sig==self.watch_sig:
                return
            if st.st_size>5_000_000:
                raise ValueError('Watched report exceeds 5 MB.')
            with self.watch.open('rb') as stream:
                reports=[{'name':self.watch.name,'text':stream.read(5_000_001).decode('utf-8-sig')}]
            diagnostics,summary=extract_reports(reports,self.project.root,self.project.cache)
            if not diagnostics and summary['unmapped']:
                raise ValueError('Watched report did not match this project.')
            self.attach_report(diagnostics)
            self.watch_sig=sig
            self.watch_status=self.watch.name
            if summary['limited'] or summary['unmapped']:
                self.watch_status+=f" · {summary['unmapped']} unmapped"+(' · 4,000 issue limit' if summary['limited'] else '')
        except (OSError,ValueError) as exc:
            self.watch_status='Waiting for a readable report: '+str(exc)[:220]

    def preview(self,body):
        rel=body.get('path')
        line=body.get('line')
        if body.get('revision')!=self.revision or not isinstance(rel,str) or rel not in self.project.cache:
            raise ValueError('Select a file in the current project.')
        if type(line) is not int or not 1<=line<=1_000_000:
            raise ValueError('Invalid preview line.')
        source=read_source(self.project.root,rel)
        if body.get('full') is True:
            return {'ok':True,'text':source}
        lines=source.splitlines()
        line=max(1,min(len(lines),line))
        start=max(1,line-5)
        return {'ok':True,'start':start,'lines':[x[:300] for x in lines[start-1:start+18]]}

    def changes(self,tag):
        # Collapse bursts of saves. A quiet poll never copies or serializes rooms.
        with self.lock:
            old=self.project.version
            base=self.project.scan()
            if old and old!=self.project.version:
                time.sleep(LIMITS['settleMs'] / 1000)
                base=self.project.scan()
            self.refresh_watch()
            state=(self.revision,self.project.version,self.report_version,self.watch_status,self.pycharm,self.home,self.start_notice)
            current='"'+hashlib.sha256(repr(state).encode()).hexdigest()+'"'
            if tag==current:
                return current,None
            doc=self.build_model(base)
            stamps={f['path']:f['stamp'] for f in doc['files']}
            if self.previous and self.previous[0]==tag and state[0]==self.previous[1][0] and state[2:]==self.previous[1][2:]:
                before=self.previous[2]
                doc['order']=list(stamps)
                doc['files']=[f for f in doc['files'] if before.get(f['path'])!=f['stamp']]
            self.previous=(current,state,stamps)
            return current,doc

    def build_model(self,base=None):
        with self.lock:
            if base is None:
                base=self.project.scan()
                self.refresh_watch()
            out=[]
            active=0
            stale=sum(len(v) for p,v in self.report.items() if p not in self.project.cache)
            for row in base['files']:
                p=row['path']
                if p in self.report:
                    if self.project.cache[p][0]==self.report_stamp.get(p):
                        active+=len(self.report[p])
                        row=merge_inspections(row,self.report[p])
                    else:
                        stale+=len(self.report[p])
                out.append(row)
            base['files']=out
            recent=[]
            for i,item in enumerate(self.recent):
                multi=isinstance(item,list)
                path=Path(item[0] if multi else item)
                label=path.name+(' + '+str(len(item)-1) if multi and len(item)>1 else '')
                recent.append(dict(id=i, name=label, path=str(path.parent if multi else path), files=multi))
            base.update({'revision':self.revision,'desktop':self.is_desktop,'linked':bool(self.pycharm),
                         'report':{'active':active,'stale':stale,'watched':self.watch is not None,'watch_status':self.watch_status},
                         'recent':recent,'display':self.display,'home':self.home,'startupNotice':self.start_notice,
                         'canCreate':can_create(self.project),
                         'canPin':not self.project.only and self.project.root!=HERE/'demo',
                         'is_demo':not self.project.only and self.project.root==HERE/'demo','app':True})
            return base

    def save_display(self, body):
        values=checked_display(body)
        with self.lock:
            if self.persist:
                write_json(self.display_path, values)
            self.display=values
        return {'ok':True}

    def choose(self, name):
        if not self.picker_lock.acquire(blocking=False):
            raise ValueError('Close the current file picker first.')
        try:
            selected=dialog({'choose_home':'project','choose_files':'files','choose_ide':'ide','choose_project':'project','watch_report':'report'}[name])
        finally:
            self.picker_lock.release()
        if not selected:
            return {'ok':True,'cancelled':True}
        if name in ('choose_home','choose_project'):
            with self.lock:
                self.switch(Path(selected))
                if name=='choose_home':
                    self.set_home(str(self.project.root))
        elif name=='choose_files':
            files = [Path(p) for p in selected]
            with self.lock:
                if len(files)==1 and not self.project.only and files[0].is_relative_to(self.project.root):
                    rel = files[0].relative_to(self.project.root).as_posix()
                    if rel in self.project.cache:
                        checked_path(self.project.root,rel)
                        return {'ok':True,'focus':rel}
                self.switch(files)
        elif name=='watch_report':
            with self.lock:
                if is_link(Path(selected).lstat()):
                    raise ValueError('Select the report file directly.')
                self.report_version+=1
                self.watch=Path(selected).resolve()
                self.watch_sig=None
                self.watch_status=self.watch.name
                self.project.scan()
                self.refresh_watch()
        else:
            exe=command_file(selected)
            if not exe:
                raise ValueError('Choose pycharm64.exe from the PyCharm installation’s bin folder.')
            with self.lock:
                self.pycharm=exe
                self.save()
        return {'ok':True}

    def editor_action(self, name, body):
        if name=='edit':
            if body.get('revision')!=self.revision:
                raise ValueError('Project changed. Select the file again.')
            self.project.scan()
            self.edit=Draft(self.project,body.get('path'))
            return self.edit.response()
        elif name in {'save_source','compare','end_edit'}:
            if not self.edit or body.get('revision')!=self.revision or body.get('token')!=self.edit.token or body.get('path')!=self.edit.rel:
                raise ValueError('The editor session changed. Copy your draft before reopening the file.')
            if name=='end_edit':
                self.edit=None
            else:
                self.project.scan()
                if name=='compare':
                    return self.edit.compare()
                return self.edit.save(body.get('text'))
        return {'ok': True}

    def action(self, name, body):
        # Modal pickers must not hold the session lock while the user decides.
        if name == 'display':
            return self.save_display(body)
        if name in {'choose_home', 'choose_project', 'choose_files', 'choose_ide', 'watch_report'}:
            return self.choose(name)
        if name=='demo':
            self.switch(HERE/'demo')
            return {'ok':True}
        with self.lock:
            if name in {'run', 'run_status', 'run_input', 'run_stop'}:
                return self.runner.action(self, name, body)
            if name in {'folders', 'create_file'}:
                return handle_creation(self.project, body, self.revision, create=name == 'create_file')
            if name=='pin_home':
                if body.get('revision')!=self.revision or self.project.only or self.project.root==HERE/'demo':
                    raise ValueError('First open a project folder.')
                self.set_home(str(self.project.root))
            elif name=='clear_home':
                self.set_home('')
            elif name in {'edit', 'save_source', 'compare', 'end_edit'}:
                return self.editor_action(name, body)
            elif name=='recent':
                i=body.get('id')
                if type(i) is not int or not 0<=i<len(self.recent):
                    raise ValueError('Choose a recent project first.')
                choice=self.recent[i]
                self.switch([Path(x) for x in choice] if isinstance(choice,list) else Path(choice))
            elif name=='preview':
                return self.preview(body)
            elif name=='open':
                if body.get('revision')!=self.revision or not isinstance(body.get('path'),str) or body.get('path') not in self.project.cache:
                    raise ValueError('Refresh the city and select a file in the current project.')
                checked_path(self.project.root,body['path'])
                launch_editor(self.pycharm,self.project.root,body.get('path'),body.get('line'))
            elif name == 'report':
                return self.import_report(body)
            elif name == 'clear_report':
                self.clear_report()
            else:
                raise ValueError('Unknown action.')
        return {'ok':True}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',nargs='?',type=Path)
    parser.add_argument('--files',nargs='+',type=Path,help='Only these Python files in a single directory')
    parser.add_argument('--pick',action='store_true')
    parser.add_argument('--desktop',action='store_true')
    parser.add_argument('--no-browser',action='store_true')
    parser.add_argument('--port',type=int,default=0)
    parser.add_argument('--pycharm',default='',help='Full path to PyCharm launcher')
    parser.add_argument('--dialog',choices=['project','files','ide','report'],help=argparse.SUPPRESS)
    args=parser.parse_args()
    if args.dialog:
        print(json.dumps(picker(args.dialog),ensure_ascii=True),flush=True)
        return
    if args.pick:
        selected=picker('project')
        if not selected:
            return
        args.folder=Path(selected)
    path=args.files or args.folder
    if path is not None and not isinstance(path,list) and not (path.is_file() or path.is_dir()):
        raise ValueError(f'No such folder or Python file: {path}')
    session=CitySession(path,ide=args.pycharm,desktop=args.desktop,persist=not args.no_browser)
    server,url=make_server(session,args.port,not args.desktop and not args.no_browser)
    with ExitStack() as stack, server:
        stack.callback(session.runner.reset)
        if args.desktop and not args.no_browser:
            worker=threading.Thread(target=server.serve_forever,daemon=True)
            worker.start()
            try:
                if not run_window(url,lambda:session.edit is not None):
                    raise ValueError('No desktop webview or supported Edge/Chrome installation was found. Try the browser launcher.')
            finally:
                server.shutdown()
        else:
            print(f'Code City: {ascii(session.project.root.name)}\n{url}\nPress Ctrl+C to stop.',flush=True)
            if not args.no_browser:
                threading.Thread(target=webbrowser.open,args=(url,),daemon=True).start()
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass

if __name__=='__main__':
    try:
        main()
    except Exception as exc:
        if '--desktop' in sys.argv and '--no-browser' not in sys.argv:
            show_error(str(exc))
            sys.exit(1)
        raise
