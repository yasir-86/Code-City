from probe import *
app=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else W.parent
for count in [16,250,600]:
 temp=tempfile.TemporaryDirectory()
 folder=Path(temp.name)/('fixture '+str(count))
 for i in range(count):
    f=folder/('pkg%02d'%(i//16))/('tower%03d.py'%i)
    f.parent.mkdir(exist_ok=True,parents=True)
    if not f.exists():f.write_text(''.join(f'def room{j}(x):\n    return x + {j}\n\n' for j in range(16)))
 code="""from code_city import Project,Path
from time import perf_counter as t
import sys
for i in range(3):
 p=Project(Path(sys.argv[1]),False)
 a=t();n=len(p.scan()['files']);b=t();p.scan();c=t();print(n,round(1000*(b-a),1),round(1000*(c-b),1))"""
 print(count,sp.check_output(['py','-3','-B','-c',code,str(folder)],cwd=app,text=True),flush=True)
 b=Browser()
 try:
    b.size(1920,1080)
    a=T()
    p=sp.Popen(['py','-3','-B','code_city.py','--no-browser',str(folder)],cwd=app,stdout=sp.PIPE,text=True)
    p.stdout.readline()
    url=p.stdout.readline().strip()
    b.go(url)
    print('usable ms',round((T()-a)*1000),'rss',tree(p.pid)+tree(b.proc.pid),flush=True)
    for pan in [False,True]:
        print('pan' if pan else 'idle',b.js("""new Promise(done=>{
        let tt=[],prev=0,start=performance.now(),n=0,oldDraw=draw;
        draw=(...args)=>{n++;oldDraw(...args)};
        function tick(t){
         if(prev)tt.push(t-prev);prev=t;
         if(PAN)pan(Math.sin(t/170)*.09,.0);
         if(t-start<2400)requestAnimationFrame(tick);
         else {draw=oldDraw;tt.sort((a,b)=>a-b);done([n,tt.length,Math.round(tt[tt.length>>1]),Math.round(tt[Math.floor(tt.length*.95)])])}
        }requestAnimationFrame(tick)})""".replace('PAN',str(pan).lower())),flush=True)
 finally:
    for c in psutil.Process(p.pid).children(recursive=True):c.terminate()
    if p.poll() is None:p.terminate()
    b.close()
    temp.cleanup()
