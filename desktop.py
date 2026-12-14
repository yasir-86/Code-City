"""Windows desktop window using the installed WebView2 runtime or Microsoft Edge app mode."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
import hashlib
import zipfile
import tempfile

def state_dir():
    if os.name=='nt':
        return Path(os.getenv('LOCALAPPDATA') or Path.home()/'AppData'/'Local')/'Code City'
    return Path(os.getenv('XDG_STATE_HOME') or Path.home()/'.local'/'state')/'code-city'

def show_error(msg):
    if os.name=='nt':
        import ctypes
        ctypes.windll.user32.MessageBoxW(None,str(msg),'Code City',16)
        return
    try:
        from tkinter import Tk,messagebox
        r=Tk();r.withdraw();messagebox.showerror('Code City',msg,parent=r);r.destroy()
    except Exception:
        if sys.stderr is not None:
            print(msg,file=sys.stderr)

def offline_webview():
    if os.name!='nt' or not (3,11) <= sys.version_info[:2] <= (3,14) or sys.maxsize<2**32:
        return None
    wheels=Path(__file__).parent/'wheels'
    # Use the matching bundled archives directly. No pip or environment changes.
    try:
        checksum=(wheels/'SHA256SUMS.txt').read_bytes()
        abi='cp%d%d'%sys.version_info[:2]
        target=state_dir()/'v04'/abi/hashlib.sha256(checksum).hexdigest()[:12]
        if not (target/'.ready').exists():
            target.parent.mkdir(parents=True,exist_ok=True)
            with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
                stage=Path(tmp)/'runtime'
                stage.mkdir()
                for row in checksum.decode().splitlines():
                    digest,name=row.split()
                    if name.startswith('cffi-') and '-'+abi+'-' not in name:
                        continue
                    archive=wheels/name
                    if hashlib.sha256(archive.read_bytes()).hexdigest()!=digest:
                        raise ValueError('Invalid wheel checksum')
                    with zipfile.ZipFile(archive) as z:
                        z.extractall(stage)
                (stage/'.ready').touch()
                if not target.exists():
                    stage.rename(target)
        sys.path.insert(0,str(target))
        import webview
        return webview
    except Exception:
        return None

def browser_app():
    for name in ('msedge.exe','chrome.exe','google-chrome','chromium'):
        if hit:=shutil.which(name):
            return hit
    for key in ('ProgramFiles(x86)','ProgramFiles','LOCALAPPDATA'):
        if base:=os.getenv(key):
            for rel in ('Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe'):
                p=Path(base)/rel
                if p.is_file():
                    return str(p)
    return ''

def run_window(url,editing=lambda:False):
    if webview:=offline_webview():
        try:
            window=webview.create_window('Code City 1.1',url,width=1540,height=950,min_size=(760,520),background_color='#080d19')
            def guard_close():
                window.confirm_close=editing()
            window.events.closing+=guard_close
            webview.start(localization={'global.quitConfirmation':'The editor is open. Close Code City and discard any unsaved changes?'},gui='edgechromium',private_mode=True,debug=False,icon=str(Path(__file__).parent/'Code City.ico'))
            return True
        except Exception:
            pass
    edge=browser_app()
    if edge:
        with tempfile.TemporaryDirectory(prefix='CodeCity-',ignore_cleanup_errors=True) as temp_profile:
            proc=subprocess.Popen([edge,'--app='+url,'--user-data-dir='+temp_profile,'--no-first-run',
                                   '--no-default-browser-check','--disable-extensions','--disable-background-mode',
                                   '--window-size=1390,880'],
                                  stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            proc.wait()
        return True
    return False
