"""Measure actual WebGL scene and final passes in a private Windows demo."""
from resource_usage import *
baseline=len(sys.argv)>1
app=Path(sys.argv[1]).resolve() if baseline else W.parent
with tempfile.TemporaryDirectory() as tmp, native(app,profile=tmp) as (b,root):
    js,wait=b.js,b.wait
    b.size(1470,910)
    js('''window.weatherFrames=[];window.redraws=0;
    const submit=gl.drawArrays.bind(gl);
    gl.drawArrays=(...a)=>{
        if(a[2]===3)weatherFrames.push(performance.now());
        submit(...a)
    };
    const fullDraw=draw;
    draw=(...a)=>{redraws++;fullDraw(...a)};
    applyDisplay({architecture:'Pixel',weather:'Rain',motion:true,idle:'10',fps:'60'})''')
    wait('!dirty&&!writing')
    assert js('typeof motionEnabled === "function" ? motionEnabled() : moving()'),"Requires Windows animations enabled"
    def measure(label,action=''):
        js(action or 'void 0')
        time.sleep(.4)
        js('weatherFrames.length=redraws=0')
        time.sleep(2)
        count,draws,err=js('[weatherFrames.length,redraws,gl.getError()]')
        print(label, count/2,'FPS,',draws/2,'scene draws/s')
        assert not err
        return count/2,draws/2
    steady,city_rate=measure('Rain still')
    pan,_=measure('Rain panning','window.panTimer=setInterval(()=>{camera.yaw+=.004;invalidate()},7)')
    js('clearInterval(panTimer)')
    if not baseline:
        assert steady>=min(pan*.8,48) and steady>22 and city_rate<=12
        # Confirm the cached scene is actually composited with a new rain image.
        assert js("""(()=>{
          const read=t=>{
            presentSky(t);
            const p=new Uint8Array(256*256*4);
            gl.readPixels(0,0,256,256,gl.RGBA,gl.UNSIGNED_BYTE,p);
            return p
          };
          const a=read(5),b=read(5.03);
          return a.some((v,i)=>Math.abs(v-b[i])>10)&&gl.getError()===0
        })()""")
        snow,full=measure('Snow capped',"applyDisplay({weather:'Snow',fps:'30',idle:'5'})")
        assert 21<=snow<=32 and full<=6
        clear,_=measure('Clear idle',"applyDisplay({weather:'Clear'})")
        assert 0<clear<=6
        static,_=measure('Motion off',"applyDisplay({weather:'Rain',motion:false})")
        assert static==0
        saver,_=measure('On demand',"applyDisplay({motion:true,idle:'0'})")
        assert saver==0
