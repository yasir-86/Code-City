"""Windows demo benchmark. Launch each preset in a fresh, disposable WebView profile."""
from probe import *
import ctypes as ct
import statistics as stats
import urllib.parse
from contextlib import contextmanager
user=ct.windll.user32
threads=psutil.cpu_count()
seconds=8

@contextmanager
def native(app,folder=None,profile=None):
    start=time.time()-1
    b=Browser(app,folder=folder,profile=profile)
    port=urllib.parse.urlparse(b.js('location.href')).port
    roots=[p for p in psutil.process_iter(['name','cmdline','create_time'])
           if p.info['name'] in ('pythonw.exe','python.exe') and p.info['create_time']>=start
           and str(app/'code_city.py') in (p.info['cmdline'] or [])
           and any(c.laddr.port==port and c.status=='LISTEN' for c in p.net_connections('inet'))]
    assert len(roots)==1,roots
    root=roots[0]
    try:
        b.wait('typeof data!=="undefined" && data?.files?.length && !dirty && !!world && sourceKey')
        print('launch',round((T()-b.t)*1000),b.js('[document.title,innerWidth,innerHeight,city.length,document.hidden,navigator.userAgent]'))
        yield b,root
    finally:
        url=b.js("location.href")
        @ct.WINFUNCTYPE(ct.c_bool,ct.c_void_p,ct.c_void_p)
        def close(hwnd,l):
            pid=ct.c_ulong()
            user.GetWindowThreadProcessId(hwnd,ct.byref(pid))
            if pid.value==root.pid and user.IsWindowVisible(hwnd):
                user.PostMessageW(hwnd,16,0,0)
            return True
        user.EnumWindows(close,0)
        root.wait(12)
        try:urllib.request.urlopen(url,timeout=.4)
        except OSError:pass
        else:raise AssertionError('server still running')
        b.ws.close()
        b.tmp.cleanup()

def sample(procs):
    cpu={};ram=rss=0
    for p in procs:
        try:
            c=p.cpu_times()
            m=p.memory_full_info()
            cpu[p.pid]=c.user+c.system
            ram+=m.uss
            rss+=m.rss
        except psutil.NoSuchProcess:pass
    return cpu,ram/2**20,rss/2**20

def measure(b,root,title,city=True):
    time.sleep(2)
    assert not b.js("document.hidden")
    if city:
        b.js('window.draws=0;window.orig=draw;draw=(...a)=>{draws++;orig(...a)}')
    shell=[p for p in psutil.process_iter(['name']) if p.info['name']=='explorer.exe']
    rows=[];baseline=[]
    t=T()
    for i in range(seconds+1):
        time.sleep(max(0,t+i-T()))
        rows.append(sample([root,*root.children(recursive=True)]))
        baseline.append(sample(shell))
    elapsed=T()-t
    fps=round(b.js("draws")/elapsed,1) if city else '-'
    if city:
        b.js("draw=orig")
        assert b.js("!document.hidden && !gl.getError()")
    def report(samples):
        busy=0
        for a,z in zip(samples,samples[1:]):
            busy+=sum(z[0][p]-a[0][p] for p in a[0].keys()&z[0].keys())
        return [len(samples[-1][0]),round(stats.median(s[1] for s in samples),1),
                round(stats.median(s[2] for s in samples),1),round(busy*100/elapsed/threads,3)]
    print(title,report(rows),'fps',fps,'Explorer',report(baseline),flush=True)

def edge_comparison():
    b=Browser(visible=True)
    try:
        b.size(1520,910)
        p=psutil.Process(b.proc.pid)
        b.wait('location.protocol==="file:" && typeof city!=="undefined" && city.length===54 && !!world && !dirty')
        print('Edge local demo',b.js('[location.protocol,city.length,document.title]'))
        time.sleep(8)
        measure(b,p,'Edge offline idle')
        b.js('$("ride").click()')
        measure(b,p,'Edge offline ride')
    finally:b.close()

if __name__=='__main__':
    print(threads,'threads. Processes, private MiB, summed RSS MiB, CPU percent')
    for mode in ['Balanced','Saver','Ultra']+(['v06'] if len(sys.argv)>1 else []):
        app=W.parent if mode!='v06' else Path(sys.argv[1]).resolve()
        with native(app) as (b,root):
            b.size(1520,910)
            if mode!='v06':
                b.js('applyDisplay(presets.'+mode+')')
                b.wait('!writing&&!dirty')
            measure(b,root,mode+' idle')
            b.js('$("ride").click()')
            measure(b,root,mode+' ride')
    edge_comparison()
