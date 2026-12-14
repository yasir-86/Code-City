"""Exercise the actual Windows executable in a private profile on a disposable fixture."""
from resource_usage import *
import shutil
out=Path(sys.argv[1]) if len(sys.argv)>1 else None
def shot(name):
    if out:
        out.mkdir(exist_ok=True,parents=True)
        b.shot(out/(name+'.png'))

portable=(W.parent/'runtime'/'pythonw.exe').is_file()
if portable:
    os.environ['PATH']=str(Path(os.environ['SystemRoot'])/'System32')
    assert not shutil.which('python') and not shutil.which('py')
with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp)/'Skyport Δ'
    shutil.copytree(W.parent/'demo',root)
    file=root/'tools'/'broken.py'
    profile=Path(tmp)/'local'
    with native(W.parent,root,profile) as (b,proc):
        try:
            if portable:
                assert Path(proc.exe()).resolve()==(W.parent/'runtime'/'pythonw.exe').resolve()
                print('Bundled runtime OK with no Python on PATH')
            b.size(1450,860)
            b.wait('document.fonts.check("16px CityBits") && !dirty')
            assert b.js('!data.is_demo&&display.theme==="Pixel"&&selected==="tools/broken.py"')
            shot('Pixel')
            b.js('openSettings(3);$("pinHome").click()')
            b.wait('!!data.home')
            b.js('openSettings(3)')
            shot('Startup')
            b.js('hideMenus();applyDisplay({architecture:"Pixel"});$("room").click()')
            b.wait('!dirty&&!writing&&sourceKey&&camera.mode==="room"&&screenStart<=5 && screenEnd>=6')
            shot('Laptop')
            # Project the first row through the camera and click the actual screen.
            x,y=b.js('''(()=>{
              const a=baseYaw,dx=-.2,z=1.154,r=canvas.getBoundingClientRect();
              const p=project(eye[0]+dx*Math.cos(a)-z*Math.sin(a),eye[1]+.37-.78*screenRowFraction(5),eye[2]-dx*Math.sin(a)-z*Math.cos(a));
              return [p[0]+r.left,p[1]+r.top]
            })()''')
            b.call('Input.dispatchMouseEvent',type='mouseMoved',x=x,y=y)
            b.wait('canvas.style.cursor==="pointer"')
            for event in ['mousePressed' ,'mouseReleased']:
                b.call('Input.dispatchMouseEvent',type=event,x=x,y=y,button='left',buttons=int(event=='mousePressed'),clickCount=1)
            b.wait('editor.open&&!editBusy&&deskWidth>0&&!dirty')
            assert b.js('editPosition()===5 && document.activeElement===draft')
            shot('On screen')
            b.js('$("expandEdit").click()')
            assert b.js('editor.open && !deskWidth && editPosition()===5')
            b.js('$("expandEdit").click()')
            b.wait('deskWidth>0&&!dirty')
            b.size(790,550)
            b.wait('!dirty && editor.open && !deskWidth && $("expandEdit").hidden')
            assert b.js('draft.clientHeight>=100 && editor.scrollWidth<=editor.clientWidth && editPosition()===5')
            shot('Compact laptop')
            b.size(1450,860)
            b.wait('!dirty && deskWidth>0')
            b.js('draft.setSelectionRange(draft.value.indexOf("1 + *"),draft.value.indexOf("1 + *")+5)')
            b.call('Input.insertText',text='7 * 6')
            assert '1 + *' in file.read_text()
            b.call('Input.dispatchKeyEvent',type='keyDown',key='s',code='KeyS',modifiers=2)
            b.call('Input.dispatchKeyEvent',type='keyUp',key='s',code='KeyS',modifiers=2)
            b.wait('!editBusy && selectedBuilding().f.level==="ok" && !changedDraft() && $("errs").textContent.endsWith("0")')
            assert '7 * 6' in file.read_text()
            b.js('$("doneEdit").click()')
            b.wait('!editor.open&&!deskWidth&&!!sourceKey&&!dirty')
            assert b.js('camera.mode==="room"&&line===6&&sourceLines[5].includes("7 * 6")&&document.activeElement===canvas')
            shot('Fixed')
            b.js('$("reset").click()')
            b.js('selectRoom(plots.get("render/neon.py"),3);$("edit").click()')
            b.wait('editor.open&&!editBusy')
            b.js('draft.setSelectionRange(draft.value.indexOf("return (dx"),draft.value.indexOf("return (dx"))')
            b.call('Input.insertText',text='# Distance between two landmarks\n        ')
            shot('Editor')
            b.js('$("compareCode").click()')
            b.wait('!editBusy&&!$("diskPane").hidden')
            shot('Compare')
            b.size(790,550)
            b.js('$("closeDisk").click();$("doneEdit").click()')
            shot('Discard')
            b.js('$("discardDraft").click()')
            b.wait('!editor.open')
            b.js('$("reset").click()')
            shot('Small')
            print("Laptop click, expand, resize, native save, city fix, comparison, discard and Pixel font OK")
        finally:
            if b.js('editor.open'):
                b.js('leaveEdit("close",true)')
                b.wait('!editor.open')
    with native(W.parent,None,profile) as (b,proc):
        assert b.js('data.home')==str(root) and b.js('data.project')==root.name
        assert b.js('plots.get("tools/broken.py").f.level==="ok"')
        b.js('openSettings(3);$("clearHome").click()')
        b.wait('!data.home')
        print("Native restart opened saved folder and confirmed edit OK")
    with native(W.parent,None,profile) as (b,proc):
        b.size(1410,900)
        assert b.js('data.is_demo && !$("firstHome").hidden && $("edit").hidden')
        shot('Welcome')
        print("Reset to demo OK")
