"""Optional developer test. Uses a private Edge profile and generated source only."""
from probe import *
from unittest.mock import patch
import threading
sys.path.insert(0,str(W.parent))
import code_city


def smoke(tmp):
    folder=tmp/'Test project Δ'
    folder.mkdir()
    path=folder/'محطة engine.py'
    clean='class Runner:\n    async def run(self):\n        return 6\n\ndef repeat(): return 2\ndef repeat(): return 3\n'
    path.write_text(clean.replace('return 6','return 1 + *'),encoding='utf8')
    amber=folder/'other.py'
    amber.write_text('def f(items=[]):\n    return items\n')
    report=tmp/'test.xml'
    def xml(txt):
        return '<problems><problem><file>file://$PROJECT_DIR$/other.py</file><line>2</line><description>'+txt+'</description></problem></problems>'
    report.write_text(xml('Export one'))
    s=code_city.CitySession(W.parent/'demo',persist=False)
    s.pycharm='C:/Program Files/Example/pycharm64.exe'
    server,url=code_city.make_server(s,autoclose=True)
    t=threading.Thread(target=server.serve_forever,daemon=True)
    t.start()
    b=Browser()
    js,wait=b.js,b.wait
    def click(id):
        js(f'document.getElementById("{id}").click()')
    def mouse(kind,x,y):
        b.call('Input.dispatchMouseEvent',type=kind,x=x,y=y,button='left',buttons=0 if kind=='mouseReleased' else 1,clickCount=1)
    def key(k):
        for typ in ('keyDown','keyUp'):
            b.call('Input.dispatchKeyEvent',type=typ,key=k,code=k)
    def lights():
        return js("""(()=>{
        const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,lights,0);
        const p=new Uint8Array(48*(city.length+1)*4);
        gl.readPixels(0,0,48,city.length+1,gl.RGBA,gl.UNSIGNED_BYTE,p);
        gl.deleteFramebuffer(fb);
        return [0,1].map(k=>p.filter((v,i)=>i%4===k&&v>0).length)
        })()""")
    try:
        b.size(1390,880)
        b.go(url)
        assert js("data.is_demo && world!=null && gl.getError()===0")
        assert lights()==[1,1]
        print('Demo and diagnostic texture OK')
        click('settings')
        for i,name in enumerate(["Default","Pixel","Glass","Terminal","Copper","Paper"]):
            js(f'$("themes").children[{i}].click()')
            wait('!dirty && !writing')
            assert js('document.body.dataset.theme')==name and s.display['theme']==name
            assert js('document.body.scrollWidth<=innerWidth && gl.getError()===0')
        click('set-meter')
        js('$("pages").children[1].click();$("presets").children[0].click()')
        wait('!dirty&&!writing')
        assert js('display.fps==="30"&&display.idle==="0"&&Math.abs(canvas.width-width*.75)<1')
        assert js('!$("meter").hidden&&gl.getError()===0')
        js('window.positions=city.map(b=>[b.x,b.z]);window.oldH=city.find(b=>isTall(b.kind)).h;$("pages").children[2].click()')
        for k,v in dict(height="Tall",sky="Aurora",districts="Lagoon",windows="Busy").items():
            js(f'$("set-{k}").value="{v}";$("set-{k}").dispatchEvent(new Event("change"))')
        wait('!dirty&&!writing')
        assert js('city.find(b=>isTall(b.kind)).h>oldH && city.every((b,i)=>b.x===positions[i][0]&&b.z===positions[i][1])')
        assert lights()==[1,1]
        click('defaults')
        js('$("pages").children[1].click();$("presets").children[2].click()')
        wait('!dirty&&!writing')
        assert js('display.fps==="120" && display.traffic && gl.getError()===0')
        click('defaults')
        js('$("pages").children[0].click()')
        click('defaults')
        wait('!dirty&&!writing')
        assert js('Object.keys(defaults).every(k=>display[k]===defaults[k])')
        js('$("themes").children[2].click();hideMenus()')
        wait('!dirty&&renderWidth>width')
        print('Six styles, preferences, presets, stable lots, reset and glass projection OK')
        assert js('new Set(city.map(b=>b.kind)).size===35')
        click('files')
        js('$("typeFilter").value="1";refreshTree()')
        assert js('Array.from($("tree").querySelectorAll("button")).every(n=>plots.get(n.dataset.path).kind===1) && $("tree").querySelector("button")!==null')
        click('closeTree')
        click('room')
        wait('camera.mode==="room"&&!dirty&&!!sourceKey&&screenStart<=5 && screenEnd>=6')
        assert js('index===2 && screenEnd>=6 && gl.getError()===0')
        # Project a point on the visible screen's first line into the viewport.
        x,y=js('''(()=>{
          const a=baseYaw,dx=-.2,z=1.154;
          const p=project(eye[0]+dx*Math.cos(a)-z*Math.sin(a),eye[1]+.37-.78*screenRowFraction(5),eye[2]-dx*Math.sin(a)-z*Math.cos(a));
          return [p[0],p[1]+canvas.getBoundingClientRect().top]
        })()''')
        mouse('mousePressed',x,y);mouse('mouseReleased',x,y)
        wait('line===5 && !dirty')
        js('applyDisplay({theme:"Default"})')
        wait('!dirty&&renderWidth===width')
        click('tourPause')
        wait('lookX!==0 && $("tourPause").textContent==="Desk" && !dirty')
        click('tourPause')
        wait('lookX===0 && !dirty')
        old_height=js('eye[1]')
        click('after')
        wait('index===3 && !dirty')
        assert js('eye[1]')>old_height
        click('ride')
        wait('rideIsMoving() && !dirty')
        x0=js('camera.x')
        time.sleep(.28)
        assert js('camera.x')!=x0
        click('tourPause')
        wait('!rideIsMoving() && !dirty')
        pos0=js('rideDistance')
        time.sleep(.2)
        assert js('rideDistance')==pos0
        click('after')
        assert js('rideDistance')>pos0
        click('leave')
        wait('camera.mode==="skyline"&&!dirty')
        print('All 35 designs, type filter, room screen pick, floor height, ride and pause OK')
        start=js('camera.yaw')
        mouse('mousePressed',380,350);mouse('mouseMoved',470,350);mouse('mouseReleased',470,350)
        moved=js('camera.yaw')
        assert moved<start
        key('ArrowLeft')
        assert js('camera.yaw')>moved
        key('ArrowRight')
        assert abs(js('camera.yaw')-moved)<.00001
        js('$("search").focus()')
        key('ArrowRight')
        assert abs(js('camera.yaw')-moved)<.00001
        key('Escape')
        click('reset')
        b.call('Emulation.setEmulatedMedia',features=[dict(name='prefers-reduced-motion',value='reduce')])
        wait('!motionEnabled()&&!dirty')
        before=js('lastTime')
        time.sleep(.25)
        assert js('lastTime')==before
        click('ride')
        wait('!dirty')
        assert js('!rideIsMoving()')
        click('skyline')
        print('Reversed rotation, keyboard boundaries and static mode OK')
        with patch('code_city.dialog',return_value=str(folder)):
            click('open')
            wait('data.files.length===2 && !dirty')
        assert lights()==[1,1]
        js('$("search").focus()')
        b.call('Input.insertText',text='runner.run')
        wait('$("matches").children.length===1 && $("matches").textContent.includes("Runner.run")')
        key('Enter')
        wait('index===1 && line===2 && !dirty')
        assert js('selected')==path.name
        with patch('ide_link.subprocess.Popen') as call:
            click('jump')
            wait('$("toast").textContent.startsWith("Sent ")')
            assert call.call_args.args[0]==[s.pycharm,'--line','2',str(path)]
        js('$("rooms").children[0].click()')
        wait('!dirty && index===0')
        x,y=js('(()=>{const b=selectedBuilding(),p=project(b.x,.11+b.h*.375,b.z+(b.slot<3?-1:1));return [p[0],p[1]+canvas.getBoundingClientRect().top]})()')
        mouse('mousePressed',x,y);mouse('mouseReleased',x,y)
        wait('index===1 && line===3')
        click('issues')
        assert js('$("matches").children.length')==2
        pos=js('[camera.x,camera.yaw,selectedBuilding().x,selectedBuilding().z]')
        click('edit')
        wait('editor.open && !editBusy')
        assert js("editPosition()===3")
        js('draft.select()')
        b.call('Input.insertText',text=clean)
        assert 'return 1 + *' in path.read_text(encoding='utf8')
        click('doneEdit')
        assert js('!$("askDiscard").hidden')
        click('keepDraft')
        b.call('Input.dispatchKeyEvent',type='keyDown',key='s',code='KeyS',modifiers=2)
        b.call('Input.dispatchKeyEvent',type='keyUp',key='s',code='KeyS',modifiers=2)
        wait('!editBusy && !changedDraft() && selectedBuilding().f.level==="ok"')
        assert path.read_text(encoding='utf8')==clean
        assert lights()==[0,1]
        js('draft.select()')
        b.call('Input.insertText',text='draft=1')
        path.write_text(clean+'# PyCharm',encoding='utf8')
        click('saveCode')
        wait('!editBusy && $("editStatus").textContent.includes("changed")')
        assert path.read_text(encoding='utf8').endswith('# PyCharm')
        click('compareCode')
        wait('!editBusy&&!$("diskPane").hidden')
        assert js('draft.value==="draft=1" && $("diskText").value.endsWith("# PyCharm")')
        click('reloadCode')
        click('discardDraft')
        wait('!editBusy && draft.value.endsWith("# PyCharm")')
        click('findEdit')
        b.call('Input.insertText',text=':3')
        key('Enter')
        assert js('editPosition()===3')
        click('doneEdit')
        wait('!editor.open')
        click('pinHome')
        wait('!!data.home')
        assert s.home==str(folder)
        click('clearHome')
        wait('!data.home')
        click('issues')
        print('Ctrl+S, discard guard, external conflict, compare, reload, startup folder OK')
        path.write_text(clean,encoding='utf8')
        amber.write_text('def f(items=None):\n    return items\n')
        wait('!dirty && $("resultTitle").textContent.includes("0") && $("source").textContent.includes("return 6")')
        assert js('[camera.x,camera.yaw,selectedBuilding().x,selectedBuilding().z]')==pos
        assert lights()==[0,0] and js('index')==1
        print('Unicode folder, search, GPU room pick, IDE args and save refresh OK')
        js('hideMenus()')
        root=b.call('DOM.getDocument')['root']['nodeId']
        filebox=b.call('DOM.querySelector',nodeId=root,selector='#reports')['nodeId']
        b.call('DOM.setFileInputFiles',nodeId=filebox,files=[str(report)])
        wait('data.report.active===1 && !data.report.watched')
        with patch('code_city.dialog',return_value=str(report)):
            click('watch')
            wait('data.report.watched && data.report.active===1')
        amber.write_text('def f(items=None):\n    return items or []\n')
        wait('data.report.stale===1 && data.report.active===0')
        report.write_text(xml('New export two'))
        wait('data.report.active===1 && data.report.stale===0 && JSON.stringify(data.files).includes("New export two")')
        click('clear')
        wait('!data.report.watched && data.report.active===0')
        renamed=folder/'renamed.py'
        path.rename(renamed)
        wait('selected==="renamed.py" && index===1')
        renamed.unlink()
        wait('data.files.length===1 && selected==="other.py"')
        amber.write_text(''.join('def room%d(): return %d\n'%(j,j) for j in range(1300)))
        wait('selectedBuilding().f.rooms.length===1301')
        js('$("rooms").lastChild.click()')
        wait('index===1300 && selectedBuilding().floors.includes(1300) && !dirty')
        assert js('selectedBuilding().h <= 11.5 && gl.getError()===0')
        click('map')
        wait('camera.mode==="map" && !dirty')
        js('$("minimap").dispatchEvent(new MouseEvent("click",{clientX:60,clientY:660}))')
        wait('camera.mode==="skyline"')
        click('files')
        js('$("fileFilter").value="other";refreshTree()')
        assert js('$("tree").querySelectorAll("button").length')==1
        js('$("tree").querySelector("button").click()')
        click('expand')
        assert js('wideLayout() && $("source").clientHeight>300')
        click('findBtn')
        js('$("inFile").value=":1199";findText()')
        click('nextHit')
        wait('line===1199 && index===1199 && $("source").textContent.includes("room1198")')
        js('$("inFile").value="room1240(";findText()')
        click('nextHit')
        wait('line===1241 && index===1241')
        click('endFind')
        click('expand')
        with patch('code_city.dialog',return_value=[str(amber)]):
            click('openFile')
            wait('line===1 && index===0 && data.picked===0')
        print('File tree, expansion, full source, go to line and in-project file focus OK')
        amber.unlink()
        wait('data.files.length===0 && !$("empty").hidden')
        print('Import, watch, stale, re-export, clear, move, delete and empty state OK')
        path.write_text(clean,encoding='utf8')
        amber.write_text('def abc(): pass')
        click('demo')
        wait('data.is_demo')
        with patch('code_city.dialog',return_value=[str(path)]):
            click('openFile')
            wait('data.picked===1 && city.length===1 && sourceKey')
        click('project')
        js('$("history").firstChild.click()')
        wait('data.picked===1 && !busy')
        with patch('code_city.dialog',return_value=[str(path),str(amber)]):
            click('openFile')
            wait('data.picked===2 && city.length===2 && sourceKey')
        print('Standalone and multiple Python file picker UI OK')
        b.call('Page.navigate',url='about:blank')
        t.join(5)
        assert not t.is_alive()
        print('Browser exit OK')
    except Exception:
        print(ascii(js('[selected,index,line,$("state").textContent,$("toast").textContent,gl.getError()]')))
        raise
    finally:
        b.close()
        server.shutdown()
        server.server_close()

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as d:
        smoke(Path(d).resolve())
