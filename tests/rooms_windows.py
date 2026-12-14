"""Native themed rooms, real desk clicks, original-file writes and Volt Drift."""
from resource_usage import *
out=Path(sys.argv[1]) if len(sys.argv)>1 else None
def shot(name):
    if out:
        out.mkdir(parents=True,exist_ok=True)
        b.shot(out/(name+'.png'))
def key(k):
    for event in ['keyDown','keyUp']:
        b.call('Input.dispatchKeyEvent',type=event,key=k,code=k if len(k)>1 else 'Key'+k.upper(),
               windowsVirtualKeyCode={'Enter':13,'Escape':27}.get(k,0),text='\r' if k=='Enter' and event=='keyDown' else '')
def click(x,y,z):
    px,py=js(f'''(()=>{{
       const a=baseYaw,dx={x}-monitor.centerX,z={z},r=canvas.getBoundingClientRect();
       const p=project(eye[0]+dx*Math.cos(a)-z*Math.sin(a),eye[1]+({y}),eye[2]-dx*Math.sin(a)-z*Math.cos(a));
       return [p[0]+r.left,p[1]+r.top]
    }})()''')
    for event in ['mouseMoved','mousePressed','mouseReleased']:
        b.call('Input.dispatchMouseEvent',type=event,x=px,y=py,button='left',buttons=int(event=='mousePressed'),clickCount=1)
def play():
    click(.832,.04,1.183)
    wait('arcade.open && !editor.open')
    shot('Volt Drift')
    key('ArrowDown')
    assert js('trail.length===1')
    key('z')
    assert js('trail.length===0')
    js("$('dpad').children[3].click()")
    assert js('trail.length===1')
    key('r')
    assert js('trail.length===0')
    for i,path in enumerate(['durd','urdlul','drdluldr','ululdrdrur','ruludrudrdur']):
        assert js('stage')==i,(i,js('[stage,document.activeElement.id,trail.length]'))
        for direction in path:
            key(dict(u='ArrowUp',d='ArrowDown',l='ArrowLeft',r='ArrowRight')[direction])
        assert js('drift.cells.length===0&&!$("nextLevel").hidden'),(i,js('drift'))
        if i<4:key('Enter')
    shot('Charged')
    b.size(790,550)
    wait('!dirty')
    assert js('arcade.scrollHeight<=arcade.clientHeight+1 && arcade.scrollWidth<=arcade.clientWidth+1')
    shot('Compact game')
    key('Escape')
    wait('!arcade.open&&camera.mode==="room"&&document.activeElement===canvas')
    assert js('lookX===0 && lookY===0 && index===1')
    shot('Compact Pixel')
    key('g')
    wait('arcade.open && stage===4')
    js('$("nextLevel").click();$("exitGame").click()')
    wait('!arcade.open && stage===0')
    b.size(1470,910)
    wait('!dirty')
    print('Cabinet picking, undo/reset, five solvable boards, focus and compact controls OK')

with tempfile.TemporaryDirectory() as tmp:
    with native(W.parent,profile=tmp) as (b,proc):
        js,wait=b.js,b.wait
        b.size(1470,910)
        js('selectRoom(plots.get("tools/clock.py"),1);$("room").click()')
        meshes=[]
        for name in ['Neon','Art Deco','Pixel']:
            js('applyDisplay({architecture:"'+name+'",sky:"Blue hour",motion:false})')
            wait('!dirty && !!sourceKey && !writing')
            assert js('gl.getError()===0 && selected==="tools/clock.py" && index===1 && interiorKey.startsWith(display.architecture)')
            meshes.append(js('roomCount'))
            assert js('editor.inert && draft.readOnly && !editor.open && draft.value===normalized(sourceText)')
            assert js('Math.abs(editor.getBoundingClientRect().left + editor.getBoundingClientRect().width/2 - width/2) < 1')
            assert js('$("encoding").textContent === display.architecture')
            shot(name+' room')
            for angle,side in [(-1.04,'right'),(1.04,'left')]:
                js('lookX='+str(angle)+';invalidate()')
                wait('!dirty')
                assert js('gl.getError()===0')
                if name=='Pixel':shot('Wall '+side)
            js('lookX=0;invalidate()')
            wait('!dirty')
            if name=='Pixel':play()
        assert len(set(meshes))==3
        js('selectRoom(city.find(o=>o.kind===1),1)')
        wait('!dirty&&!!sourceKey&&interiorKey.startsWith("Pixel/1/")')
        js('stepTour(1)')
        wait('!dirty&&index===0&&interiorKey.endsWith("/0")')
        assert js('gl.getError()===0')
        print('Architecture, file and floor switching OK')
    project=Path(tmp)/'Δ Python demo'
    project.mkdir()
    p=project/'power grid.py'
    p.write_text('def energy():\n    return 0\n',encoding='utf8')
    with native(W.parent,project,Path(tmp)/'private') as (b,proc):
        js,wait=b.js,b.wait
        b.size(1450,860)
        js('selectRoom(city[0],1);$("room").click()')
        for i,name in enumerate(['Neon','Pixel','Art Deco']):
            js('applyDisplay({architecture:"'+name+'"})')
            wait('!dirty&&!!sourceKey&&!writing&&screenStart===1')
            click(-.2,.37-.78*js('screenRowFraction(2)'),1.154)
            wait('editor.open && deskWidth>0 && !editBusy')
            assert js('editPosition()===2 && !arcade.open')
            js('{const pos=draft.value.indexOf("return ")+7;draft.setSelectionRange(pos,pos+1)}')
            b.call('Input.insertText',text=str(i+1))
            js('$("saveCode").click()')
            wait('!editBusy&&!changedDraft()')
            assert p.read_text().strip().endswith('return '+str(i+1))
            js('$("doneEdit").click()')
            wait('!editor.open && !!sourceKey && !dirty && !deskWidth')
            assert js('camera.mode==="room" && index===1 && line===2 && gl.getError()===0')
        p.write_text('def long_function():\n'+'    x = 42\n'*100,encoding='utf8')
        wait('sourceLines.length===101 && !dirty')
        js('goLine(56)')
        wait('!dirty && screenStart>1 && screenEnd>=59')
        before=js('draft.scrollTop')
        click(-.2,.37-.78*js('screenRowFraction(59)'),1.154)
        wait('editor.open&&!editBusy')
        assert js('editPosition()===59 && !editor.inert && !draft.readOnly')
        assert js('draft.scrollTop')==before
        js('$("doneEdit").click()')
        wait('!editor.open && !dirty && editor.inert')
        assert js('draft.scrollTop')==before
        print('Long file preserves scroll through editing and return')
        print('All three laptop screens selected line 2, saved and returned to the right floor')
