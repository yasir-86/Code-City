import sys, os, subprocess as sp, json, time, tempfile, urllib.request, base64, socket
from pathlib import Path
import websocket, psutil
T=time.perf_counter
W=Path(__file__).resolve().parent
edge=Path(os.environ['ProgramFiles(x86)'])/'Microsoft/Edge/Application/msedge.exe'
class Browser:
 def __init__(self,app=None,visible=False,folder=None,profile=None):
    s=socket.socket();s.bind(('127.0.0.1',0));self.port=s.getsockname()[1];s.close()
    self.tmp=tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
    args=f'--remote-debugging-port={self.port} --remote-debugging-address=127.0.0.1'
    self.t=T()
    if app:
        env=dict(os.environ,WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=args,
                 WEBVIEW2_USER_DATA_FOLDER=self.tmp.name,LOCALAPPDATA=str(profile or self.tmp.name))
        self.proc=sp.Popen([str(app/'Code City.exe')]+([str(folder)] if folder else []),cwd=app,env=env,creationflags=sp.CREATE_NO_WINDOW)
    else:
        mode=['--app='+(W.parent/'Preview Demo.html').as_uri(),'--window-size=1540,950','--no-default-browser-check'] if visible else ['--headless=new','about:blank']
        self.proc=sp.Popen([edge,*mode,'--no-first-run','--disable-background-networking','--disable-extensions','--user-data-dir='+self.tmp.name,*args.split()],stdout=sp.DEVNULL,stderr=sp.DEVNULL)
    for i in range(160):
        try:
            pages=json.load(urllib.request.urlopen('http://127.0.0.1:%d/json/list'%self.port,timeout=.2))
            page=next(p for p in pages if p['type']=='page' and (not app or '127.0.0.1' in p['url']))
            break
        except Exception:time.sleep(.1)
    else:raise RuntimeError('no page')
    self.ws=websocket.create_connection(page['webSocketDebuggerUrl'],suppress_origin=True,timeout=40)
    self.n=0
    self.call('Runtime.enable')
 def call(self,method,**params):
    self.n+=1
    self.ws.send(json.dumps(dict(id=self.n,method=method,params=params)))
    while True:
        r=json.loads(self.ws.recv())
        if r.get('method')=='Runtime.exceptionThrown':print(str(r)[:900])
        if r.get('id')==self.n:
            if 'error' in r:raise RuntimeError(r['error'])
            return r.get('result',{})
 def js(self,expr):
    r=self.call('Runtime.evaluate',expression=expr,awaitPromise=True,returnByValue=True)
    if 'exceptionDetails' in r:raise ValueError(str(r)[:850])
    return r['result'].get('value')
 def wait(self,expr,sec=12):
    start=T()
    while T()-start<sec:
        try:
            if self.js(expr):return
        except ValueError:pass
        time.sleep(.04)
    raise TimeoutError(expr)
 def size(self,w,h):
    self.call('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=1,mobile=False)
 def go(self,url):
    self.call('Page.navigate',url=url)
    self.wait('typeof data!="undefined" && data?.files?.length && typeof dirty!="undefined" && !dirty')
 def shot(self,name):
    time.sleep(.32)
    Path(name).write_bytes(base64.b64decode(self.call('Page.captureScreenshot',format='png')['data']))
 def close(self):
    try:self.call('Browser.close')
    except Exception:pass
    self.ws.close()
    try:self.proc.wait(4)
    except sp.TimeoutExpired:self.proc.terminate()
    self.tmp.cleanup()
def tree(pid):
    root=psutil.Process(pid)
    return sum(p.memory_info().rss for p in [root,*root.children(recursive=True)] if p.is_running())//1048576
