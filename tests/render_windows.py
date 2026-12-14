"""Check real WebGL uploads, picking, modal idle work and recovery on Windows."""
import os
from pathlib import Path
import shutil
import sys
import tempfile
import time

from resource_usage import W, native

os.environ["CODE_CITY_NO_IDE"] = "1"
images = Path(sys.argv[1]) if len(sys.argv) > 1 else None

with tempfile.TemporaryDirectory() as tmp:
    project = Path(tmp) / "Nightline"
    shutil.copytree(W.parent / "demo", project)
    with native(W.parent, project, Path(tmp) / "profile") as (browser, process):
        js, wait = browser.js, browser.wait
        browser.size(1440, 880)
        js("""applyDisplay({sky:"Blue hour", weather:"Clear", motion:false});
              selectRoom(plots.get("tools/clock.py"),1);
              reset();invalidate()""")
        wait('!dirty && sourceKey && !writing')
        if images:
            browser.shot(images / "skyline.png")

        js("""window.calls={uniforms:0, draws:0, uploads:0, signs:[]};
              const lookup=gl.getUniformLocation.bind(gl);
              const upload=gl.texImage2D.bind(gl);
              const submit=gl.drawArrays.bind(gl);
              gl.getUniformLocation=(...args)=>{calls.uniforms++;return lookup(...args)};
              gl.texImage2D=(...args)=>{
                calls.uploads++;
                if(args[5] instanceof HTMLCanvasElement && args[5].width===2048){
                  calls.signs.push(args[5].height)
                }
                upload(...args)
              };
              gl.drawArrays=(...args)=>{calls.draws++;submit(...args)};
              resizeCanvas();resizeCanvas();invalidate()""")
        wait('!dirty')
        assert js('calls.uploads===0 && calls.uniforms===0 && calls.draws>0'), js('calls')
        js('applyDisplay({architecture:"Pixel"});$("room").click()')
        wait('!dirty && !writing && editor.inert && !!sourceKey')
        assert js('calls.signs.length===1 && calls.signs[0]<2048 && calls.uniforms===0')
        print("Sign sheet height", js('calls.signs[0]'), "pixels. No repeated lookup or resize allocations.")
        if images:
            browser.shot(images / "inside.png")

        for width, height in [(760, 520), (1440, 880)]:
            browser.size(width, height)
            wait('!dirty && innerWidth===' + str(width))
            assert js("""(() => {
                const screen=editor.getBoundingClientRect(), view=canvas.getBoundingClientRect();
                const x=screen.left+screen.width/2, y=screen.top+screen.height/2;
                return Math.abs(x-view.left-width/2)<1 && isDeskTarget({clientX:x,clientY:y});
            })()""")
        js('applyDisplay({motion:true, weather:"Rain"});$("edit").click()')
        wait('editor.open && deskWidth>0 && !editBusy && !writing')
        js('$("expandEdit").click()')
        wait('editing.expanded && !dirty')
        time.sleep(.35)
        before = js('calls.draws')
        time.sleep(.7)
        assert js('calls.draws') == before, "Background still animating"
        js('$("doneEdit").click()')
        wait('!editor.open && !dirty && calls.draws>' + str(before))
        assert js('!gl.getError()')
        print("Centered desktop, compact view, pause and resume passed")

        # Drop only this temporary WebGL context, never the graphics device.
        if js('window.loss=gl.getExtension("WEBGL_lose_context");!!loss'):
            js('loss.loseContext()')
            wait('gl.isContextLost()')
            time.sleep(.3)
            js('loss.restoreContext()')
            wait('!gl.isContextLost() && calls.uniforms>0 && !dirty')
            assert js('!gl.getError() && editor.inert && !!sourceKey')
            print("WebGL context restored")
