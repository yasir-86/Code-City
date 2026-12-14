"""Run against the extracted Windows app using a disposable profile and project."""
from resource_usage import native
from pathlib import Path
import sys
import tempfile

app = Path(sys.argv[1]).resolve()
out = Path(sys.argv[2]) if len(sys.argv) > 2 else None

with tempfile.TemporaryDirectory() as tmp:
    folder = Path(tmp) / "Test city Δ"
    folder.mkdir()
    script = folder / "a start.py"
    script.write_text("import helper\nprint(helper.answer, input('ready? '))\n", encoding="utf8")
    (folder / "helper.py").write_text("answer = 42")
    with native(app, folder) as (b, root):
        js, wait = b.js, b.wait
        def click(name):
            js(f"$('{name}').click()")
        def shot(name):
            if out:
                b.shot(out / (name + ".png"))
        print(js("[selected,display.runAnimation,!!world]"))
        assert not js("display.runAnimation")
        js("selectRoom(plots.get('a start.py'),0,1)")
        click("runFile")
        wait("$('runTrust').open")
        js("$('runTrust').close()")
        wait("!launching")
        assert js("!program")
        js("applyDisplay({runAnimation:true,runSpeed:'700'})")
        click("runFile")
        wait("$('runTrust').open")
        click("approveRun")
        wait("$('runOutput').textContent.includes('ready?') || !program?.active && !!program")
        print(js("$('runOutput').textContent"))
        assert js("program.active && $('runInput')===document.activeElement")
        wait("gl.getUniform(world,gl.getUniformLocation(world,'runID'))===selectedBuilding().id")
        shot("outside")
        js("$('runInput').value='hello Δ'")
        b.call("Input.dispatchKeyEvent",type="keyDown",key="Enter",code="Enter",
               windowsVirtualKeyCode=13,text="\r")
        wait("!program.active")
        assert js("$('runOutput').textContent.includes('42 hello Δ')")
        click("hideRun")
        click("room")
        wait("editor.classList.contains('preview')")
        click("edit")
        wait("editor.open && deskWidth>0")
        js(r"draft.value+='\n# pending';changedText()")
        click("runDraft")
        assert js("!program.active && $('editStatus').textContent.includes('Save')")
        click("saveCode")
        wait("!editBusy && !changedDraft()")
        b.call("Input.dispatchKeyEvent",type="keyDown",key="F5",code="F5",windowsVirtualKeyCode=116)
        wait("program.active && $('runOutput').textContent.includes('ready?')")
        assert js("consolePanel.parentElement===editor && editor.getAnimations().length>0")
        shot("inside")
        click("stopRun")
        wait("!program.active && $('runState').textContent==='Stopped'")
        click("hideRun")
        click("doneEdit")
        wait("!editor.open")
        js("applyDisplay({motion:false})")
        click("runFile")
        wait("program.active && editor.open && $('runOutput').textContent.includes('ready?')")
        assert js("!editor.getAnimations().length && !consolePanel.getAnimations().length")
        click("stopRun")
        wait("!program.active")
        click("hideRun")
        click("doneEdit")
        wait("!editor.open")
        js("applyDisplay({motion:true})")
        click("ride")
        wait("camera.mode==='ride' && camera.y<.3 && !!rideLanes")
        js("ridePaused=true;rideDistance=1;invalidate()")
        shot("ride")
        assert js("gl.getError()===0")
        click("runFile")
        wait("program.active && $('runOutput').textContent.includes('ready?')")
        children=[p for p in root.children(recursive=True) if p.name()=='python.exe' and str(script) in p.cmdline()]
        assert children
    for p in children:
        p.wait(4)
    print("PASS terminal, animation, F5, input, save, stop, ride, exit")
