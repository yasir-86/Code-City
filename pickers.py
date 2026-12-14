"""Native Windows or Tk dialogs, isolated from the WebView UI thread."""
import json
import os
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent

def windows_flags():
    return getattr(subprocess, 'CREATE_NO_WINDOW', 0) if os.name == 'nt' else 0

def python_console():
    p=Path(sys.executable)
    if p.name.lower()=='pythonw.exe' and p.with_name('python.exe').exists():
        return str(p.with_name('python.exe'))
    return sys.executable

def native_picker(kind):
    result=subprocess.run([str(HERE/'Code City.exe'),'--picker',kind],
        capture_output=True,text=True,encoding='utf-8',timeout=300,creationflags=windows_flags())
    if result.returncode:
        raise ValueError('The Windows chooser could not open.')
    paths=result.stdout.splitlines()
    return paths if kind=='files' else next(iter(paths),'')

def picker(kind):
    if (HERE/'runtime'/'pythonw.exe').exists():
        return native_picker(kind)
    import tkinter as tk
    from tkinter.filedialog import askdirectory, askopenfilename, askopenfilenames
    root=tk.Tk()
    root.withdraw()
    root.attributes('-topmost',True)
    try:
        if kind=='files':
            return list(askopenfilenames(title='Open Python files', parent=root,
                                         filetypes=[('Python source','*.py')]))
        if kind=='report':
            return askopenfilename(title='Choose a PyCharm export to watch',parent=root,filetypes=[('PyCharm reports','*.sarif *.xml *.json'),('All files','*')])
        if kind=='ide':
            return askopenfilename(title='Choose PyCharm’s launcher',parent=root,filetypes=[('PyCharm launcher','pycharm64.exe'),('Executable','*.exe'),('All files','*')])
        return askdirectory(title='Choose a Python project folder',parent=root,mustexist=True)
    finally:
        root.destroy()

def dialog(kind):
    if (HERE/'runtime'/'pythonw.exe').exists():
        return native_picker(kind)
    result=subprocess.run([python_console(),'-E','-s','-B',str(HERE/'code_city.py'),'--dialog',kind],
                          capture_output=True,text=True,encoding='utf-8',timeout=180,creationflags=windows_flags())
    if result.returncode:
        raise ValueError('The Windows folder picker could not open. Use the launcher with a project folder path.')
    return json.loads(result.stdout)
