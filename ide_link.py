"""PyCharm launcher discovery and read-only import of exported inspection reports."""
import os
from pathlib import Path
import re
import subprocess
from pickers import windows_flags
from reports import extract_reports  # Compatibility for existing callers.

def command_file(path):
    try:
        p=Path(path).expanduser().resolve()
        if p.is_file() and p.name.lower() in {'pycharm64.exe','pycharm.exe','pycharm','pycharm.sh'}:
            return str(p)
    except (OSError, ValueError, TypeError):
        pass
    return ''

def discover_pycharm(configured=''):
    import shutil
    if os.getenv('CODE_CITY_NO_IDE') == '1':
        return ''
    for c in (configured,os.getenv('PYCHARM_EXE',''),shutil.which('pycharm64.exe'),shutil.which('pycharm')):
        if c and (hit:=command_file(c)):
            return hit
    if os.name!='nt':
        return ''
    local=Path(os.getenv('LOCALAPPDATA') or Path.home()/'AppData'/'Local')
    for p in [Path(os.getenv('ProgramFiles') or local/'Programs')/'JetBrains',
              local/'Programs',local/'JetBrains'/'Toolbox'/'apps'/'pycharm',
              local/'JetBrains'/'Toolbox'/'apps'/'PyCharm-P']:
        if not p.is_dir():
            continue
        patterns=('PyCharm*/bin/pycharm64.exe','PyCharm*/bin/pycharm.exe','*/bin/pycharm64.exe','*/*/bin/pycharm64.exe')
        for pattern in patterns:
            try:
                hits = list(p.glob(pattern))
            except OSError:
                continue
            for c in sorted(hits,key=lambda x:[int(n) for n in re.findall(r'\d+',str(x.parent.parent))],reverse=True):
                if hit:=command_file(c):
                    return hit
    return ''

def launch_editor(exe, root, relative, line):
    """Only a validated .py file within the selected project may be opened."""
    if not exe:
        raise ValueError('PyCharm was not found. Use Choose PyCharm to locate its launcher.')
    if not isinstance(relative,str) or not relative.lower().endswith('.py') or len(relative)>1300:
        raise ValueError('Select a Python file first.')
    if type(line) is not int or not 1<=line<=1_000_000:
        raise ValueError('Invalid source line.')
    source=(root/relative).resolve()
    if not source.is_relative_to(root) or not source.is_file():
        raise ValueError('The selected file is no longer in this project.')
    subprocess.Popen([exe,'--line',str(line),str(source)],cwd=root,creationflags=windows_flags(),
                     stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
